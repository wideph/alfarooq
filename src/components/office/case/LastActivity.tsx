"use client";

import { Activity } from "lucide-react";
import { formatDateTime } from "@/lib/office/client";

// §W64 — cases list: case par aakhri kaam (kya + kab). Pehle isi jagah
// "Expected: <printing date>" tha; list ab isi waqt se tarteeb hoti hai
// (aakhri activity wala case upar).
export default function LastActivity({ item }: { item: { lastActivity?: { label: string; at: string | null } | null } }) {
  const activity = item.lastActivity;
  if (!activity) return <p className="text-slate-400">Last activity: —</p>;
  return (
    <div className="text-slate-500">
      <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        <Activity className="h-3 w-3" /> Last activity
      </p>
      <p className="font-medium text-slate-700">{activity.label}</p>
      <p className="text-[11px]">{formatDateTime(activity.at)}</p>
    </div>
  );
}
