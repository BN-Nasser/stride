import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Animated, Dimensions, TextInput, Alert } from "react-native";
import * as Haptics from "expo-haptics";
import { colors, fontFamily, radius, lazySheet, useTheme } from "@/constants/theme";
import { toDateKey, useTaskStore, type StrideFolder, type StrideTask } from "@stride/shared";
import LucideIcon from "@/components/common/LucideIcon";
import { useStrideStore } from "@stride/shared";
import { useT, useLang } from "@/lib/prefs";

type FolderDrawerProps = {
  isOpen: boolean;
  onClose: () => void;
  activeFilter: string;
  onSelectFilter: (filterId: string) => void;
  folders: StrideFolder[];
};

const SCREEN_WIDTH = Dimensions.get("window").width;

function folderRowColorHex(folder: StrideFolder): string {
  return folder.color || colors.primary;
}

export function FolderDrawer({ isOpen, onClose, activeFilter, onSelectFilter, folders }: FolderDrawerProps) { useTheme();
  const { tasks } = useTaskStore();
  const tr = useT();
  const ar = useLang() === "ar";
  const L = (en: string, a: string) => (ar ? a : en);
  const setStrideState = useStrideStore.setState;
  const anim = useRef(new Animated.Value(0)).current;
  const drawerW = Math.round(SCREEN_WIDTH * 0.8);

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState("");
  const [editingFolderColor, setEditingFolderColor] = useState<string>(colors.primary);
  const [addingForId, setAddingForId] = useState<string | null>(null);
  const [addingName, setAddingName] = useState("");
  const [addingRoot, setAddingRoot] = useState(false);

  const [customFilters, setCustomFilters] = useState<Array<{ id: string; name: string; type: string }>>([]);
  const [addingFilter, setAddingFilter] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [filterType, setFilterType] = useState("today");
  const [editingFilterId, setEditingFilterId] = useState<string | null>(null);
  const [editingFilterName, setEditingFilterName] = useState("");

  const [customTags, setCustomTags] = useState<Array<{ id: string; name: string; color: string }>>([]);
  const [addingTag, setAddingTag] = useState(false);
  const [tagName, setTagName] = useState("");
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [editingTagName, setEditingTagName] = useState("");

  const ACCENT_COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f97316", "#ec4899", "#06b6d4", "#f59e0b", "#ef4444"];

  useEffect(() => {
    Animated.timing(anim, {
      toValue: isOpen ? 1 : 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [isOpen, anim]);

  const today = toDateKey();
  const next7Date = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  }, []);

  const counts = useMemo(() => {
    const openTasks = tasks.filter((t) => !t.done && (t as any).status !== "wontdo");
    const completedTasks = tasks.filter((t) => t.done).length;
    const wontdoTasks = tasks.filter((t) => (t as any).status === "wontdo").length;

    const byFolder: Record<string, number> = {};
    for (const t of openTasks) {
      const fid = t.folderId || "my_life";
      byFolder[fid] = (byFolder[fid] || 0) + 1;
    }

    const todayCount = openTasks.filter((t) => t.dueDate === today || t.startDate === today).length;
    const next7Count = openTasks.filter((t) => {
      const due = t.dueDate || "";
      return due >= today && due <= next7Date;
    }).length;
    const inboxCount = openTasks.filter((t) => !t.folderId || t.folderId === "my_life").length;
    const summaryCount = openTasks.length;

    return {
      allOpen: openTasks.length,
      completed: completedTasks,
      wontdo: wontdoTasks,
      today: todayCount,
      next7: next7Count,
      inbox: inboxCount,
      summary: summaryCount,
      byFolder,
    };
  }, [tasks, today, next7Date]);

  const folderChildrenMap = useMemo(() => {
    const map: Record<string, StrideFolder[]> = { root: [] };
    for (const f of folders) {
      const parent = f.parentId || "root";
      if (!map[parent]) map[parent] = [];
      map[parent].push(f);
    }
    for (const k of Object.keys(map)) {
      map[k].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    }
    return map;
  }, [folders]);

  const smartLists = useMemo(
    () =>
      [
        { id: "all", label: L("All", "الكل"), icon: "layout-grid", count: counts.allOpen },
        { id: "today", label: L("Today", "اليوم"), icon: "clock", count: counts.today },
        { id: "inbox", label: L("Inbox", "الوارد"), icon: "inbox", count: counts.inbox },
        { id: "next7", label: L("Next 7 Days", "٧ أيام قادمة"), icon: "calendar", count: counts.next7 },
        { id: "summary", label: L("Summary", "ملخص"), icon: "bar-chart-2", count: counts.summary },
      ] as const,
    [counts.allOpen, counts.today, counts.inbox, counts.next7, counts.summary, ar]
  );

  const handleSelect = (id: string) => {
    void Haptics.selectionAsync();
    onSelectFilter(id);
    onClose();
  };

  const toggleExpanded = (folderId: string) => {
    setExpanded((p) => ({ ...p, [folderId]: !(p[folderId] !== false) }));
  };

  const beginEditFolder = (f: StrideFolder) => {
    setEditingFolderId(f.id);
    setEditingFolderName(f.name);
    setEditingFolderColor(f.color || colors.primary);
  };

  const commitEditFolder = () => {
    if (!editingFolderId) return;
    const name = editingFolderName.trim();
    if (!name) return;
    setStrideState((st) => ({
      folders: st.folders.map((f) => (f.id === editingFolderId ? { ...f, name, color: editingFolderColor } : f)),
    }) as any);
    setEditingFolderId(null);
  };

  const removeFolder = (id: string) => {
    Alert.alert("Delete folder", "Delete this folder and nested folders?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          const ids = new Set<string>();
          const visit = (pid: string) => {
            ids.add(pid);
            folders.forEach((f) => {
              if (f.parentId === pid) visit(f.id);
            });
          };
          visit(id);
          setStrideState((st) => ({
            folders: st.folders.filter((f) => !ids.has(f.id)),
            tasks: st.tasks.map((t) => (ids.has(t.folderId || "") ? { ...t, folderId: "my_life" } : t)),
          }) as any);
        },
      },
    ]);
  };

  const addFolder = (parentId: string | null) => {
    const name = addingName.trim();
    if (!name) return;
    setStrideState((st) => ({
      folders: [
        ...st.folders,
        {
          id: `fld_${Date.now()}`,
          name,
          parentId,
          color: colors.primary,
        },
      ],
    }) as any);
    setAddingName("");
    setAddingForId(null);
    setAddingRoot(false);
  };

  const activeBg = "rgba(99,102,241,0.16)";
  const activeColor = colors.primary;

  const renderFolderTree = (parentId: string, depth: number): React.ReactNode => {
    const kids = folderChildrenMap[parentId] || [];
    if (!kids.length) return null;

    return kids.map((f) => {
      const subKids = folderChildrenMap[f.id] || [];
      const hasChildren = subKids.length > 0;
      const open = expanded[f.id] !== false;
      const active = activeFilter === f.id;
      const count = counts.byFolder[f.id] || 0;

      return (
        <View key={f.id}>
          <Pressable
            onPress={() => handleSelect(f.id)}
            onLongPress={() => beginEditFolder(f)}
            style={[
              styles.row,
              ar ? { flexDirection: "row-reverse" as const, paddingRight: 12 + depth * 16 } : { paddingLeft: 12 + depth * 16 },
              active && { backgroundColor: activeBg, borderColor: `${activeColor}55` },
            ]}
          >
            {hasChildren ? (
              <Pressable onPress={(e) => { e.stopPropagation(); toggleExpanded(f.id); }} hitSlop={8} style={styles.chevBtn}>
                <LucideIcon name={open ? "chevron-down" : "chevron-right"} size={14} color={active ? activeColor : colors.muted} />
              </Pressable>
            ) : (
              <View style={styles.chevSpacer} />
            )}

            <LucideIcon name="folder" size={18} color={active ? activeColor : folderRowColorHex(f)} style={ar ? { marginLeft: 10 } : { marginRight: 10 }} />
            {editingFolderId === f.id ? (
              <View style={{ flex: 1 }}>
                <TextInput
                  value={editingFolderName}
                  onChangeText={setEditingFolderName}
                  onSubmitEditing={commitEditFolder}
                  onBlur={commitEditFolder}
                  autoFocus
                  style={styles.editInp}
                />
                <View style={styles.dotRow}>
                  {ACCENT_COLORS.map((c) => (
                    <Pressable
                      key={c}
                      onPress={() => setEditingFolderColor(c)}
                      style={[styles.colorDot, { backgroundColor: c, borderColor: editingFolderColor === c ? "#fff" : "transparent" }]}
                    />
                  ))}
                </View>
              </View>
            ) : (
              <Text numberOfLines={1} style={[styles.rowText, ar && { textAlign: "right", flex: 1 }, active && { color: activeColor, fontFamily: fontFamily.bold }]}>
                {f.name}
              </Text>
            )}
            {count > 0 ? (
              <Text style={[styles.count, active && { color: activeColor }]}>{count}</Text>
            ) : null}
            {editingFolderId !== f.id ? (
              <>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    setAddingForId(f.id);
                    setAddingName("");
                  }}
                  hitSlop={6}
                >
                  <LucideIcon name="plus" size={14} color={colors.muted} />
                </Pressable>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    removeFolder(f.id);
                  }}
                  hitSlop={6}
                  style={{ marginLeft: 8 }}
                >
                  <LucideIcon name="trash-2" size={14} color={colors.danger} />
                </Pressable>
              </>
            ) : null}
          </Pressable>

          {addingForId === f.id ? (
            <View style={[styles.row, { paddingLeft: 28 + depth * 16, marginTop: -2 }]}>
              <TextInput
                value={addingName}
                onChangeText={setAddingName}
                placeholder={L("Subfolder name", "اسم المجلد الفرعي")}
                placeholderTextColor={colors.muted}
                style={[styles.editInp, { flex: 1 }]}
                autoFocus
                onSubmitEditing={() => addFolder(f.id)}
              />
              <Pressable onPress={() => addFolder(f.id)} style={{ marginLeft: 8 }}>
                <LucideIcon name="check" size={16} color={colors.accent} />
              </Pressable>
            </View>
          ) : null}

          {hasChildren && open ? renderFolderTree(f.id, depth + 1) : null}
        </View>
      );
    });
  };

  const computedTags = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks as StrideTask[]) {
      for (const tag of t.tags || []) set.add(tag);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tasks]);

  const showTags = computedTags.length > 0;
  const mergedTags = useMemo(() => {
    const names = new Set(customTags.map((t) => t.name));
    const auto = computedTags.filter((t) => !names.has(t)).map((name, i) => ({ id: `auto_${name}`, name, color: ACCENT_COLORS[i % ACCENT_COLORS.length], custom: false }));
    return [...customTags.map((t) => ({ ...t, custom: true })), ...auto];
  }, [customTags, computedTags]);

  const FILTER_TYPES = [
    { id: "today", label: "today", icon: "target" },
    { id: "next7", label: "next7", icon: "calendar-days" },
    { id: "completed", label: "completed", icon: "check-circle" },
    { id: "high_priority", label: "high_priority", icon: "alert-circle" },
    { id: "no_date", label: "no_date", icon: "inbox" },
    { id: "daily_focus", label: "daily_focus", icon: "calendar" },
    { id: "repeating", label: "repeating", icon: "refresh-cw" },
  ] as const;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={isOpen ? "auto" : "none"}>
      <Animated.View style={[styles.backdrop, { opacity: anim }]} pointerEvents={isOpen ? "auto" : "none"}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <Animated.View
        style={[
          styles.drawer,
          {
            width: drawerW,
            transform: [
              {
                translateX: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-drawerW, 0],
                }),
              },
            ],
          },
        ]}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>{L("Smart Lists", "القوائم الذكية")}</Text>
          {smartLists.map((s) => {
            const active = activeFilter === s.id;
            return (
              <Pressable key={s.id} style={[styles.row, ar && { flexDirection: "row-reverse" }, active && { backgroundColor: activeBg, borderColor: `${activeColor}55` }]} onPress={() => handleSelect(s.id)}>
                <LucideIcon name={s.icon} size={18} color={active ? activeColor : colors.muted} style={ar ? { marginLeft: 10 } : { marginRight: 10 }} />
                <Text style={[styles.rowText, ar && { textAlign: "right", flex: 1 }, active && { color: activeColor, fontFamily: fontFamily.bold }]}>{s.label}</Text>
                {s.count > 0 ? <Text style={[styles.count, active && { color: activeColor }]}>{s.count}</Text> : null}
              </Pressable>
            );
          })}

          <View style={styles.divider} />

          <View style={[styles.sectionHeader, ar && { flexDirection: "row-reverse" }]}>
            <Text style={[styles.sectionTitle, { marginTop: 0, marginBottom: 0, paddingHorizontal: 0 }]}>{L("Folders", "المجلدات")}</Text>
            <Pressable
              onPress={() => {
                setAddingRoot(true);
                setAddingName("");
              }}
            >
              <LucideIcon name="plus" size={16} color={colors.muted} />
            </Pressable>
          </View>

          {addingRoot ? (
            <View style={[styles.row, { marginTop: 8 }]}>
              <TextInput
                value={addingName}
                onChangeText={setAddingName}
                placeholder={L("Folder name", "اسم المجلد")}
                placeholderTextColor={colors.muted}
                style={[styles.editInp, { flex: 1 }]}
                autoFocus
                onSubmitEditing={() => addFolder(null)}
              />
              <Pressable onPress={() => addFolder(null)} style={{ marginLeft: 8 }}>
                <LucideIcon name="check" size={16} color={colors.accent} />
              </Pressable>
            </View>
          ) : null}

          <View style={{ marginTop: 8 }}>{renderFolderTree("root", 0)}</View>

          <View style={styles.divider} />
          <View style={[styles.sectionHeader, ar && { flexDirection: "row-reverse" }]}>
            <Text style={[styles.sectionTitle, { marginTop: 0, marginBottom: 0, paddingHorizontal: 0 }]}>{L("Custom Filters", "فلاتر مخصصة")}</Text>
            <Pressable onPress={() => setAddingFilter((v) => !v)}>
              <LucideIcon name="plus" size={16} color={colors.muted} />
            </Pressable>
          </View>

          {addingFilter ? (
            <View style={[styles.row, { flexDirection: "column", alignItems: "stretch", gap: 8 }]}>
              <TextInput value={filterName} onChangeText={setFilterName} placeholder={L("Filter name", "اسم الفلتر")} placeholderTextColor={colors.muted} style={styles.editInp} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {FILTER_TYPES.map((ft) => (
                  <Pressable key={ft.id} onPress={() => setFilterType(ft.id)} style={[styles.filterChip, filterType === ft.id && styles.filterChipOn]}>
                    <LucideIcon name={ft.icon} size={14} color={filterType === ft.id ? colors.text : colors.muted} />
                    <Text style={[styles.filterChipTxt, filterType === ft.id && { color: colors.text }]}>{tr(("ft_" + ft.id) as any)}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Pressable
                onPress={() => {
                  const name = filterName.trim();
                  if (!name) return;
                  setCustomFilters((p) => [...p, { id: `cf_${Date.now()}`, name, type: filterType }]);
                  setFilterName("");
                  setAddingFilter(false);
                }}
              >
                <Text style={{ color: colors.accent, fontFamily: fontFamily.bold }}>{L("Add filter", "إضافة فلتر")}</Text>
              </Pressable>
            </View>
          ) : null}

          {customFilters.map((cf) => (
            <View key={cf.id} style={styles.row}>
              <LucideIcon name={(FILTER_TYPES.find((x) => x.id === cf.type)?.icon || "search") as string} size={16} color={colors.muted} style={ar ? { marginLeft: 10 } : { marginRight: 10 }} />
              {editingFilterId === cf.id ? (
                <TextInput
                  value={editingFilterName}
                  onChangeText={setEditingFilterName}
                  onBlur={() => {
                    setCustomFilters((p) => p.map((x) => (x.id === cf.id ? { ...x, name: editingFilterName.trim() || x.name } : x)));
                    setEditingFilterId(null);
                  }}
                  onSubmitEditing={() => {
                    setCustomFilters((p) => p.map((x) => (x.id === cf.id ? { ...x, name: editingFilterName.trim() || x.name } : x)));
                    setEditingFilterId(null);
                  }}
                  style={[styles.editInp, { flex: 1 }]}
                  autoFocus
                />
              ) : (
                <Pressable style={{ flex: 1 }} onPress={() => handleSelect(`custom:${cf.type}`)}>
                  <Text style={[styles.rowText, ar && { textAlign: "right", flex: 1 }]}>{cf.name}</Text>
                </Pressable>
              )}
              <Pressable onPress={() => { setEditingFilterId(cf.id); setEditingFilterName(cf.name); }} hitSlop={8}>
                <LucideIcon name="pencil" size={14} color={colors.muted} />
              </Pressable>
              <Pressable onPress={() => setCustomFilters((p) => p.filter((x) => x.id !== cf.id))} hitSlop={8} style={{ marginLeft: 8 }}>
                <LucideIcon name="x" size={14} color={colors.danger} />
              </Pressable>
            </View>
          ))}

          {showTags ? (
            <>
              <View style={styles.divider} />
              <View style={[styles.sectionHeader, ar && { flexDirection: "row-reverse" }]}>
                <Text style={[styles.sectionTitle, { marginTop: 0, marginBottom: 0, paddingHorizontal: 0 }]}>{L("Tags", "الوسوم")}</Text>
                <Pressable onPress={() => setAddingTag((v) => !v)}>
                  <LucideIcon name="plus" size={16} color={colors.muted} />
                </Pressable>
              </View>

              {addingTag ? (
                <View style={styles.row}>
                  <TextInput value={tagName} onChangeText={setTagName} placeholder={L("Tag name", "اسم الوسم")} placeholderTextColor={colors.muted} style={[styles.editInp, { flex: 1 }]} />
                  <Pressable
                    onPress={() => {
                      const name = tagName.trim();
                      if (!name) return;
                      setCustomTags((p) => [...p, { id: `ct_${Date.now()}`, name, color: ACCENT_COLORS[p.length % ACCENT_COLORS.length] }]);
                      setTagName("");
                      setAddingTag(false);
                    }}
                    style={{ marginLeft: 8 }}
                  >
                    <LucideIcon name="check" size={16} color={colors.accent} />
                  </Pressable>
                </View>
              ) : null}

              {mergedTags.map((tag) => {
                const id = `tag:${tag.name}`;
                const active = activeFilter === id;
                return (
                  <View key={id} style={[styles.row, active && { backgroundColor: activeBg, borderColor: `${activeColor}55` }]}>
                    <View style={[styles.tagDot, { backgroundColor: tag.color }]} />
                    {editingTagId === tag.id ? (
                      <TextInput
                        value={editingTagName}
                        onChangeText={setEditingTagName}
                        onBlur={() => {
                          setCustomTags((p) => p.map((x) => (x.id === tag.id ? { ...x, name: editingTagName.trim() || x.name } : x)));
                          setEditingTagId(null);
                        }}
                        onSubmitEditing={() => {
                          setCustomTags((p) => p.map((x) => (x.id === tag.id ? { ...x, name: editingTagName.trim() || x.name } : x)));
                          setEditingTagId(null);
                        }}
                        style={[styles.editInp, { flex: 1 }]}
                        autoFocus
                      />
                    ) : (
                      <Pressable style={{ flex: 1 }} onPress={() => handleSelect(id)}>
                        <Text style={[styles.rowText, ar && { textAlign: "right", flex: 1 }, active && { color: activeColor, fontFamily: fontFamily.bold }]} numberOfLines={1}>
                          {tag.name}
                        </Text>
                      </Pressable>
                    )}
                    {tag.custom ? (
                      <>
                        <Pressable onPress={() => { setEditingTagId(tag.id); setEditingTagName(tag.name); }} hitSlop={8}>
                          <LucideIcon name="pencil" size={14} color={colors.muted} />
                        </Pressable>
                        <Pressable onPress={() => setCustomTags((p) => p.filter((x) => x.id !== tag.id))} hitSlop={8} style={{ marginLeft: 8 }}>
                          <LucideIcon name="x" size={14} color={colors.danger} />
                        </Pressable>
                      </>
                    ) : null}
                  </View>
                );
              })}
            </>
          ) : null}

          <View style={styles.divider} />
          <Pressable style={[styles.row, ar && { flexDirection: "row-reverse" }]} onPress={() => handleSelect("completed")}>
            <LucideIcon name="check-circle" size={16} color={colors.muted} style={ar ? { marginLeft: 10 } : { marginRight: 10 }} />
            <Text style={[styles.rowText, ar && { textAlign: "right", flex: 1 }]}>{L("Completed", "المكتملة")}</Text>
            <Text style={styles.count}>{counts.completed}</Text>
          </Pressable>
          <Pressable style={[styles.row, ar && { flexDirection: "row-reverse" }]} onPress={() => handleSelect("wontdo")}>
            <LucideIcon name="ban" size={16} color={colors.muted} style={ar ? { marginLeft: 10 } : { marginRight: 10 }} />
            <Text style={[styles.rowText, ar && { textAlign: "right", flex: 1 }]}>{L("Won't Do", "لن تُنفَّذ")}</Text>
            <Text style={styles.count}>{counts.wontdo}</Text>
          </Pressable>

          <View style={{ height: 18 }} />
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = lazySheet(() => ({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
    zIndex: 100,
  },
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.surface,
    zIndex: 101,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingTop: 52,
  },
  content: {
    flex: 1,
    paddingHorizontal: 12,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 12,
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 6,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 6,
    marginTop: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: "transparent",
  },
  editInp: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    color: colors.text,
    fontFamily: fontFamily.medium,
    fontSize: 13,
  },
  dotRow: { flexDirection: "row", gap: 6, marginTop: 6 },
  colorDot: { width: 14, height: 14, borderRadius: 99, borderWidth: 2 },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 99,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.white10,
    marginRight: 8,
  },
  filterChipOn: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  filterChipTxt: { color: colors.muted, fontFamily: fontFamily.medium, fontSize: 12 },
  tagDot: { width: 10, height: 10, borderRadius: 99, marginRight: 10 },
  rowText: {
    flex: 1,
    fontFamily: fontFamily.medium,
    color: colors.text,
    fontSize: 15,
  },
  count: {
    color: colors.muted,
    fontFamily: fontFamily.medium,
    fontSize: 13,
    minWidth: 18,
    textAlign: "right",
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
    marginHorizontal: 8,
  },
  chevBtn: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 6,
  },
  chevSpacer: { width: 20, height: 20, marginRight: 6 },
  chev: { color: colors.muted, fontSize: 11, marginTop: 1 },
}));

