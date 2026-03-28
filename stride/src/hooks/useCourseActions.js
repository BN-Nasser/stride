import { flattenSubtasks } from "../utils/subtasks";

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
    TODAY, setGentleTaskNotice, settings,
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
    const leaves = flattenSubtasks(c.sessions[si].subs);
    const d = subProg[key] || 0;
    if (d >= leaves.length) return null;
    return { index: d, name: leaves[d].title };
  };

  const isDoneS = (cid, si) => (progress[cid] || 0) > si;
  const isDoneSub = (cid, si, xi) => (subProg[`${cid}_${si}`] || 0) > xi;

  const checkCourseCompletion = (cid, nextProgress) => {
    const c = COURSES.find(x => x.id === cid);
    if (!c) return;
    if (nextProgress >= c.sessions.length && !c.done) {
      const todayStr = TODAY || new Date().toISOString().slice(0, 10);
      setCourseDefs(prev => (prev || []).map(cd => 
        cd.id === cid ? { ...cd, done: true, completedOn: todayStr, completedAt: Date.now() } : cd
      ));
      const msg = settings?.lang === 'ar' 
        ? `🎉 أتممت كورس "${c.name}" بالكامل!` 
        : `🎉 Course "${c.name}" completed!`;
      if (setGentleTaskNotice) setGentleTaskNotice(msg);
    }
  };

  const doSub = (cid, si) => {
    const c = COURSES.find(x => x.id === cid);
    if (!c) return;
    const key = `${cid}_${si}`;
    const totalLeaves = flattenSubtasks(c.sessions[si].subs).length;
    const cur = subProg[key] || 0;
    if (cur < totalLeaves) {
      const nxt = cur + 1;
      setSubProg(p => ({ ...p, [key]: nxt }));
      if (nxt >= totalLeaves) {
        const sd = progress[cid] || 0;
        if (sd === si) {
          const nextProg = si + 1;
          setProgress(p => ({ ...p, [cid]: nextProg }));
          checkCourseCompletion(cid, nextProg);
        }
      }
    }
  };

  const doSess = cid => {
    const c = COURSES.find(x => x.id === cid);
    if (!c) return;
    const cur = progress[cid] || 0;
    if (cur < c.sessions.length) {
      const totalLeaves = flattenSubtasks(c.sessions[cur].subs).length;
      setSubProg(p => ({ ...p, [`${cid}_${cur}`]: totalLeaves }));
      const nextProg = cur + 1;
      setProgress(p => ({ ...p, [cid]: nextProg }));
      checkCourseCompletion(cid, nextProg);
    }
  };
  
  const markSessionDone = (cid, si) => {
    const c = COURSES.find(x => x.id === cid);
    if (!c) return;
    const totalLeaves = flattenSubtasks(c.sessions[si].subs).length;
    setSubProg(p => ({ ...p, [`${cid}_${si}`]: totalLeaves }));
    // If this is the next session to be finished, advance progress
    const cur = progress[cid] || 0;
    if (si >= cur) {
      const nextProg = si + 1;
      setProgress(p => ({ ...p, [cid]: nextProg }));
      checkCourseCompletion(cid, nextProg);
    }
  };

  const undo = cid => {
    const c = COURSES.find(x => x.id === cid);
    if (!c) return;

    // If course was marked done, unmark it
    if (c.done) {
      setCourseDefs(prev => (prev || []).map(cd => 
        cd.id === cid ? { ...cd, done: false, completedOn: null, completedAt: null } : cd
      ));
    }

    const sessionIdx = progress[cid] || 0;
    const activeIdx = Math.min(sessionIdx, c.sessions.length - 1);
    const activeKey = `${cid}_${activeIdx}`;
    const activeSub = subProg[activeKey] || 0;

    if (activeSub > 0) {
      setSubProg(p => ({ ...p, [activeKey]: activeSub - 1 }));
      return;
    }

    if (sessionIdx > 0) {
      const prevIdx = sessionIdx - 1;
      const prevLeaves = flattenSubtasks(c.sessions[prevIdx].subs).length;
      setProgress(p => ({ ...p, [cid]: prevIdx }));
      setSubProg(p => ({ ...p, [`${cid}_${prevIdx}`]: Math.max(prevLeaves - 1, 0) }));
    }
  };

  const addCourse = (name, folderId = ROOT_CONTENT_FOLDER_ID, pageId = null) => {
    const id = `course_${Date.now()}`;
    const course = {
      id,
      name,
      nameEn: name,
      nameAr: name,
      iconKey: id,
      color: ACCENTS[Math.floor(Math.random() * ACCENTS.length)].color,
      folderId,
      pageId,
      locked: false,
      sessions: [{ name: "Session 1", subs: ["Subtask 1"] }],
    };
    setCourseDefs(p => [...p, course]);
  };

  const addInlineCourse = (pageId = null, overrideFolderId = undefined) => {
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
          const node = typeof item === "string"
            ? { title: item, children: [] }
            : { title: typeof item?.title === "string" ? item.title : "Untitled", children: Array.isArray(item?.children) ? item.children : [] };
          if (node.children.length) {
            return { title: node.title, children: visit(node.children) };
          }
          leafCounter += 1;
          if (leafCounter === targetLeafIndex) return { title: newTitle, children: [] };
          return { title: node.title, children: [] };
        });
      };
      return visit(items || []);
    };

    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => {
        if (si !== sessionIndex) return s;
        return { ...s, subs: renameLeaf(s.subs || [], leafIndex, clean) };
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

  const addSubtaskToSession = (cid, sessionIndex, title) => {
    const clean = (title || "").trim();
    if (!clean) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => {
        if (si !== sessionIndex) return s;
        return { ...s, subs: [...(s.subs || []), clean] };
      });
      return { ...c, sessions };
    }));
  };

  const removeSubtaskFromSession = (cid, sessionIndex, leafIndex) => {
    const removeLeaf = (items, targetLeafIndex) => {
      let leafCounter = -1;
      const filterNodes = (arr) => {
        const out = [];
        for (const item of arr) {
          const node = typeof item === "string"
            ? { title: item, children: [] }
            : { title: typeof item?.title === "string" ? item.title : "Untitled", children: Array.isArray(item?.children) ? item.children : [] };
          if (node.children.length) {
            const nextChildren = filterNodes(node.children);
            if (nextChildren.length) out.push({ title: node.title, children: nextChildren });
          } else {
            leafCounter += 1;
            if (leafCounter !== targetLeafIndex) out.push(item);
          }
        }
        return out;
      };
      return filterNodes(items || []);
    };
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => {
        if (si !== sessionIndex) return s;
        return { ...s, subs: removeLeaf(s.subs || [], leafIndex) };
      });
      return { ...c, sessions };
    }));
  };

  const renameSubtaskInSession = (cid, sessionIndex, leafIndex, newTitle) => {
    if (!newTitle || !newTitle.trim()) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => {
        if (si !== sessionIndex) return s;
        const subs = (s.subs || []).map((sub, i) => i === leafIndex ? newTitle.trim() : sub);
        return { ...s, subs };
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
      const s = [...c.sessions]; const [m] = s.splice(from, 1); s.splice(to, 0, m);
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
  };

  const reorderSubsInSession = (cid, si, from, to) => {
    if (from === to) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, i) => {
        if (i !== si) return s;
        const subs = [...(s.subs || [])]; const [m] = subs.splice(from, 1); subs.splice(to, 0, m);
        return { ...s, subs };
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
    setSessionCtxMode(null);
  };

  return {
    getCur, getSub, isDoneS, isDoneSub, doSub, doSess, markSessionDone, undo,
    addCourse, addInlineCourse, renameCourse, renameCourseSession, renameCourseLeafSubtask,
    startSessionRename, commitSessionRename, cancelSessionRename,
    startSubtaskRename, commitSubtaskRename, cancelSubtaskRename,
    startCourseRename, commitCourseRename, cancelCourseRename,
    reorderCourses, deleteCourse, addSessionToCourse, addSubtaskToSession, removeSubtaskFromSession,
    renameSubtaskInSession, removeSessionFromCourse, reorderSessionsInCourse, reorderSubsInSession,
    openCourseCtxMenu, openSessionCtxMenu
  };
}
