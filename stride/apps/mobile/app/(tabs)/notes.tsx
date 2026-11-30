import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  FlatList,
  ScrollView,
  Modal,
  Platform,
  KeyboardAvoidingView,
  Dimensions,
  Animated,
  PanResponder,
  Alert,
} from "react-native";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { exportNoteDoc, exportNotePdf, previewNotePdf } from "@/lib/noteExport";
import { useNotesStore, getNotes, getNotesFolderList, notePreview, useStrideStore } from "@stride/shared";
import NotesWebViewEditor from "@/components/notes/NotesWebViewEditor";
import { colors, fontFamily, radius, space, shadows, lazySheet, useTheme, screenBg } from "@/constants/theme";
import { useT } from "@/lib/prefs";
import LucideIcon from "@/components/common/LucideIcon";
import { GlassCard } from "@/components/ui/GlassCard";
import IconPickerSheet from "@/components/common/IconPickerSheet";
import { COVER_TEMPLATES, NOTE_COLORS, FOLDER_COLORS } from "@/constants/iconPool";

const SCREEN_W = Dimensions.get("window").width;
const SCREEN_H = Dimensions.get("window").height;

type SidebarTab = "folders" | "notes";

export default function NotesScreen() { useTheme();
  const tr = useT();
  const folderLabel = (f: { id: string; name?: string | null }) => (f.id === "notes_root" && (!f.name || f.name === "All Notes") ? tr("ntAll") : f.name || "");
  const { notes, setNotes, createNote, updateNote, deleteNote, createFolder, renameFolder, moveFolder, deleteFolder } = useNotesStore();
  const lang = useStrideStore((s) => s.settings?.lang) || "en";
  const isAr = lang === "ar";
  const list = getNotes(notes);
  const nfFolders = getNotesFolderList(notes);

  const [active, setActive] = useState<string | null>(list[0]?.id ?? null);
  const [q, setQ] = useState("");
  const [folderFilter, setFolderFilter] = useState<string | "all">("all");

  // Modals
  const [newFolderModal, setNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderParentId, setNewFolderParentId] = useState<string | null>(null);
  const [pickFolderOpen, setPickFolderOpen] = useState(false);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [metaSheetOpen, setMetaSheetOpen] = useState(false);
  const [renameFolderOpen, setRenameFolderOpen] = useState(false);
  const [renameFolderId, setRenameFolderId] = useState<string | null>(null);
  const [renameFolderDraft, setRenameFolderDraft] = useState("");
  const [moveFolderOpen, setMoveFolderOpen] = useState(false);
  const [moveFolderId, setMoveFolderId] = useState<string | null>(null);
  const [folderColorOpen, setFolderColorOpen] = useState(false);
  const [folderColorId, setFolderColorId] = useState<string | null>(null);

  // Sidebar drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("folders");
  const drawerW = Math.round(SCREEN_W * 0.75);
  const drawerX = useRef(new Animated.Value(isAr ? drawerW : -drawerW)).current;

  const selected = list.find((n) => n.id === active) || null;
  const selectedHtml = String((selected as any)?.html || (selected as any)?.body || "");
  const [editorSeedHtml, setEditorSeedHtml] = useState(selectedHtml);
  const [draftHtml, setDraftHtml] = useState(selectedHtml);
  // The last html the editor itself emitted (typed or seeded). Lets the seed effect below tell an
  // external store change (cloud adoption / conflict resolution) apart from the editor's own
  // autosave echo, so a remote change re-seeds the mounted editor instead of leaving a stale
  // visible draft that the next keystroke would silently push back over the adopted content.
  const lastEditorHtmlRef = useRef(selectedHtml);
  // Live mirrors read by the autosave timer at fire time, so a timer scheduled before a remote
  // adoption cannot write a stale draft afterwards: the adoption updates both refs (via the
  // re-seed) and the fired timer then sees draft == store and skips.
  const draftHtmlLiveRef = useRef(draftHtml);
  useEffect(() => { draftHtmlLiveRef.current = draftHtml; }, [draftHtml]);
  const selectedHtmlLiveRef = useRef(selectedHtml);
  useEffect(() => { selectedHtmlLiveRef.current = selectedHtml; }, [selectedHtml]);

  useEffect(() => {
    if (!active && list[0]?.id) setActive(list[0].id);
  }, [active, list]);

  useEffect(() => {
    // Re-seed when switching note or when the store copy of the open note changes from outside
    // the editor (remote adoption, conflict resolution). Skipping the autosave echo (store html
    // equals what the editor last emitted) avoids cursor-jump loops on local typing.
    const htmlForCurrent = String((selected as any)?.html || (selected as any)?.body || "");
    if (htmlForCurrent === lastEditorHtmlRef.current) return;
    lastEditorHtmlRef.current = htmlForCurrent;
    setEditorSeedHtml(htmlForCurrent);
    setDraftHtml(htmlForCurrent);
  }, [selected?.id, selectedHtml]);

  useEffect(() => {
    if (!selected) return;
    const t = setTimeout(() => {
      const d = draftHtmlLiveRef.current;
      const cur = selectedHtmlLiveRef.current;
      if (d !== cur && d === lastEditorHtmlRef.current) {
        updateNote(selected.id, { html: d, body: stripHtml(d), updatedAt: Date.now() } as any);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [draftHtml, selected?.id]);

  const folderChildrenMap = useMemo(() => {
    const map: Record<string, typeof nfFolders> = { root: [] as any };
    for (const f of nfFolders) {
      const parent = (f as any).parentId || "root";
      if (!map[parent]) map[parent] = [] as any;
      map[parent].push(f as any);
    }
    for (const k of Object.keys(map)) {
      map[k].sort((a: any, b: any) => String(a.name || "").localeCompare(String(b.name || "")));
    }
    return map;
  }, [nfFolders]);

  const filtered = useMemo(() => {
    let rows = list;
    if (folderFilter !== "all") {
      const scope = new Set<string>();
      const visit = (id: string) => {
        scope.add(id);
        const kids: any[] = (folderChildrenMap as any)[id] || [];
        for (const k of kids) visit(k.id);
      };
      visit(folderFilter);
      rows = rows.filter((n) => scope.has(String(n.folderId || "notes_root")));
    }
    const needle = q.trim().toLowerCase();
    const searched = !needle
      ? rows
      : rows.filter(
      (n) =>
        (n.title || "").toLowerCase().includes(needle) ||
        stripHtml(String((n as any)?.html || (n as any)?.body || "")).toLowerCase().includes(needle)
    );
    return searched
      .slice()
      .sort((a, b) => {
        const ap = Boolean((a as any).pinned);
        const bp = Boolean((b as any).pinned);
        if (ap !== bp) return ap ? -1 : 1;
        return Number(b.updatedAt || 0) - Number(a.updatedAt || 0);
      });
  }, [list, q, folderFilter, folderChildrenMap]);

  const folderNoteCounts = useMemo(() => {
    const by: Record<string, number> = {};
    const notesByFolder = new Map<string, number>();
    for (const n of list) {
      const fid = String(n.folderId || "notes_root");
      notesByFolder.set(fid, (notesByFolder.get(fid) || 0) + 1);
    }
    const collectCount = (folderId: string): number => {
      const own = notesByFolder.get(folderId) || 0;
      const kids: any[] = (folderChildrenMap as any)[folderId] || [];
      let sum = own;
      for (const k of kids) sum += collectCount(k.id);
      return sum;
    };
    for (const f of nfFolders as any) {
      by[f.id] = collectCount(f.id);
    }
    return by;
  }, [list, nfFolders, folderChildrenMap]);

  const openDrawer = () => {
    setDrawerOpen(true);
    Animated.timing(drawerX, { toValue: 0, duration: 220, useNativeDriver: true }).start();
  };
  const closeDrawer = () => {
    Animated.timing(drawerX, { toValue: isAr ? drawerW : -drawerW, duration: 200, useNativeDriver: true }).start(() => {
      setDrawerOpen(false);
    });
  };

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dy) < 14,
      onPanResponderMove: (_, g) => {
        if (!drawerOpen) return;
        if (isAr ? g.dx > 0 : g.dx < 0) {
          drawerX.setValue(isAr ? Math.min(drawerW, g.dx) : Math.max(-drawerW, g.dx));
        }
      },
      onPanResponderRelease: (_, g) => {
        if (!drawerOpen) return;
        if (isAr ? g.dx > 48 : g.dx < -48) closeDrawer();
        else Animated.timing(drawerX, { toValue: 0, duration: 140, useNativeDriver: true }).start();
      },
    })
  ).current;

  const folderDescendants = useMemo(() => {
    if (!moveFolderId) return new Set<string>();
    const ids = new Set<string>();
    const visit = (id: string) => {
      ids.add(id);
      const kids: any[] = (folderChildrenMap as any)[id] || [];
      for (const k of kids) visit(k.id);
    };
    visit(moveFolderId);
    return ids;
  }, [moveFolderId, folderChildrenMap]);

  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const toggleFolder = (id: string) => setExpandedFolders((p) => ({ ...p, [id]: !(p[id] !== false) }));

  const renderSidebarFolders = (parentId: string, depth: number): React.ReactNode => {
    const kids: any[] = (folderChildrenMap as any)[parentId] || [];
    return kids.map((f: any) => {
      const sub: any[] = (folderChildrenMap as any)[f.id] || [];
      const hasChildren = sub.length > 0;
      const open = expandedFolders[f.id] !== false;
      const activeF = folderFilter === f.id;
      const cnt = folderNoteCounts[f.id] || 0;
      return (
        <View key={f.id}>
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setFolderFilter(f.id);
              closeDrawer();
            }}
            onLongPress={() => {
              Alert.alert(folderLabel(f) || tr("tkFolder"), tr("ntFolderOpts"), [
                {
                  text: tr("ntRename"),
                  onPress: () => {
                    setRenameFolderId(f.id);
                    setRenameFolderDraft(String(f.name || ""));
                    setRenameFolderOpen(true);
                  },
                },
                {
                  text: tr("ntColor"),
                  onPress: () => {
                    setFolderColorId(f.id);
                    setFolderColorOpen(true);
                  },
                },
                {
                  text: tr("ntMoveTo"),
                  onPress: () => {
                    setMoveFolderId(f.id);
                    setMoveFolderOpen(true);
                  },
                },
                {
                  text: tr("ntAddSub"),
                  onPress: () => {
                    setNewFolderParentId(f.id);
                    setNewFolderName("");
                    setNewFolderModal(true);
                  },
                },
                {
                  text: tr("ntDelete"),
                  style: "destructive",
                  onPress: () => {
                    Alert.alert(tr("ntDelFolder"), tr("ntDelFolderQ"), [
                      { text: tr("hbCancel"), style: "cancel" },
                      { text: tr("ntDelete"), style: "destructive", onPress: () => deleteFolder(f.id) },
                    ]);
                  },
                },
                { text: tr("hbCancel"), style: "cancel" },
              ]);
            }}
            style={[styles.sbRow, { paddingLeft: 12 + depth * 16 }, activeF && styles.sbRowOn]}
          >
            {hasChildren ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  toggleFolder(f.id);
                }}
                hitSlop={8}
                style={styles.sbChevBtn}
              >
                <LucideIcon 
                  name={open ? "chevron-down" : "chevron-right"} 
                  size={14} 
                  color={activeF ? colors.primary : colors.muted} 
                />
              </Pressable>
            ) : (
              <View style={styles.sbChevSpacer} />
            )}

            <LucideIcon
              name="folder"
              size={18}
              color={activeF ? colors.primary : (String((f as any).color || "").trim() || colors.muted)}
              style={{ marginRight: 10 }}
            />
            <Text style={[styles.sbRowTxt, activeF && { color: colors.primary, fontFamily: fontFamily.bold }]} numberOfLines={1}>
              {folderLabel(f)}
            </Text>
            {cnt > 0 ? <Text style={styles.sbCount}>{cnt}</Text> : null}
          </Pressable>
          {hasChildren && open ? renderSidebarFolders(f.id, depth + 1) : null}
        </View>
      );
    });
  };

  const newNote = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const id = `note_${Date.now()}`;
    createNote({
      id,
      title: tr("ntUntitled"),
      body: "",
      html: "",
      folderId: folderFilter === "all" ? undefined : folderFilter,
      updatedAt: Date.now(),
      createdAt: Date.now(),
    });
    setActive(id);
    setSidebarTab("notes");
    closeDrawer();
  };

  const addFolder = () => {
    const v = newFolderName.trim();
    if (!v) return;
    createFolder({
      id: `nf_${Date.now()}`,
      name: v,
      parentId: newFolderParentId,
      createdAt: new Date().toISOString(),
    });
    setNewFolderName("");
    setNewFolderParentId(null);
    setNewFolderModal(false);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const selectNoteFromSidebar = (id: string) => {
    void Haptics.selectionAsync();
    setActive(id);
    closeDrawer();
  };

  const clearFolderFilter = () => {
    void Haptics.selectionAsync();
    setFolderFilter("all");
    closeDrawer();
  };

  const assignFolder = (folderId: string | undefined) => {
    if (!selected) return;
    updateNote(selected.id, { folderId, updatedAt: Date.now() });
    setPickFolderOpen(false);
    void Haptics.selectionAsync();
  };

  const minEditorH = Math.round(SCREEN_H * 0.7);
  const coverStr = String((selected as any)?.cover || "");
  const coverColors = gradientColors(coverStr);

  return (
    <View style={styles.screen}>
      {/* Compact header (no bulky top padding) */}
      <LinearGradient colors={[colors.surface, colors.bg]} style={styles.header}>
        <Pressable onPress={openDrawer} style={styles.menuBtn} hitSlop={10}>
          <LucideIcon name="menu" size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{isAr ? "الملاحظات" : tr("ntNotes")}</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {selected ? (selected.title || tr("ntUntitled")) : tr("ntPick")}
          </Text>
        </View>
        <Pressable onPress={newNote} style={styles.headerAction} hitSlop={10}>
          <LucideIcon name="plus" size={18} color="#fff" />
        </Pressable>
      </LinearGradient>

      {/* Search row */}
      <View style={styles.searchRow}>
        <LucideIcon name="search" size={18} color={colors.mutedDark} style={{ marginRight: 8 }} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={isAr ? "بحث…" : tr("ntSearchPh")}
          placeholderTextColor={colors.muted}
          style={styles.search}
        />
        {q.trim() ? (
          <Pressable onPress={() => setQ("")} hitSlop={8} style={styles.clearBtn}>
            <LucideIcon name="x" size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      {/* Main editor area (fills screen; editor >= 70% height) */}
      {selected ? (
        <View style={[styles.editorWrap, { minHeight: minEditorH }]}>
          <View style={styles.noteMetaRow}>
            <TextInput
              value={selected.title ?? ""}
              onFocus={() => { if (selected.title === tr("ntUntitled")) updateNote(selected.id, { title: "" }); }}
              onChangeText={(t) => updateNote(selected.id, { title: t, updatedAt: Date.now() })}
              style={styles.title}
              placeholder={isAr ? "العنوان" : tr("ntTitle")}
              placeholderTextColor={colors.muted}
            />

            {/* Folder picker button INSIDE toolbar area (native, compact) */}
            <Pressable
              onPress={() => setPickFolderOpen(true)}
              style={styles.iconBtn}
              hitSlop={10}
            >
              <LucideIcon name="folder-open" size={18} color={colors.accent} />
            </Pressable>
            <Pressable onPress={() => setIconPickerOpen(true)} style={styles.iconBtn} hitSlop={10}>
              <LucideIcon name={((selected as any)?.icon as string) || "file-text"} size={18} color={colors.text} />
            </Pressable>
            <Pressable
              onPress={() => updateNote(selected.id, ({ pinned: !(selected as any)?.pinned, updatedAt: Date.now() } as any))}
              style={styles.iconBtn}
              hitSlop={10}
            >
              <LucideIcon name="pin" size={18} color={(selected as any)?.pinned ? colors.accent : colors.muted} />
            </Pressable>
            <Pressable onPress={() => setMetaSheetOpen(true)} style={styles.iconBtn} hitSlop={10}>
              <LucideIcon name="palette" size={18} color={colors.secondary} />
            </Pressable>
            <Pressable
              accessibilityLabel={isAr ? "تصدير الملاحظة (Word)" : "Export note"}
              onPress={() => void exportNoteDoc(String((selected as any)?.title || tr("ntNote")), draftHtml || selectedHtml)}
              style={styles.iconBtn}
              hitSlop={10}
            >
              <LucideIcon name="download" size={18} color={colors.text} />
            </Pressable>
            <Pressable
              accessibilityLabel={isAr ? "معاينة PDF" : tr("ntPdf")}
              onPress={() => void previewNotePdf(String((selected as any)?.title || tr("ntNote")), draftHtml || selectedHtml)}
              style={styles.pdfBtn}
              hitSlop={6}
            >
              <Text style={styles.pdfTxt}>{isAr ? "معاينة PDF" : tr("ntPdf")}</Text>
            </Pressable>
            <Pressable
              accessibilityLabel={isAr ? "تصدير PDF" : "Export PDF"}
              onPress={() => void exportNotePdf(String((selected as any)?.title || tr("ntNote")), draftHtml || selectedHtml)}
              style={styles.pdfBtn}
              hitSlop={6}
            >
              <Text style={styles.pdfTxt}>{isAr ? "تصدير PDF" : "Export PDF"}</Text>
            </Pressable>
          </View>

          <LinearGradient
            colors={coverColors ?? ["transparent", "transparent"]}
            style={styles.coverTop}
          />
          <View style={styles.editorCard}>
            <NotesWebViewEditor
              initialHtml={editorSeedHtml}
              rtlUi={isAr}
              onChange={(html) => {
                lastEditorHtmlRef.current = html;
                setDraftHtml(html);
              }}
            />
          </View>

          <View style={styles.footer}>
            <View style={styles.savedRow}>
              <LucideIcon name="cloud" size={14} color={colors.accent} style={{ marginRight: 6 }} />
              <Text style={styles.saved} numberOfLines={2}>
                Saved · {notePreview(stripHtml(draftHtml || selected.body || ""), 72)}
              </Text>
            </View>
            <View style={[styles.colorDot, { backgroundColor: (selected as any)?.color || colors.primary }]} />
            <Pressable
              onPress={() => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                deleteNote(selected.id);
                const next = filtered.filter((n) => n.id !== selected.id);
                setActive(next[0]?.id ?? null);
              }}
              hitSlop={10}
            >
              <Text style={styles.del}>{isAr ? "حذف" : tr("ntDelete")}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.empty}>
          <LucideIcon name="file-text" size={44} color={colors.muted} />
          <Text style={styles.emptyTitle}>{isAr ? "لم تُختر ملاحظة" : tr("ntNoSel")}</Text>
        </View>
      )}

      {/* Left sidebar drawer */}
      {drawerOpen ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="auto">
          <Pressable style={styles.drawerBackdrop} onPress={closeDrawer} />
          <Animated.View
            {...pan.panHandlers}
            style={[
              styles.drawer,
              {
                width: drawerW,
                transform: [{ translateX: drawerX }],
              },
              isAr
                ? { right: 0, borderLeftWidth: 1, borderLeftColor: colors.border }
                : { left: 0, borderRightWidth: 1, borderRightColor: colors.border },
            ]}
          >
            <View style={styles.drawerTop}>
              <Pressable
                onPress={() => setSidebarTab("folders")}
                style={[styles.drawerTab, sidebarTab === "folders" && styles.drawerTabOn]}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><LucideIcon name="folder" size={14} color={colors.text} /><Text style={[styles.drawerTabTxt, sidebarTab === "folders" && styles.drawerTabTxtOn]}>{tr("ntFolders")}</Text></View>
              </Pressable>
              <Pressable
                onPress={() => setSidebarTab("notes")}
                style={[styles.drawerTab, sidebarTab === "notes" && styles.drawerTabOn]}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><LucideIcon name="file-text" size={14} color={colors.text} /><Text style={[styles.drawerTabTxt, sidebarTab === "notes" && styles.drawerTabTxtOn]}>{tr("ntAll")}</Text></View>
              </Pressable>
            </View>

            {sidebarTab === "folders" ? (
              <ScrollView style={styles.drawerBody} showsVerticalScrollIndicator={false}>
                <View style={styles.drawerSectionRow}>
                  <Text style={styles.drawerSection}>{tr("ntFolders")}</Text>
                  <Pressable
                    onPress={() => {
                      setNewFolderParentId(null);
                      setNewFolderModal(true);
                    }}
                    hitSlop={10}
                  >
                    <LucideIcon name="plus" size={18} color={colors.primary} />
                  </Pressable>
                </View>

                <Pressable onPress={clearFolderFilter} style={[styles.sbRow, folderFilter === "all" && styles.sbRowOn]}>
                  <View style={styles.sbChevSpacer} />
                  <LucideIcon name="layout-grid" size={18} color={folderFilter === "all" ? colors.primary : colors.muted} style={{ marginRight: 10 }} />
                  <Text style={[styles.sbRowTxt, folderFilter === "all" && { color: colors.primary, fontFamily: fontFamily.bold }]}>
                    {tr("ntAll")}
                  </Text>
                  {list.length ? <Text style={styles.sbCount}>{list.length}</Text> : null}
                </Pressable>

                {renderSidebarFolders("root", 0)}
                <View style={{ height: 16 }} />
              </ScrollView>
            ) : (
              <ScrollView style={styles.drawerBody} showsVerticalScrollIndicator={false}>
                <View style={styles.drawerSectionRow}>
                  <Text style={styles.drawerSection}>{tr("ntNotes")}</Text>
                  <Pressable onPress={newNote} hitSlop={10}>
                    <LucideIcon name="plus-circle" size={18} color={colors.primary} />
                  </Pressable>
                </View>

                {filtered.length ? (
                  filtered.map((n) => {
                    const on = n.id === active;
                    const noteIcon = ((n as any).icon as string) || "file-text";
                    const noteColor = ((n as any).color as string) || colors.primary;
                    return (
                      <GlassCard 
                        key={n.id} 
                        onPress={() => selectNoteFromSidebar(n.id)} 
                        style={[styles.noteRowCard, on && styles.noteRowOn]}
                        elevated={on}
                      >
                        <View style={{ flexDirection: "row", alignItems: "center" }}>
                          <View
                            style={[
                              styles.noteCoverMini,
                              {
                                backgroundColor: String((n as any).cover || "").startsWith("linear-gradient") ? "rgba(99,102,241,0.16)" : "transparent",
                              },
                            ]}
                          >
                             {String((n as any).cover || "").startsWith("linear-gradient") && (
                               <LinearGradient 
                                 colors={gradientColors(String((n as any).cover)) || ["#4f46e5", "#0ea5e9"]} 
                                 style={StyleSheet.absoluteFillObject} 
                               />
                             )}
                          </View>
                          <LucideIcon name={noteIcon} size={18} color={on ? colors.primary : colors.muted} style={{ marginRight: 10 }} />
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.noteRowTitle, on && { color: colors.primary, fontFamily: fontFamily.bold }]} numberOfLines={1}>
                              {n.title || tr("ntUntitled")}
                            </Text>
                            <Text style={styles.noteRowSub} numberOfLines={1}>
                              {notePreview(stripHtml(String((n as any)?.html || (n as any)?.body || "")), 64)}
                            </Text>
                          </View>
                          {(n as any).pinned ? <LucideIcon name="pin" size={13} color={colors.accent} style={{ marginRight: 6 }} /> : null}
                          <View style={[styles.noteColorMini, { backgroundColor: noteColor }]} />
                        </View>
                      </GlassCard>
                    );
                  })
                ) : (
                  <View style={{ padding: 16 }}>
                    <Text style={{ color: colors.muted, fontFamily: fontFamily.regular }}>{tr("ntNoMatch")}</Text>
                  </View>
                )}
                <View style={{ height: 16 }} />
              </ScrollView>
            )}
          </Animated.View>
        </View>
      ) : null}

      {/* New folder modal (compact) */}
      <Modal visible={newFolderModal} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setNewFolderModal(false)} />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{tr("ntNewFolder")}</Text>
            <TextInput
              style={styles.modalInp}
              value={newFolderName}
              onChangeText={setNewFolderName}
              placeholder={tr("ntFolderName")}
              placeholderTextColor={colors.muted}
            />
            <Pressable onPress={addFolder} style={styles.modalOk}>
              <Text style={styles.modalOkTxt}>{tr("ntCreate")}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={renameFolderOpen} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setRenameFolderOpen(false)} />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{isAr ? "إعادة تسمية المجلد" : tr("ntRenFolder")}</Text>
            <TextInput
              style={styles.modalInp}
              value={renameFolderDraft}
              onChangeText={setRenameFolderDraft}
              placeholder={tr("ntFolderName")}
              placeholderTextColor={colors.muted}
              autoFocus
              onSubmitEditing={() => {
                const id = renameFolderId;
                const v = renameFolderDraft.trim();
                if (!id || !v) return;
                renameFolder(id, v);
                setRenameFolderOpen(false);
              }}
            />
            <Pressable
              onPress={() => {
                const id = renameFolderId;
                const v = renameFolderDraft.trim();
                if (!id || !v) return;
                renameFolder(id, v);
                setRenameFolderOpen(false);
              }}
              style={styles.modalOk}
            >
              <Text style={styles.modalOkTxt}>{isAr ? "حفظ" : tr("hbSave")}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={moveFolderOpen} transparent animationType="slide">
        <View style={styles.sheetWrap}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setMoveFolderOpen(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{isAr ? "نقل المجلد" : tr("ntMoveFolder")}</Text>
              <Pressable onPress={() => setMoveFolderOpen(false)} hitSlop={10}>
                <LucideIcon name="x" size={18} color={colors.muted} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Pressable
                onPress={() => {
                  if (!moveFolderId) return;
                  moveFolder(moveFolderId, null);
                  setMoveFolderOpen(false);
                }}
                style={styles.sheetRow}
              >
                <LucideIcon name="home" size={18} color={colors.accent} style={{ marginRight: 10 }} />
                <Text style={styles.sheetRowTxt}>{isAr ? "جذر (Root)" : tr("ntRoot")}</Text>
              </Pressable>

              {(() => {
                const renderTargets = (parentId: string, depth: number): React.ReactNode => {
                  const kids: any[] = (folderChildrenMap as any)[parentId] || [];
                  return kids
                    .filter((f) => f.id !== "notes_root")
                    .map((f: any) => {
                      const disabled = !moveFolderId || folderDescendants.has(f.id);
                      return (
                        <View key={f.id}>
                          <Pressable
                            disabled={disabled}
                            onPress={() => {
                              if (!moveFolderId) return;
                              moveFolder(moveFolderId, f.id);
                              setMoveFolderOpen(false);
                            }}
                            style={[styles.sheetRow, { paddingLeft: 8 + depth * 16 }, disabled && { opacity: 0.35 }]}
                          >
                            <LucideIcon name="folder" size={18} color={colors.muted} style={{ marginRight: 10 }} />
                            <Text style={styles.sheetRowTxt} numberOfLines={1}>
                              {folderLabel(f)}
                            </Text>
                            {disabled ? <Text style={styles.sheetHint}>{isAr ? "غير متاح" : tr("ntNotAllowed")}</Text> : null}
                          </Pressable>
                          {renderTargets(f.id, depth + 1)}
                        </View>
                      );
                    });
                };
                return renderTargets("root", 0);
              })()}
              <View style={{ height: 18 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={folderColorOpen} transparent animationType="slide">
        <View style={styles.sheetWrap}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setFolderColorOpen(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{isAr ? "لون المجلد" : tr("ntFolderColor")}</Text>
              <Pressable onPress={() => setFolderColorOpen(false)} hitSlop={10}>
                <LucideIcon name="x" size={18} color={colors.muted} />
              </Pressable>
            </View>
            <View style={styles.folderSwatches}>
              {FOLDER_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => {
                    if (!folderColorId) return;
                    setNotes((prev) => {
                      const v2 = (prev as any)?.version === 2 ? (prev as any) : { version: 2, notes: getNotes(prev as any), folders: getNotesFolderList(prev as any) };
                      return {
                        ...v2,
                        folders: (v2.folders || []).map((f: any) => (f.id === folderColorId ? { ...f, color: c } : f)),
                      };
                    });
                    setFolderColorOpen(false);
                    void Haptics.selectionAsync();
                  }}
                  style={[styles.folderSwatch, { backgroundColor: c }]}
                />
              ))}
            </View>
          </View>
        </View>
      </Modal>

      <IconPickerSheet
        visible={iconPickerOpen}
        current={((selected as any)?.icon as string) || "file-text"}
        onClose={() => setIconPickerOpen(false)}
        onSelect={(name) => {
          if (!selected) return;
          updateNote(selected.id, { ...( { icon: name } as any), updatedAt: Date.now() } as any);
          setIconPickerOpen(false);
        }}
      />

      <Modal visible={metaSheetOpen} transparent animationType="slide">
        <View style={styles.sheetWrap}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setMetaSheetOpen(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{tr("ntAppearance")}</Text>
              <Pressable onPress={() => setMetaSheetOpen(false)} hitSlop={10}>
                <LucideIcon name="x" size={18} color={colors.muted} />
              </Pressable>
            </View>
            <Text style={styles.pickerLabel}>{tr("ntColorPlain")}</Text>
            <View style={styles.swatches}>
              {NOTE_COLORS.filter((x) => x !== "transparent").map((c) => (
                <Pressable
                  key={c}
                  onPress={() => {
                    if (!selected) return;
                    updateNote(selected.id, { ...( { color: c } as any), updatedAt: Date.now() } as any);
                  }}
                  style={[styles.swatch, { backgroundColor: c }]}
                />
              ))}
            </View>
            <Text style={styles.pickerLabel}>{tr("ntCover")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {COVER_TEMPLATES.map((cv) => (
                <Pressable
                  key={cv}
                  onPress={() => {
                    if (!selected) return;
                    updateNote(selected.id, { ...( { cover: cv } as any), updatedAt: Date.now() } as any);
                  }}
                  style={styles.coverChip}
                >
                  <LinearGradient colors={gradientColors(cv) ?? ["#4f46e5", "#0ea5e9"]} style={StyleSheet.absoluteFillObject} />
                </Pressable>
              ))}
            </ScrollView>
            <Pressable
              onPress={() => {
                if (!selected) return;
                updateNote(selected.id, ({ color: undefined, cover: undefined } as any));
                setMetaSheetOpen(false);
              }}
              style={styles.resetBtn}
            >
              <Text style={styles.resetTxt}>{tr("ntResetStyle")}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Folder picker bottom sheet (compact) */}
      <Modal visible={pickFolderOpen} transparent animationType="slide">
        <View style={styles.sheetWrap}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setPickFolderOpen(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{tr("ntMoveNote")}</Text>
            <Pressable onPress={() => setPickFolderOpen(false)} hitSlop={10}>
                <LucideIcon name="x" size={18} color={colors.muted} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Pressable onPress={() => assignFolder(undefined)} style={styles.sheetRow}>
                <LucideIcon name="minus-circle" size={18} color={colors.muted} style={{ marginRight: 10 }} />
                <Text style={styles.sheetRowTxt}>None</Text>
              </Pressable>
              {nfFolders.map((f: any) => (
                <Pressable key={f.id} onPress={() => assignFolder(f.id)} style={styles.sheetRow}>
                  <LucideIcon name="folder" size={18} color={colors.accent} style={{ marginRight: 10 }} />
                  <Text style={styles.sheetRowTxt} numberOfLines={1}>
                    {folderLabel(f)}
                  </Text>
                </Pressable>
              ))}
              <View style={{ height: 18 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = lazySheet(() => ({
  screen: { flex: 1, backgroundColor: screenBg() },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 10,
    paddingHorizontal: space.lg,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  menuTxt: { color: colors.text, fontSize: 18, marginTop: -1 },
  headerTitle: { fontFamily: fontFamily.extrabold, fontSize: 18, color: colors.text },
  headerSub: { fontFamily: fontFamily.regular, fontSize: 12, color: colors.muted, marginTop: 1 },
  headerAction: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space.lg,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.white10,
    backgroundColor: colors.bg,
  },
  search: {
    flex: 1,
    fontFamily: fontFamily.regular,
    color: colors.text,
    paddingVertical: 8,
  },
  clearBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },

  editorWrap: { flex: 1, paddingHorizontal: space.lg, paddingTop: 10, paddingBottom: 10 },
  noteMetaRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10, rowGap: 8 },
  title: {
    flexGrow: 1,
    flexBasis: "100%",
    minWidth: 0,
    fontFamily: fontFamily.bold,
    fontSize: 20,
    color: colors.text,
    borderBottomWidth: 1,
    borderColor: colors.white10,
    paddingVertical: 8,
  },
  pdfBtn: { height: 40, paddingHorizontal: 12, borderRadius: radius.md, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  pdfTxt: { color: colors.text, fontFamily: fontFamily.semibold, fontSize: 12 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  editorCard: {
    flex: 1,
    marginTop: 8,
    minHeight: Math.round(SCREEN_H * 0.7),
    borderRadius: radius.md,
    overflow: "hidden",
  },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10, marginBottom: 10 },
  coverTop: { height: 38, borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md, marginTop: 8, marginBottom: -8 },
  savedRow: { flex: 1, flexDirection: "row", alignItems: "center", marginRight: 12 },
  saved: { fontFamily: fontFamily.regular, fontSize: 11, color: colors.muted, flex: 1 },
  colorDot: { width: 10, height: 10, borderRadius: 99, marginHorizontal: 8 },
  del: { fontFamily: fontFamily.semibold, fontSize: 13, color: colors.danger },

  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  emptyEmoji: { fontSize: 44, marginBottom: 8 },
  emptyTitle: { fontFamily: fontFamily.bold, fontSize: 18, color: colors.text },

  drawerBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.45)" },
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    paddingTop: 46,
  },
  drawerTop: { flexDirection: "row", paddingHorizontal: 12, gap: 8, marginBottom: 10 },
  drawerTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  drawerTabOn: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  drawerTabTxt: { fontFamily: fontFamily.semibold, color: colors.muted, fontSize: 13 },
  drawerTabTxtOn: { color: colors.primary },
  drawerBody: { paddingHorizontal: 12 },
  drawerSectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6, marginBottom: 6, paddingHorizontal: 6 },
  drawerSection: { fontFamily: fontFamily.bold, fontSize: 12, color: colors.muted, textTransform: "uppercase", letterSpacing: 0.6 },

  noteRowCard: {
    marginHorizontal: 8,
    marginBottom: 8,
    padding: 12,
    borderRadius: radius.md,
  },
  noteRowOn: {
    borderColor: colors.primary,
    backgroundColor: "rgba(99, 102, 241, 0.08)",
  },
  noteRowTitle: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.text },
  noteRowSub: { fontSize: 11, fontFamily: fontFamily.regular, color: colors.muted, marginTop: 2 },
  noteCoverMini: { width: 4, height: 24, borderRadius: 2, marginRight: 8, overflow: "hidden" },
  noteColorMini: { width: 6, height: 6, borderRadius: 3, marginLeft: 4 },
  
  sbRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingRight: 16 },
  sbRowOn: { backgroundColor: "rgba(255,255,255,0.03)" },
  sbRowTxt: { flex: 1, color: colors.text, fontFamily: fontFamily.medium, fontSize: 14 },
  sbCount: {
    fontFamily: fontFamily.semibold,
    fontSize: 11,
    color: colors.muted,
    backgroundColor: colors.white10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
    marginLeft: 8,
  },
  sbChevBtn: { width: 24, height: 24, alignItems: "center", justifyContent: "center", marginRight: 4 },
  sbChevSpacer: { width: 28 },
  sbChev: { color: colors.muted, fontSize: 11, marginTop: 1 },

  modalWrap: { flex: 1, justifyContent: "center", padding: 24 },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  modalBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { fontFamily: fontFamily.bold, fontSize: 18, color: colors.text, marginBottom: 12 },
  modalInp: {
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: radius.md,
    padding: 12,
    color: colors.text,
    fontFamily: fontFamily.regular,
    marginBottom: 14,
  },
  modalOk: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, alignItems: "center" },
  modalOkTxt: { fontFamily: fontFamily.bold, color: "#fff" },

  sheetWrap: { flex: 1, justifyContent: "flex-end" },
  sheetBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.55)" },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingTop: 12,
    maxHeight: Math.round(SCREEN_H * 0.55),
  },
  sheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4, paddingBottom: 10 },
  sheetTitle: { fontFamily: fontFamily.bold, fontSize: 14, color: colors.text },
  sheetRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 8, borderRadius: radius.md },
  sheetRowTxt: { fontFamily: fontFamily.medium, color: colors.text, fontSize: 14, flex: 1 },
  sheetHint: { fontFamily: fontFamily.medium, color: colors.muted, fontSize: 12 },
  pickerLabel: { color: colors.muted, fontFamily: fontFamily.semibold, fontSize: 12, marginBottom: 8, marginTop: 6 },
  swatches: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 10 },
  swatch: { width: 24, height: 24, borderRadius: 99 },
  coverChip: { width: 76, height: 40, borderRadius: 10, overflow: "hidden", marginRight: 8, borderWidth: 1, borderColor: colors.border },
  resetBtn: { marginTop: 12, alignItems: "center", paddingVertical: 10 },
  resetTxt: { color: colors.secondary, fontFamily: fontFamily.bold, fontSize: 13 },

  folderSwatches: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 6 },
  folderSwatch: { width: 26, height: 26, borderRadius: 99, borderWidth: 2, borderColor: "rgba(255,255,255,0.25)" },
}));

function gradientColors(s: string): [string, string] | null {
  if (!s || !s.startsWith("linear-gradient")) return null;
  const matches = s.match(/#(?:[0-9a-fA-F]{3}){1,2}/g) || [];
  if (matches.length >= 2 && matches[0] && matches[1]) return [matches[0], matches[1]];
  return null;
}

function stripHtml(s: string): string {
  if (!s) return "";
  return s
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h1|h2|h3|h4|h5|h6|blockquote)>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\s+/g, " ")
    .trim();
}

