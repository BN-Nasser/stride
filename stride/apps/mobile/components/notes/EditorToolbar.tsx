import React, { useMemo, useState } from "react";
import { View, Text, Pressable, Modal, TextInput, ScrollView, StyleSheet } from "react-native";
import {
  toolbarRows, layoutToolbarRows, isToolActive, formatFor, listToggleValue, nextIndent, stepFontSize,
  FONT_SIZES, DEFAULT_FONT_SIZE, FONT_FAMILIES, FONT_CSS_MAP, fontPickerOptions, fontLabelFor, TEXT_COLORS, HIGHLIGHT_COLORS, HEADING_LEVELS, ALIGNMENTS, type ToolId,
} from "@stride/shared";
import { colors, fontFamily, radius, space, lazySheet, useTheme } from "@/constants/theme";

/** N2 mobile toolbar for the Quill WebView editor. Pure layout/format logic comes from shared editorToolbar.ts and
 *  toolbarLayout.ts; this file only draws it and turns taps into editor commands. Nothing here is stored or synced:
 *  the toolbar has no settings, and formats live only in the note HTML. */

/** Tools left out until shared logic exists: 'listStyle' (a-b-c / i-ii-iii lists have no Quill format).
 *  'font' uses shared editorFonts.ts: the picker value is the CSS stack from FONT_CSS_MAP, which is what the page whitelists. */
const HIDE: ToolId[] = ["listStyle"];
/** Only families that render without a network font are offered. */
const OFFLINE_FONT_IDS = new Set<string>(FONT_FAMILIES.filter((f) => f.offline).map((f) => f.id));

const LABEL: Record<string, { g: string; en: string; ar: string }> = {
  undo: { g: "↶", en: "Undo", ar: "تراجع" }, redo: { g: "↷", en: "Redo", ar: "إعادة" },
  bold: { g: "B", en: "Bold", ar: "عريض" }, italic: { g: "I", en: "Italic", ar: "مائل" },
  underline: { g: "U", en: "Underline", ar: "تسطير" }, strike: { g: "S", en: "Strikethrough", ar: "يتوسطه خط" },
  font: { g: "F", en: "Font", ar: "الخط" }, heading: { g: "H", en: "Heading", ar: "عنوان" }, size: { g: "Aa", en: "Text size", ar: "حجم الخط" },
  color: { g: "A", en: "Text color", ar: "لون الخط" }, background: { g: "▮", en: "Highlight", ar: "تمييز" },
  bullet: { g: "•", en: "Bullet list", ar: "قائمة نقطية" }, ordered: { g: "1.", en: "Numbered list", ar: "قائمة مرقمة" },
  todo: { g: "☑", en: "To-do list", ar: "قائمة مهام" }, indent: { g: "⇥", en: "Indent", ar: "إزاحة" },
  outdent: { g: "⇤", en: "Outdent", ar: "إلغاء الإزاحة" }, align: { g: "≡", en: "Align", ar: "محاذاة" },
  rtl: { g: "⇄", en: "Right to left", ar: "من اليمين لليسار" }, link: { g: "🔗", en: "Link", ar: "رابط" },
  image: { g: "▣", en: "Image", ar: "صورة" }, clean: { g: "✕", en: "Clear formatting", ar: "مسح التنسيق" },
};
const ALIGN_LABEL: Record<string, { en: string; ar: string }> = {
  left: { en: "Left", ar: "يسار" }, center: { en: "Center", ar: "وسط" }, right: { en: "Right", ar: "يمين" }, justify: { en: "Justify", ar: "ضبط" },
};
const HEAD_AR = ["عادي", "عنوان 1", "عنوان 2", "عنوان 3"];
const ITEM_W = 44;
const GAP = 8;

type Sheet = null | "more" | "font" | "heading" | "size" | "color" | "background" | "align" | "link";
export type EditorCommand = Record<string, unknown> & { op: string };

function Row({ label, on, onPress, ar }: { label: string; on?: boolean; onPress: () => void; ar: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }} style={[styles.row, on && styles.rowOn]}>
      <Text style={[styles.rowTxt, ar && { textAlign: "right" }]}>{label}</Text>
    </Pressable>
  );
}

