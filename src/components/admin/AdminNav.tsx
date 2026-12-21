"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Banknote,
  Bot,
  BookOpen,
  Briefcase,
  ClipboardCheck,
  Home,
  LayoutDashboard,
  MessageSquare,
  LogOut,
  PieChart,
  Settings,
  Settings2,
  ShieldCheck,
  Signal,
} from "lucide-react";
import type { AdminPermission } from "@/lib/auth";
import NotificationBell, {
  NavCountBubble,
  useOfficeNavCounts,
  type OfficeNavCounts,
} from "@/components/office/NotificationBell";
import ScrollableNavStrip from "@/components/ui/ScrollableNavStrip";
import { officeNavLocation } from "@/lib/office/case-nav";
import type { AdminCounts } from "@/lib/admin-alerts";
import { useAdminCounts } from "@/lib/admin-counts-client";

export type { AdminPermission };

export type AdminNavUser = {
  name: string;
  email: string;
  role?: string;
  permissions?: AdminPermission[];
  bookingOfficeId?: string | null;
};

export function adminCanAny(admin: AdminNavUser | null, permissions: AdminPermission[]) {
  if (!admin) return false;
  if (admin.role === "admin") return true;
  return permissions.some((permission) => admin.permissions?.includes(permission));
}

const navItems: Array<{
  href: string;
  label: string;
  icon: typeof Home;
  permissions: AdminPermission[];
  // §W11.7: office nav-counts se amber bubble (sirf office destinations).
  countKey?: "cases" | "payments" | "remarks";
  // Admin ke apne number (/api/admin/nav-counts): courses ke pending sawal, Kabiliq payment + review.
  adminCountKey?: "courses" | "kabiliq";
}> = [
  {
    href: "/admin",
    label: "Courses",
    icon: BookOpen,
    permissions: [
      "courses:read",
      "courses:write",
      "samples:read",
      "samples:write",
      "qa:read",
      "qa:write",
      "userQuestions:read",
      "userQuestions:write",
    ],
    adminCountKey: "courses",
  },
  {
    href: "/admin/settings",
    label: "Settings",
    icon: Settings,
    permissions: ["settings:read", "settings:write"],
  },
  {
    href: "/admin/visitors",
    label: "Visitors",
    icon: Signal,
    permissions: ["visitors:read", "visitors:write"],
  },
  {
    href: "/admin/bot",
    label: "Bot",
    icon: Bot,
    permissions: [
      "botTraining:read",
      "botTraining:write",
      "botChats:read",
      "botChats:write",
    ],
  },
  {
    href: "/admin/kabiliq",
    label: "Kabiliq Test",
    icon: ClipboardCheck,
    permissions: ["aiTest:read", "aiTest:write"],
    adminCountKey: "kabiliq",
  },
  {
    href: "/admin/sub-admins",
    label: "Admins",
    icon: ShieldCheck,
    permissions: ["admins:read", "admins:write"],
  },
  // Office destinations show directly in the admin nav (N1), permission-filtered
  // the same way OfficeNav does. Super admin (role "admin") sees all.
  {
    href: "/office",
    label: "Office",
    icon: LayoutDashboard,
    permissions: ["office:cases:read"],
  },
  {
    href: "/office/cases",
    label: "Cases",
    icon: Briefcase,
    permissions: ["office:cases:read"],
    countKey: "cases",
  },
  {
    href: "/office/payments",
    label: "Payments",
    icon: Banknote,
    permissions: ["office:payments:verify", "office:payments:submit"],
    countKey: "payments",
  },
  // §W32: admin ke liye bheje gaye remarks (Done tak).
  {
    href: "/office/remarks",
    label: "Remarks",
    icon: MessageSquare,
    permissions: ["office:cases:read"],
    countKey: "remarks",
  },
  // §W12.3: Ledger merge ho gaya Finance mein — /office/ledger redirect karta hai.
  {
    href: "/office/finance",
    label: "Finance",
    icon: PieChart,
    permissions: ["office:finance:read", "office:ledger:read"],
  },
  {
    href: "/office/setup",
    label: "Setup",
    icon: Settings2,
    permissions: ["office:setup:write"],
  },
];

type NavItem = (typeof navItems)[number];

