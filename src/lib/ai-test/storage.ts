import { mkdir, readFile, rm, writeFile } from "fs/promises";
import path from "path";
import { getStorageBucket, getSupabaseAdmin } from "@/lib/supabase";
import { deleteOfficeFile, isR2Configured, putOfficeObject, readOfficeObject } from "@/lib/office/r2";

// AI test files (payment slips + recording ke tukde). Cloudflare R2 configured
// ho to wahan (zyada jagah, egress free), warna Supabase Storage. Key par
// backend ka prefix ("r2:" / "sb:") taake baad mein env badle tab bhi purani
// file sahi jagah se parhi / delete ho.
// "fs:" = sirf local testing: AI_TEST_LOCAL_STORAGE_DIR set ho aur koi cloud
// storage configured na ho (Vercel par kabhi set na karein).

type Backend = "r2" | "sb" | "fs";

function parseKey(stored: string): { backend: Backend; key: string } {
  if (stored.startsWith("r2:")) return { backend: "r2", key: stored.slice(3) };
  if (stored.startsWith("sb:")) return { backend: "sb", key: stored.slice(3) };
  if (stored.startsWith("fs:")) return { backend: "fs", key: stored.slice(3) };
  return { backend: "sb", key: stored };
}

function localStorageDir() {
  const dir = process.env.AI_TEST_LOCAL_STORAGE_DIR || "";
  if (!dir || isR2Configured() || process.env.SUPABASE_SERVICE_ROLE_KEY) return "";
  return dir;
}

function localPath(key: string) {
  const root = path.resolve(process.env.AI_TEST_LOCAL_STORAGE_DIR || ".ai-test-storage");
  const full = path.resolve(root, key);
  if (!full.startsWith(root + path.sep)) throw new Error("Ghalat storage key");
  return full;
}

export async function putAiTestObject(key: string, body: Buffer, contentType: string): Promise<string> {
  if (localStorageDir()) {
    const full = localPath(key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, body);
    return `fs:${key}`;
  }
  if (isR2Configured()) {
    await putOfficeObject(key, body, contentType);
    return `r2:${key}`;
  }
  const { error } = await getSupabaseAdmin()
    .storage.from(getStorageBucket())
    .upload(key, body, { contentType, upsert: true });
  if (error) throw new Error(error.message);
  return `sb:${key}`;
}

export async function readAiTestObject(stored: string): Promise<Buffer | null> {
  const { backend, key } = parseKey(stored);
  if (backend === "fs") return readFile(localPath(key)).catch(() => null);
  if (backend === "r2") return readOfficeObject(key);
  const { data, error } = await getSupabaseAdmin().storage.from(getStorageBucket()).download(key);
  if (error || !data) return null;
  return Buffer.from(await data.arrayBuffer());
}

// Kai files delete. Jo delete na ho sakin un ki stored keys wapas.
export async function deleteAiTestObjects(storedKeys: string[]): Promise<string[]> {
  const failed: string[] = [];
  for (const stored of storedKeys.filter((item) => parseKey(item).backend === "fs")) {
    await rm(localPath(parseKey(stored).key), { force: true }).catch(() => failed.push(stored));
  }
  const r2Keys = storedKeys.filter((stored) => parseKey(stored).backend === "r2");
  const sbKeys = storedKeys.filter((stored) => parseKey(stored).backend === "sb");

  if (sbKeys.length > 0) {
    for (let index = 0; index < sbKeys.length; index += 500) {
      const batch = sbKeys.slice(index, index + 500);
      try {
        const { error } = await getSupabaseAdmin()
          .storage.from(getStorageBucket())
          .remove(batch.map((stored) => parseKey(stored).key));
        if (error) failed.push(...batch);
      } catch {
        failed.push(...batch);
      }
    }
  }

  const PARALLEL = 8;
  for (let index = 0; index < r2Keys.length; index += PARALLEL) {
    const batch = r2Keys.slice(index, index + PARALLEL);
    const results = await Promise.allSettled(batch.map((stored) => deleteOfficeFile(parseKey(stored).key)));
    results.forEach((result, position) => {
      if (result.status === "rejected") failed.push(batch[position]);
    });
  }

  return failed;
}

export function safeFileBase(name: string): string {
  return (
    name
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 40) || "file"
  );
}
