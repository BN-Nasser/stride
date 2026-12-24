import { flattenSubtasks, toggleSubDeep, removeSubDeep, addSubDeep, calculateProgressDeep, toggleCollapseDeep } from "../utils/subtasks";
import { makeSubId } from "../utils/helpers";
import { ICON_POOL } from "../config/appData";

export function useCourseActions(S) {
  const {
    COURSES, progress, setProgress, subProg, setSubProg,
    courseDefs, setCourseDefs, ROOT_CONTENT_FOLDER_ID, ACCENTS,
    newCourseInlineName, setNewCourseInlineName, activeFolderId, ROOT_MY_LIFE_ID,
    editingSessionRef, setEditingSessionRef, editingSessionName, setEditingSessionName,
    editingSubtaskRef, setEditingSubtaskRef, editingSubtaskName, setEditingSubtaskName,
    editingCourseId, setEditingCourseId, editingCourseName, setEditingCourseName,
    setCourseCtxMenu, setCourseCtxMode, setCourseCtxInput, setCourseCtxCal,
    setCourseCtxCalMonth, setCourseCtxCalMode, setSessionCtxMenu, setSessionCtxMode,
    subtaskCtxMenu, setSubtaskCtxMenu,
    TODAY, setGentleTaskNotice, settings,
    tasks, setTasks, folders, folderPages,
  } = S;

  const getCur = cid => {
    const c = COURSES.find(x => x.id === cid);
    if (!c) return null;
    const d = progress[cid] || 0;
    if (d >= c.sessions.length) return null;
    return { index: d, session: c.sessions[d] };
  };

  const getSub = (cid, si) => {
    const c = COURSES.find(x => x.id === cid);
    if (!c) return null;
    const key = `${cid}_${si}`;
    const sess = c?.sessions?.[si];
    if (!sess) return null;
    const leaves = flattenSubtasks(sess.subtasks || sess.subs || []);
    const d = subProg[key] || 0;
    if (d >= leaves.length) return null;
    return { index: d, name: leaves[d].title };
  };

  const isDoneS = (cid, si) => {
    const p = progress[cid];
    if (Array.isArray(p)) return p.includes(si);
    return (p || 0) > si;
  };
  const isDoneSub = (cid, si, xi) => (subProg[`${cid}_${si}`] || 0) > xi;

  const checkCourseCompletion = (cid, doneList) => {
    const c = COURSES.find(x => x.id === cid);
    if (!c || !c.sessions) return;
    const sLen = (c.sessions || []).filter(Boolean).length;
    if (Array.isArray(doneList) && doneList.length >= sLen && sLen > 0 && !c.done) {
      const todayStr = TODAY || new Date().toISOString().slice(0, 10);
      setCourseDefs(prev => (prev || []).map(cd => 
        cd.id === cid ? { ...cd, done: true, completedOn: todayStr, completedAt: Date.now() } : cd
      ));
      const msg = settings?.lang === 'ar' 
        ? `أتممت كورس "${c.name}" بالكامل!` 
        : `Course "${c.name}" completed!`;
      if (setGentleTaskNotice) setGentleTaskNotice(msg);
    }
  };

  const doSub = (cid, si, subId) => {
    const c = COURSES.find(x => x.id === cid);
    if (!c) return;
    setCourseDefs(prev => (prev || []).map(course => {
      if (course.id !== cid) return course;
      const sessions = [...(course.sessions || [])];
      const sess = sessions[si];
      if (!sess) return course;
      
      const newSubs = toggleSubDeep(sess.subtasks || sess.subs || [], subId);
      sessions[si] = { ...sess, subtasks: newSubs };
      
      // Auto-mark session done if all children done? 
      // For now, let's keep progress tracking based on leaf completion
      const res = calculateProgressDeep(newSubs);
      const isCurrentlyDone = (progress[cid] || 0) > si;
      if (res.total > 0 && res.done === res.total && !isCurrentlyDone) {
        setTimeout(() => markSessionDone(cid, si), 50);
      } else if (res.total > 0 && res.done < res.total && isCurrentlyDone) {
        setTimeout(() => markSessionDone(cid, si), 50);
      }

      return { ...course, sessions };
    }));
  };

  const markSessionDone = (cid, si) => {
    setSubProg(prev => ({ ...prev, [`${cid}_${si}`]: 0 }));
    setProgress(prev => {
      const cur = prev[cid] || [];
      let nextArr = [];
      if (!Array.isArray(cur)) {
        const num = typeof cur === "number" ? cur : 0;
        const base = Array.from({ length: num }, (_, i) => i);
        if (base.includes(si)) nextArr = base.filter(x => x !== si);
        else nextArr = [...base, si];
      } else {
        if (cur.includes(si)) nextArr = cur.filter(x => x !== si);
        else nextArr = [...cur, si];
      }
      
      // Check completion with the new state
      setTimeout(() => checkCourseCompletion(cid, nextArr), 50);
      return { ...prev, [cid]: nextArr };
    });
  };

  const undo = cid => {
    const c = COURSES.find(x => x.id === cid);
    if (!c || !c.sessions) return;

    // If course was marked done, unmark it
    if (c.done) {
      setCourseDefs(prev => (prev || []).map(cd => 
        cd.id === cid ? { ...cd, done: false, completedOn: null, completedAt: null } : cd
      ));
    }

    const sessionIdx = progress[cid] || 0;
    const activeIdx = Math.min(sessionIdx, (c.sessions.length || 1) - 1);
    const sess = c.sessions[activeIdx];
    if (!sess) return;
    
    const activeKey = `${cid}_${activeIdx}`;
    const activeSub = subProg[activeKey] || 0;

    if (activeSub > 0) {
      setSubProg(p => ({ ...p, [activeKey]: activeSub - 1 }));
      return;
    }

    if (sessionIdx > 0) {
      const prevIdx = sessionIdx - 1;
      const prevSess = c.sessions[prevIdx];
      if (!prevSess) return;
      const prevLeaves = flattenSubtasks(prevSess.subtasks || prevSess.subs || []).length;
      setProgress(p => ({ ...p, [cid]: prevIdx }));
      setSubProg(p => ({ ...p, [`${cid}_${prevIdx}`]: Math.max(prevLeaves - 1, 0) }));
    }
  };

  const toggleSubCollapse = (cid, si, subId) => {
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = [...(c.sessions || [])];
      sessions[si] = { ...sessions[si], subtasks: toggleCollapseDeep(sessions[si].subtasks || sessions[si].subs || [], subId) };
      return { ...c, sessions };
    }));
  };

  const toggleSessionCollapse = (cid, si) => {
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = [...(c.sessions || [])];
      sessions[si] = { ...sessions[si], collapsed: !sessions[si].collapsed };
      return { ...c, sessions };
    }));
  };

  const addCourse = (name, folderId = ROOT_CONTENT_FOLDER_ID, pageId = null) => {
    // Ids must be plain strings: a click handler wired as onClick={addInlineCourse}
    // passes the MouseEvent as pageId, which made the course object circular,
    // JSON.stringify threw in persist(), and the course never reached disk.
    if (typeof folderId !== "string" || !folderId) folderId = ROOT_CONTENT_FOLDER_ID;
    if (typeof pageId !== "string" || !pageId) pageId = null;
    const id = `course_${Date.now()}`;
    const allIcons = Object.values(ICON_POOL).flat();
    const randomIcon = allIcons[Math.floor(Math.random() * allIcons.length)] || id;
    const course = {
      id,
      name,
      nameEn: name,
      nameAr: name,
      iconKey: randomIcon,
      color: ACCENTS[Math.floor(Math.random() * ACCENTS.length)].color,
      folderId,
      pageId,
      locked: false,
      sessions: [{ name: "Session 1", subtasks: [] }],
    };
    setCourseDefs(p => [...p, course]);
  };

  const addInlineCourse = (pageId = null, overrideFolderId = undefined) => {
    if (typeof pageId !== "string" || !pageId) pageId = null;
    if (overrideFolderId !== undefined && overrideFolderId !== null && typeof overrideFolderId !== "string") overrideFolderId = undefined;
    const v = (newCourseInlineName || "").trim();
    if (!v) return;
    addCourse(v, overrideFolderId !== undefined ? overrideFolderId : (activeFolderId || ROOT_MY_LIFE_ID), pageId);
    setNewCourseInlineName("");
  };

  const renameCourse = (cid, name) => setCourseDefs(p => p.map(c => c.id === cid ? { ...c, name, nameEn: name, nameAr: name } : c));

  const renameCourseSession = (cid, sessionIndex, name) => {
    const clean = (name || "").trim();
    if (!clean) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => si !== sessionIndex ? s : { ...s, name: clean });
      return { ...c, sessions };
    }));
  };

  const renameCourseLeafSubtask = (cid, sessionIndex, leafIndex, name) => {
    const clean = (name || "").trim();
    if (!clean) return;
    const renameLeaf = (items, targetLeafIndex, newTitle) => {
      let leafCounter = -1;
      const visit = (arr) => {
        return (arr || []).map((item) => {
          if (item.subtasks && item.subtasks.length) {
            return { ...item, subtasks: visit(item.subtasks) };
          }
          leafCounter += 1;
          if (leafCounter === targetLeafIndex) return { ...item, title: newTitle };
          return item;
        });
      };
      return visit(items || []);
    };

    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => {
        if (si !== sessionIndex) return s;
        return { ...s, subtasks: renameLeaf(s.subtasks || s.subs || [], leafIndex, clean) };
      });
      return { ...c, sessions };
    }));
  };

  const startSessionRename = (cid, sessionIndex, currentName) => {
    setEditingSessionRef({ cid, sessionIndex });
    setEditingSessionName(currentName || "");
  };

  const commitSessionRename = () => {
    if (!editingSessionRef) return;
    renameCourseSession(editingSessionRef.cid, editingSessionRef.sessionIndex, editingSessionName);
    setEditingSessionRef(null);
    setEditingSessionName("");
  };

  const cancelSessionRename = () => {
    setEditingSessionRef(null);
    setEditingSessionName("");
  };

  const startSubtaskRename = (cid, sessionIndex, leafIndex, currentTitle) => {
    setEditingSubtaskRef({ cid, sessionIndex, leafIndex });
    setEditingSubtaskName(currentTitle || "");
  };

  const commitSubtaskRename = () => {
    if (!editingSubtaskRef) return;
    renameCourseLeafSubtask(editingSubtaskRef.cid, editingSubtaskRef.sessionIndex, editingSubtaskRef.leafIndex, editingSubtaskName);
    setEditingSubtaskRef(null);
    setEditingSubtaskName("");
  };

  const cancelSubtaskRename = () => {
    setEditingSubtaskRef(null);
    setEditingSubtaskName("");
  };

  const startCourseRename = (cid, currentName) => {
    setEditingCourseId(cid);
    setEditingCourseName(currentName || "");
  };

  const commitCourseRename = () => {
    const v = (editingCourseName || "").trim();
    if (!editingCourseId || !v) return;
    renameCourse(editingCourseId, v);
    setEditingCourseId(null);
    setEditingCourseName("");
  };

  const cancelCourseRename = () => {
    setEditingCourseId(null);
    setEditingCourseName("");
  };

  const reorderCourses = (fromId, toId) => {
    if (fromId === toId) return;
    setCourseDefs(prev => {
      const arr = [...(prev || [])];
      const fi = arr.findIndex(c => c.id === fromId), ti = arr.findIndex(c => c.id === toId);
      if (fi < 0 || ti < 0) return prev;
      const [m] = arr.splice(fi, 1);
      arr.splice(ti, 0, m);
      return arr;
    });
  };

  const deleteCourse = (cid) => {
    setCourseDefs(p => p.map(c => c.id === cid ? { ...c, trashedAt: Date.now() } : c));
    return; // progress stays so Restore brings the course back whole
    setCourseDefs(p => p.filter(c => c.id !== cid));
    setProgress(p => { const n = { ...p }; delete n[cid]; return n; });
    setSubProg(p => {
      const n = { ...p };
      Object.keys(n).forEach(k => { if (k.startsWith(`${cid}_`)) delete n[k]; });
      return n;
    });
  };

  const addSessionToCourse = (cid, name) => {
    const clean = (name || "").trim();
    if (!clean) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      return { ...c, sessions: [...(c.sessions || []), { name: clean, subs: [] }] };
    }));
  };

  const addSubtaskToSession = (cid, sessionIndex, title, parentId = null) => {
    const clean = (title || "").trim();
    if (!clean) return;
    const newSub = { id: makeSubId(), title: clean, done: false, subtasks: [] };
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => {
        if (si !== sessionIndex) return s;
        return { ...s, subtasks: addSubDeep(s.subtasks || s.subs || [], parentId, newSub) };
      });
      return { ...c, sessions };
    }));
  };

  const removeSubtaskFromSession = (cid, sessionIndex, subId) => {
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => {
        if (si !== sessionIndex) return s;
        return { ...s, subtasks: removeSubDeep(s.subtasks || s.subs || [], subId) };
      });
      return { ...c, sessions };
    }));
  };

  const patchSubtaskInSession = (cid, sessionIndex, subId, patch) => {
    const _patchSubDeep = (subs, sId, p) => {
      return (subs || []).map(s => {
        if (s.id === sId) return { ...s, ...p };
        if (s.subtasks && s.subtasks.length) {
          const next = _patchSubDeep(s.subtasks, sId, p);
          if (next !== s.subtasks) return { ...s, subtasks: next };
        }
        return s;
      });
    };

    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => {
        if (si !== sessionIndex) return s;
        return { ...s, subtasks: _patchSubDeep(s.subtasks || s.subs || [], subId, patch) };
      });
      return { ...c, sessions };
    }));
  };

  const removeSessionFromCourse = (cid, sessionIndex) => {
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).filter((_, si) => si !== sessionIndex);
      return { ...c, sessions };
    }));
    setSubProg(p => { const n = { ...p }; delete n[`${cid}_${sessionIndex}`]; return n; });
  };

  const reorderSessionsInCourse = (cid, from, to) => {
    if (from === to) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const s = (c.sessions || []).filter(Boolean); // Clean nulls
      if (!Number.isInteger(from) || !Number.isInteger(to)) return c;
      if (from < 0 || to < 0 || from >= s.length || to >= s.length) return c;
      const [m] = s.splice(from, 1);
      if (!m) return c;
      s.splice(to, 0, m);
      return { ...c, sessions: s };
    }));
    setSubProg(p => {
      const n = {}; let pf = cid + '_';
      for (const [k, v] of Object.entries(p)) {
        if (!k.startsWith(pf)) { n[k] = v; continue; }
        const o = parseInt(k.slice(pf.length)); let w = o;
        if (o === from) w = to;
        else if (from < to && o > from && o <= to) w = o - 1;
        else if (from > to && o >= to && o < from) w = o + 1;
        n[pf + w] = v;
      }
      return n;
    });
    setProgress(prev => {
      const cur = prev[cid] || [];
      if (!Array.isArray(cur)) return prev;
      const next = cur.map(idx => {
        if (idx === from) return to;
        if (from < to && idx > from && idx <= to) return idx - 1;
        if (from > to && idx >= to && idx < from) return idx + 1;
        return idx;
      });
      return { ...prev, [cid]: next };
    });
  };

  const reorderSubsInSession = (cid, si, fromId, toId) => {
    if (fromId === toId) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, i) => {
        if (i !== si) return s;
        const subs = [...(s.subtasks || s.subs || [])];
        const fi = subs.findIndex(x => x.id === fromId);
        const ti = subs.findIndex(x => x.id === toId);
        if (fi < 0 || ti < 0) return { ...s, subtasks: subs };
        const [m] = subs.splice(fi, 1); 
        subs.splice(ti, 0, m);
        return { ...s, subtasks: subs };
      });
      return { ...c, sessions };
    }));
  };
  const openCourseCtxMenu = (e, cid) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setCourseCtxMenu({ cid, x: rect.left, y: rect.bottom + 4 });
    setCourseCtxMode(null);
    setCourseCtxInput("");
    setCourseCtxCal(false);
    setCourseCtxCalMode(null);
    setCourseCtxCalMonth(new Date());
  };

  const openSessionCtxMenu = (e, cid, si) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setSessionCtxMenu({ cid, si, x: rect.left, y: rect.bottom + 4 });
  };

  const openSubtaskCtxMenu = (e, cid, si, subId) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setSubtaskCtxMenu({ cid, si, subId, x: rect.left, y: rect.bottom + 4 });
  };

  // ══════ MOVE / COPY / CONVERT ══════

  const moveCourseToFolder = (courseId, targetFolderId, targetPageId) => {
    setCourseDefs(prev => (prev || []).map(c =>
      c.id === courseId ? { ...c, folderId: targetFolderId, pageId: targetPageId || null } : c
    ));
  };

  const duplicateCourseToFolder = (courseId, targetFolderId, targetPageId) => {
    const src = (courseDefs || []).find(c => c.id === courseId);
    if (!src) return;
    const newId = `course_${Date.now()}_${Math.random().toString(36).slice(2,6)}`;
    const allIcons = Object.values(ICON_POOL).flat();
    const randomIcon = allIcons[Math.floor(Math.random() * allIcons.length)] || newId;
    const copy = {
      ...src,
      id: newId,
      iconKey: randomIcon,
      name: src.name,
      nameEn: src.nameEn,
      nameAr: src.nameAr,
      folderId: targetFolderId,
      pageId: targetPageId || null,
      locked: false,
      done: false,
      completedOn: null,
      completedAt: null,
      sessions: JSON.parse(JSON.stringify(src.sessions || [])).map(s => ({
        ...s,
        subtasks: deepCloneWithNewIds(s.subtasks || s.subs || [])
      })),
    };
    setCourseDefs(prev => [...(prev || []), copy]);
    setProgress(p => ({ ...p, [newId]: 0 }));
  };

  const moveSessionToCourse = (sourceCourseId, sessionIndex, targetCourseId) => {
    let movedSession = null;
    setCourseDefs(prev => {
      const next = (prev || []).map(c => {
        if (c.id === sourceCourseId) {
          const sessions = [...(c.sessions || [])];
          [movedSession] = sessions.splice(sessionIndex, 1);
          return { ...c, sessions };
        }
        return c;
      });
      if (!movedSession) return prev;
      return next.map(c => {
        if (c.id === targetCourseId) {
          return { ...c, sessions: [...(c.sessions || []), movedSession] };
        }
        return c;
      });
    });
    setSubProg(p => { const n = { ...p }; delete n[`${sourceCourseId}_${sessionIndex}`]; return n; });
  };

  const moveSessionToNewCourse = (sourceCourseId, sessionIndex, targetFolderId, targetPageId, newCourseName) => {
    let movedSession = null;
    const newId = `course_${Date.now()}`;
    const allIcons = Object.values(ICON_POOL).flat();
    const randomIcon = allIcons[Math.floor(Math.random() * allIcons.length)] || newId;

    setCourseDefs(prev => {
      const next = (prev || []).map(c => {
        if (c.id === sourceCourseId) {
          const sessions = [...(c.sessions || [])];
          [movedSession] = sessions.splice(sessionIndex, 1);
          return { ...c, sessions };
        }
        return c;
      });
      if (!movedSession) return prev;
      const newCourse = {
        id: newId,
        name: newCourseName, nameEn: newCourseName, nameAr: newCourseName,
        iconKey: randomIcon, color: ACCENTS[Math.floor(Math.random() * ACCENTS.length)].color,
        folderId: targetFolderId, pageId: targetPageId, locked: false,
        sessions: [movedSession]
      };
      return [...next, newCourse];
    });
    setSubProg(p => { const n = { ...p }; delete n[`${sourceCourseId}_${sessionIndex}`]; return n; });
  };

  const copySessionToCourse = (sourceCourseId, sessionIndex, targetCourseId) => {
    const src = (courseDefs || []).find(c => c.id === sourceCourseId);
    if (!src || !src.sessions[sessionIndex]) return;
    const sess = src.sessions[sessionIndex];
    const copy = {
      ...sess,
      name: sess.name,
      subtasks: deepCloneWithNewIds(sess.subtasks || sess.subs || []),
    };
    setCourseDefs(prev => (prev || []).map(c =>
      c.id === targetCourseId ? { ...c, sessions: [...(c.sessions || []), copy] } : c
    ));
  };

  const moveTaskToSession = (sourceCid, sourceSi, taskSubId, targetCid, targetSi, newSectionName) => {
    let movedTask = null;
    setCourseDefs(prev => {
      let next = (prev || []).map(c => {
        if (c.id === sourceCid) {
          const sessions = (c.sessions || []).map((s, si) => {
            if (si !== sourceSi) return s;
            const subs = (s.subtasks || s.subs || []);
            movedTask = subs.find(t => t.id === taskSubId);
            return { ...s, subtasks: subs.filter(t => t.id !== taskSubId) };
          });
          return { ...c, sessions };
        }
        return c;
      });
      if (!movedTask) return prev;
      return next.map(c => {
        if (c.id === targetCid) {
          let sessions = [...(c.sessions || [])];
          if (newSectionName) {
            sessions = [...sessions, { name: newSectionName, subtasks: [movedTask] }];
          } else if (sessions[targetSi]) {
            sessions = sessions.map((s, si) =>
              si === targetSi ? { ...s, subtasks: [...(s.subtasks || s.subs || []), movedTask] } : s
            );
          }
          return { ...c, sessions };
        }
        return c;
      });
    });
  };

  const moveTaskToNewCourse = (sourceCid, sourceSi, taskSubId, targetFolderId, targetPageId, newCourseName) => {
    let movedTask = null;
    const newId = `course_${Date.now()}`;
    const allIcons = Object.values(ICON_POOL).flat();
    const randomIcon = allIcons[Math.floor(Math.random() * allIcons.length)] || newId;

    setCourseDefs(prev => {
      let next = (prev || []).map(c => {
        if (c.id === sourceCid) {
          const sessions = (c.sessions || []).map((s, si) => {
            if (si !== sourceSi) return s;
            const subs = (s.subtasks || s.subs || []);
            movedTask = subs.find(t => t.id === taskSubId);
            return { ...s, subtasks: subs.filter(t => t.id !== taskSubId) };
          });
          return { ...c, sessions };
        }
        return c;
      });
      if (!movedTask) return prev;
      
      const newCourse = {
        id: newId,
        name: newCourseName, nameEn: newCourseName, nameAr: newCourseName,
        iconKey: randomIcon, color: ACCENTS[Math.floor(Math.random() * ACCENTS.length)].color,
        folderId: targetFolderId, pageId: targetPageId, locked: false,
        sessions: [{ name: "Session 1", subtasks: [movedTask] }]
      };
      
      return [...next, newCourse];
    });
  };

  const copySessionToNewCourse = (sourceCourseId, sessionIndex, targetFolderId, targetPageId, newCourseName) => {
    const src = (courseDefs || []).find(c => c.id === sourceCourseId);
    const sess = src?.sessions?.[sessionIndex];
    if (!sess) return;
    const newId = `course_${Date.now()}`;
    const allIcons = Object.values(ICON_POOL).flat();
    const randomIcon = allIcons[Math.floor(Math.random() * allIcons.length)] || newId;
    const copy = { ...sess, subtasks: deepCloneWithNewIds(sess.subtasks || sess.subs || []) };
    setCourseDefs(prev => [...(prev || []), {
      id: newId,
      name: newCourseName, nameEn: newCourseName, nameAr: newCourseName,
      iconKey: randomIcon, color: ACCENTS[Math.floor(Math.random() * ACCENTS.length)].color,
      folderId: targetFolderId, pageId: targetPageId, locked: false,
      sessions: [copy],
    }]);
  };

  const copyTaskToNewCourse = (sourceCid, sourceSi, taskSubId, targetFolderId, targetPageId, newCourseName) => {
    const src = (courseDefs || []).find(c => c.id === sourceCid);
    const sess = src?.sessions?.[sourceSi];
    const orig = (sess?.subtasks || sess?.subs || []).find(t => t.id === taskSubId);
    if (!orig) return;
    const newId = `course_${Date.now()}`;
    const allIcons = Object.values(ICON_POOL).flat();
    const randomIcon = allIcons[Math.floor(Math.random() * allIcons.length)] || newId;
    const copy = deepCloneSingleTask(orig);
    setCourseDefs(prev => [...(prev || []), {
      id: newId,
      name: newCourseName, nameEn: newCourseName, nameAr: newCourseName,
      iconKey: randomIcon, color: ACCENTS[Math.floor(Math.random() * ACCENTS.length)].color,
      folderId: targetFolderId, pageId: targetPageId, locked: false,
      sessions: [{ name: "Session 1", subtasks: [copy] }],
    }]);
  };

  const copyTaskToSession = (sourceCid, sourceSi, taskSubId, targetCid, targetSi, newSectionName) => {
    const src = (courseDefs || []).find(c => c.id === sourceCid);
    if (!src) return;
    const sess = src.sessions?.[sourceSi];
    if (!sess) return;
    const orig = (sess.subtasks || sess.subs || []).find(t => t.id === taskSubId);
    if (!orig) return;
    const copy = deepCloneSingleTask(orig);
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== targetCid) return c;
      let sessions = [...(c.sessions || [])];
      if (newSectionName) {
        sessions = [...sessions, { name: newSectionName, subtasks: [copy] }];
      } else if (sessions[targetSi]) {
        sessions = sessions.map((s, si) =>
          si === targetSi ? { ...s, subtasks: [...(s.subtasks || s.subs || []), copy] } : s
        );
      }
      return { ...c, sessions };
    }));
  };

  const convertCourseTaskToStandalone = (courseCid, sessionIndex, taskSubId) => {
    const src = (courseDefs || []).find(c => c.id === courseCid);
    if (!src) return;
    const sess = src.sessions?.[sessionIndex];
    if (!sess) return;
    const sub = (sess.subtasks || sess.subs || []).find(t => t.id === taskSubId);
    if (!sub) return;
    const newTask = {
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
      title: sub.title || 'Untitled',
      folderId: src.folderId || ROOT_MY_LIFE_ID,
      priority: sub.priority || 'medium',
      taskType: 'personal',
      startDate: TODAY,
      dueDate: sub.dueDate || TODAY,
      dueTime: '',
      repeat: 'none',
      reminder: 'none',
      reminderList: [],
      constantReminder: false,
      reminderChannel: 'notification',
      reminderSound: 'tick',
      estimateMin: 25,
      tags: [],
      subtasks: deepCloneWithNewIds(sub.subtasks || []),
      note: sub.note || '',
      location: '',
      pinned: false,
      status: 'open',
      done: false,
      createdAt: Date.now()
    };
    if (setTasks) setTasks(p => [newTask, ...(p || [])]);
    removeSubtaskFromSession(courseCid, sessionIndex, taskSubId);
    const msg = settings?.lang === 'ar'
      ? `تم تحويل "${sub.title}" إلى مهمة مستقلة`
      : `"${sub.title}" converted to standalone task`;
    if (setGentleTaskNotice) setGentleTaskNotice(msg);
  };

  const exportCourseAsStandaloneTasks = (courseId) => {
    const src = (courseDefs || []).find(c => c.id === courseId);
    if (!src || !setTasks) return;
    const newTasks = [];
    (src.sessions || []).forEach(sess => {
      (sess.subtasks || sess.subs || []).forEach(sub => {
        newTasks.push({
          id: `task_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
          title: sub.title || 'Untitled',
          folderId: src.folderId || ROOT_MY_LIFE_ID,
          priority: sub.priority || 'medium',
          taskType: 'personal',
          startDate: TODAY, dueDate: sub.dueDate || TODAY, dueTime: '',
          repeat: 'none', reminder: 'none', reminderList: [], constantReminder: false,
          reminderChannel: 'notification', reminderSound: 'tick', estimateMin: 25,
          tags: [`from:${src.name}`, sess.name],
          subtasks: deepCloneWithNewIds(sub.subtasks || []),
          note: sub.note || '', location: '', pinned: false, status: 'open', done: false,
          createdAt: Date.now()
        });
      });
    });
    setTasks(p => [...newTasks, ...(p || [])]);
    const msg = settings?.lang === 'ar'
      ? `تم تصدير ${newTasks.length} مهمة من "${src.name}"`
      : `Exported ${newTasks.length} tasks from "${src.name}"`;
    if (setGentleTaskNotice) setGentleTaskNotice(msg);
  };

  return {
    getCur, getSub, isDoneS, isDoneSub, doSub, markSessionDone, undo,
    addCourse, addInlineCourse, renameCourse, renameCourseSession, renameCourseLeafSubtask,
    startSessionRename, commitSessionRename, cancelSessionRename,
    startSubtaskRename, commitSubtaskRename, cancelSubtaskRename,
    startCourseRename, commitCourseRename, cancelCourseRename,
    reorderCourses, deleteCourse, addSessionToCourse, addSubtaskToSession, removeSubtaskFromSession,
    patchSubtaskInSession, removeSessionFromCourse, reorderSessionsInCourse, reorderSubsInSession,
    openCourseCtxMenu, openSessionCtxMenu, openSubtaskCtxMenu, toggleSubCollapse, toggleSessionCollapse,
    // Move / Copy / Convert
    moveCourseToFolder, duplicateCourseToFolder,
    moveSessionToCourse, copySessionToCourse,
    moveSessionToNewCourse, moveTaskToNewCourse,
    copySessionToNewCourse, copyTaskToNewCourse,
    moveTaskToSession, copyTaskToSession,
    convertCourseTaskToStandalone, exportCourseAsStandaloneTasks,
  };
}

// ═══ Helpers ═══
function deepCloneWithNewIds(subtasks) {
  return (subtasks || []).map(s => ({
    ...s,
    id: makeSubId(),
    subtasks: deepCloneWithNewIds(s.subtasks || []),
  }));
}

function deepCloneSingleTask(task) {
  return {
    ...task,
    id: makeSubId(),
    title: task.title + (task.title ? '' : ''),
    done: false,
    subtasks: deepCloneWithNewIds(task.subtasks || []),
  };
}