function adminCount(counts: AdminCounts | null, key: NavItem["adminCountKey"]): number | null {
  if (!counts || !key) return null;
  if (key === "courses") return counts.courses?.pending ?? null;
  return counts.kabiliq ? counts.kabiliq.payments + counts.kabiliq.reviews : null;
}

function NavLinkList({
  items,
  navPath,
  officeUser,
  counts,
  adminCounts,
}: {
  items: NavItem[];
  navPath: string;
  officeUser: boolean;
  counts: OfficeNavCounts | null;
  adminCounts: AdminCounts | null;
}) {
  return (
    <>
      {items.map((item) => {
        const Icon = item.icon;
        // §W34: case detail page par Cases (ya wo tab jahan se case khula) active.
        const active = navPath === item.href || (item.href === "/office/cases" && navPath.startsWith("/office/cases/"));
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch
            title={item.label}
            aria-current={active ? "page" : undefined}
            className={`relative inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-2.5 md:px-3 text-xs md:text-sm font-semibold transition-colors ${
              active
                ? "bg-primary-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Icon className="h-4 w-4" />
            <span className="hidden md:inline">{item.label}</span>
            {item.adminCountKey ? (
              <NavCountBubble count={adminCount(adminCounts, item.adminCountKey)} />
            ) : (
              officeUser && <NavCountBubble count={item.countKey ? counts?.[item.countKey] : null} />
            )}
          </Link>
        );
      })}
    </>
  );
}

// §W34: "from" query padhne ke liye useSearchParams — Suspense ke andar
// (fallback wahi links sirf pathname se).
function NavLinksWithOrigin(props: Omit<Parameters<typeof NavLinkList>[0], "navPath">) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return <NavLinkList {...props} navPath={officeNavLocation(pathname, searchParams).path} />;
}

export default function AdminNav({
  admin,
  onLogout,
}: {
  admin: AdminNavUser | null;
  onLogout: () => void;
}) {
  const pathname = usePathname();
  const visibleItems = navItems.filter((item) => adminCanAny(admin, item.permissions));
  // §W11.7/W11.8: office badges + bell sirf un users ke liye jo office
  // dekh sakte hain (warna nav-counts/notifications 403 dete).
  const officeUser = adminCanAny(admin, ["office:cases:read"]);
  const counts = useOfficeNavCounts(officeUser);
  // Courses / Kabiliq ke number har us admin ke liye jo wo tab dekh sakta hai (office ho ya na ho).
  const adminCounts = useAdminCounts(
    adminCanAny(admin, ["userQuestions:read", "userQuestions:write", "aiTest:read", "aiTest:write"])
  );

  // §W12.2 — 3-zone header: LEFT brand (shrink-0) | CENTER nav links (min-w-0
  // flex-1, hidden-scrollbar horizontal scroll) | RIGHT actions (shrink-0).
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center gap-2">
          {/* LEFT — brand */}
          <div className="mr-1 hidden min-w-0 shrink-0 sm:block">
            <h1 className="text-base font-bold text-slate-900">Admin</h1>
            {admin && <p className="max-w-28 truncate text-xs text-slate-500">{admin.name}</p>}
          </div>

          {/* CENTER — nav links. §W33: ScrollableNavStrip — poora scroll
              (pehle centered patti ke shuru/aakhir ke options chhup jate the),
              ‹ › buttons, mouse wheel, khula page nazar mein. */}
          <ScrollableNavStrip label="Admin navigation">
            <Suspense
              fallback={
                <NavLinkList
                  items={visibleItems}
                  navPath={pathname}
                  officeUser={officeUser}
                  counts={counts}
                  adminCounts={adminCounts}
                />
              }
            >
              <NavLinksWithOrigin items={visibleItems} officeUser={officeUser} counts={counts} adminCounts={adminCounts} />
            </Suspense>
          </ScrollableNavStrip>

          {/* RIGHT — actions cluster */}
          <div className="ml-1 flex shrink-0 items-center gap-1">
            {officeUser && <NotificationBell unreadCount={counts?.unreadNotifications} />}
            <Link
              href="/"
              title="Website"
              className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <Home className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={onLogout}
              title="Logout"
              className="grid h-10 w-10 place-items-center rounded-xl text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
