// Kabiliq portal ke bareek naqsh (guilloche) ki file banata hai — hisaab: src/components/ai-test/portal/guilloche-paths.ts
//   npx tsx scripts/kabiliq-guilloche.ts
// Do cheezen likhta hai:
//   public/kabiliq-guilloche.svg                         ← naqsh (browser ek dafa la kar yaad rakhta hai)
//   src/components/ai-test/portal/guilloche-url.ts       ← us ka address (matn badle to `v` badal jata hai)
// Naqsh badlein to ye script dobara chalayein — `npm run test:ai-test` yaad dilata hai.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { guillocheSvg, guillocheUrl } from "../src/components/ai-test/portal/guilloche-paths";

const root = process.cwd();
writeFileSync(join(root, "public", "kabiliq-guilloche.svg"), guillocheSvg(), "utf8");
writeFileSync(
  join(root, "src", "components", "ai-test", "portal", "guilloche-url.ts"),
  `// Ye file scripts/kabiliq-guilloche.ts likhta hai — haath se na badlein.\nexport const GUILLOCHE_URL = ${JSON.stringify(guillocheUrl())};\n`,
  "utf8"
);
console.log(`likh diya: public/kabiliq-guilloche.svg (${guillocheSvg().length} bytes) — address ${guillocheUrl()}`);
