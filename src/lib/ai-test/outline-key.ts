// Course outline ki pehchan (key): technology ka English naam → chhota raasta, misal
//   "Civil Technology" → "civil-technology", "Tailoring (6 Months)" → "tailoring", "Radiography & Imaging Technician"
//   → "radiography-and-imaging-technician".
// Kai programs mein ek hi naam (misal DAE aur Matric Tech ki "Civil Technology") = ek hi outline; level farq batata hai.
// Ye file halki hai (data nahi) — client / server dono istemal kar sakte hain.

export function outlineKey(englishName: string): string {
  return (englishName || "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
