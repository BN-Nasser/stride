import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import ReactQuill, { Quill } from "react-quill";
import ImageDropAndPaste from "quill-image-drop-and-paste";
import "react-quill/dist/quill.snow.css";
import html2pdf from "html2pdf.js";

Quill.register("modules/imageDropAndPaste", ImageDropAndPaste);

// A set of beautiful gradients for cover images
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

const EMOJI_LIST = ["📄", "📝", "💡", "🎯", "🚀", "🎓", "📚", "🔥", "✨", "🌺", "🎨", "💻", "🧠", "⚡", "🌈", "🏆", "🌟", "💼", "🗓️", "📌"];

export default function ProfessionalNotes({ notes, setNotes, t, bg, accent, settings = {} }) {
  const isAr = settings.lang === "ar";
  const ROOT_NOTES_FOLDER_ID = "notes_root";
  const TODAY = new Date().toISOString().slice(0, 10);
  
  const editorRef = useRef(null);
  const pdfContainerRef = useRef(null);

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
        html: n.html || String(n.body || "").split("\n").map(x => x.replace(/</g, "&lt;").replace(/>/g, "&gt;")).join("<br/>") || "",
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

  const [isRecordingMic, setIsRecordingMic] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const recognitionRef = useRef(null);

  const store = useMemo(() => normalizeStore(notes), [notes, isAr]);
  const [active, setActive] = useState(null);
  const [activeFolderId, setActiveFolderId] = useState(ROOT_NOTES_FOLDER_ID);
  const [expandedFolders, setExpandedFolders] = useState({ [ROOT_NOTES_FOLDER_ID]: true });
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [search, setSearch] = useState("");
  
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const [showIconPicker, setShowIconPicker] = useState(false);

  useEffect(() => {
    if (Array.isArray(notes)) setNotes(normalizeStore(notes));
  }, [notes, setNotes]);

  useEffect(() => {
    if (active && store.notes.some(n => n.id === active)) return;
    setActive(store.notes[0]?.id || null);
  }, [store.notes, active]);

  const updateStore = (updater) => setNotes(prev => updater(normalizeStore(prev)));
  const folders = store.folders || [];
  const notesList = store.notes || [];

  const folderChildrenMap = useMemo(() => {
    const map = new Map();
    folders.forEach(f => {
      const pid = f.parentId ?? null;
      if (!map.has(pid)) map.set(pid, []);
      map.get(pid).push(f);
    });
    return map;
  }, [folders]);
  const folderChildren = (pid) => folderChildrenMap.get(pid ?? null) || [];

  const collectFolderIds = (rootId) => {
    const stack = [rootId];
    const seen = new Set();
    while (stack.length) {
      const id = stack.pop();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      folderChildren(id).forEach(ch => stack.push(ch.id));
    }
    return seen;
  };

  const activeScope = collectFolderIds(activeFolderId || ROOT_NOTES_FOLDER_ID);
  const filtered = notesList.filter(n => {
    if (!activeScope.has(n.folderId || ROOT_NOTES_FOLDER_ID)) return false;
    if (!search.trim()) return true;
    const plain = (n.html || "").replace(/<[^>]*>/g, " ");
    const hay = [n.title, plain, (n.tags || []).join(" ")].join(" ").toLowerCase();
    return hay.includes(search.toLowerCase());
  });

  const activeNote = notesList.find(n => n.id === active) || null;

  const createNote = () => {
    const title = (newNoteTitle || "").trim() || (isAr ? "بدون عنوان" : "Untitled");
    const id = `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    updateStore(s => ({
      ...s,
      notes: [{ id, title, html: "", folderId: activeFolderId || ROOT_NOTES_FOLDER_ID, created: TODAY, updatedAt: Date.now(), tags: [], attachments: [], cover: null, icon: "📄" }, ...s.notes]
    }));
    setNewNoteTitle("");
    setActive(id);
  };

  const createFolder = () => {
    const name = (newFolderName || "").trim();
    if (!name) return;
    const id = `fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    updateStore(s => ({
      ...s,
      folders: [...s.folders, { id, name, parentId: activeFolderId === ROOT_NOTES_FOLDER_ID ? null : activeFolderId, createdAt: TODAY }]
    }));
    setNewFolderName("");
    setExpandedFolders(p => ({ ...p, [activeFolderId || ROOT_NOTES_FOLDER_ID]: true }));
    setActiveFolderId(id);
  };

  const deleteFolder = (id) => {
    if (id === ROOT_NOTES_FOLDER_ID) return;
    if (!window.confirm(isAr ? "هل أنت متأكد من حذف هذا المجلد وما يحتويه؟" : "Are you sure you want to delete this folder and its contents?")) return;
    const toKill = collectFolderIds(id);
    updateStore(s => ({
      ...s,
      folders: s.folders.filter(f => !toKill.has(f.id)),
      notes: s.notes.filter(n => !toKill.has(n.folderId))
    }));
    if (toKill.has(activeFolderId)) setActiveFolderId(ROOT_NOTES_FOLDER_ID);
  };

  const deleteNote = (id) => {
    if (!window.confirm(isAr ? "حذف هذه الملاحظة؟" : "Delete this note?")) return;
    updateStore(s => ({ ...s, notes: s.notes.filter(n => n.id !== id) }));
  };

  const patchNote = (id, updates) => {
    updateStore(s => ({
      ...s,
      notes: s.notes.map(n => n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n)
    }));
  };

  // ----------------------------------------
  // Audio Recording & Transcription (Offline Native)
  // ----------------------------------------
  const handleStartRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert(isAr 
        ? "عذراً، متصفحك أو هذا التطبيق (نسخة سطح المكتب) لا يدعم التعرف على الصوت المدعوم داخلياً أوفلاين بسبب قيود نظام التشغيل. يرجى استخدام متصفح Chrome للويب." 
        : "Sorry, native offline speech recognition is not supported in this Desktop app / browser due to OS limitations. Please use Chrome web.");
      return;
    }
    
    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = isAr ? 'ar-SA' : 'en-US';

      recognition.onstart = () => {
        setIsRecordingMic(true);
      };

      recognition.onresult = (event) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        
        if (finalTranscript && activeNote) {
          const editor = editorRef.current?.getEditor();
          if (editor) {
            const range = editor.getSelection() || { index: editor.getLength() };
            editor.insertText(range.index, " " + finalTranscript + " ");
            editor.setSelection(range.index + finalTranscript.length + 2);
          } else {
            patchNote(activeNote.id, { html: activeNote.html + " " + finalTranscript });
          }
        }
      };

      recognition.onerror = (event) => {
        console.error("Speech recognition error", event.error);
        if (event.error === 'not-allowed') {
          alert(isAr ? "الرجاء السماح بالوصول إلى الميكروفون." : "Please allow microphone access.");
        }
        setIsRecordingMic(false);
      };

      recognition.onend = () => {
        setIsRecordingMic(false);
      };

      recognition.start();
    } catch (err) {
      console.error(err);
      alert(isAr ? "فشل بدء التسجيل الصوتي." : "Failed to start speech recognition.");
      setIsRecordingMic(false);
    }
  };

  const handleStopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecordingMic(false);
    }
  };

  // ----------------------------------------
  // AI Organize and Summarize (Free via Pollinations)
  // ----------------------------------------
  const handleAIAssist = async () => {
    if (!activeNote) return;
    
    setIsAiLoading(true);
    try {
      const plainTextOriginal = activeNote.html.replace(/<[^>]+>/g, ' ');
      if (!plainTextOriginal.trim()) {
        alert(isAr ? "الملاحظة فارغة." : "Note is empty.");
        setIsAiLoading(false);
        return;
      }
      
      const res = await fetch("https://text.pollinations.ai/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "system",
              content: "You are an expert editor. Organize, summarize, and format the user text professionally into HTML (using <h2>, <p>, <ul>, <li>, <strong>). Output ONLY the HTML code, without any markdown backticks, explanations, or code blocks."
            },
            {
              role: "user",
              content: "LANGUAGE REQUIRED: " + (isAr ? "Arabic" : "English") + "\\n\\nTEXT TO ORGANIZE:\\n" + plainTextOriginal
            }
          ],
          model: "openai", // Uses GPT/Llama models free under the hood
          seed: 42
        })
      });
      
      if (!res.ok) throw new Error("API Network error");
      
      let organizedHTML = await res.text();
      organizedHTML = organizedHTML.trim();
      
      if (organizedHTML.startsWith("```html")) {
        organizedHTML = organizedHTML.replace(/^```html/, '').replace(/```$/, '');
      } else if (organizedHTML.startsWith("```")) {
        organizedHTML = organizedHTML.replace(/^```/, '').replace(/```$/, '');
      }
      
      patchNote(activeNote.id, { html: activeNote.html + "<hr/><br/><h2>✨ " + (isAr ? "ملخص منظم بالذكاء الاصطناعي" : "AI Organized Summary") + "</h2>" + organizedHTML });
    } catch (err) {
      console.error(err);
      alert(isAr ? "فشلت عملية التحسين بالذكاء الاصطناعي. تأكد من اتصالك بالإنترنت." : "AI Formatting failed. Check your internet connection.");
    } finally {
      setIsAiLoading(false);
    }
  };

  // ----------------------------------------
  // Export Functions
  // ----------------------------------------
  const handleExportPDF = () => {
    if (!activeNote) return;
    const element = document.createElement("div");
    element.innerHTML = `
      <div style="padding: 40px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #333; direction: ${isAr ? 'rtl' : 'ltr'};">
        ${activeNote.cover ? (
          activeNote.cover.startsWith('linear-gradient') || activeNote.cover.startsWith('#')
            ? `<div style="width: 100%; height: 200px; background: ${activeNote.cover}; border-radius: 12px; margin-bottom: 20px;"></div>`
            : `<img src="${activeNote.cover}" style="width: 100%; height: 200px; object-fit: cover; border-radius: 12px; margin-bottom: 20px;" />`
        ) : ""}
        <h1 style="font-size: 36px; margin-bottom: 20px; border-bottom: 2px solid #eee; padding-bottom: 10px;">
          ${activeNote.icon || ""} ${activeNote.title}
        </h1>
        <div style="font-size: 14px; color: #777; margin-bottom: 30px;">
          ${isAr ? "تاريخ الإنشاء:" : "Created:"} ${activeNote.created}
        </div>
        <div style="line-height: 1.6; font-size: 12pt;">
          ${activeNote.html}
        </div>
      </div>
    `;

    const opt = {
      margin:       0.5,
      filename:     `${activeNote.title || 'Note'}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true },
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save();
  };

  const handleExportWord = () => {
    if (!activeNote) return;
    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Export HTML to Word</title></head><body>";
    const footer = "</body></html>";
    const html = `
      <div style="font-family: Arial, sans-serif; direction: ${isAr ? 'rtl' : 'ltr'};">
        <h1>${activeNote.title}</h1>
        <p style="color: gray;">Created: ${activeNote.created}</p>
        <hr/>
        <div>${activeNote.html}</div>
      </div>
    `;
    const sourceHTML = header + html + footer;
    const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = source;
    fileDownload.download = `${activeNote.title || 'Note'}.doc`;
    fileDownload.click();
    document.body.removeChild(fileDownload);
  };

  // ----------------------------------------
  // Quill Modules Settings
  // ----------------------------------------
  const imageHandler = useCallback((dataUrl, type, imageData) => {
    if (!editorRef.current) return;
    const editor = editorRef.current.getEditor();
    const range = editor.getSelection() || { index: editor.getLength() };
    editor.insertEmbed(range.index, "image", dataUrl);
    editor.setSelection(range.index + 1);
  }, []);

  const modules = useMemo(() => ({
    imageDropAndPaste: {
      handler: imageHandler,
    },
    toolbar: [
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'script': 'sub'}, { 'script': 'super' }],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }, { 'list': 'check' }],
      [{ 'indent': '-1'}, { 'indent': '+1' }],
      [{ 'direction': 'rtl' }, { 'align': [] }],
      ['blockquote', 'code-block'],
      ['link', 'image', 'video'],
      ['clean']
    ],
  }), [imageHandler]);

  // ----------------------------------------
  // Render Helpers
  // ----------------------------------------
  const renderFolderTree = (pid, depth = 0) => {
    const ch = folderChildren(pid);
    if (!ch.length) return null;
    return (
      <div style={{ marginLeft: depth > 0 ? 12 : 0, display: "flex", flexDirection: "column", gap: 2 }}>
        {ch.map(f => {
          const isExp = expandedFolders[f.id];
          const isActive = activeFolderId === f.id;
          const hasCh = folderChildrenMap.has(f.id) && folderChildrenMap.get(f.id).length > 0;
          return (
            <React.Fragment key={f.id}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 8px", borderRadius: 8, background: isActive ? accent + "22" : "transparent", cursor: "pointer", border: isActive ? `1px solid ${accent}55` : "1px solid transparent", transition: "all 0.2s" }} onClick={() => setActiveFolderId(f.id)}>
                <button onClick={(e) => { e.stopPropagation(); setExpandedFolders(p => ({ ...p, [f.id]: !p[f.id] })); }} style={{ width: 18, height: 18, border: "none", background: "transparent", color: bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", visibility: hasCh ? "visible" : "hidden", padding: 0 }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: isExp ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 0.2s" }}><polyline points="9 18 15 12 9 6" /></svg>
                </button>
                <span style={{ fontSize: 16 }}>{f.id === ROOT_NOTES_FOLDER_ID ? "📚" : "📁"}</span>
                <span style={{ fontSize: 13, fontWeight: isActive ? 600 : 400, color: isActive ? accent : bg.text, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span>
                {f.id !== ROOT_NOTES_FOLDER_ID && isActive && (
                  <button onClick={(e) => { e.stopPropagation(); deleteFolder(f.id); }} style={{ background: "transparent", border: "none", color: "#ef4444", cursor: "pointer", padding: "0 4px" }}>×</button>
                )}
              </div>
              {isExp && renderFolderTree(f.id, depth + 1)}
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  return (
    <div style={{ display: "flex", height: "calc(100vh - 80px)", overflow: "hidden", gap: 20 }}>
      {/* ---------------- SIDEBAR ---------------- */}
      <div className="custom-scrollbar" style={{ width: 280, flexShrink: 0, display: "flex", flexDirection: "column", gap: 15, borderRight: `1px solid ${bg.border}`, paddingRight: 15, overflowY: "auto" }}>
        {/* Search */}
        <div style={{ position: "relative" }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={isAr ? "البحث في الملاحظات..." : "Search notes..."}
            style={{ width: "100%", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "10px 10px 10px 36px", color: bg.text, fontSize: 13, outline: "none", boxSizing: "border-box" }}
          />
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={bg.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
        </div>

        {/* Quick Add */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 6 }}>
          <input
            value={newNoteTitle}
            onChange={e => setNewNoteTitle(e.target.value)}
            onKeyDown={e => e.key === "Enter" && createNote()}
            placeholder={isAr ? "ملاحظة جديدة..." : "New note..."}
            style={{ width: "100%", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px 10px", color: bg.text, fontSize: 13, outline: "none", boxSizing: "border-box" }}
          />
          <button onClick={createNote} style={{ background: accent, color: "#fff", border: "none", borderRadius: 8, padding: "0 12px", cursor: "pointer", fontWeight: 700 }}>{isAr ? "إضافة" : "Add"}</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 6 }}>
          <input
            value={newFolderName}
            onChange={e => setNewFolderName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && createFolder()}
            placeholder={isAr ? "مجلد جديد..." : "New folder..."}
            style={{ width: "100%", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px 10px", color: bg.text, fontSize: 13, outline: "none", boxSizing: "border-box" }}
          />
          <button onClick={createFolder} style={{ background: bg.surface, color: bg.text, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "0 12px", cursor: "pointer", fontWeight: 700 }}>+ {isAr ? "مجلد" : "Folder"}</button>
        </div>

        {/* Folders Tree */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: bg.muted, textTransform: "uppercase", letterSpacing: 1 }}>{isAr ? "المجلدات" : "Folders"}</div>
          {renderFolderTree(null)}
        </div>

        {/* Notes List */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10, marginTop: 10, borderTop: `1px solid ${bg.border}`, paddingTop: 15 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: bg.muted, textTransform: "uppercase", letterSpacing: 1 }}>{isAr ? "الملاحظات" : "Notes"} ({filtered.length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingBottom: 20 }}>
            {filtered.map(n => {
              const isActive = active === n.id;
              return (
                <div key={n.id} onClick={() => setActive(n.id)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", borderRadius: 10, background: isActive ? accent + "1a" : bg.surface, border: `1px solid ${isActive ? accent : bg.border}`, cursor: "pointer", transition: "all 0.2s" }}>
                  <span style={{ fontSize: 18 }}>{n.icon || "📄"}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: isActive ? 700 : 500, color: isActive ? accent : bg.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.title}</div>
                    <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>{new Date(n.updatedAt || Date.now()).toLocaleDateString()}</div>
                  </div>
                  {isActive && <button onClick={(e) => { e.stopPropagation(); deleteNote(n.id); }} style={{ width: 24, height: 24, borderRadius: 6, background: "#ef444422", color: "#ef4444", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>×</button>}
                </div>
              );
            })}
            {!filtered.length && <div style={{ fontSize: 13, color: bg.muted, textAlign: "center", padding: "20px 0" }}>{isAr ? "لا توجد ملاحظات." : "No notes found."}</div>}
          </div>
        </div>
      </div>

      {/* ---------------- EDITOR ---------------- */}
      <div style={{ flex: 1, background: bg.card, borderRadius: 16, border: `1px solid ${bg.border}`, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
        {activeNote ? (
          <>
            {/* Editor Tools Header */}
            <div style={{ padding: "12px 20px", borderBottom: `1px solid ${bg.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", background: bg.surface, flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, color: bg.muted }}>{isAr ? "آخر تعديل:" : "Last edited:"} {new Date(activeNote.updatedAt).toLocaleTimeString()}</span>
                <div style={{ width: 1, height: 16, background: bg.border }} />
                
                {/* AI Audio & Formatting Tools */}
                <div style={{ display: "flex", gap: 6 }}>
                  {isRecordingMic ? (
                    <button onClick={handleStopRecording} style={{ background: "#ef444422", border: `1px solid #ef4444`, borderRadius: 8, color: "#ef4444", padding: "6px 10px", fontSize: 11, cursor: "pointer", fontWeight: 700, display: "flex", alignItems: "center", gap: 5 }}>
                      <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#ef4444", animation: "pulse 1.5s infinite" }} />
                      {isAr ? "إيقاف التسجيل الإملائي" : "Stop Dictation"}
                    </button>
                  ) : (
                    <button onClick={() => handleStartRecording()} disabled={isAiLoading} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, color: bg.text, padding: "5px 9px", fontSize: 12, cursor: isAiLoading ? "wait" : "pointer", opacity: isAiLoading ? 0.5 : 1, display: "flex", alignItems: "center", gap: 5 }}>
                      🎤 {isAr ? "إملاء (أوفلاين)" : "Dictate (Offline)"}
                    </button>
                  )}
                  <button onClick={handleAIAssist} disabled={isAiLoading} style={{ background: "linear-gradient(135deg, #a855f7 0%, #ec4899 100%)", border: "none", borderRadius: 8, color: "#fff", padding: "5px 12px", fontSize: 12, cursor: isAiLoading ? "wait" : "pointer", fontWeight: 700, opacity: isAiLoading ? 0.7 : 1, display: "flex", alignItems: "center", gap: 5 }}>
                    {isAiLoading ? "⏳..." : "✨ " + (isAr ? "تحسين وتلخيص بالـ AI" : "AI Improve & Format")}
                  </button>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={handleExportWord} style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 13, cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                  Word
                </button>
                <button onClick={handleExportPDF} style={{ background: "#ef4444", color: "#fff", border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 13, cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                  PDF
                </button>
              </div>
            </div>

            <div className="custom-scrollbar" style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>
              {/* Cover Image Area */}
              <div style={{ 
                height: activeNote.cover ? 240 : 60, 
                background: activeNote.cover ? (activeNote.cover.startsWith('linear-gradient') || activeNote.cover.startsWith('#') ? activeNote.cover : `url(${activeNote.cover}) center/cover no-repeat`) : "transparent",
                position: "relative",
                transition: "height 0.3s ease"
              }}>
                <div style={{ position: "absolute", bottom: activeNote.cover ? 15 : 0, right: 20, display: "flex", gap: 8, opacity: activeNote.cover ? 1 : 0.4, transition: "opacity 0.2s" }} className="cover-actions">
                  <button onClick={() => setShowCoverPicker(!showCoverPicker)} style={{ background: "rgba(0,0,0,0.5)", color: "#fff", border: "none", borderRadius: 6, padding: "6px 12px", fontSize: 12, cursor: "pointer", backdropFilter: "blur(4px)" }}>
                    🖼️ {isAr ? "تغيير الغلاف" : "Change Cover"}
                  </button>
                  {activeNote.cover && (
                    <button onClick={() => patchNote(activeNote.id, { cover: null })} style={{ background: "rgba(0,0,0,0.5)", color: "#fff", border: "none", borderRadius: 6, padding: "6px 12px", fontSize: 12, cursor: "pointer", backdropFilter: "blur(4px)" }}>
                      ❌ {isAr ? "إزالة" : "Remove"}
                    </button>
                  )}
                </div>

                {showCoverPicker && (
                  <div style={{ position: "absolute", top: "100%", right: 20, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 15, zIndex: 10, width: 320, boxShadow: "0 10px 40px rgba(0,0,0,0.2)" }}>
                    <div style={{ fontWeight: 600, marginBottom: 10, fontSize: 13, color: bg.muted }}>{isAr ? "قوالب متدرجة" : "Gradients"}</div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 15 }}>
                      {COVER_TEMPLATES.map((grad, i) => (
                        <div key={i} onClick={() => { patchNote(activeNote.id, { cover: grad }); setShowCoverPicker(false); }} style={{ height: 40, background: grad, borderRadius: 6, cursor: "pointer", border: `2px solid ${activeNote.cover === grad ? accent : "transparent"}` }} />
                      ))}
                    </div>
                    <div style={{ fontWeight: 600, marginBottom: 10, fontSize: 13, color: bg.muted }}>{isAr ? "صورة مخصصة (الرابط)" : "Custom Image URL"}</div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <input 
                        placeholder="https://..." 
                        onKeyDown={e => { if(e.key === "Enter" && e.target.value) { patchNote(activeNote.id, { cover: e.target.value }); setShowCoverPicker(false); e.target.value=""; } }}
                        style={{ flex: 1, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 6, padding: "6px 10px", color: bg.text, outline: "none", fontSize: 13 }} 
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Notion-style Document Body */}
              <div style={{ maxWidth: 900, width: "100%", margin: "0 auto", padding: "0 40px 60px", position: "relative" }}>
                
                {/* Icon Wrapper */}
                <div style={{ position: "relative", marginTop: activeNote.cover ? -40 : 10, marginBottom: 10 }}>
                  <button onClick={() => setShowIconPicker(!showIconPicker)} style={{ fontSize: 64, background: "transparent", border: "none", cursor: "pointer", padding: 0, lineHeight: 1, filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.1))" }}>
                    {activeNote.icon || "📄"}
                  </button>
                  
                  {showIconPicker && (
                    <div style={{ position: "absolute", top: "100%", left: 0, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 12, zIndex: 10, width: 260, boxShadow: "0 10px 40px rgba(0,0,0,0.2)", display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {EMOJI_LIST.map((em, i) => (
                        <button key={i} onClick={() => { patchNote(activeNote.id, { icon: em }); setShowIconPicker(false); }} style={{ fontSize: 24, background: "transparent", border: "none", cursor: "pointer", padding: 4, borderRadius: 6 }} onMouseEnter={e => e.currentTarget.style.background = bg.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                          {em}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Title Input */}
                <input
                  value={activeNote.title}
                  onChange={e => patchNote(activeNote.id, { title: e.target.value })}
                  placeholder={isAr ? "عنوان الملاحظة المستند..." : "Document Title..."}
                  style={{ width: "100%", background: "transparent", border: "none", outline: "none", fontSize: 42, fontWeight: 800, color: bg.text, marginBottom: 30, fontFamily: "inherit" }}
                />

                {/* React Quill Editor */}
                <div className="quill-editor-container" style={{ minHeight: "60vh" }}>
                  <ReactQuill
                    ref={editorRef}
                    theme="snow"
                    value={activeNote.html}
                    onChange={(content) => patchNote(activeNote.id, { html: content })}
                    modules={modules}
                    placeholder={isAr ? "ابدأ الكتابة هنا... يمكنك استخدام شريط الأدوات بالأعلى للتنسيق وإضافة صور." : "Start typing here... use the toolbar above to format and add images."}
                    style={{ border: "none" }}
                  />
                </div>
              </div>
            </div>
          </>
        ) : (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: bg.muted, gap: 15 }}>
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
            <div style={{ fontSize: 18, fontWeight: 600 }}>{isAr ? "اختر ملاحظة أو قم بإنشاء واحدة جديدة" : "Select a note or create a new one"}</div>
          </div>
        )}
      </div>
    </div>
  );
}
