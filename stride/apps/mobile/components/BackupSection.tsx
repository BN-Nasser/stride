import React, { useState } from "react";
import { Alert, Modal, Platform, Pressable, ScrollView, Share, Text, TextInput, View } from "react-native";
import { applyBackup, buildBackupText, lastPreimportText, parseBackupText, restoreLastPreimport, savePreimportCopy, type ParsedBackup } from "@/lib/backup";
import { colors, fontFamily, radius } from "@/constants/theme";

async function shareText(text: string, name: string) {
  if (Platform.OS === "web") {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return;
  }
  await Share.share({ message: text, title: name });
}

export function BackupSection({ ar }: { ar: boolean }) {
  const L = (en: string, a: string) => (ar ? a : en);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<ParsedBackup | null>(null);
  const [msg, setMsg] = useState("");

  const stamp = () => new Date().toISOString().slice(0, 10);
  const doExport = async () => {
    try {
      await shareText(buildBackupText(), `stride-backup-${stamp()}.json`);
    } catch {
      Alert.alert(L("Export", "التصدير"), L("Could not open the share sheet. Nothing was changed.", "تعذر فتح نافذة المشاركة. لم يتغير شيء."));
    }
  };
  const exportPre = async () => {
    const t = lastPreimportText();
    if (!t) return setMsg(L("No pre-import copy on this device yet.", "لا توجد نسخة قبل الاستيراد على هذا الجهاز بعد."));
    try {
      await shareText(t, `stride-before-import-${stamp()}.json`);
    } catch {
      setMsg(L("Could not open the share sheet.", "تعذر فتح نافذة المشاركة."));
    }
  };
  const check = () => {
    const p = parseBackupText(text.trim());
    setParsed(p);
    setMsg(p.ok ? "" : p.error);
  };
  const confirmImport = async () => {
    if (!parsed || !parsed.ok) return;
    const saved = savePreimportCopy();
    if (!saved.ok) return setMsg(saved.error);
    try {
      await shareText(saved.text, `stride-before-import-${stamp()}.json`);
    } catch {
      return setMsg(L("Could not open the share sheet. Nothing was changed.", "تعذر تسليم النسخة السابقة لنافذة المشاركة. لم يتغير شيء."));
    }
    applyBackup(parsed);
    setOpen(false);
    setText("");
    setParsed(null);
    setMsg(L("Imported. The previous data is kept inside the app (last 3 copies). Use Export pre-import copy to save it as a file. Sync is not automatic: use Sync now when you are ready.", "تم الاستيراد. البيانات السابقة محفوظة داخل التطبيق (آخر 3 نسخ). استخدم تصدير نسخة ما قبل الاستيراد لحفظها كملف. المزامنة ليست تلقائية: استخدم مزامنة الآن عندما تكون جاهزًا."));
  };
  const restore = () => {
    if (Platform.OS === "web") {
      if (window.confirm(L("Replace the current data with the copy saved before the last import?", "استبدال البيانات الحالية بالنسخة المحفوظة قبل آخر استيراد؟"))) {
        const r = restoreLastPreimport();
        setMsg(r.ok ? L("Restored the data saved before the last import.", "تمت استعادة البيانات المحفوظة قبل آخر استيراد.") : r.error || "");
      }
      return;
    }
    Alert.alert(L("Restore previous data?", "استعادة البيانات السابقة؟"), L("Replaces the current data with the copy saved before the last import.", "يستبدل البيانات الحالية بالنسخة المحفوظة قبل آخر استيراد."), [
      { text: L("Cancel", "إلغاء"), style: "cancel" },
      { text: L("Restore", "استعادة"), style: "destructive", onPress: () => { const r = restoreLastPreimport(); setMsg(r.ok ? L("Restored the data saved before the last import.", "تمت استعادة البيانات المحفوظة قبل آخر استيراد.") : r.error || ""); } },
    ]);
  };

  const btn = { paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, borderColor: "rgba(148,163,184,0.4)" } as const;
  const tx = { color: colors.text ?? "#e2e8f0", fontFamily: fontFamily.regular, fontSize: 13 } as const;
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Pressable style={btn} onPress={doExport}><Text style={tx}>{L("Export backup", "تصدير نسخة احتياطية")}</Text></Pressable>
        <Pressable style={btn} onPress={() => { setOpen(true); setParsed(null); setMsg(""); }}><Text style={tx}>{L("Import backup", "استيراد نسخة احتياطية")}</Text></Pressable>
        <Pressable style={btn} onPress={exportPre}><Text style={tx}>{L("Export pre-import copy", "تصدير نسخة ما قبل الاستيراد")}</Text></Pressable>
        <Pressable style={btn} onPress={restore}><Text style={tx}>{L("Restore previous data", "استعادة البيانات السابقة")}</Text></Pressable>
      </View>
      <Text style={[tx, { marginTop: 8, opacity: 0.6, fontSize: 12 }]}>{L("Exports include desktop-only data kept from your last import. That copy can be older than the cloud and is not synced from mobile.", "تتضمن النسخة المصدّرة بيانات سطح المكتب المحفوظة من آخر استيراد. قد تكون أقدم من السحابة ولا تُزامن من الموبايل.")}</Text>
      {msg ? <Text style={[tx, { marginTop: 8, opacity: 0.85 }]}>{msg}</Text> : null}
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <ScrollView style={{ flex: 1, backgroundColor: "#0b1220" }} contentContainerStyle={{ padding: 20, gap: 12 }}>
          <Text style={[tx, { fontSize: 18 }]}>{L("Import backup", "استيراد نسخة احتياطية")}</Text>
          <Text style={tx}>{L("Paste the backup text exported from Stride (desktop or mobile). Nothing changes until you confirm. A copy of this device is kept inside the app and the share sheet opens; the share sheet does not prove a file was saved.", "الصق نص النسخة الاحتياطية المصدّرة من Stride. لن يتغير شيء حتى تؤكد. تُحفظ نسخة من هذا الجهاز وتُعرض للمشاركة أولًا.")}</Text>
          <TextInput value={text} onChangeText={(v) => { setText(v); setParsed(null); }} multiline placeholder="{ ... }" placeholderTextColor="#64748b" style={{ minHeight: 160, color: "#e2e8f0", borderWidth: 1, borderColor: "rgba(148,163,184,0.4)", borderRadius: 10, padding: 10, textAlignVertical: "top" }} />
          {!parsed || !parsed.ok ? (
            <Pressable style={btn} onPress={check}><Text style={tx}>{L("Check file", "فحص الملف")}</Text></Pressable>
          ) : (
            <View style={{ gap: 8 }}>
              <Text style={tx}>{L("These categories will be replaced:", "ستُستبدل هذه الفئات:")} {parsed.categories.map((c) => `${c.key} (${c.count})`).join(", ")}</Text>
              {parsed.skippedExtras.length ? <Text style={tx}>{L("Not shown on mobile (kept unchanged inside the app and written back when you export from here; not synced from mobile): ", "غير معروضة على الموبايل (تُحفظ كما هي داخل التطبيق وتُكتب عند التصدير من هنا، ولا تُزامن من الموبايل): ")}{parsed.skippedExtras.join(", ")}</Text> : null}
              <Pressable style={[btn, { backgroundColor: colors.primary }]} onPress={confirmImport}><Text style={tx}>{L("Save a copy, then replace", "احفظ نسخة ثم استبدل")}</Text></Pressable>
            </View>
          )}
          {msg ? <Text style={[tx, { color: "#f87171" }]}>{msg}</Text> : null}
          <Pressable style={btn} onPress={() => setOpen(false)}><Text style={tx}>{L("Close", "إغلاق")}</Text></Pressable>
        </ScrollView>
      </Modal>
    </View>
  );
}
