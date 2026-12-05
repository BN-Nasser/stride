"use client";

import { useTheme } from "next-themes";
import { STRIDE_DEVELOPER, useStrideStore, clearSyncBaselines, ACCENT_PRESETS, type StrideSettings } from "@stride/shared";
import { Button } from "@/components/ui/button";
import { Mail, ExternalLink, Check } from "lucide-react";
import { useT, useLang, type Lang } from "@/lib/i18n";
import SyncedListsStatus from "@/components/app/SyncedListsStatus";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const t = useT();
  const lang = useLang();
  const accentId = useStrideStore((st) => st.settings.accent);
  const smartQuickAddOn = useStrideStore((st) => st.settings.smartQuickAdd === true);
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
    if (!window.confirm(t("confirm1"))) return;
    if (!window.confirm(t("confirm2"))) return;
    localStorage.removeItem("stride-web-hydrated");
    clearSyncBaselines();
    useStrideStore.getState().resetToDefaults();
    window.location.reload();
  };

  return (
    <div className="me-auto max-w-2xl space-y-8 pe-3">
      <h1 className="ps-2 text-2xl font-bold text-white">{t("settings")}</h1>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-semibold text-white">{t("language")}</h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t("language")}>
          {([["en", "English"], ["ar", "العربية"]] as [Lang, string][]).map(([id, name]) => (
            <Button key={id} size="sm" type="button" variant={lang === id ? "accent" : "outline"} aria-pressed={lang === id} onClick={() => patchSettings({ lang: id })}>
              {name}
            </Button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">{t("languageHint")}</p>
      </section>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-semibold text-white">{t("theme")}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["light", "dark", "system"] as const).map((m) => (
            <Button key={m} size="sm" variant={theme === m ? "accent" : "outline"} type="button" onClick={() => setTheme(m)}>
              {t(m)}
            </Button>
          ))}
        </div>
      </section>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-semibold text-white">{t("accent")}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {ACCENT_PRESETS.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${accentId === a.id ? "border-white" : "border-white/20"}`}
              style={{ background: a.color }}
              onClick={() => patchSettings({ accent: a.id })}
              aria-label={a.name}
              aria-pressed={accentId === a.id}
            >
              {accentId === a.id && <Check className="h-4 w-4 text-white" />}
            </button>
          ))}
        </div>
      </section>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-semibold text-white">{t("notifications")}</h2>
        <p className="mt-2 text-sm text-slate-500">{t("notificationsHint")}</p>
        <Button
          className="mt-3"
          type="button"
          variant="outline"
          onClick={() => void Notification.requestPermission()}
        >
          {t("enableNotifications")}
        </Button>
      </section>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-semibold text-white">{t("tasks")}</h2>
        <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
          <span>
            <span className="block text-sm text-white">{t("smartQuickAdd")}</span>
            <span className="mt-0.5 block text-xs text-slate-500">{t("smartQuickAddHint")}</span>
          </span>
          <input
            type="checkbox"
            className="h-4 w-4 shrink-0 accent-[var(--stride-accent)]"
            checked={smartQuickAddOn}
            onChange={(e) => patchSettings({ smartQuickAdd: e.target.checked })}
          />
        </label>
      </section>
      <SyncedListsStatus />
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-semibold text-white">{t("export")}</h2>
        <Button className="mt-3" type="button" variant="accent" onClick={exportJson}>
          {t("exportBtn")}
        </Button>
      </section>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-semibold text-white">{t("developer")}</h2>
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
            {t("repository")}
          </a>
          <a href={STRIDE_DEVELOPER.github} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:underline">
            <ExternalLink className="h-4 w-4" />
            {t("githubProfile")}
          </a>
          <a href={STRIDE_DEVELOPER.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:underline">
            <ExternalLink className="h-4 w-4" />
            {t("linkedin")}
          </a>
        </div>
      </section>
      <section className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
        <h2 className="font-semibold text-red-300">{t("danger")}</h2>
        <Button className="mt-3" variant="destructive" type="button" onClick={clearAll}>
          {t("deleteAll")}
        </Button>
      </section>
    </div>
  );
}

