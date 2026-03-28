import React, { useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
  TouchableOpacity, Switch, Modal, Alert, Linking
} from "react-native";
import { useApp } from "../../context/StateContext";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { exportData } from "../../utils/globalFeatures";
import * as Haptics from "expo-haptics";

const WEEK_START_OPTIONS = [
  { id: "saturday", name: "Saturday", nameAr: "السبت" },
  { id: "sunday", name: "Sunday", nameAr: "الأحد" },
  { id: "monday", name: "Monday", nameAr: "الإثنين" }
];

const TIME_FORMAT_OPTIONS = [
  { id: "12h", name: "12-hour", nameAr: "12 ساعة" },
  { id: "24h", name: "24-hour", nameAr: "24 ساعة" }
];

export default function SettingsScreen() {
  const { settings, setSettings, bg, accent, t, THEMES, ACCENTS } = useApp();
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showAccentModal, setShowAccentModal] = useState(false);
  const [showWeekStartModal, setShowWeekStartModal] = useState(false);
  const [showTimeFormatModal, setShowTimeFormatModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);

  const isAr = settings?.lang === "ar";

  const toggleLang = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSettings((p: any) => ({ ...p, lang: p.lang === "ar" ? "en" : "ar" }));
  };

  const toggleNotifications = (v: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSettings((p: any) => ({ ...p, notifications: v }));
  };

  const toggleHaptics = (v: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSettings((p: any) => ({ ...p, haptics: v }));
  };

  const toggleCompactMode = (v: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSettings((p: any) => ({ ...p, compactMode: v }));
  };

  const setWeekStart = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSettings((p: any) => ({ ...p, weekStart: id }));
    setShowWeekStartModal(false);
  };

  const setTimeFormat = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSettings((p: any) => ({ ...p, timeFormat: id }));
    setShowTimeFormatModal(false);
  };

  const setTheme = (k: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSettings((p: any) => ({ ...p, theme: k }));
    setShowThemeModal(false);
  };

  const setAccent = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSettings((p: any) => ({ ...p, accent: id }));
    setShowAccentModal(false);
  };

  const handleClearData = () => {
    Alert.alert(
      isAr ? "مسح جميع البيانات" : "Clear All Data",
      isAr ? "هل أنت متأكد؟ لا يمكن التراجع عن هذا الإجراء." : "Are you sure? This cannot be undone.",
      [
        { text: isAr ? "إلغاء" : "Cancel", style: "cancel" },
        {
          text: isAr ? "مسح" : "Clear",
          style: "destructive",
          onPress: () => {
            setSettings({ lang: settings.lang, theme: settings.theme, accent: settings.accent });
            Alert.alert(isAr ? "تم مسح البيانات" : "Data Cleared");
          }
        }
      ]
    );
  };

  const SectionHeader = ({ title }: { title: string }) => (
    <Text style={[styles.sectionHeader, { color: bg.muted }]}>{title}</Text>
  );

  const Row = ({ children, onPress, icon, label, showArrow = false, value }: any) => (
    <TouchableOpacity onPress={onPress} style={[styles.row, { opacity: onPress ? 1 : 0.8 }]} disabled={!onPress}>
      <View style={styles.rowLeft}>
        {icon && <View style={[styles.iconContainer, { backgroundColor: `${accent}22` }]}>{icon}</View>}
        <Text style={[styles.rowLabel, { color: bg.text }]}>{label}</Text>
      </View>
      <View style={styles.rowRight}>
        {value && <Text style={[styles.rowValue, { color: bg.muted }]}>{value}</Text>}
        {children}
        {showArrow && <Ionicons name="chevron-forward" size={18} color={bg.muted} style={isAr ? { transform: [{ rotate: '180deg' }] } : {}} />}
      </View>
    </TouchableOpacity>
  );

  const Divider = () => <View style={{ height: 1, backgroundColor: bg.border, marginLeft: 56 }} />;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bg.bg }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: bg.text }]}>{isAr ? "الإعدادات" : "Settings"}</Text>
          <Text style={[styles.subtitle, { color: bg.muted }]}>{isAr ? "تخصيص تجربتك" : "Customize your experience"}</Text>
        </View>

        {/* Appearance Section */}
        <SectionHeader title={isAr ? "المظهر" : "APPEARANCE"} />
        <View style={[styles.section, { backgroundColor: bg.card, borderColor: bg.border }]}>
          <Row
            label={isAr ? "السمة" : "Theme"}
            icon={<MaterialCommunityIcons name="theme-light-dark" size={18} color={accent} />}
            showArrow
            value={THEMES[settings.theme]?.name || "Dark"}
            onPress={() => setShowThemeModal(true)}
          />
          <Divider />
          <Row
            label={isAr ? "لون التمييز" : "Accent Color"}
            icon={<Ionicons name="color-palette" size={18} color={accent} />}
            showArrow
            onPress={() => setShowAccentModal(true)}
          >
            <View style={[styles.accentPreview, { backgroundColor: ACCENTS.find((a: any) => a.id === settings.accent)?.color || accent }]} />
          </Row>
        </View>

        {/* General Section */}
        <SectionHeader title={isAr ? "عام" : "GENERAL"} />
        <View style={[styles.section, { backgroundColor: bg.card, borderColor: bg.border }]}>
          <Row
            label={isAr ? "اللغة" : "Language"}
            icon={<Ionicons name="language" size={18} color={accent} />}
            showArrow
            value={settings.lang === "ar" ? "العربية" : "English"}
            onPress={toggleLang}
          />
          <Divider />
          <Row
            label={isAr ? "بداية الأسبوع" : "Week Starts On"}
            icon={<Ionicons name="calendar" size={18} color={accent} />}
            showArrow
            value={WEEK_START_OPTIONS.find(o => o.id === settings.weekStart)?.[isAr ? "nameAr" : "name"] || "Sunday"}
            onPress={() => setShowWeekStartModal(true)}
          />
          <Divider />
          <Row
            label={isAr ? "تنسيق الوقت" : "Time Format"}
            icon={<Ionicons name="time" size={18} color={accent} />}
            showArrow
            value={TIME_FORMAT_OPTIONS.find(o => o.id === settings.timeFormat)?.[isAr ? "nameAr" : "name"] || "12-hour"}
            onPress={() => setShowTimeFormatModal(true)}
          />
        </View>

        {/* Notifications Section */}
        <SectionHeader title={isAr ? "الإشعارات" : "NOTIFICATIONS"} />
        <View style={[styles.section, { backgroundColor: bg.card, borderColor: bg.border }]}>
          <Row
            label={isAr ? "تمكين الإشعارات" : "Enable Notifications"}
            icon={<Ionicons name="notifications" size={18} color={accent} />}
          >
            <Switch
              value={settings.notifications !== false}
              onValueChange={toggleNotifications}
              trackColor={{ false: bg.border, true: accent }}
              thumbColor="#fff"
            />
          </Row>
        </View>

        {/* Preferences Section */}
        <SectionHeader title={isAr ? "التفضيلات" : "PREFERENCES"} />
        <View style={[styles.section, { backgroundColor: bg.card, borderColor: bg.border }]}>
          <Row
            label={isAr ? "الاهتزاز" : "Haptic Feedback"}
            icon={<Ionicons name="hand-left" size={18} color={accent} />}
          >
            <Switch
              value={settings.haptics !== false}
              onValueChange={toggleHaptics}
              trackColor={{ false: bg.border, true: accent }}
              thumbColor="#fff"
            />
          </Row>
          <Divider />
          <Row
            label={isAr ? "الوضع المضغوط" : "Compact Mode"}
            icon={<Ionicons name="tablet-portrait-outline" size={18} color={accent} />}
          >
            <Switch
              value={settings.compactMode === true}
              onValueChange={toggleCompactMode}
              trackColor={{ false: bg.border, true: accent }}
              thumbColor="#fff"
            />
          </Row>
        </View>

        {/* Data Section */}
        <SectionHeader title={isAr ? "البيانات والنسخ الاحتياطي" : "DATA & BACKUP"} />
        <View style={[styles.section, { backgroundColor: bg.card, borderColor: bg.border }]}>
          <Row
            label={isAr ? "تصدير النسخة الاحتياطية" : "Export Backup"}
            icon={<Ionicons name="cloud-upload" size={18} color={accent} />}
            showArrow
            onPress={exportData}
          />
          <Divider />
          <Row
            label={isAr ? "استيراد النسخة الاحتياطية" : "Import Backup"}
            icon={<Ionicons name="cloud-download" size={18} color={accent} />}
            showArrow
            onPress={() => console.log("Import Data")}
          />
          <Divider />
          <Row
            label={isAr ? "مسح جميع البيانات" : "Clear All Data"}
            icon={<Ionicons name="trash" size={18} color="#ef4444" />}
            showArrow
            onPress={handleClearData}
          />
        </View>

        {/* About Section */}
        <SectionHeader title={isAr ? "حول" : "ABOUT"} />
        <View style={[styles.section, { backgroundColor: bg.card, borderColor: bg.border }]}>
          <Row
            label={isAr ? "عن التطبيق" : "About Stride"}
            icon={<Ionicons name="information-circle" size={18} color={accent} />}
            showArrow
            onPress={() => setShowAboutModal(true)}
          />
          <Divider />
          <Row
            label={isAr ? "سياسة الخصوصية" : "Privacy Policy"}
            icon={<Ionicons name="shield-checkmark" size={18} color={accent} />}
            showArrow
            onPress={() => Linking.openURL("https://stride.app/privacy")}
          />
          <Divider />
          <Row
            label={isAr ? "شروط الاستخدام" : "Terms of Service"}
            icon={<Ionicons name="document-text" size={18} color={accent} />}
            showArrow
            onPress={() => Linking.openURL("https://stride.app/terms")}
          />
          <Divider />
          <Row
            label={isAr ? "الإصدار" : "Version"}
            icon={<Ionicons name="code-slash" size={18} color={accent} />}
            value="2.1.0"
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: bg.muted }]}>Made with ❤️ by Stride Team</Text>
        </View>
      </ScrollView>

      {/* Theme Modal */}
      <Modal visible={showThemeModal} transparent animationType="slide" onRequestClose={() => setShowThemeModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: bg.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: bg.text }]}>{isAr ? "اختيار السمة" : "Select Theme"}</Text>
              <TouchableOpacity onPress={() => setShowThemeModal(false)}>
                <Ionicons name="close" size={24} color={bg.muted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalContent}>
              {Object.entries(THEMES).map(([key, theme]: [string, any]) => (
                <TouchableOpacity
                  key={key}
                  onPress={() => setTheme(key)}
                  style={[styles.themeOption, { borderColor: settings.theme === key ? accent : bg.border }]}
                >
                  <View style={[styles.themePreview, { backgroundColor: theme.bg }]}>
                    <View style={[styles.themeAccent, { backgroundColor: theme.accent }]} />
                  </View>
                  <View style={styles.themeInfo}>
                    <Text style={[styles.themeName, { color: bg.text }]}>{theme.name || key}</Text>
                    <Text style={[styles.themeDesc, { color: bg.muted }]}>{isAr ? theme.nameAr || key : theme.nameEn || key}</Text>
                  </View>
                  {settings.theme === key && <Ionicons name="checkmark-circle" size={24} color={accent} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Accent Modal */}
      <Modal visible={showAccentModal} transparent animationType="slide" onRequestClose={() => setShowAccentModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: bg.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: bg.text }]}>{isAr ? "اختيار لون التمييز" : "Select Accent"}</Text>
              <TouchableOpacity onPress={() => setShowAccentModal(false)}>
                <Ionicons name="close" size={24} color={bg.muted} />
              </TouchableOpacity>
            </View>
            <View style={styles.accentGrid}>
              {ACCENTS.map((a: any) => (
                <TouchableOpacity
                  key={a.id}
                  onPress={() => setAccent(a.id)}
                  style={[styles.accentOption, { backgroundColor: a.color, borderColor: settings.accent === a.id ? '#fff' : 'transparent' }]}
                >
                  {settings.accent === a.id && <Ionicons name="checkmark" size={20} color="#fff" />}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* Week Start Modal */}
      <Modal visible={showWeekStartModal} transparent animationType="slide" onRequestClose={() => setShowWeekStartModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: bg.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: bg.text }]}>{isAr ? "بداية الأسبوع" : "Week Starts On"}</Text>
              <TouchableOpacity onPress={() => setShowWeekStartModal(false)}>
                <Ionicons name="close" size={24} color={bg.muted} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalContent}>
              {WEEK_START_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => setWeekStart(opt.id)}
                  style={[styles.optionRow, { borderBottomColor: bg.border }]}
                >
                  <Text style={[styles.optionText, { color: bg.text }]}>{isAr ? opt.nameAr : opt.name}</Text>
                  {settings.weekStart === opt.id && <Ionicons name="checkmark" size={20} color={accent} />}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* Time Format Modal */}
      <Modal visible={showTimeFormatModal} transparent animationType="slide" onRequestClose={() => setShowTimeFormatModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: bg.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: bg.text }]}>{isAr ? "تنسيق الوقت" : "Time Format"}</Text>
              <TouchableOpacity onPress={() => setShowTimeFormatModal(false)}>
                <Ionicons name="close" size={24} color={bg.muted} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalContent}>
              {TIME_FORMAT_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => setTimeFormat(opt.id)}
                  style={[styles.optionRow, { borderBottomColor: bg.border }]}
                >
                  <Text style={[styles.optionText, { color: bg.text }]}>{isAr ? opt.nameAr : opt.name}</Text>
                  {settings.timeFormat === opt.id && <Ionicons name="checkmark" size={20} color={accent} />}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* About Modal */}
      <Modal visible={showAboutModal} transparent animationType="slide" onRequestClose={() => setShowAboutModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: bg.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: bg.text }]}>{isAr ? "عن Stride" : "About Stride"}</Text>
              <TouchableOpacity onPress={() => setShowAboutModal(false)}>
                <Ionicons name="close" size={24} color={bg.muted} />
              </TouchableOpacity>
            </View>
            <View style={styles.aboutContent}>
              <View style={[styles.appIcon, { backgroundColor: `${accent}22` }]}>
                <Text style={styles.appIconText}>S</Text>
              </View>
              <Text style={[styles.appName, { color: bg.text }]}>Stride</Text>
              <Text style={[styles.appVersion, { color: bg.muted }]}>Version 2.1.0</Text>
              <Text style={[styles.appDesc, { color: bg.text }]}>
                {isAr
                  ? "تطبيق Stride هو نظام إدارة الحياة الشخصية الخاص بك. يساعدك على تنظيم مهامك، متابعة عاداتك، وتحقيق أهدافك."
                  : "Stride is your personal life management system. It helps you organize your tasks, track your habits, and achieve your goals."}
              </Text>
              <TouchableOpacity style={[styles.rateBtn, { backgroundColor: accent }]} onPress={() => Linking.openURL("market://details?id=com.stride.app")}>
                <Text style={styles.rateBtnText}>{isAr ? "قيم التطبيق" : "Rate App"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
    marginTop: 24,
    marginBottom: 8,
    marginLeft: 4,
    textTransform: "uppercase",
  },
  section: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: "500",
  },
  rowValue: {
    fontSize: 14,
  },
  accentPreview: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  footer: {
    alignItems: "center",
    marginTop: 32,
    marginBottom: 16,
  },
  footerText: {
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  modal: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 40,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  modalContent: {
    maxHeight: 400,
  },
  themeOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 8,
  },
  themePreview: {
    width: 48,
    height: 48,
    borderRadius: 12,
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  themeAccent: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  themeInfo: {
    flex: 1,
  },
  themeName: {
    fontSize: 16,
    fontWeight: "600",
  },
  themeDesc: {
    fontSize: 13,
    marginTop: 2,
  },
  accentGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 12,
    padding: 16,
  },
  accentOption: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  optionText: {
    fontSize: 16,
  },
  aboutContent: {
    alignItems: "center",
    padding: 20,
  },
  appIcon: {
    width: 80,
    height: 80,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  appIconText: {
    fontSize: 40,
    fontWeight: "800",
    color: "#fff",
  },
  appName: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 4,
  },
  appVersion: {
    fontSize: 14,
    marginBottom: 16,
  },
  appDesc: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  rateBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  rateBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
