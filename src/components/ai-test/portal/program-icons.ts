import {
  BadgeCheck,
  Briefcase,
  Calculator,
  Cog,
  GraduationCap,
  Hammer,
  HardHat,
  HeartPulse,
  Laptop,
  Layers,
  ShieldAlert,
  Stethoscope,
  TrendingUp,
  Wrench,
  type LucideIcon,
} from "lucide-react";

// Program ka nishan us ke (English) naam se; na mile to shobe ka aam nishan. Server aur client dono
// components istemal karte hain (is file mein koi JSX / database nahi).
const PROGRAM_ICONS: Array<[RegExp, LucideIcon]> = [
  [/post\s*dae/i, TrendingUp],
  [/associate engineer|\bdae\b/i, HardHat],
  [/matric\s*voc/i, Hammer],
  [/matric/i, Cog],
  [/business admin/i, Briefcase],
  [/commerce/i, Calculator],
  [/information technology|\bdit\b/i, Laptop],
  [/higher national|\bhnd\b/i, GraduationCap],
  [/safety|\bhse\b/i, ShieldAlert],
  [/advance/i, Layers],
  [/professional/i, BadgeCheck],
];

export function programIcon(program: { en: string; field: "technical" | "medical" }): LucideIcon {
  if (program.field === "medical") return /one year/i.test(program.en) ? HeartPulse : Stethoscope;
  return PROGRAM_ICONS.find(([pattern]) => pattern.test(program.en))?.[1] || Wrench;
}
