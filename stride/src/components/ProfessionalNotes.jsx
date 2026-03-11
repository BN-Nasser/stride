import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import ReactQuill, { Quill } from "react-quill";
import ImageDropAndPaste from "quill-image-drop-and-paste";
import "react-quill/dist/quill.snow.css";
import html2pdf from "html2pdf.js";

Quill.register("modules/imageDropAndPaste", ImageDropAndPaste);

const COVER_TEMPLATES = [
  "linear-gradient(135deg, #f6d365 0%, #fda085 100%)",
  "linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)",
  "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
  "linear-gradient(135deg, #ff9a9e 0%, #fecfef 99%, #fecfef 100%)",
  "linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)",
  "linear-gradient(135deg, #fdcbf1 0%, #fdcbf1 1%, #e6dee9 100%)",
  "linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)",
  "linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)",
  "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
  "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
  "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
  "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
];

const EMOJI_LIST = ["📄", "📝", "💡", "🎯", "🚀", "🎓", "📚", "🔥", "✨", "🌺", "🎨", "💻", "🧠", "⚡", "🌈", "🏆", "🌟", "💼", "🗓️", "📌", "📁", "📂", "📊", "📈"];

const NOTE_COLORS = [
  "#ef4444", "#f97316", "#f59e0b", "#84cc16", "#22c55e",
  "#14b8a6", "#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6",
  "#d946ef", "#f43f5e", "#64748b", "transparent"
];

const GlassPanel = ({ children, style, ...props }) => (
  <div 
    style={{ 
      background: "rgba(255, 255, 255, 0.03)", 
      backdropFilter: "blur(12px)", 
      WebkitBackdropFilter: "blur(12px)", 
      border: "1px solid rgba(255, 255, 255, 0.08)", 
      borderRadius: 16, 
      boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.2)",
      ...style 
    }} 
    {...props}
  >
    {children}
  </div>
);

