import { prisma } from "@/lib/prisma";
import { readAiTestObject } from "@/lib/ai-test/storage";
import { guardAiTestAdmin, jsonError, serverError } from "@/lib/ai-test/http";
import { recordingMime } from "@/lib/file-sniff";

export const preferredRegion = ["sin1"];

// Recording ka ek tukda (admin ka browser sab jod kar video chalata hai).
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await guardAiTestAdmin("aiTest:read");
  if (denied) return denied;
  try {
    const { id } = await params;
    const chunkId = new URL(request.url).searchParams.get("chunkId") || "";
    const chunk = await prisma.aiTestRecordingChunk.findUnique({ where: { id: chunkId } });
    if (!chunk || chunk.attemptId !== id) return jsonError("Recording ka hissa nahi mila", 404);
    const bytes = await readAiTestObject(chunk.storageKey);
    if (!bytes) return jsonError("Recording ki file nahi mili", 404);
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": recordingMime(chunk.mimeType), "Cache-Control": "private, max-age=600", "X-Content-Type-Options": "nosniff" },
    });
  } catch (error) {
    return serverError(error);
  }
}
