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
  CalendarDays,
  GraduationCap,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SyncStatus } from "@/components/app/SyncStatus";
import { useApplyPrefs, useT, type Key } from "@/lib/i18n";
import { isActiveRoute, resolveNav } from "./navConfig";

type NavItem = { id: string; href: string; key?: Key; label?: { en: string; ar: string }; icon: typeof LayoutDashboard };

/** `id` matches the ids stored in settings (sideNavOrder / bottomNavVisible ...). Web has no next7, pomodoro or more pages, so those ids are skipped. */
const NAV: NavItem[] = [
  { id: "today", href: "/app", key: "dashboard", icon: LayoutDashboard },
  { id: "tasks", href: "/app/tasks", key: "tasks", icon: CheckSquare },
  { id: "calendar", href: "/app/calendar", label: { en: "Calendar", ar: "التقويم" }, icon: CalendarDays },
  { id: "habits", href: "/app/habits", key: "habits", icon: Flame },
  { id: "notes", href: "/app/notes", key: "notes", icon: FileText },
  { id: "stats", href: "/app/stats", key: "stats", icon: BarChart2 },
  { id: "graph", href: "/app/graph", key: "graph", icon: Share2 },
  { id: "courses", href: "/app/courses", label: { en: "Courses", ar: "الكورسات" }, icon: GraduationCap },
  { id: "settings", href: "/app/settings", key: "settings", icon: Settings },
];

const NAV_BY_ID = new Map(NAV.map((n) => [n.id, n]));

function navItems(ids: string[]): NavItem[] {
  return ids.map((id) => NAV_BY_ID.get(id)).filter((n): n is NavItem => Boolean(n));
}

const MORE_LABEL = { en: "More", ar: "المزيد" } as const;
const AVAILABLE_LABEL = { en: "Available pages", ar: "الصفحات المتاحة" } as const;
const CLOSE_LABEL = { en: "Close menu", ar: "إغلاق القائمة" } as const;
const MENU_LABEL = { en: "Menu", ar: "القائمة" } as const;
const TOGGLE_LABEL = { en: "Toggle sidebar", ar: "تبديل الشريط الجانبي" } as const;

