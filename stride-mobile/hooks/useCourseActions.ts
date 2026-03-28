import { flattenSubtasks } from "../utils/subtasks";

export function useCourseActions(S: any) {
  const {
    COURSES, courseProgress, setCourseProgress, subProg, setSubProg,
    courseDefs, setCourseDefs, ROOT_CONTENT_FOLDER_ID, ACCENTS,
    newCourseInlineName, setNewCourseInlineName, activeFolderId, ROOT_MY_LIFE_ID,
    editingSessionRef, setEditingSessionRef, editingSessionName, setEditingSessionName,
    editingSubtaskRef, setEditingSubtaskRef, editingSubtaskName, setEditingSubtaskName,
    editingCourseId, setEditingCourseId, editingCourseName, setEditingCourseName,
  } = S;

  const getCur = (cid: string) => {
    const c = COURSES.find((x: any) => x.id === cid);
    if (!c) return null;
    const d = courseProgress[cid] || 0;
    if (d >= c.sessions.length) return null;
    return { index: d, session: c.sessions[d] };
  };

  const getSub = (cid: string, si: number) => {
    const c = COURSES.find((x: any) => x.id === cid);
    if (!c) return null;
    const key = `${cid}_${si}`;
    const leaves = flattenSubtasks(c.sessions[si].subs);
    const d = subProg[key] || 0;
    if (d >= leaves.length) return null;
    return { index: d, name: leaves[d].title };
  };

  const isDoneS = (cid: string, si: number) => (courseProgress[cid] || 0) > si;
  const isDoneSub = (cid: string, si: number, xi: number) => (subProg[`${cid}_${si}`] || 0) > xi;

  const doSub = (cid: string, si: number) => {
    const c = COURSES.find((x: any) => x.id === cid);
    if (!c) return;
    const key = `${cid}_${si}`;
    const totalLeaves = flattenSubtasks(c.sessions[si].subs).length;
    const cur = subProg[key] || 0;
    if (cur < totalLeaves) {
      const nxt = cur + 1;
      setSubProg((p: any) => ({ ...p, [key]: nxt }));
      if (nxt >= totalLeaves) {
        const sd = courseProgress[cid] || 0;
        if (sd === si) setCourseProgress((p: any) => ({ ...p, [cid]: si + 1 }));
      }
    }
  };

  const doSess = (cid: string) => {
    const c = COURSES.find((x: any) => x.id === cid);
    if (!c) return;
    const cur = courseProgress[cid] || 0;
    if (cur < c.sessions.length) {
      const totalLeaves = flattenSubtasks(c.sessions[cur].subs).length;
      setSubProg((p: any) => ({ ...p, [`${cid}_${cur}`]: totalLeaves }));
      setCourseProgress((p: any) => ({ ...p, [cid]: cur + 1 }));
    }
  };
  
  const markSessionDone = (cid: string, si: number) => {
    const c = COURSES.find((x: any) => x.id === cid);
    if (!c) return;
    const totalLeaves = flattenSubtasks(c.sessions[si].subs).length;
    setSubProg((p: any) => ({ ...p, [`${cid}_${si}`]: totalLeaves }));
    const cur = courseProgress[cid] || 0;
    if (si >= cur) setCourseProgress((p: any) => ({ ...p, [cid]: si + 1 }));
  };

  const undo = (cid: string) => {
    const c = COURSES.find((x: any) => x.id === cid);
    if (!c) return;

    const sessionIdx = courseProgress[cid] || 0;
    const activeIdx = Math.min(sessionIdx, c.sessions.length - 1);
    const activeKey = `${cid}_${activeIdx}`;
    const activeSub = subProg[activeKey] || 0;

    if (activeSub > 0) {
      setSubProg((p: any) => ({ ...p, [activeKey]: activeSub - 1 }));
      return;
    }

    if (sessionIdx > 0) {
      const prevIdx = sessionIdx - 1;
      const prevLeaves = flattenSubtasks(c.sessions[prevIdx].subs).length;
      setCourseProgress((p: any) => ({ ...p, [cid]: prevIdx }));
      setSubProg((p: any) => ({ ...p, [`${cid}_${prevIdx}`]: Math.max(prevLeaves - 1, 0) }));
    }
  };

  const addCourse = (name: string, folderId = ROOT_CONTENT_FOLDER_ID) => {
    const id = `course_${Date.now()}`;
    const course = {
      id,
      name,
      nameEn: name,
      nameAr: name,
      iconKey: id,
      color: ACCENTS[Math.floor(Math.random() * ACCENTS.length)].color,
      folderId,
      locked: false,
      sessions: [{ name: "Session 1", subs: ["Subtask 1"] }],
    };
    setCourseDefs((p: any[]) => [...p, course]);
  };

  const addInlineCourse = () => {
    const v = (newCourseInlineName || "").trim();
    if (!v) return;
    addCourse(v, activeFolderId || ROOT_MY_LIFE_ID);
    setNewCourseInlineName("");
  };

  const renameCourse = (cid: string, name: string) => setCourseDefs((p: any[]) => p.map((c: any) => c.id === cid ? { ...c, name, nameEn: name, nameAr: name } : c));

  const deleteCourse = (cid: string) => {
    setCourseDefs((p: any[]) => p.filter((c: any) => c.id !== cid));
    setCourseProgress((p: any) => { const n = { ...p }; delete n[cid]; return n; });
  };

  // NEW: Session management
  const addSession = (cid: string, name: string) => {
    setCourseDefs((prev: any[]) => (prev || []).map((c: any) => {
      if (c.id !== cid) return c;
      return { ...c, sessions: [...c.sessions, { name, subs: [] }] };
    }));
  };

  const renameSession = (cid: string, si: number, name: string) => {
    setCourseDefs((prev: any[]) => (prev || []).map((c: any) => {
      if (c.id !== cid) return c;
      const sessions = [...c.sessions];
      sessions[si] = { ...sessions[si], name };
      return { ...c, sessions };
    }));
  };

  const deleteSession = (cid: string, si: number) => {
    setCourseDefs((prev: any[]) => (prev || []).map((c: any) => {
      if (c.id !== cid) return c;
      const sessions = c.sessions.filter((_: any, i: number) => i !== si);
      return { ...c, sessions };
    }));
  };

  // NEW: Subtask management within sessions
  const addSessionSub = (cid: string, si: number, title: string, parentIndex: number | null = null) => {
    setCourseDefs((prev: any[]) => (prev || []).map((c: any) => {
      if (c.id !== cid) return c;
      const sessions = [...c.sessions];
      const session = { ...sessions[si] };
      const subs = [...session.subs];
      
      if (parentIndex === null) {
        subs.push(typeof title === 'string' ? { title, done: false } : title);
      } else {
        // Add as child - simplified for now
        subs.push(typeof title === 'string' ? { title, done: false } : title);
      }
      
      sessions[si] = { ...session, subs };
      return { ...c, sessions };
    }));
  };

  const renameSessionSub = (cid: string, si: number, subIndex: number, title: string) => {
    setCourseDefs((prev: any[]) => (prev || []).map((c: any) => {
      if (c.id !== cid) return c;
      const sessions = [...c.sessions];
      const session = { ...sessions[si] };
      const subs = [...session.subs];
      subs[subIndex] = typeof subs[subIndex] === 'string' ? title : { ...subs[subIndex], title };
      sessions[si] = { ...session, subs };
      return { ...c, sessions };
    }));
  };

  const deleteSessionSub = (cid: string, si: number, subIndex: number) => {
    setCourseDefs((prev: any[]) => (prev || []).map((c: any) => {
      if (c.id !== cid) return c;
      const sessions = [...c.sessions];
      const session = { ...sessions[si] };
      const subs = session.subs.filter((_: any, i: number) => i !== subIndex);
      sessions[si] = { ...session, subs };
      return { ...c, sessions };
    }));
  };

  const toggleSessionSub = (cid: string, si: number, subIndex: number) => {
    const key = `${cid}_${si}`;
    const c = COURSES.find((x: any) => x.id === cid);
    if (!c) return;
    const leaves = flattenSubtasks(c.sessions[si].subs);
    const cur = subProg[key] || 0;
    
    // Check if this sub is the next undone
    let count = 0;
    let targetLeafIndex = -1;
    for (let i = 0; i < leaves.length; i++) {
      if (count < cur) {
        count++;
      } else if (targetLeafIndex === -1) {
        targetLeafIndex = i;
        break;
      }
    }
    
    if (targetLeafIndex >= 0) {
      setSubProg((p: any) => ({ ...p, [key]: cur + 1 }));
      if (cur + 1 >= leaves.length) {
        const sd = courseProgress[cid] || 0;
        if (sd === si) setCourseProgress((p: any) => ({ ...p, [cid]: si + 1 }));
      }
    }
  };

  // NEW: Start editing
  const startSessionRename = (cid: string, si: number, name: string) => {
    setEditingSessionRef({ courseId: cid, sessionIndex: si });
    setEditingSessionName(name);
  };

  const commitSessionRename = () => {
    if (!editingSessionRef || !editingSessionName.trim()) return;
    renameSession(editingSessionRef.courseId, editingSessionRef.sessionIndex, editingSessionName.trim());
    setEditingSessionRef(null);
    setEditingSessionName("");
  };

  const cancelSessionRename = () => {
    setEditingSessionRef(null);
    setEditingSessionName("");
  };

  const startCourseRename = (cid: string, name: string) => {
    setEditingCourseId(cid);
    setEditingCourseName(name);
  };

  const commitCourseRename = () => {
    if (!editingCourseId || !editingCourseName.trim()) return;
    renameCourse(editingCourseId, editingCourseName.trim());
    setEditingCourseId(null);
    setEditingCourseName("");
  };

  const cancelCourseRename = () => {
    setEditingCourseId(null);
    setEditingCourseName("");
  };

  return {
    getCur, getSub, isDoneS, isDoneSub, doSub, doSess, markSessionDone, undo,
    addCourse, addInlineCourse, renameCourse, deleteCourse,
    addSession, renameSession, deleteSession,
    addSessionSub, renameSessionSub, deleteSessionSub, toggleSessionSub,
    startSessionRename, commitSessionRename, cancelSessionRename,
    startCourseRename, commitCourseRename, cancelCourseRename,
  };
}
