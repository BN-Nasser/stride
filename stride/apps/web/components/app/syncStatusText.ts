import { useStrideStore } from "@stride/shared";

/** Web-only labels for the sync indicator. Kept local because lib/i18n.ts is owned by another workstream. */
const EN = {
  localPreview: "Local preview",
  synced: "Synced",
  paused: "Sync paused: choose",
  failed: "Sync failed",
  offlineDirty: "Offline, unsaved changes",
  offline: "Offline",
  syncing: "Syncing",
  unsaved: "Unsaved changes",
  syncNow: "Sync now",
  showDetails: "Show details",
  hideDetails: "Hide details",
};

const AR: Record<keyof typeof EN, string> = {
  localPreview: "معاينة محلية",
  synced: "تمت المزامنة",
  paused: "المزامنة متوقفة: اختر",
  failed: "فشلت المزامنة",
  offlineDirty: "غير متصل، تغييرات غير محفوظة",
  offline: "غير متصل",
  syncing: "جارٍ المزامنة",
  unsaved: "تغييرات غير محفوظة",
  syncNow: "زامن الآن",
  showDetails: "عرض التفاصيل",
  hideDetails: "إخفاء التفاصيل",
};

export type SyncStatusTextKey = keyof typeof EN;

export function useSyncStatusText(): (key: SyncStatusTextKey) => string {
  const lang = useStrideStore((s) => s.settings.lang);
  const dict = lang === "ar" ? AR : EN;
  return (key) => dict[key];
}
