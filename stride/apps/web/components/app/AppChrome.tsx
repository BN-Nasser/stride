"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { useStrideStore } from "@stride/shared";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  CheckSquare,
  Flame,
  FileText,
  BarChart2,
  Share2,
  Settings,
  Menu,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SyncStatus } from "@/components/app/SyncStatus";
import { useApplyPrefs, useT, type Key } from "@/lib/i18n";

type NavItem = { id: string; href: string; key: Key; icon: typeof LayoutDashboard };

/** `id` matches the ids stored in settings (sideNavOrder / bottomNavVisible ...). Web has no calendar, next7, pomodoro or more pages, so those ids are skipped. */
const NAV: NavItem[] = [
  { id: "today", href: "/app", key: "dashboard", icon: LayoutDashboard },
  { id: "tasks", href: "/app/tasks", key: "tasks", icon: CheckSquare },
  { id: "habits", href: "/app/habits", key: "habits", icon: Flame },
  { id: "notes", href: "/app/notes", key: "notes", icon: FileText },
  { id: "stats", href: "/app/stats", key: "stats", icon: BarChart2 },
  { id: "graph", href: "/app/graph", key: "graph", icon: Share2 },
  { id: "settings", href: "/app/settings", key: "settings", icon: Settings },
];

const DEFAULT_SIDE = ["today", "tasks", "habits", "notes", "stats", "graph", "settings"];
const DEFAULT_BOTTOM = ["today", "tasks", "habits", "notes", "stats"];

function pickNav(order: string[] | undefined, visible: string[] | undefined, fallback: string[], keepId?: string): NavItem[] {
  const ord = Array.isArray(order) && order.length > 0 ? order : fallback;
  const vis = Array.isArray(visible) && visible.length > 0 ? new Set(visible) : null;
  const ids = ord.filter((id) => !vis || vis.has(id));
  if (keepId && !ids.includes(keepId)) ids.push(keepId);
  const items = ids.map((id) => NAV.find((n) => n.id === id)).filter((n): n is NavItem => Boolean(n));
  return items.length > 0 ? items : fallback.map((id) => NAV.find((n) => n.id === id)).filter((n): n is NavItem => Boolean(n));
}

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/app") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppChrome({ children }: { children: React.ReactNode }) {
  useApplyPrefs();
  const t = useT();
  const navSettings = useStrideStore((st) => st.settings);
  const sideNav = pickNav(navSettings.sideNavOrder, navSettings.sideNavVisible, DEFAULT_SIDE, "settings");
  const bottomNav = pickNav(navSettings.bottomNavOrder, navSettings.bottomNavVisible, DEFAULT_BOTTOM).slice(0, 5);
  const navRight = navSettings.sideNavPosition === "right";
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(max-width: 1023px)").matches) setSidebarOpen(false);
  }, []);

  useEffect(() => {
    if (!auth) {
      setUser(null);
      setReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!auth) return;
    if (!user) router.replace("/login");
  }, [ready, user, router]);

  if (!ready) {
    return (
      <div className="stride-app flex min-h-screen items-center justify-center bg-[#08080f] text-slate-400">
        {t("loading")}
      </div>
    );
  }

  if (auth && !user) {
    return (
      <div className="stride-app flex min-h-screen items-center justify-center bg-[#08080f] text-slate-400">
        {t("redirecting")}
      </div>
    );
  }

  const shell = (
    <div className="stride-app flex min-h-screen bg-[#08080f] text-slate-100">
      <aside
        className={cn(
          "fixed inset-y-0 z-40 flex w-60 flex-col border-white/10 bg-[#0f0f1a] transition-transform lg:static lg:translate-x-0",
          navRight ? "end-0 border-s lg:order-last" : "start-0 border-e",
          sidebarOpen
            ? "translate-x-0"
            : cn(navRight ? "translate-x-full rtl:-translate-x-full" : "-translate-x-full rtl:translate-x-full", "lg:w-16 lg:translate-x-0")
        )}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-3 py-3">
          {sidebarOpen && (
            <Link href="/app" dir="ltr" className="truncate bg-clip-text font-black text-transparent" style={{ backgroundImage: "linear-gradient(90deg, var(--stride-accent, #6366f1), #8b5cf6)" }}>
              STRIDE
            </Link>
          )}
          <Button variant="ghost" size="icon" className="hidden lg:inline-flex" type="button" onClick={() => setSidebarOpen((v) => !v)} aria-label="Toggle sidebar">
            {sidebarOpen ? <PanelLeftClose className="h-5 w-5 rtl:rotate-180" /> : <PanelLeftOpen className="h-5 w-5 rtl:rotate-180" />}
          </Button>
          <Button variant="ghost" size="icon" className="lg:hidden" type="button" onClick={() => setSidebarOpen(false)}>
            <Menu className="h-5 w-5" />
          </Button>
        </div>
        <nav className="flex-1 space-y-1 p-2">
          {sideNav.map((n) => {
            const Icon = n.icon;
            const active = isActive(pathname, n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                  active ? "text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"
                )}
                style={active ? { backgroundColor: "color-mix(in srgb, var(--stride-accent, #6366f1) 22%, transparent)" } : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="lg:inline">{sidebarOpen ? t(n.key) : ""}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          <SyncStatus />
          {user && <div className="mt-2 truncate text-xs text-slate-500">{user.email}</div>}
          {!isFirebaseConfigured && <div className="mt-2 text-xs text-amber-400">{t("demo")}</div>}
          {auth && user && (
            <Button
              variant="ghost"
              className="mt-3 w-full justify-start gap-2 text-slate-400"
              type="button"
              onClick={() => {
                if (auth) void signOut(auth);
              }}
            >
              <LogOut className="h-4 w-4" />
              {t("signOut")}
            </Button>
          )}
        </div>
      </aside>
      <div className="flex flex-1 flex-col lg:pl-0">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-white/10 bg-[#08080f]/90 px-4 py-3 backdrop-blur lg:hidden">
          <Button variant="ghost" size="icon" type="button" onClick={() => setSidebarOpen((v) => !v)}>
            <Menu className="h-5 w-5" />
          </Button>
          <span className="text-sm font-semibold">Stride</span>
        </header>
        <main className="flex-1 overflow-auto p-4 pb-24 lg:pb-6">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-[#0a0a12]/95 px-2 py-2 backdrop-blur lg:hidden">
          {bottomNav.map((n) => {
            const Icon = n.icon;
            const active = isActive(pathname, n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 rounded-lg py-1 text-[10px]",
                  active ? "" : "text-slate-500"
                )}
                style={active ? { color: "var(--stride-accent, #818cf8)" } : undefined}
              >
                <Icon className="h-5 w-5" />
                {t(n.key)}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );

  return shell;
}

