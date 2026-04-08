import React, { useState, useMemo } from "react";
import { LucideIcon } from "./icons/Icons";

/**
 * MovePickerModal — Professional multi-level picker for move/copy operations.
 *
 * Props:
 *   open          — boolean
 *   onClose       — () => void
 *   mode          — "move" | "copy"
 *   targetType    — "folder" | "course" | "section"
 *       "folder"  → pick Folder + Page (for moving a course)
 *       "course"  → pick Folder + Page + Course (for moving a section)
 *       "section" → pick Folder + Page + Course + Section (for moving a task)
 *   folders       — array of { id, name, color }
 *   folderPages   — array of { id, name, nameAr, nameEn, folderId, pageType }
 *   courseDefs    — array of { id, name, folderId, pageId, sessions, color }
 *   cs, accent, isMobile, lang
 *   onSelect      — ({ folderId, pageId, courseId, sessionIndex, newSectionName }) => void
 *   excludeCourseId   — optional: hide this course from the list
 *   excludeSessionKey — optional: "courseId_si" to hide from section list
 */
export function MovePickerModal({
  open, onClose, mode = "move", targetType = "section",
  folders = [], folderPages = [], courseDefs = [],
  cs, accent, isMobile, lang,
  onSelect, excludeCourseId, excludeSessionKey,
  title: customTitle
}) {
  const isAr = lang === "ar";
  const [level, setLevel] = useState(0); // 0=folders, 1=pages, 2=courses, 3=sections
  const [selectedFolderId, setSelectedFolderId] = useState(null);
  const [selectedPageId, setSelectedPageId] = useState(null);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [addingSectionName, setAddingSectionName] = useState("");
  const [showAddSection, setShowAddSection] = useState(false);
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [addingCourseName, setAddingCourseName] = useState("");

  const maxLevel = targetType === "folder" ? 1 : targetType === "course" ? 2 : 3;
  const modeLabel = mode === "copy" ? (isAr ? "نسخ" : "Copy") : (isAr ? "نقل" : "Move");
  const modalTitle = customTitle || (
    targetType === "folder" ? `${modeLabel} ${isAr ? "إلى فولدر" : "to Folder"}`
    : targetType === "course" ? `${modeLabel} ${isAr ? "إلى كورس" : "to Course"}`
    : `${modeLabel} ${isAr ? "إلى سكشن" : "to Section"}`
  );

  // Data for each level
  const pagesForFolder = useMemo(() =>
    (folderPages || []).filter(p => {
      const fid = p.folderId || "my_life";
      const sid = selectedFolderId || "my_life";
      return fid === sid && (p.pageType === "tasks" || p.pageType === "courses");
    }),
    [folderPages, selectedFolderId]
  );

  const coursesForPage = useMemo(() => {
    // Special case: Tasks Interface courses (folderId is null or 'global')
    if (selectedFolderId === '__tasks_interface__') {
      return (courseDefs || []).filter(c => {
        if (excludeCourseId && c.id === excludeCourseId) return false;
        return c.folderId === null || c.folderId === 'global';
      });
    }
    return (courseDefs || []).filter(c => {
      if (excludeCourseId && c.id === excludeCourseId) return false;
      const cFolder = c.folderId || 'my_life';
      const sFolder = selectedFolderId || 'my_life';
      if (cFolder === null || cFolder === 'global') return false; // exclude tasks-interface courses from folder views
      if (cFolder !== sFolder) return false;
      if (selectedPageId && c.pageId) return c.pageId === selectedPageId;
      return true;
    });
  }, [courseDefs, selectedFolderId, selectedPageId, excludeCourseId]);

  const selectedCourse = useMemo(() =>
    (courseDefs || []).find(c => c.id === selectedCourseId),
    [courseDefs, selectedCourseId]
  );

  const sessionsForCourse = useMemo(() => {
    if (!selectedCourse) return [];
    return (selectedCourse.sessions || []).map((s, i) => ({
      ...s, _index: i,
      _key: `${selectedCourseId}_${i}`,
    })).filter(s => s._key !== excludeSessionKey);
  }, [selectedCourse, selectedCourseId, excludeSessionKey]);

  if (!open) return null;

  // Breadcrumb
  const breadcrumb = [];
  if (level >= 0) breadcrumb.push({ label: isAr ? "الفولدرات" : "Folders", lvl: 0 });
  if (level >= 1 && selectedFolderId) {
    if (selectedFolderId === '__tasks_interface__') {
      breadcrumb.push({ label: isAr ? 'واجهة التاسكات' : 'Tasks Interface', lvl: 1 });
    } else {
      const f = folders.find(x => x.id === selectedFolderId);
      breadcrumb.push({ label: f?.name || selectedFolderId, lvl: 1 });
    }
  }
  if (level >= 2 && selectedPageId) {
    const p = pagesForFolder.find(x => x.id === selectedPageId);
    breadcrumb.push({ label: (isAr ? p?.nameAr : p?.nameEn) || p?.name || "Page", lvl: 2 });
  }
  if (level >= 3 && selectedCourseId) {
    breadcrumb.push({ label: selectedCourse?.name || "Course", lvl: 3 });
  }

  const goBack = () => {
    if (level > 0) setLevel(level - 1);
    else onClose();
  };

  const handleSelectFolder = (fid) => {
    setSelectedFolderId(fid);
    // Tasks Interface: for folder-level targets, select immediately
    if (fid === '__tasks_interface__' && maxLevel === 1) {
      onSelect({ folderId: null, pageId: null });
      resetAndClose();
      return;
    }
    // Tasks Interface: for deeper targets, skip pages level and go straight to courses
    if (fid === '__tasks_interface__' && maxLevel >= 2) {
      setSelectedPageId(null);
      setLevel(2);
      return;
    }
    if (maxLevel === 1) {
      // For course move: go to pages
    }
    setLevel(1);
  };

  const handleSelectPage = (pid) => {
    setSelectedPageId(pid);
    if (maxLevel === 1) {
      onSelect({ folderId: selectedFolderId, pageId: pid });
      resetAndClose();
      return;
    }
    setLevel(2);
  };

  const handleSelectCourse = (cid) => {
    setSelectedCourseId(cid);
    if (maxLevel === 2) {
      onSelect({ folderId: selectedFolderId, pageId: selectedPageId, courseId: cid });
      resetAndClose();
      return;
    }
    setLevel(3);
  };

  const handleSelectSection = (si) => {
    onSelect({
      folderId: selectedFolderId, pageId: selectedPageId,
      courseId: selectedCourseId, sessionIndex: si
    });
    resetAndClose();
  };

  const handleAddSection = () => {
    const v = addingSectionName.trim();
    if (!v) return;
    onSelect({
      folderId: selectedFolderId, pageId: selectedPageId,
      courseId: selectedCourseId, newSectionName: v
    });
    resetAndClose();
  };

  const resetAndClose = () => {
    setLevel(0);
    setSelectedFolderId(null);
    setSelectedPageId(null);
    setSelectedCourseId(null);
    setAddingSectionName("");
    setShowAddSection(false);
    setIsAddingCourse(false);
    setAddingCourseName("");
    onClose();
  };

  const itemStyle = {
    width: "100%", display: "flex", alignItems: "center", gap: 12,
    padding: "12px 16px", border: "none", background: "transparent",
    color: cs.text, cursor: "pointer", borderRadius: 12, textAlign: "left",
    fontSize: isMobile ? "var(--mob-font-lg)" : 14, transition: "all 0.15s",
    fontWeight: 500
  };

  const hoverIn = e => { e.currentTarget.style.background = cs.surface; e.currentTarget.style.transform = "translateX(4px)"; };
  const hoverOut = e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.transform = "none"; };

  const renderLevel = () => {
    // Level 0: Folders
    if (level === 0) {
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {/* Tasks Interface option */}
          <button onClick={() => handleSelectFolder('__tasks_interface__')}
            onMouseEnter={hoverIn} onMouseLeave={hoverOut} style={itemStyle}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: '#3b82f618',
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <LucideIcon name="clipboard-list" size={16} color={'#3b82f6'} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{isAr ? 'واجهة التاسكات' : 'Tasks Interface'}</div>
              <div style={{ fontSize: 11, color: cs.muted, marginTop: 1 }}>
                {(courseDefs || []).filter(c => c.folderId === null || c.folderId === 'global').length} {isAr ? 'كورس' : 'courses'}
              </div>
            </div>
            <LucideIcon name="chevron-right" size={16} color={cs.muted} />
          </button>

          {/* Divider */}
          <div style={{ height: 1, background: cs.border + '22', margin: '4px 12px' }} />

          {/* Folders */}
          {folders.map(f => (
            <button key={f.id} onClick={() => handleSelectFolder(f.id)}
              onMouseEnter={hoverIn} onMouseLeave={hoverOut} style={itemStyle}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: (f.color || accent) + "18",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <LucideIcon name="folder" size={16} color={f.color || accent} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</div>
                <div style={{ fontSize: 11, color: cs.muted, marginTop: 1 }}>
                  {(courseDefs || []).filter(c => (c.folderId || 'my_life') === f.id && c.folderId !== null && c.folderId !== 'global').length} {isAr ? 'كورس' : 'courses'}
                </div>
              </div>
              <LucideIcon name="chevron-right" size={16} color={cs.muted} />
            </button>
          ))}
          {!folders.length && (
            <div style={{ textAlign: "center", padding: "24px 0", fontSize: 13, color: cs.muted }}>
              {isAr ? "لا توجد فولدرات" : "No folders available"}
            </div>
          )}
        </div>
      );
    }

    // Level 1: Pages
    if (level === 1) {
      const pages = pagesForFolder;
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {maxLevel >= 2 && pages.length === 0 && (
            <button onClick={() => { setSelectedPageId(null); setLevel(2); }}
              onMouseEnter={hoverIn} onMouseLeave={hoverOut} style={itemStyle}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: accent + "18",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <LucideIcon name="list" size={16} color={accent} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{isAr ? "كل الكورسات" : "All Courses"}</div>
                <div style={{ fontSize: 11, color: cs.muted }}>{isAr ? "عرض كل الكورسات في هذا الفولدر" : "Show all courses in this folder"}</div>
              </div>
              <LucideIcon name="chevron-right" size={16} color={cs.muted} />
            </button>
          )}
          {pages.map(p => (
            <button key={p.id} onClick={() => handleSelectPage(p.id)}
              onMouseEnter={hoverIn} onMouseLeave={hoverOut} style={itemStyle}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: accent + "12",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <LucideIcon name={p.pageType === "courses" ? "library" : "file-text"} size={16} color={accent} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {isAr ? (p.nameAr || p.name) : (p.nameEn || p.name)}
                </div>
                <div style={{ fontSize: 11, color: cs.muted, marginTop: 1 }}>{p.pageType || "tasks"}</div>
              </div>
              {maxLevel > 1 ? <LucideIcon name="chevron-right" size={16} color={cs.muted} />
                : <LucideIcon name="check" size={16} color={accent} />}
            </button>
          ))}
        </div>
      );
    }

    // Level 2: Courses
    if (level === 2) {
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {!isAddingCourse ? (
            <button onClick={() => setIsAddingCourse(true)}
              onMouseEnter={hoverIn} onMouseLeave={hoverOut} style={itemStyle}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: accent + "18",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, border: `1px dashed ${accent}` }}>
                <LucideIcon name="plus" size={16} color={accent} />
              </div>
              <div style={{ flex: 1, fontWeight: 600, color: accent }}>
                {isAr ? "إنشاء كورس جديد" : "Create new course"}
              </div>
            </button>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: cs.surface, borderRadius: 12, border: `1px solid ${accent}55` }}>
              <input
                autoFocus
                placeholder={isAr ? "اسم الكورس..." : "Course name..."}
                value={addingCourseName}
                onChange={e => setAddingCourseName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && addingCourseName.trim()) {
                    onSelect({
                       folderId: selectedFolderId === '__tasks_interface__' ? null : selectedFolderId,
                       pageId: selectedPageId,
                       newCourseName: addingCourseName.trim()
                    });
                    resetAndClose();
                  } else if (e.key === "Escape") {
                    setIsAddingCourse(false);
                    setAddingCourseName("");
                  }
                }}
                style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 13 }}
              />
              <button disabled={!addingCourseName.trim()} onClick={() => {
                if (addingCourseName.trim()) {
                  onSelect({
                     folderId: selectedFolderId === '__tasks_interface__' ? null : selectedFolderId,
                     pageId: selectedPageId,
                     newCourseName: addingCourseName.trim()
                  });
                  resetAndClose();
                }
              }} style={{ background: addingCourseName.trim() ? accent : cs.border, border: "none", padding: "4px 8px", borderRadius: 6, color: "#fff", cursor: addingCourseName.trim() ? "pointer" : "not-allowed" }}>
                 <LucideIcon name="check" size={14} />
              </button>
              <button onClick={() => { setIsAddingCourse(false); setAddingCourseName(""); }} style={{ background: cs.border, border: "none", padding: "4px 8px", borderRadius: 6, color: cs.text, cursor: "pointer" }}>
                 <LucideIcon name="x" size={14} />
              </button>
            </div>
          )}
          {coursesForPage.map(c => (
            <button key={c.id} onClick={() => handleSelectCourse(c.id)}
              onMouseEnter={hoverIn} onMouseLeave={hoverOut} style={itemStyle}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: (c.color || accent) + "22",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <LucideIcon name="book-open" size={16} color={c.color || accent} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</div>
                <div style={{ fontSize: 11, color: cs.muted, marginTop: 1 }}>
                  {(c.sessions || []).length} {isAr ? "سكشن" : "sections"}
                </div>
              </div>
              {maxLevel > 2 ? <LucideIcon name="chevron-right" size={16} color={cs.muted} />
                : <LucideIcon name="check" size={16} color={accent} />}
            </button>
          ))}
          {!coursesForPage.length && (
            <div style={{ textAlign: "center", padding: "24px 0", fontSize: 13, color: cs.muted }}>
              {isAr ? "لا توجد كورسات هنا" : "No courses here"}
            </div>
          )}
        </div>
      );
    }

    // Level 3: Sections
    if (level === 3) {
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {sessionsForCourse.map((s, i) => (
            <button key={s._key} onClick={() => handleSelectSection(s._index)}
              onMouseEnter={hoverIn} onMouseLeave={hoverOut} style={itemStyle}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: (selectedCourse?.color || accent) + "22",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                fontSize: 12, fontWeight: 700, color: selectedCourse?.color || accent }}>
                {s._index + 1}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</div>
                <div style={{ fontSize: 11, color: cs.muted, marginTop: 1 }}>
                  {(s?.subtasks || s?.subs || []).length} {isAr ? "مهمة" : "tasks"}
                </div>
              </div>
              <LucideIcon name="check" size={16} color={accent} />
            </button>
          ))}

          {/* Add new section */}
          {showAddSection ? (
            <div style={{ display: "flex", gap: 8, padding: "8px 16px", alignItems: "center" }}>
              <input
                autoFocus
                value={addingSectionName}
                onChange={e => setAddingSectionName(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") handleAddSection(); if (e.key === "Escape") setShowAddSection(false); }}
                placeholder={isAr ? "اسم السكشن الجديد..." : "New section name..."}
                style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 8, padding: "9px 12px", color: cs.text, fontSize: 13, outline: "none" }}
              />
              <button onClick={handleAddSection} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "9px 14px", cursor: "pointer", fontWeight: 700, fontSize: 13 }}>
                {isAr ? "إضافة" : "Add"}
              </button>
            </div>
          ) : (
            <button onClick={() => setShowAddSection(true)}
              onMouseEnter={hoverIn} onMouseLeave={hoverOut}
              style={{ ...itemStyle, color: accent, fontWeight: 600 }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", border: `2px dashed ${accent}55`,
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <LucideIcon name="plus" size={14} color={accent} />
              </div>
              <span>{isAr ? "إضافة سكشن جديد" : "Add New Section"}</span>
            </button>
          )}
        </div>
      );
    }
  };

  return (
    <div onClick={resetAndClose} style={{
      position: "fixed", inset: 0, zIndex: 9995,
      background: "rgba(0,0,0,0.5)", backdropFilter: "blur(6px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      animation: "fadeIn 0.15s ease-out"
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "min(440px, 92vw)", maxHeight: "75vh",
        background: cs.card, border: `1px solid ${cs.border}`,
        borderRadius: 20, overflow: "hidden",
        boxShadow: "0 24px 80px rgba(0,0,0,0.5)",
        display: "flex", flexDirection: "column",
        animation: "scaleIn 0.2s ease-out"
      }}>
        {/* Header */}
        <div style={{
          padding: "18px 20px 14px", borderBottom: `1px solid ${cs.border}44`,
          display: "flex", alignItems: "center", gap: 12
        }}>
          <button onClick={level > 0 ? goBack : resetAndClose} style={{
            width: 34, height: 34, borderRadius: 10, border: `1px solid ${cs.border}`,
            background: cs.surface, color: cs.text, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0
          }}>
            <LucideIcon name={level > 0 ? "arrow-left" : "x"} size={16} />
          </button>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: cs.text }}>{modalTitle}</div>
            {/* Breadcrumb */}
            <div style={{ display: "flex", gap: 4, alignItems: "center", marginTop: 4, flexWrap: "wrap" }}>
              {breadcrumb.map((b, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <LucideIcon name="chevron-right" size={10} color={cs.muted} />}
                  <button
                    onClick={() => setLevel(b.lvl)}
                    style={{
                      background: i === breadcrumb.length - 1 ? accent + "18" : "transparent",
                      border: "none", borderRadius: 6, padding: "2px 8px",
                      color: i === breadcrumb.length - 1 ? accent : cs.muted,
                      fontSize: 11, fontWeight: 600, cursor: "pointer",
                      whiteSpace: "nowrap"
                    }}
                  >{b.label}</button>
                </React.Fragment>
              ))}
            </div>
          </div>
          <div style={{
            padding: "4px 12px", borderRadius: 8,
            background: mode === "copy" ? "#3b82f622" : accent + "18",
            color: mode === "copy" ? "#3b82f6" : accent,
            fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5
          }}>
            {modeLabel}
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "8px 6px", minHeight: 120 }}>
          {renderLevel()}
        </div>

        {/* Footer */}
        <div style={{
          padding: "12px 20px", borderTop: `1px solid ${cs.border}22`,
          display: "flex", justifyContent: "flex-end", gap: 8
        }}>
          <button onClick={resetAndClose} style={{
            padding: "8px 20px", borderRadius: 10, border: `1px solid ${cs.border}`,
            background: "transparent", color: cs.muted, cursor: "pointer",
            fontSize: 13, fontWeight: 600
          }}>
            {isAr ? "إلغاء" : "Cancel"}
          </button>
        </div>
      </div>
    </div>
  );
}