export function AppChrome({ children }: { children: React.ReactNode }) {
  useApplyPrefs();
  const t = useT();
  const navSettings = useStrideStore((st) => st.settings);
  const resolved = resolveNav(navSettings);
  const sideNav = navItems(resolved.side);
  const extraNav = navItems(resolved.extra);
  const bottomNav = navItems(resolved.bottom);
  const navLabel = (n: NavItem): string => (n.key ? t(n.key) : navSettings.lang === "ar" ? n.label?.ar ?? n.id : n.label?.en ?? n.id);
  const availableLabel = navSettings.lang === "ar" ? AVAILABLE_LABEL.ar : AVAILABLE_LABEL.en;
  const moreLabel = navSettings.lang === "ar" ? MORE_LABEL.ar : MORE_LABEL.en;
  const closeLabel = navSettings.lang === "ar" ? CLOSE_LABEL.ar : CLOSE_LABEL.en;
  const menuLabel = navSettings.lang === "ar" ? MENU_LABEL.ar : MENU_LABEL.en;
  const toggleLabel = navSettings.lang === "ar" ? TOGGLE_LABEL.ar : TOGGLE_LABEL.en;
  const navRight = navSettings.sideNavPosition === "right";
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // On small screens the drawer starts closed and closes again after every navigation, so a tapped link
  // never leaves the menu covering the page it just opened.
  useEffect(() => {
    if (window.matchMedia("(max-width: 1023px)").matches) setSidebarOpen(false);
  }, [pathname]);

  // Escape closes the drawer on small screens.
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && window.matchMedia("(max-width: 1023px)").matches) setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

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
      {sidebarOpen && (
        <div className="fixed inset-0 z-[45] bg-black/50 lg:hidden" aria-hidden="true" onClick={() => setSidebarOpen(false)} />
      )}
      <aside
        id="stride-side-nav"
        className={cn(
          "fixed inset-y-0 z-50 flex w-60 flex-col overflow-y-auto overflow-x-hidden border-white/10 bg-[#0f0f1a] transition-[transform,visibility] lg:static lg:translate-x-0",
          navRight ? "end-0 border-s lg:order-last" : "start-0 border-e",
          sidebarOpen
            ? "translate-x-0"
            : cn(navRight ? "translate-x-full rtl:-translate-x-full" : "-translate-x-full rtl:translate-x-full", "max-lg:invisible lg:w-16 lg:translate-x-0")
        )}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-3 py-3">
          {sidebarOpen && (
            <Link href="/app" dir="ltr" className="truncate bg-clip-text font-black text-transparent" style={{ backgroundImage: "linear-gradient(90deg, var(--stride-accent, #6366f1), #8b5cf6)" }}>
              STRIDE
            </Link>
          )}
          <Button variant="ghost" size="icon" className="hidden lg:inline-flex" type="button" onClick={() => setSidebarOpen((v) => !v)} aria-label={toggleLabel} aria-expanded={sidebarOpen} aria-controls="stride-side-nav">
            {sidebarOpen ? <PanelLeftClose className="h-5 w-5 rtl:rotate-180" /> : <PanelLeftOpen className="h-5 w-5 rtl:rotate-180" />}
          </Button>
          <Button variant="ghost" size="icon" className="lg:hidden" type="button" onClick={() => setSidebarOpen(false)} aria-label={closeLabel}>
            <Menu className="h-5 w-5" />
          </Button>
        </div>
        <nav className="flex-1 space-y-1 p-2">
          {sideNav.map((n) => {
            const Icon = n.icon;
            const active = isActiveRoute(pathname, n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                  active ? "text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"
                )}
                style={active ? { backgroundColor: "color-mix(in srgb, var(--stride-accent, #6366f1) 22%, transparent)" } : undefined}
                aria-label={navLabel(n)}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="lg:inline">{sidebarOpen ? navLabel(n) : ""}</span>
              </Link>
            );
          })}
        </nav>
        {extraNav.length > 0 && (
          <nav className="space-y-1 border-t border-white/10 p-2" aria-label={availableLabel}>
            {sidebarOpen && <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{availableLabel}</div>}
            {extraNav.map((n) => {
              const Icon = n.icon;
              const active = isActiveRoute(pathname, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                    active ? "text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"
                  )}
                  style={active ? { backgroundColor: "color-mix(in srgb, var(--stride-accent, #6366f1) 22%, transparent)" } : undefined}
                  aria-label={navLabel(n)}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="lg:inline">{sidebarOpen ? navLabel(n) : ""}</span>
                </Link>
              );
            })}
          </nav>
        )}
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
          <Button variant="ghost" size="icon" type="button" onClick={() => setSidebarOpen((v) => !v)} aria-label={menuLabel} aria-expanded={sidebarOpen} aria-controls="stride-side-nav">
            <Menu className="h-5 w-5" />
          </Button>
          <span className="text-sm font-semibold">Stride</span>
        </header>
        <main className="flex-1 overflow-auto p-4 pb-24 lg:pb-6">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-[#0a0a12]/95 px-2 py-2 backdrop-blur lg:hidden">
          {bottomNav.map((n) => {
            const Icon = n.icon;
            const active = isActiveRoute(pathname, n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 rounded-lg py-1 text-[10px]",
                  active ? "" : "text-slate-500"
                )}
                style={active ? { color: "var(--stride-accent, #818cf8)" } : undefined}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-5 w-5" />
                {navLabel(n)}
              </Link>
            );
          })}
          {resolved.showMore && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={moreLabel}
              aria-expanded={sidebarOpen}
              aria-controls="stride-side-nav"
              className="flex flex-1 flex-col items-center gap-1 rounded-lg py-1 text-[10px] text-slate-500"
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
              {moreLabel}
            </button>
          )}
        </nav>
      </div>
    </div>
  );

  return shell;
}

