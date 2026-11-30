import { useState } from "react";
import { View, Text, Pressable, Switch, StyleSheet } from "react-native";
import { MMKV } from "react-native-mmkv";
import {
  useStrideStore,
  SYNC_RULES_KEY,
  MAX_FILE_BYTE_OPTIONS,
  parseSyncRules,
  serializeSyncRules,
  toggleFolder,
  toggleCourse,
  setSyncAll,
  setMaxFileBytes,
  ROOT_NOTES_FOLDER_ID,
  type SyncRules,
} from "@stride/shared";
import { useAccent } from "@/lib/prefs";
import { colors, fontFamily, radius, useTheme } from "@/constants/theme";

// Same MMKV file the sync hook reads through its storage adapter (id "stride-sync-state"; MMKV reuses one backing store per id).
// Rules are per device and are never uploaded. Excluding never deletes anything.
const syncKv = new MMKV({ id: "stride-sync-state" });
const HIDDEN = new Set([ROOT_NOTES_FOLDER_ID, "my_life"]);

function readRules(): SyncRules {
  try { return parseSyncRules(syncKv.getString(SYNC_RULES_KEY) ?? null); } catch { return parseSyncRules(null); }
}

export function SyncScopeSection({ ar }: { ar: boolean }) { useTheme();
  const L = (en: string, a: string) => (ar ? a : en);
  const accent = useAccent();
  const taskFolders = useStrideStore((s) => s.folders);
  const notes = useStrideStore((s) => s.notes) as any;
  const courseDefs = useStrideStore((s) => s.courseDefs);
  const [rules, setRules] = useState<SyncRules>(readRules);
  const [open, setOpen] = useState(false);
  const save = (next: SyncRules) => { setRules(next); try { syncKv.set(SYNC_RULES_KEY, serializeSyncRules(next)); } catch { /* keep in memory */ } };
  const keepAll = (next: SyncRules, stillOn: boolean): SyncRules => (rules.all && stillOn ? { ...next, all: true } : next);

  const nf: any[] = notes && !Array.isArray(notes) && Array.isArray(notes.folders) ? notes.folders : [];
  const seen = new Set<string>();
  const folders: any[] = [];
  for (const f of [...(taskFolders || []), ...nf]) {
    if (!f || !f.id || HIDDEN.has(f.id) || seen.has(f.id)) continue;
    seen.add(f.id); folders.push(f);
  }
  const hasSaved = rules.excludedFolderIds.length > 0 || rules.excludedCourseIds.length > 0 || rules.maxFileBytes != null;
  const hasExclusion = !rules.all && hasSaved;
  const row = { flexDirection: ar ? "row-reverse" : "row", alignItems: "center", gap: 8, paddingVertical: 6 } as const;
  const txt = { color: colors.text, fontFamily: fontFamily.regular, fontSize: 14, textAlign: ar ? "right" : "left" } as const;
  const muted = { color: colors.muted, fontFamily: fontFamily.regular, fontSize: 12, textAlign: ar ? "right" : "left", marginTop: 6 } as const;
  const Check = ({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={row}>
      <View style={{ width: 20, height: 20, borderRadius: 5, borderWidth: 1, borderColor: on ? accent : colors.border, backgroundColor: on ? accent : "transparent" }} />
      <Text style={txt}>{label}</Text>
    </Pressable>
  );
  const limitChoices: (number | null)[] = [null, ...MAX_FILE_BYTE_OPTIONS];
  return (
    <View style={{ marginBottom: 12 }}>
      <View style={[styles.switchRow, ar && { flexDirection: "row-reverse" }]}>
        <Text style={txt}>{L("Sync all", "مزامنة الكل")}</Text>
        <Switch value={rules.all} onValueChange={(v) => save(setSyncAll(rules, v))} trackColor={{ false: colors.border, true: accent }} thumbColor={colors.text} />
      </View>
      <Pressable onPress={() => setOpen((v) => !v)} style={styles.btn}>
        <Text style={[txt, { color: accent, textAlign: "center" }]}>{L("Choose what to sync", "اختر ما تريد مزامنته")}</Text>
      </Pressable>
      {hasExclusion ? <Text style={muted}>{L("Excluded items stay on this device and stay in the cloud; nothing is deleted", "العناصر المستبعدة تبقى على هذا الجهاز وتبقى في السحابة؛ لا يُحذف شيء")}</Text> : null}
      {open ? (
        <View style={{ opacity: rules.all && hasSaved ? 0.6 : 1, marginTop: 6 }}>
          {rules.all && hasSaved ? <Text style={muted}>{L("Your choices are saved, but everything syncs while Sync all is on", "اختياراتك محفوظة، لكن كل شيء يُزامَن ما دام خيار «مزامنة الكل» مفعّلًا")}</Text> : null}
          <Text style={[muted, { fontFamily: fontFamily.semibold }]}>{L("Folders", "المجلدات")}</Text>
          {folders.length === 0 ? <Text style={muted}>{L("No folders", "لا توجد مجلدات")}</Text> : null}
          {folders.map((f) => (
            <Check key={f.id} on={!rules.excludedFolderIds.includes(f.id)} label={(ar && f.nameAr) || f.name || f.id}
              onPress={() => save(keepAll(toggleFolder(rules, f.id), rules.excludedFolderIds.includes(f.id)))} />
          ))}
          <Text style={[muted, { fontFamily: fontFamily.semibold }]}>{L("Courses", "المقررات")}</Text>
          {(courseDefs || []).length === 0 ? <Text style={muted}>{L("No courses", "لا توجد مقررات")}</Text> : null}
          {(courseDefs || []).map((c) => (
            <Check key={c.id} on={!rules.excludedCourseIds.includes(c.id)} label={c.name || c.title || c.id}
              onPress={() => save(keepAll(toggleCourse(rules, c.id), rules.excludedCourseIds.includes(c.id)))} />
          ))}
          <Text style={[muted, { fontFamily: fontFamily.semibold }]}>{L("Files limit", "حد حجم الملفات")}</Text>
          <View style={{ flexDirection: ar ? "row-reverse" : "row", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
            {limitChoices.map((b) => {
              const active = rules.maxFileBytes === b;
              return (
                <Pressable key={String(b)} onPress={() => save(keepAll(setMaxFileBytes(rules, b), b === null))}
                  style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 9, borderWidth: 1, borderColor: active ? accent : colors.border, backgroundColor: active ? accent + "22" : "transparent" }}>
                  <Text style={[txt, { fontSize: 13 }]}>{b === null ? L("No limit", "بدون حد") : `${Math.round(b / 1048576)} MB`}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      <Text style={muted}>{L("Local copies are always kept", "النسخ المحلية تبقى دائمًا")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  btn: { backgroundColor: colors.card, paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, borderColor: "rgba(99,102,241,0.25)" },
});
