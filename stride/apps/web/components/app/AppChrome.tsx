"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import { exitDemo, isDemoMode } from "@/lib/demo";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SyncStatus } from "@/components/app/SyncStatus";
import { useApplyPrefs, useT, type Key } from "@/lib/i18n";

const NAV: { href: string; key: Key; icon: typeof LayoutDashboard }[] = [
  { href: "/app", key: "dashboard", icon: LayoutDashboard },
  { href: "/app/tasks", key: "tasks", icon: CheckSquare },
  { href: "/app/habits", key: "habits", icon: Flame },
  { href: "/app/notes", key: "notes", icon: FileText },
  { href: "/app/stats", key: "stats", icon: BarChart2 },
  { href: "/app/graph", key: "graph", icon: Share2 },
  { href: "/app/settings", key: "settings", icon: Settings },
];

export function AppChrome({ children }: { children: React.ReactNode }) {
  useApplyPrefs();
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  // Demo mode (no account, local-only): read the flag synchronously on first render so the
  // sign-in redirect below never flashes for a demo visitor.
  const [isDemo, setIsDemo] = useState<boolean>(() => isDemoMode());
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
    // Demo visitors have no account on purpose — they stay in the app, local-only.
    if (!user && !isDemo) router.replace("/login");
  }, [ready, user, isDemo, router]);

  if (!ready) {
    return (
      <div className="stride-app flex min-h-screen items-center justify-center bg-[#08080f] text-slate-400">
        {t("loading")}
      </div>
    );
  }

  if (auth && !user && !isDemo) {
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
          "fixed inset-y-0 start-0 z-40 flex w-60 flex-col border-e border-white/10 bg-[#0f0f1a] transition-transform lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full rtl:translate-x-full lg:w-16 lg:translate-x-0"
        )}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-3 py-3">
          <Link href="/app" dir="ltr" className="truncate bg-clip-text font-black text-transparent" style={{ backgroundImage: "linear-gradient(90deg, var(--stride-accent, #6366f1), #8b5cf6)" }}>
            STRIDE
          </Link>
          <Button variant="ghost" size="icon" className="lg:hidden" type="button" onClick={() => setSidebarOpen(false)}>
            <Menu className="h-5 w-5" />
          </Button>
        </div>
        <nav className="flex-1 space-y-1 p-2">
          {NAV.map((n) => {
            const Icon = n.icon;
            const active = pathname === n.href;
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
          {isDemo && !user && (
            <div className="mt-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-3">
              <div className="text-xs font-semibold text-indigo-200">Demo mode</div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                Sample data, stored in this browser only. Sign in to sync your own data.
              </p>
              <Button
                variant="outline"
                className="mt-2 w-full justify-center gap-2 text-xs"
                type="button"
                onClick={() => {
                  exitDemo();
                  setIsDemo(false);
                  router.replace("/login");
                }}
              >
                Exit demo — sign in
              </Button>
            </div>
          )}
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
        <main className="flex-1 overflow-auto p-4 pb-24 lg:pb-6 lg:ps-0">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-[#0a0a12]/95 px-2 py-2 backdrop-blur lg:hidden">
          {NAV.slice(0, 5).map((n) => {
            const Icon = n.icon;
            const active = pathname === n.href;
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

