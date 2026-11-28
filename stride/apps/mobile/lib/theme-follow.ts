import { useStrideStore } from "@stride/shared";
import { THEMES } from "@/constants/themes";
import { applyThemeId } from "@/constants/theme";

/**
 * Keeps the stored mobile palette equal to the shared settings.theme (the same field desktop uses).
 * Cloud data is applied through the normal sync path (conflicts are resolved there, never silently), so whatever
 * ends up in settings.theme is the user's accepted choice. A local pick writes settings.theme too, so an unsynced
 * local choice is never replaced by this listener. The palette switches immediately.
 */
export function followSharedTheme(): () => void {
  const apply = (id: unknown) => {
    if (typeof id !== "string" || !THEMES.some((t) => t.id === id)) return; // unknown ids are left alone
    applyThemeId(id);
  };
  apply((useStrideStore.getState() as any).settings?.theme);
  return useStrideStore.subscribe((st: any, prev: any) => {
    if (st.settings?.theme !== prev.settings?.theme) apply(st.settings?.theme);
  });
}