function Shell({ title, children, onClose, ar }: { title: string; children: React.ReactNode; onClose: () => void; ar: boolean }) {
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.wrap}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={ar ? "إغلاق" : "Close"} />
        <View style={styles.box}>
          <Text style={[styles.title, ar && { textAlign: "right" }]}>{title}</Text>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.sm }}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export default function EditorToolbar({ rtl, ar, fmt, onCommand }: { rtl: boolean; ar: boolean; fmt: Record<string, any>; onCommand: (c: EditorCommand) => void }) {
  useTheme();
  const [width, setWidth] = useState(0);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [url, setUrl] = useState("");
  const t = (en: string, arr: string) => (ar ? arr : en);

  // toolbarRows(rtl) gives the mirrored order for RTL. Fit is computed on the logical (start-first) order so the
  // overflow always drops the LAST tools, then the visible tools are mirrored back for drawing.
  const { visible, more } = useMemo(() => {
    const rows = toolbarRows(rtl, { hide: HIDE });
    const logical = rows.map((r) => (rtl ? [...r].reverse() : r));
    const lay = layoutToolbarRows(logical.slice(0, 1), { availableWidth: Math.max(0, width - 16), itemWidth: ITEM_W, gap: GAP, minVisible: 1 });
    const first = lay[0] || { visible: [], overflow: [] };
    const rest = logical.slice(1).flat();
    return { visible: rtl ? [...first.visible].reverse() : first.visible, more: [...first.overflow, ...rest] as ToolId[] };
  }, [rtl, width]);

  const send = (op: string, extra: Record<string, unknown> = {}) => onCommand({ op, ...extra });
  const sendFormat = (f: { format: string; value: any } | null) => { if (f) send("format", { format: f.format, value: f.value }); };

  const press = (tool: ToolId) => {
    switch (tool) {
      case "undo": case "redo": case "image": case "clean": send(tool); break;
      case "bold": case "italic": case "underline": case "strike": sendFormat(formatFor(tool, !isToolActive(tool, fmt))); break;
      case "bullet": case "ordered": case "todo": send("format", { format: "list", value: listToggleValue(tool, fmt) }); break;
      case "indent": case "outdent": send("format", { format: "indent", value: nextIndent(fmt.indent, tool === "indent" ? 1 : -1) || false }); break;
      case "rtl": send("align", { value: isToolActive("rtl", fmt) ? "left" : "right" }); break;
      case "font": case "heading": case "size": case "color": case "background": case "align": setSheet(tool); return;
      case "link": setUrl(typeof fmt.link === "string" ? fmt.link : ""); setSheet("link"); return;
      default: break;
    }
    setSheet(null);
  };

  const close = () => setSheet(null);
  const curSize = parseInt(String(fmt.size || ""), 10) || DEFAULT_FONT_SIZE;

  const Item = ({ tool }: { tool: ToolId }) => {
    const l = LABEL[tool] || { g: "?", en: tool, ar: tool };
    const on = isToolActive(tool, fmt);
    return (
      <Pressable
        onPress={() => press(tool)} accessibilityRole="button" accessibilityLabel={t(l.en, l.ar)} accessibilityState={{ selected: on }}
        style={[styles.btn, on && styles.btnOn]} hitSlop={4}
      >
        <Text style={[styles.glyph, on && styles.glyphOn, tool === "bold" && { fontWeight: "900" }, tool === "italic" && { fontStyle: "italic" }, tool === "underline" && { textDecorationLine: "underline" }, tool === "strike" && { textDecorationLine: "line-through" }]}>{l.g}</Text>
      </Pressable>
    );
  };

  const swatches = (list: string[], fmtName: "color" | "background") => (
    <View style={styles.swatchWrap}>
      {list.map((c) => (
        <Pressable key={c} onPress={() => { sendFormat(formatFor(fmtName, c)); close(); }} accessibilityRole="button" accessibilityLabel={c}
          style={[styles.swatch, { backgroundColor: c }, fmt[fmtName] === c && styles.swatchOn]} />
      ))}
    </View>
  );

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.bar}>
      <View style={[styles.line, { gap: GAP }]}>
        {visible.map((tool) => <Item key={tool} tool={tool} />)}
        {more.length ? (
          <Pressable onPress={() => setSheet("more")} accessibilityRole="button" accessibilityLabel={t("More tools", "المزيد")} style={styles.btn} hitSlop={4}>
            <Text style={styles.glyph}>⋯</Text>
          </Pressable>
        ) : null}
      </View>

      {sheet === "more" ? (
        <Shell ar={ar} onClose={close} title={t("More tools", "المزيد")}>
          {more.map((tool) => {
            const l = LABEL[tool] || { g: "?", en: tool, ar: tool };
            return <Row ar={ar} key={tool} label={`${l.g}   ${t(l.en, l.ar)}`} on={isToolActive(tool, fmt)} onPress={() => press(tool)} />;
          })}
        </Shell>
      ) : null}
      {sheet === "font" ? (
        <Shell ar={ar} onClose={close} title={t("Font", "الخط")}>
          <Row ar={ar} label={t("Default font", "الخط الافتراضي")} on={!fmt.font} onPress={() => { sendFormat(formatFor("font", false)); close(); }} />
          {fontPickerOptions().filter((o) => OFFLINE_FONT_IDS.has(o.id)).map((o) => (
            <Row ar={ar} key={o.id} label={o.label} on={fontLabelFor(fmt.font) === o.label}
              onPress={() => { sendFormat(formatFor("font", FONT_CSS_MAP[o.id])); close(); }} />
          ))}
        </Shell>
      ) : null}
      {sheet === "heading" ? (
        <Shell ar={ar} onClose={close} title={t("Heading", "عنوان")}>
          {HEADING_LEVELS.map((h) => (
            <Row ar={ar} key={h.level} label={ar ? HEAD_AR[h.level] : h.label} on={(Number(fmt.header) || 0) === h.level}
              onPress={() => { sendFormat(formatFor("heading", h.level)); close(); }} />
          ))}
        </Shell>
      ) : null}
      {sheet === "size" ? (
        <Shell ar={ar} onClose={close} title={t("Text size", "حجم الخط")}>
          <Row ar={ar} label={t("Smaller", "أصغر")} onPress={() => { sendFormat(formatFor("size", stepFontSize(curSize, -1))); close(); }} />
          <Row ar={ar} label={t("Larger", "أكبر")} onPress={() => { sendFormat(formatFor("size", stepFontSize(curSize, 1))); close(); }} />
          {FONT_SIZES.map((s) => (
            <Row ar={ar} key={s} label={`${s}`} on={s === curSize} onPress={() => { sendFormat(formatFor("size", s)); close(); }} />
          ))}
        </Shell>
      ) : null}
      {sheet === "color" ? (
        <Shell ar={ar} onClose={close} title={t("Text color", "لون الخط")}>
          {swatches(TEXT_COLORS, "color")}
          <Row ar={ar} label={t("Default color", "اللون الافتراضي")} onPress={() => { sendFormat(formatFor("color", false)); close(); }} />
        </Shell>
      ) : null}
      {sheet === "background" ? (
        <Shell ar={ar} onClose={close} title={t("Highlight", "تمييز")}>
          {swatches(HIGHLIGHT_COLORS, "background")}
          <Row ar={ar} label={t("No highlight", "بدون تمييز")} onPress={() => { sendFormat(formatFor("background", false)); close(); }} />
        </Shell>
      ) : null}
      {sheet === "align" ? (
        <Shell ar={ar} onClose={close} title={t("Align (whole note)", "محاذاة (الملاحظة كاملة)")}>
          {ALIGNMENTS.map((a) => (
            <Row ar={ar} key={a} label={t(ALIGN_LABEL[a].en, ALIGN_LABEL[a].ar)} onPress={() => { send("align", { value: a }); close(); }} />
          ))}
        </Shell>
      ) : null}
      {sheet === "link" ? (
        <Shell ar={ar} onClose={close} title={t("Link", "رابط")}>
          <TextInput value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://"
            placeholderTextColor={colors.muted} style={[styles.input, ar && { textAlign: "right" }]} accessibilityLabel={t("Link address", "عنوان الرابط")} />
          <Row ar={ar} label={url.trim() ? t("Apply link", "تطبيق الرابط") : t("Remove link", "إزالة الرابط")}
            onPress={() => { send("format", { format: "link", value: url.trim() || false }); close(); }} />
        </Shell>
      ) : null}
    </View>
  );
}

const styles = lazySheet(() => ({
  bar: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, paddingHorizontal: 8, paddingVertical: 6 },
  line: { flexDirection: "row" as const, alignItems: "center" as const },
  btn: { width: ITEM_W, height: 40, borderRadius: radius.md, alignItems: "center" as const, justifyContent: "center" as const },
  btnOn: { backgroundColor: colors.primary },
  glyph: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 17 },
  glyphOn: { color: "#ffffff" },
  wrap: { flex: 1, justifyContent: "flex-end" as const },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.5)" },
  box: { backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: "75%" as const, paddingBottom: space.lg },
  title: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 16, padding: space.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  row: { paddingVertical: 12, paddingHorizontal: space.md, borderRadius: radius.md },
  rowOn: { backgroundColor: "rgba(99,102,241,0.18)" },
  rowTxt: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 15 },
  swatchWrap: { flexDirection: "row" as const, flexWrap: "wrap" as const, gap: 12, padding: space.md },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.border },
  swatchOn: { borderWidth: 3, borderColor: colors.primary },
  input: { color: colors.text, fontFamily: fontFamily.regular, fontSize: 15, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: space.md, margin: space.sm },
}));
