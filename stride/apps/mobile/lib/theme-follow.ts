import { useStrideStore } from "@stride/shared";
import { THEMES } from "@/constants/themes";
import { activeThemeId, setStoredThemeId } from "@/constants/theme";

/**
 * Keeps the stored mobile palette equal to the shared settings.theme (the same field desktop uses).
 * Cloud data is applied through the normal sync path (conflicts are resolved there, never silently), so whatever
 * ends up in settings.theme is the user's accepted choice. A local pick writes settings.theme too, so an unsynced
 * local choice is never replaced by this listener. StyleSheets capture colors at import, so the palette itself
 * appears on the next app start.
 */
export function followSharedTheme(): () => void {
  const apply = (id: unknown) => {
    if (typeof id !== "string" || !THEMES.some((t) => t.id === id)) return; // unknown ids are left alone
    setStoredThemeId(id);
  };
  apply((useStrideStore.getState() as any).settings?.theme);
  return useStrideStore.subscribe((st: any, prev: any) => {
    if (st.settings?.theme !== prev.settings?.theme) apply(st.settings?.theme);
  });
}
export function themePendingReload(sharedId: unknown): boolean {
  return typeof sharedId === "string" && THEMES.some((t) => t.id === sharedId) && sharedId !== activeThemeId;
}
