"use client";

import { useTheme } from "next-themes";
import { STRIDE_DEVELOPER, useStrideStore, ACCENT_PRESETS, type StrideSettings } from "@stride/shared";
import { Button } from "@/components/ui/button";
import { Mail, ExternalLink } from "lucide-react";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const patchSettings = (patch: Partial<StrideSettings>) =>
    useStrideStore.setState((s) => ({ settings: { ...s.settings, ...patch } }));

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(useStrideStore.getState().exportPayload(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "stride-export.json";
    a.click();
  };

  const clearAll = () => {
    if (!window.confirm("Delete ALL local Stride data in this browser?")) return;
    if (!window.confirm("This cannot be undone. Continue?")) return;
    localStorage.removeItem("stride-web-hydrated");
    useStrideStore.getState().resetToDefaults();
    window.location.reload();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold text-white">Settings</h1>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-semibold text-white">Theme</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["light", "dark", "system"] as const).map((t) => (
            <Button key={t} size="sm" variant={theme === t ? "default" : "outline"} type="button" onClick={() => setTheme(t)}>
              {t}
            </Button>
          ))}
        </div>
      </section>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-semibold text-white">Accent (preview)</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {ACCENT_PRESETS.map((a) => (
            <button
              key={a.id}
              type="button"
              className="h-10 w-10 rounded-full border-2 border-white/20"
              style={{ background: a.color }}
              onClick={() => patchSettings({ accent: a.id })}
              aria-label={a.name}
            />
          ))}
        </div>
      </section>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-semibold text-white">Notifications</h2>
        <p className="mt-2 text-sm text-slate-500">Browser notifications for reminders (request permission).</p>
        <Button
          className="mt-3"
          type="button"
          variant="outline"
          onClick={() => void Notification.requestPermission()}
        >
          Enable notifications
        </Button>
      </section>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-semibold text-white">Export</h2>
        <Button className="mt-3" type="button" onClick={exportJson}>
          Download all data as JSON
        </Button>
      </section>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-semibold text-white">Developer</h2>
        <p className="mt-2 text-sm text-slate-400">{STRIDE_DEVELOPER.name}</p>
        <p className="text-xs text-slate-500">
          {STRIDE_DEVELOPER.title} · {STRIDE_DEVELOPER.region}
        </p>
        <div className="mt-4 flex flex-col gap-2 text-sm text-indigo-300">
          <a href={`mailto:${STRIDE_DEVELOPER.email}`} className="flex items-center gap-2 hover:underline">
            <Mail className="h-4 w-4" />
            {STRIDE_DEVELOPER.email}
          </a>
          <a href={STRIDE_DEVELOPER.githubRepo} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:underline">
            <ExternalLink className="h-4 w-4" />
            Repository
          </a>
          <a href={STRIDE_DEVELOPER.github} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:underline">
            <ExternalLink className="h-4 w-4" />
            GitHub profile
          </a>
          <a href={STRIDE_DEVELOPER.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:underline">
            <ExternalLink className="h-4 w-4" />
            LinkedIn
          </a>
        </div>
      </section>
      <section className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
        <h2 className="font-semibold text-red-300">Danger zone</h2>
        <Button className="mt-3" variant="destructive" type="button" onClick={clearAll}>
          Delete all my data
        </Button>
      </section>
    </div>
  );
}