export default function ProfessionalNotes({ notes, setNotes, t, bg, accent, settings = {} }) {
  const isAr = settings.lang === "ar";
  const ROOT_NOTES_FOLDER_ID = "notes_root";
  const TODAY = new Date().toISOString().slice(0, 10);
  
  // Refs
  const editorRef = useRef(null);
  const syncTimeoutRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingNameRef = useRef("");
  const durationRef = useRef(0);
  const timerRef = useRef(null);

  // Layout State
  const [active, setActive] = useState(null);
  const [activeFolderId, setActiveFolderId] = useState(ROOT_NOTES_FOLDER_ID);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState("");

  // Recording & AI State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showRecordingMenu, setShowRecordingMenu] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [showNamingModal, setShowNamingModal] = useState(false);
  const [namingModalInput, setNamingModalInput] = useState("");
  const [pendingSource, setPendingSource] = useState("mic");

  // Editor State
  const [localContent, setLocalContent] = useState("");

  // Modals & Pickers
  const [editingFolderId, setEditingFolderId] = useState(null);
  const [editingFolderName, setEditingFolderName] = useState("");
  const [editingFolderIcon, setEditingFolderIcon] = useState("");
  const [editingFolderColor, setEditingFolderColor] = useState("");
  const [newFolderName, setNewFolderName] = useState("");

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const normalizeStore = (raw) => {
    if (raw && typeof raw === "object" && !Array.isArray(raw) && Array.isArray(raw.notes) && Array.isArray(raw.folders)) {
      return {
        version: 2,
        folders: raw.folders.length ? raw.folders : [{ id: ROOT_NOTES_FOLDER_ID, name: isAr ? "كل الملاحظات" : "All Notes", parentId: null, createdAt: TODAY }],
        notes: raw.notes,
      };
    }
    const legacy = Array.isArray(raw) ? raw : [];
    return {
      version: 2,
      folders: [{ id: ROOT_NOTES_FOLDER_ID, name: isAr ? "كل الملاحظات" : "All Notes", parentId: null, createdAt: TODAY }],
      notes: legacy.map(n => ({
        id: n.id || `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: n.title || (isAr ? "بدون عنوان" : "Untitled"),
        html: n.html || "",
        folderId: ROOT_NOTES_FOLDER_ID,
        created: n.created || TODAY,
        updatedAt: Date.now(),
        tags: Array.isArray(n.tags) ? n.tags : [],
        attachments: Array.isArray(n.attachments) ? n.attachments : [],
        cover: n.cover || null,
        icon: n.icon || "📄"
      })),
    };
  };

  const store = useMemo(() => normalizeStore(notes), [notes, isAr]);
  const folders = store.folders || [];
  const notesList = store.notes || [];

  useEffect(() => {
    if (active && store.notes.some(n => n.id === active)) return;
    setActive(store.notes[0]?.id || null);
  }, [store.notes, active]);

  useEffect(() => {
    const note = notesList.find(n => n.id === active);
    if (note) setLocalContent(note.html || "");
    else setLocalContent("");
  }, [active]);

  const updateStore = (updater) => setNotes(prev => updater(normalizeStore(prev)));

  const folderChildren = (pid) => folders.filter(f => f.parentId === (pid ?? null));

  const collectFolderIds = (rootId) => {
    const ids = new Set([rootId]);
    const find = (pid) => {
      folders.forEach(f => {
        if (f.parentId === pid) {
          ids.add(f.id);
          find(f.id);
        }
      });
    };
    find(rootId);
    return ids;
  };

  const activeScope = useMemo(() => collectFolderIds(activeFolderId), [activeFolderId, folders]);
  
  const filtered = useMemo(() => {
    return notesList.filter(n => {
      if (!activeScope.has(n.folderId || ROOT_NOTES_FOLDER_ID)) return false;
      if (!search.trim()) return true;
      const plain = (n.html || "").replace(/<[^>]*>/g, " ").toLowerCase();
      const hay = [n.title, plain, (n.tags || []).join(" ")].join(" ").toLowerCase();
      return hay.includes(search.toLowerCase());
    });
  }, [notesList, activeScope, search]);

  const activeNote = notesList.find(n => n.id === active) || null;

  const patchNote = (id, updates) => {
    updateStore(s => ({
      ...s,
      notes: s.notes.map(n => n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n)
    }));
  };

  const createNote = () => {
    const id = `note_${Date.now()}`;
    updateStore(s => ({
      ...s,
      notes: [{ id, title: isAr ? "ملاحظة جديدة" : "New Note", html: "", folderId: activeFolderId, created: TODAY, updatedAt: Date.now(), tags: [], attachments: [], icon: "📄" }, ...s.notes]
    }));
    setActive(id);
  };

  const createFolder = () => {
    const name = newFolderName.trim();
    if (!name) return;
    const id = `fld_${Date.now()}`;
    updateStore(s => ({
      ...s,
      folders: [...s.folders, { id, name, parentId: activeFolderId === ROOT_NOTES_FOLDER_ID ? null : activeFolderId, createdAt: TODAY }]
    }));
    setNewFolderName("");
  };

  const deleteNote = (id, e) => {
    e?.stopPropagation();
    if (!window.confirm(isAr ? "حذف الملاحظة؟" : "Delete note?")) return;
    updateStore(s => ({ ...s, notes: s.notes.filter(n => n.id !== id) }));
  };

  const handleEditorChange = (content) => {
    setLocalContent(content);
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      if (active) patchNote(active, { html: content });
    }, 800);
  };

  const startRecording = (source = "mic") => {
    setPendingSource(source);
    setNamingModalInput(`${source.toUpperCase()} Rec - ${new Date().toLocaleTimeString().slice(0, 5)}`);
    setShowNamingModal(true);
    setShowRecordingMenu(false);
  };

  const confirmStartRecording = async () => {
    recordingNameRef.current = namingModalInput.trim() || `${pendingSource.toUpperCase()} Rec`;
    setShowNamingModal(false);
    audioChunksRef.current = [];
    try {
      let stream;
      if (pendingSource === "mic") {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } else {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true });
        if (pendingSource === "both") {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const ctx = new AudioContext();
          const dest = ctx.createMediaStreamDestination();
          ctx.createMediaStreamSource(screenStream).connect(dest);
          ctx.createMediaStreamSource(micStream).connect(dest);
          stream = dest.stream;
        } else {
          stream = new MediaStream(screenStream.getAudioTracks());
        }
        screenStream.getVideoTracks().forEach(t => t.stop());
      }

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
          const attachment = { id: `att_${Date.now()}`, name: recordingNameRef.current, type: "audio", data: reader.result, duration: formatTime(durationRef.current), createdAt: Date.now() };
          if (activeNote) patchNote(activeNote.id, { attachments: [...(activeNote.attachments || []), attachment] });
        };
        stream.getTracks().forEach(t => t.stop());
      };
      recorder.start(1000);
      setIsRecording(true);
      setRecordingTime(0);
      durationRef.current = 0;
      timerRef.current = setInterval(() => {
        setRecordingTime(p => p + 1);
        durationRef.current += 1;
      }, 1000);
    } catch (err) {
      console.error(err);
      alert(isAr ? "فشل بدء التسجيل" : "Failed to start recording");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
    clearInterval(timerRef.current);
  };

  const handleAIAction = async (prompt, label) => {
    if (!activeNote) return;
    setIsAiLoading(true);
    try {
      const plain = activeNote.html.replace(/<[^>]+>/g, ' ');
      const res = await fetch("https://text.pollinations.ai/", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "system", content: "Expert Arabic editor. Output clean HTML block." }, { role: "user", content: `${prompt}\n\n${plain}` }],
          model: "openai"
        })
      });
      const text = await res.text();
      patchNote(activeNote.id, { html: activeNote.html + `<hr/><h3>${label}</h3>` + text.trim().replace(/^```html/, "").replace(/```$/, "") });
    } catch (err) {
      alert(isAr ? "فشل طلب AI" : "AI request failed");
    } finally { setIsAiLoading(false); }
  };

  const modules = useMemo(() => ({
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }, { 'list': 'check' }],
      [{ 'align': [] }, { 'direction': 'rtl' }],
      ['link', 'image', 'video'],
      ['clean']
    ],
  }), []);

  // --- RENDERING COMPONENTS ---

  const renderFolderItem = (f, depth = 0) => {
    const isSelected = activeFolderId === f.id;
    const children = folderChildren(f.id);
    return (
      <div key={f.id} style={{ marginLeft: depth * 12 }}>
        <div 
          onClick={() => setActiveFolderId(f.id)}
          onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.background = `${accent}33`; }}
          onDragLeave={(e) => { e.currentTarget.style.background = isSelected ? `${accent}15` : "transparent"; }}
          onDrop={(e) => {
            e.preventDefault();
            e.currentTarget.style.background = isSelected ? `${accent}15` : "transparent";
            const noteId = e.dataTransfer.getData("noteId");
            if (noteId) patchNote(noteId, { folderId: f.id });
          }}
          style={{ 
            display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: 10, cursor: "pointer",
            background: isSelected ? `${accent}15` : "transparent",
            borderRight: isSelected ? `3px solid ${accent}` : "none",
            transition: "all 0.2s",
            marginBottom: 2
          }}
          onMouseEnter={e => !isSelected && (e.currentTarget.style.background = "rgba(255,255,255,0.05)")}
          onMouseLeave={e => !isSelected && (e.currentTarget.style.background = "transparent")}
        >
          <span style={{ fontSize: 16, color: f.color || "#facc15" }}>
            {f.icon || "📁"}
          </span>
          <span style={{ flex: 1, fontSize: 13, fontWeight: isSelected ? 600 : 400, color: isSelected ? bg.text : bg.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {f.name}
          </span>
          <button onClick={(e) => { e.stopPropagation(); setEditingFolderId(f.id); setEditingFolderName(f.name); setEditingFolderIcon(f.icon||"📁"); setEditingFolderColor(f.color||""); }} style={{ opacity: isSelected ? 1 : 0, background: "transparent", border: "none", cursor: "pointer", fontSize: 12 }}>⚙️</button>
        </div>
        {children.map(c => renderFolderItem(c, depth + 1))}
      </div>
    );
  };

  return (
    <div style={{ display: "flex", height: "calc(100vh - 20px)", gap: 12, padding: 8, color: bg.text }}>
      
      {/* COLUMN 1: FOLDERS TREE */}
      {!isSidebarCollapsed && (
        <GlassPanel style={{ width: 240, display: "flex", flexDirection: "column", padding: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: accent, letterSpacing: 1.5 }}>STRIDE NOTES</div>
            <button onClick={() => setIsSidebarCollapsed(true)} style={{ background: "transparent", border: "none", color: bg.muted, cursor: "pointer" }}>←</button>
          </div>

          <div className="custom-scrollbar" style={{ flex: 1, overflowY: "auto", marginBottom: 12 }}>
            <div 
              onClick={() => setActiveFolderId(ROOT_NOTES_FOLDER_ID)} 
              onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.background = `${accent}33`; }}
              onDragLeave={(e) => { e.currentTarget.style.background = activeFolderId === ROOT_NOTES_FOLDER_ID ? `${accent}15` : "transparent"; }}
              onDrop={(e) => {
                e.preventDefault();
                e.currentTarget.style.background = activeFolderId === ROOT_NOTES_FOLDER_ID ? `${accent}15` : "transparent";
                const noteId = e.dataTransfer.getData("noteId");
                if (noteId) patchNote(noteId, { folderId: ROOT_NOTES_FOLDER_ID });
              }}
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", borderRadius: 10, cursor: "pointer", background: activeFolderId === ROOT_NOTES_FOLDER_ID ? `${accent}15` : "transparent", marginBottom: 8, borderRight: activeFolderId === ROOT_NOTES_FOLDER_ID ? `3px solid ${accent}` : "none" }}
            >
              <span>🏛️</span>
              <span style={{ fontSize: 13, fontWeight: 700 }}>{isAr ? "كل الملاحظات" : "All Notes"}</span>
            </div>
            {folderChildren(null).map(f => renderFolderItem(f))}
          </div>

          <div style={{ borderTop: `1px solid ${bg.border}33`, paddingTop: 12 }}>
            <div style={{ display: "flex", gap: 6 }}>
              <input value={newFolderName} onChange={e => setNewFolderName(e.target.value)} placeholder={isAr ? "مجلد جديد..." : "New folder..."} style={{ flex: 1, background: "rgba(0,0,0,0.2)", border: `1px solid ${bg.border}55`, borderRadius: 8, padding: "6px 10px", fontSize: 12, color: bg.text }} />
              <button onClick={createFolder} style={{ width: 32, background: accent, border: "none", borderRadius: 8, color: "#fff", cursor: "pointer" }}>+</button>
            </div>
          </div>
        </GlassPanel>
      )}

      {/* COLUMN 2: NOTES LIST */}
      <GlassPanel style={{ width: 320, display: "flex", flexDirection: "column", padding: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          {isSidebarCollapsed && <button onClick={() => setIsSidebarCollapsed(false)} style={{ background: "transparent", border: "none", color: bg.muted, cursor: "pointer", fontSize: 18 }}>→</button>}
          <div style={{ position: "relative", flex: 1 }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder={isAr ? "بحث..." : "Search..."} style={{ width: "100%", background: "rgba(0,0,0,0.2)", border: `1px solid ${bg.border}55`, borderRadius: 10, padding: "8px 10px 8px 32px", fontSize: 13, color: bg.text }} />
            <span style={{ position: "absolute", left: 10, top: 8, opacity: 0.5 }}>🔍</span>
          </div>
          <button onClick={createNote} style={{ width: 34, height: 34, background: accent, border: "none", borderRadius: 10, color: "#fff", fontWeight: 800, cursor: "pointer", boxShadow: `0 4px 12px ${accent}44` }}>+</button>
        </div>

        <div className="custom-scrollbar" style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
          {filtered.length === 0 && <div style={{ textAlign: "center", marginTop: 40, color: bg.muted, fontSize: 13 }}>{isAr ? "لا توجد ملاحظات" : "No notes found"}</div>}
          {filtered.map(n => {
            const isSelected = active === n.id;
            const snippet = n.html.replace(/<[^>]+>/g, ' ').slice(0, 60);
            return (
              <div 
                key={n.id} 
                onClick={() => setActive(n.id)}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("noteId", n.id);
                  e.currentTarget.style.opacity = '0.5';
                }}
                onDragEnd={(e) => {
                  e.currentTarget.style.opacity = '1';
                }}
                style={{ 
                  padding: 14, borderRadius: 14, cursor: "pointer", position: "relative",
                  background: isSelected ? "rgba(255,255,255,0.06)" : "transparent",
                  border: `1px solid ${isSelected ? `${accent}44` : "rgba(255,255,255,0.04)"}`,
                  boxShadow: isSelected ? `0 4px 20px rgba(0,0,0,0.2)` : "none",
                  transition: "all 0.2s"
                }}
                onMouseEnter={e => !isSelected && (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
                onMouseLeave={e => !isSelected && (e.currentTarget.style.background = "transparent")}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 16 }}>{n.icon || "📄"}</span>
                  <div style={{ flex: 1, fontWeight: 700, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: isSelected ? accent : bg.text }}>{n.title}</div>
                  <button onClick={(e) => deleteNote(n.id, e)} style={{ opacity: isSelected ? 0.6 : 0, background: "transparent", border: "none", color: "#ef4444", cursor: "pointer" }}>×</button>
                </div>
                <div style={{ fontSize: 12, color: bg.muted, lineHeight: 1.4, height: 34, overflow: "hidden" }}>{snippet || "..."}</div>
                <div style={{ fontSize: 10, color: bg.muted, marginTop: 8, textAlign: isAr ? "left" : "right", opacity: 0.5 }}>{n.created}</div>
              </div>
            );
          })}
        </div>
      </GlassPanel>

      {/* COLUMN 3: EDITOR */}
      <GlassPanel style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {activeNote ? (
          <>
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${bg.border}33`, display: "flex", alignItems: "center", gap: 12, background: "rgba(255,255,255,0.01)" }}>
              <div 
                onClick={() => {}} 
                style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(0,0,0,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, cursor: "pointer" }}
              >
                {activeNote.icon}
              </div>
              <input 
                value={activeNote.title} 
                onChange={e => patchNote(activeNote.id, { title: e.target.value })} 
                style={{ flex: 1, background: "transparent", border: "none", fontSize: 22, fontWeight: 800, color: bg.text, outline: "none" }} 
              />
              
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => handleAIAction("Summarize key points in professional Arabic with bullets.", "📝 Summary")} disabled={isAiLoading} style={{ background: "linear-gradient(135deg, #a855f7, #ec4899)", border: "none", borderRadius: 10, padding: "8px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer", opacity: isAiLoading ? 0.6 : 1 }}>✨ {isAr ? "تلخيص" : "Summary"}</button>
                <button onClick={() => handleAIAction("Organize this note professionally using HTML headings and clean structure in Arabic.", "✨ Cleaned")} disabled={isAiLoading} style={{ background: "linear-gradient(135deg, #3b82f6, #06b6d4)", border: "none", borderRadius: 10, padding: "8px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer", opacity: isAiLoading ? 0.6 : 1 }}>🪄 {isAr ? "تحسين" : "Logic"}</button>
                <div style={{ position: "relative" }}>
                  <button onClick={() => isRecording ? stopRecording() : setShowRecordingMenu(!showRecordingMenu)} style={{ background: isRecording ? "#ef4444" : accent, border: "none", borderRadius: 10, padding: "8px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer", display: "flex", gap: 6, alignItems: "center" }}>
                    <span>{isRecording ? "⏹️" : "🎙️"}</span>
                    {isRecording ? formatTime(recordingTime) : (isAr ? "تسجيل" : "Record")}
                  </button>
                  {showRecordingMenu && !isRecording && (
                    <div style={{ position: "absolute", top: "110%", right: 0, background: bg.card, padding: 8, borderRadius: 12, border: `1px solid ${bg.border}`, boxShadow: "0 10px 40px rgba(0,0,0,0.5)", zIndex: 1000, width: 180 }}>
                      <button onClick={() => startRecording("mic")} style={{ width: "100%", background: "transparent", border: "none", color: bg.text, padding: 10, textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13 }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.05)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>🎙️ {isAr ? "الميكروفون" : "Microphone"}</button>
                      <button onClick={() => startRecording("system")} style={{ width: "100%", background: "transparent", border: "none", color: bg.text, padding: 10, textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13 }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.05)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>🔊 {isAr ? "صوت النظام" : "System Audio"}</button>
                      <button onClick={() => startRecording("both")} style={{ width: "100%", background: "transparent", border: "none", color: bg.text, padding: 10, textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13 }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.05)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>📻 {isAr ? "كلاهما معاً" : "Both (Mic + Sys)"}</button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
              <ReactQuill 
                ref={editorRef} 
                theme="snow" 
                value={localContent} 
                onChange={handleEditorChange} 
                modules={modules} 
                style={{ height: "calc(100% - 50px)", color: bg.text }} 
              />
            </div>
          </>
        ) : (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: 0.3 }}>
            <span style={{ fontSize: 80 }}>📄</span>
            <div style={{ fontSize: 20, fontWeight: 700, marginTop: 16 }}>{isAr ? "اختر ملاحظة للبدء" : "Select a note to begin"}</div>
          </div>
        )}
      </GlassPanel>

      {/* --- MODALS --- */}
      
      {/* Folder Settings Modal */}
      {editingFolderId && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10000 }}>
          <GlassPanel style={{ width: 340, padding: 24, background: bg.card }}>
            <h3 style={{ marginTop: 0 }}>{isAr ? "إعدادات المجلد" : "Folder Settings"}</h3>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, color: bg.muted, display: "block", marginBottom: 6 }}>{isAr ? "الاسم" : "Name"}</label>
              <input value={editingFolderName} onChange={e => setEditingFolderName(e.target.value)} style={{ width: "100%", background: "rgba(0,0,0,0.2)", border: `1px solid ${bg.border}`, borderRadius: 8, padding: 10, color: bg.text }} />
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, color: bg.muted, display: "block", marginBottom: 6 }}>{isAr ? "الأيقونة" : "Icon"}</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {EMOJI_LIST.slice(18, 25).map(e => <button key={e} onClick={() => setEditingFolderIcon(e)} style={{ fontSize: 22, background: editingFolderIcon === e ? `${accent}44` : "transparent", border: "none", cursor: "pointer", padding: 5, borderRadius: 8 }}>{e}</button>)}
              </div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 12, color: bg.muted, display: "block", marginBottom: 6 }}>{isAr ? "اللون" : "Color"}</label>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {NOTE_COLORS.slice(0, 10).map(c => <div key={c} onClick={() => setEditingFolderColor(c)} style={{ width: 28, height: 28, borderRadius: "50%", background: c, cursor: "pointer", border: editingFolderColor === c ? "2px solid #fff" : "none" }} />)}
              </div>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => { updateStore(s => ({ ...s, folders: s.folders.map(f => f.id === editingFolderId ? { ...f, name: editingFolderName, icon: editingFolderIcon, color: editingFolderColor } : f) })); setEditingFolderId(null); }} style={{ flex: 1, background: accent, border: "none", borderRadius: 10, padding: 12, color: "#fff", fontWeight: 700, cursor: "pointer" }}>{isAr ? "حفظ" : "Save"}</button>
              <button onClick={() => setEditingFolderId(null)} style={{ flex: 1, background: "rgba(255,255,255,0.05)", border: "none", borderRadius: 10, padding: 12, color: bg.text, cursor: "pointer" }}>{isAr ? "إلغاء" : "Cancel"}</button>
            </div>
          </GlassPanel>
        </div>
      )}

      {/* Recording Naming Modal */}
      {showNamingModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10000 }}>
          <GlassPanel style={{ width: 340, padding: 24, background: bg.card }}>
            <h3 style={{ marginTop: 0 }}>🎙️ {isAr ? "تسمية التسجيل" : "Name Recording"}</h3>
            <input autoFocus value={namingModalInput} onChange={e => setNamingModalInput(e.target.value)} style={{ width: "100%", background: "rgba(0,0,0,0.2)", border: `1px solid ${bg.border}`, borderRadius: 10, padding: 12, color: bg.text, fontSize: 15, marginBottom: 20, outline: `1px solid ${accent}` }} />
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={confirmStartRecording} style={{ flex: 1, background: accent, border: "none", borderRadius: 10, padding: 12, color: "#fff", fontWeight: 700, cursor: "pointer" }}>{isAr ? "بدء" : "Start"}</button>
              <button onClick={() => setShowNamingModal(false)} style={{ flex: 1, background: "rgba(255,255,255,0.05)", border: "none", borderRadius: 10, padding: 12, color: bg.text, cursor: "pointer" }}>{isAr ? "إلغاء" : "Cancel"}</button>
            </div>
          </GlassPanel>
        </div>
      )}

      {/* --- Styles --- */}
      <style>{`
        .ql-toolbar.ql-snow { border: none !important; background: rgba(0,0,0,0.1) !important; border-radius: 8px !important; margin-bottom: 8px !important; }
        .ql-container.ql-snow { border: none !important; font-family: inherit !important; font-size: 16px !important; line-height: 1.8 !important; }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: ${accent}88; }
      `}</style>

    </div>
  );
}
