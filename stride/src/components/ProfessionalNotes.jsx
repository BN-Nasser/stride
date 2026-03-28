import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import ReactQuill, { Quill } from "react-quill";
import ImageDropAndPaste from "quill-image-drop-and-paste";
import "react-quill/dist/quill.snow.css";
import html2pdf from "html2pdf.js";
import { ResizableImage } from "./ResizableImage.jsx";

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

const FolderIcon = ({ color, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
    <path d="M10 4H4C2.89 4 2.01 4.89 2.01 6L2 18C2 19.11 2.89 20 4 20H20C21.11 20 22 19.11 22 18V8C22 6.89 21.11 6 20 6H12L10 4Z" 
      fill={color || "#facc15"} fillOpacity="0.9" />
    <path d="M10 4L12 6H20C21.11 6 22 6.89 22 8V9H2L2.01 6C2.01 4.89 2.89 4 4 4H10Z" 
      fill="white" fillOpacity="0.2" />
  </svg>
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

  // Modals & Pickers (existing)
  const [editingFolderId, setEditingFolderId] = useState(null);
  const [editingFolderName, setEditingFolderName] = useState("");
  const [editingFolderIcon, setEditingFolderIcon] = useState("");
  const [editingFolderColor, setEditingFolderColor] = useState("");
  const [newFolderName, setNewFolderName] = useState("");

  // Folder tree state (new)
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [contextMenuFolderId, setContextMenuFolderId] = useState(null);
  const [renamingFolderId, setRenamingFolderId] = useState(null);
  const [renamingFolderName, setRenamingFolderName] = useState("");
  const [creatingSubfolderId, setCreatingSubfolderId] = useState(null);
  const [creatingSubfolderName, setCreatingSubfolderName] = useState("");
  const [movingFolderId, setMovingFolderId] = useState(null);
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [colorPickerFolderId, setColorPickerFolderId] = useState(null);

  const FOLDER_COLORS = [
    "#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b",
    "#10b981", "#ef4444", "#06b6d4", "#f97316",
    "#84cc16", "#6366f1", "#14b8a6", "#f43f5e"
  ];

  useEffect(() => {
    if (!colorPickerFolderId) return;
    const close = () => setColorPickerFolderId(null);
    const timer = setTimeout(() => document.addEventListener("click", close), 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", close);
    };
  }, [colorPickerFolderId]);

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
        notes: raw.notes.map(n => ({ ...n, folderId: n.folderId || ROOT_NOTES_FOLDER_ID, images: n.images || [] })),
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
        folderId: n.folderId || ROOT_NOTES_FOLDER_ID,
        created: n.created || TODAY,
        updatedAt: Date.now(),
        tags: Array.isArray(n.tags) ? n.tags : [],
        attachments: Array.isArray(n.attachments) ? n.attachments : [],
        cover: n.cover || null,
        icon: n.icon || "📄",
        images: n.images || []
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

  useEffect(() => {
    if (!active) return;
    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (!item.type.startsWith("image/")) continue;
        e.preventDefault();
        const file = item.getAsFile();
        if (!file) continue;
        const reader = new FileReader();
        reader.onload = (ev) => {
          const src = ev.target.result;
          addImageToNote(src);
        };
        reader.readAsDataURL(file);
      }
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [active]);

  const addImageToNote = (src) => {
    const imgObj = {
      id: `img_${Date.now()}`,
      type: "image",
      src,
      x: 40,
      y: 40,
      width: 320,
      height: "auto"
    };
    updateStore(s => ({
      ...s,
      notes: s.notes.map(n => n.id === active ? { ...n, images: [...(n.images || []), imgObj] } : n)
    }));
  };

  // Close context menu on outside click
  useEffect(() => {
    if (!contextMenuFolderId && !movingFolderId) return;
    const handler = (e) => {
      if (!e.target.closest(".folder-ctx-menu")) {
        setContextMenuFolderId(null);
        setMovingFolderId(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [contextMenuFolderId, movingFolderId]);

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
      // "All Notes" shows everything
      if (activeFolderId !== ROOT_NOTES_FOLDER_ID) {
        if (!activeScope.has(n.folderId || ROOT_NOTES_FOLDER_ID)) return false;
      }
      if (!search.trim()) return true;
      const plain = (n.html || "").replace(/<[^>]*>/g, " ").toLowerCase();
      const hay = [n.title, plain, (n.tags || []).join(" ")].join(" ").toLowerCase();
      return hay.includes(search.toLowerCase());
    });
  }, [notesList, activeScope, activeFolderId, search]);

  const activeNote = notesList.find(n => n.id === active) || null;

  const patchNote = (id, updates) => {
    updateStore(s => ({
      ...s,
      notes: s.notes.map(n => n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n)
    }));
  };

  const createNote = () => {
    const id = `note_${Date.now()}`;
    const folderId = activeFolderId || ROOT_NOTES_FOLDER_ID;
    updateStore(s => ({
      ...s,
      notes: [{ id, title: isAr ? "ملاحظة جديدة" : "New Note", html: "", folderId, created: TODAY, updatedAt: Date.now(), tags: [], attachments: [], icon: "📄" }, ...s.notes]
    }));
    setActive(id);
  };

  const createFolder = (parentId, name) => {
    const finalName = (name || newFolderName).trim();
    if (!finalName) return;
    const id = `fld_${Date.now()}`;
    updateStore(s => ({
      ...s,
      folders: [...s.folders, { id, name: finalName, parentId: parentId ?? null, createdAt: TODAY }]
    }));
    setNewFolderName("");
    setShowNewFolderInput(false);
    if (parentId) {
      setExpandedFolders(prev => new Set([...prev, parentId]));
    }
  };

  // --- Folder tree helpers ---

  const countNotesInFolder = useCallback((folderId) => {
    if (folderId === ROOT_NOTES_FOLDER_ID) return notesList.length;
    const ids = collectFolderIds(folderId);
    return notesList.filter(n => ids.has(n.folderId || ROOT_NOTES_FOLDER_ID)).length;
  }, [notesList, folders]);

  const toggleFolderExpand = (folderId, e) => {
    if (e) e.stopPropagation();
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  };

  const isDescendantOf = (folderId, potentialAncestorId) => {
    if (folderId === potentialAncestorId) return true;
    const ids = collectFolderIds(potentialAncestorId);
    return ids.has(folderId);
  };

  const renameFolder = (folderId, newName) => {
    if (!newName.trim()) { setRenamingFolderId(null); return; }
    updateStore(s => ({
      ...s,
      folders: s.folders.map(f => f.id === folderId ? { ...f, name: newName.trim() } : f)
    }));
    setRenamingFolderId(null);
  };

  const addSubfolder = (parentId, name) => {
    if (!name.trim()) { setCreatingSubfolderId(null); setCreatingSubfolderName(""); return; }
    const id = `fld_${Date.now()}`;
    updateStore(s => ({
      ...s,
      folders: [...s.folders, { id, name: name.trim(), parentId, createdAt: TODAY }]
    }));
    setCreatingSubfolderId(null);
    setCreatingSubfolderName("");
    setExpandedFolders(prev => new Set([...prev, parentId]));
  };

  const moveFolderTo = (folderId, newParentId) => {
    if (folderId === newParentId) return;
    if (folderId === ROOT_NOTES_FOLDER_ID) return;
    if (isDescendantOf(newParentId, folderId)) return;
    updateStore(s => ({
      ...s,
      folders: s.folders.map(f => f.id === folderId ? { ...f, parentId: newParentId === ROOT_NOTES_FOLDER_ID ? null : newParentId } : f)
    }));
    setMovingFolderId(null);
    setContextMenuFolderId(null);
  };

  const deleteFolderAction = (folderId) => {
    if (folderId === ROOT_NOTES_FOLDER_ID) return;
    if (!window.confirm(isAr ? "حذف المجلد؟ سيتم نقل الملاحظات إلى 'كل الملاحظات'" : "Delete folder? Notes will be moved to 'All Notes'")) return;
    const descendantIds = collectFolderIds(folderId);
    updateStore(s => ({
      ...s,
      folders: s.folders.filter(f => !descendantIds.has(f.id) || f.id === ROOT_NOTES_FOLDER_ID),
      notes: s.notes.map(n => descendantIds.has(n.folderId) ? { ...n, folderId: ROOT_NOTES_FOLDER_ID } : n)
    }));
    if (descendantIds.has(activeFolderId)) setActiveFolderId(ROOT_NOTES_FOLDER_ID);
    setContextMenuFolderId(null);
  };

  const deleteNote = (id, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!window.confirm(isAr ? "حذف الملاحظة؟" : "Delete note?")) return;
    updateStore(s => ({ ...s, notes: s.notes.filter(n => n.id !== id) }));
    if (active === id) {
      setActive(null);
    }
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

  const deleteAttachment = (attId) => {
    if (!activeNote) return;
    patchNote(activeNote.id, { attachments: (activeNote.attachments || []).filter(a => a.id !== attId) });
  };

  // --- Export Functions ---
  const exportToPDF = () => {
    if (!activeNote) return;
    const wrapper = document.createElement("div");
    wrapper.innerHTML = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #1a1a2e; max-width: 800px; margin: 0 auto;">
        <div style="border-bottom: 3px solid #6366f1; padding-bottom: 16px; margin-bottom: 24px;">
          <h1 style="margin: 0; font-size: 28px; color: #1a1a2e;">${activeNote.icon || "📄"} ${activeNote.title}</h1>
          <p style="margin: 8px 0 0; font-size: 12px; color: #64748b;">Created: ${activeNote.created} | Exported: ${new Date().toLocaleDateString()}</p>
        </div>
        <div style="font-size: 15px; line-height: 1.8; color: #334155;">${activeNote.html || "<p>No content</p>"}</div>
        ${(activeNote.attachments || []).length > 0 ? `
          <div style="border-top: 2px solid #e2e8f0; margin-top: 32px; padding-top: 16px;">
            <h3 style="color: #6366f1; font-size: 14px;">📎 Attachments (${activeNote.attachments.length})</h3>
            ${activeNote.attachments.map(a => `<p style="font-size: 13px; color: #64748b;">🎙️ ${a.name} — ${a.duration || ""}</p>`).join("")}
          </div>
        ` : ""}
        <div style="margin-top: 40px; padding-top: 12px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 10px; color: #94a3b8;">Exported from Stride Notes</div>
      </div>
    `;
    html2pdf().set({
      margin: [10, 10, 10, 10],
      filename: `${activeNote.title.replace(/[^a-zA-Z0-9\u0600-\u06FF ]/g, "_")}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
    }).from(wrapper).save();
  };

  const exportToWord = () => {
    if (!activeNote) return;
    const htmlContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"><title>${activeNote.title}</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #1a1a2e; line-height: 1.8; }
        h1 { color: #1a1a2e; border-bottom: 3px solid #6366f1; padding-bottom: 12px; }
        h2, h3 { color: #334155; }
        p { font-size: 14px; }
        table { border-collapse: collapse; width: 100%; }
        td, th { border: 1px solid #ddd; padding: 8px; }
      </style></head>
      <body>
        <h1>${activeNote.icon || "📄"} ${activeNote.title}</h1>
        <p style="color: #64748b; font-size: 12px;">Created: ${activeNote.created} | Exported: ${new Date().toLocaleDateString()}</p>
        <hr/>
        ${activeNote.html || "<p></p>"}
        ${(activeNote.attachments || []).length > 0 ? `
          <hr/><h3>📎 Attachments</h3>
          ${activeNote.attachments.map(a => `<p>🎙️ ${a.name} — ${a.duration || ""}</p>`).join("")}
        ` : ""}
        <hr/><p style="text-align:center; font-size:10px; color:#94a3b8;">Exported from Stride Notes</p>
      </body></html>
    `;
    const blob = new Blob([htmlContent], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeNote.title.replace(/[^a-zA-Z0-9\u0600-\u06FF ]/g, "_")}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- AI Actions ---
  const handleAIAction = async (actionType) => {
    if (!activeNote) return;
    setIsAiLoading(true);
    try {
      const plain = activeNote.html.replace(/<[^>]+>/g, ' ').trim();
      if (!plain) { alert(isAr ? "الملاحظة فارغة" : "Note is empty"); setIsAiLoading(false); return; }

      let systemPrompt, userPrompt, label;
      if (actionType === "summary") {
        systemPrompt = isAr
          ? "أنت محرر محترف. لخّص المحتوى التالي في نقاط رئيسية منظمة باستخدام HTML نظيف. استخدم قوائم نقطية وعناوين فرعية. اكتب بالعربية."
          : "You are a professional editor. Summarize the following content into well-organized key points using clean HTML. Use bullet lists and subheadings.";
        userPrompt = isAr ? `لخّص هذا المحتوى بشكل احترافي:\n\n${plain}` : `Summarize this content professionally:\n\n${plain}`;
        label = isAr ? "📝 ملخّص" : "📝 Summary";
      } else {
        systemPrompt = isAr
          ? "أنت محرر محترف. أعد تنظيم وهيكلة المحتوى التالي بشكل احترافي باستخدام HTML نظيف. استخدم عناوين وفقرات منظمة وقوائم عند الحاجة. حسّن الأسلوب والوضوح. اكتب بالعربية."
          : "You are a professional editor. Reorganize and restructure the following content professionally using clean HTML. Use headings, organized paragraphs, and lists where needed. Improve style and clarity.";
        userPrompt = isAr ? `نظّم وحسّن هذا المحتوى:\n\n${plain}` : `Organize and improve this content:\n\n${plain}`;
        label = isAr ? "✨ تنظيم" : "✨ Organized";
      }

      const res = await fetch("https://text.pollinations.ai/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          model: "openai"
        })
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const cleanHtml = text.trim()
        .replace(/^```html\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      const separator = `<div style="margin: 24px 0; padding: 16px; border-left: 4px solid #6366f1; background: rgba(99,102,241,0.08); border-radius: 0 8px 8px 0;"><strong style="color: #6366f1;">${label}</strong> <span style="font-size:11px; color:#64748b;">— ${new Date().toLocaleTimeString()}</span></div>`;
      patchNote(activeNote.id, { html: activeNote.html + separator + cleanHtml });
    } catch (err) {
      console.error("AI Action failed:", err);
      alert(isAr ? "فشل طلب AI. تأكد من اتصال الإنترنت." : "AI request failed. Check your internet connection.");
    } finally {
      setIsAiLoading(false);
    }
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

  // --- Eligible folders for "Move to..." ---
  const getEligibleMoveTargets = (folderId) => {
    const descendantIds = collectFolderIds(folderId);
    return folders.filter(f => f.id !== folderId && !descendantIds.has(f.id));
  };

  // --- RENDERING ---

  const renderFolderContextMenu = (f) => {
    if (contextMenuFolderId !== f.id) return null;

    // "Move to..." sub-view
    if (movingFolderId === f.id) {
      const targets = getEligibleMoveTargets(f.id);
      return (
        <div className="folder-ctx-menu" onClick={e => e.stopPropagation()} style={{
          position: "absolute", top: "100%", right: 0, zIndex: 9999, width: 200,
          background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12,
          boxShadow: "0 10px 40px rgba(0,0,0,0.6)", padding: 6, maxHeight: 220, overflowY: "auto"
        }}>
          <div style={{ fontSize: 11, color: bg.muted, padding: "4px 10px", fontWeight: 700, marginBottom: 2 }}>
            {isAr ? "نقل إلى..." : "Move to..."}
          </div>
          <button onClick={() => { moveFolderTo(f.id, ROOT_NOTES_FOLDER_ID); }} style={{
            width: "100%", background: "transparent", border: "none", color: bg.text, padding: "8px 10px",
            textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 6
          }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
            🏛️ {isAr ? "كل الملاحظات" : "All Notes (Root)"}
          </button>
          {targets.filter(tf => tf.id !== ROOT_NOTES_FOLDER_ID).map(tf => (
            <button key={tf.id} onClick={() => moveFolderTo(f.id, tf.id)} style={{
              width: "100%", background: "transparent", border: "none", color: bg.text, padding: "8px 10px",
              textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 6
            }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
              {tf.icon || "📁"} {tf.name}
            </button>
          ))}
          <div style={{ borderTop: `1px solid ${bg.border}44`, marginTop: 4, paddingTop: 4 }}>
            <button onClick={() => setMovingFolderId(null)} style={{
              width: "100%", background: "transparent", border: "none", color: bg.muted, padding: "6px 10px",
              textAlign: "center", cursor: "pointer", borderRadius: 8, fontSize: 12
            }}>← {isAr ? "رجوع" : "Back"}</button>
          </div>
        </div>
      );
    }

    return (
      <div className="folder-ctx-menu" onClick={e => e.stopPropagation()} style={{
        position: "absolute", top: "100%", right: 0, zIndex: 9999, width: 180,
        background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12,
        boxShadow: "0 10px 40px rgba(0,0,0,0.6)", padding: 6
      }}>
        <button onClick={() => { setRenamingFolderId(f.id); setRenamingFolderName(f.name); setContextMenuFolderId(null); }} style={{
          width: "100%", background: "transparent", border: "none", color: bg.text, padding: "8px 10px",
          textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13
        }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
          ✏️ {isAr ? "إعادة تسمية" : "Rename"}
        </button>
        <button onClick={() => { setCreatingSubfolderId(f.id); setCreatingSubfolderName(""); setContextMenuFolderId(null); setExpandedFolders(prev => new Set([...prev, f.id])); }} style={{
          width: "100%", background: "transparent", border: "none", color: bg.text, padding: "8px 10px",
          textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13
        }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
          ➕ {isAr ? "مجلد فرعي" : "Add Subfolder"}
        </button>
        <button onClick={() => setMovingFolderId(f.id)} style={{
          width: "100%", background: "transparent", border: "none", color: bg.text, padding: "8px 10px",
          textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13
        }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
          📁 {isAr ? "نقل إلى..." : "Move to..."}
        </button>
        <div style={{ borderTop: `1px solid ${bg.border}33`, margin: "4px 0" }} />
        <button onClick={() => deleteFolderAction(f.id)} style={{
          width: "100%", background: "transparent", border: "none", color: "#ef4444", padding: "8px 10px",
          textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13
        }} onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.1)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
          🗑️ {isAr ? "حذف" : "Delete"}
        </button>
      </div>
    );
  };

  const renderFolderItem = (f, depth = 0) => {
    const isSelected = activeFolderId === f.id;
    const children = folderChildren(f.id);
    const hasChildren = children.length > 0;
    const isExpanded = expandedFolders.has(f.id);
    const noteCount = countNotesInFolder(f.id);
    const isRenaming = renamingFolderId === f.id;
    const isCreatingSub = creatingSubfolderId === f.id;
    const isRoot = f.id === ROOT_NOTES_FOLDER_ID;

    return (
      <div key={f.id} style={{ marginLeft: depth * 14 }}>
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
            display: "flex", alignItems: "center", gap: 6, padding: "7px 10px", borderRadius: 10, cursor: "pointer",
            background: isSelected ? `${accent}15` : "transparent",
            borderRight: isSelected ? `3px solid ${accent}` : "none",
            transition: "all 0.2s",
            marginBottom: 1,
            position: "relative"
          }}
          onMouseEnter={e => !isSelected && (e.currentTarget.style.background = "rgba(255,255,255,0.05)")}
          onMouseLeave={e => !isSelected && (e.currentTarget.style.background = "transparent")}
        >
          {/* Expand/Collapse toggle */}
          {hasChildren ? (
            <button onClick={(e) => toggleFolderExpand(f.id, e)} style={{
              background: "transparent", border: "none", cursor: "pointer", padding: 0, width: 16, height: 16,
              color: bg.muted, fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0
            }}>
              {isExpanded ? "▾" : "▸"}
            </button>
          ) : (
            <span style={{ width: 16, flexShrink: 0 }} />
          )}

          {/* Color Picker / Dot */}
          <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
            <button
              onClick={e => {
                e.stopPropagation();
                setColorPickerFolderId(
                  colorPickerFolderId === f.id ? null : f.id
                );
              }}
              style={{
                width: 12, height: 12,
                borderRadius: "50%",
                background: f.color || "#3b82f6",
                border: "none",
                cursor: "pointer",
                flexShrink: 0,
                boxShadow: `0 0 4px ${f.color || "#3b82f6"}66`
              }}
            />

            {colorPickerFolderId === f.id && (
              <div
                onClick={e => e.stopPropagation()}
                style={{
                  position: "absolute",
                  top: "calc(100% + 6px)",
                  left: 0,
                  background: bg.card,
                  border: `1px solid ${bg.border}`,
                  borderRadius: 10,
                  padding: 8,
                  zIndex: 300,
                  boxShadow: "0 8px 24px #0008",
                  display: "grid",
                  gridTemplateColumns: "repeat(6, 1fr)",
                  gap: 5,
                  width: 160
                }}
              >
                {FOLDER_COLORS.map(color => (
                  <button
                    key={color}
                    onClick={() => {
                      setNotes(prev => {
                        const folders = Array.isArray(prev) ? [] : (prev?.folders || []);
                        const updated = folders.map(fld => fld.id === f.id ? { ...fld, color } : fld);
                        if (Array.isArray(prev)) return prev;
                        return { ...prev, folders: updated };
                      });
                      setColorPickerFolderId(null);
                    }}
                    style={{
                      width: 20, height: 20,
                      borderRadius: "50%",
                      background: color,
                      border: `2px solid ${f.color === color ? "#fff" : "transparent"}`,
                      cursor: "pointer",
                      transition: "transform 0.15s"
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Icon */}
          <FolderIcon color={f.color} size={16} />

          {/* Name or Rename Input */}
          {isRenaming ? (
            <input
              autoFocus
              value={renamingFolderName}
              onChange={e => setRenamingFolderName(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") renameFolder(f.id, renamingFolderName);
                if (e.key === "Escape") setRenamingFolderId(null);
              }}
              onBlur={() => renameFolder(f.id, renamingFolderName)}
              onClick={e => e.stopPropagation()}
              style={{
                flex: 1, background: "rgba(0,0,0,0.3)", border: `1px solid ${accent}`, borderRadius: 6,
                padding: "2px 6px", fontSize: 12, color: bg.text, outline: "none", minWidth: 0
              }}
            />
          ) : (
            <span style={{ flex: 1, fontSize: 12, fontWeight: isSelected ? 600 : 400, color: isSelected ? bg.text : bg.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {f.name}
            </span>
          )}

          {/* Note count badge */}
          {noteCount > 0 && !isRenaming && (
            <span style={{
              fontSize: 10, color: bg.muted, background: "rgba(255,255,255,0.06)", borderRadius: 10,
              padding: "1px 6px", fontWeight: 600, flexShrink: 0
            }}>
              {noteCount}
            </span>
          )}

          {/* Context menu button (not on root All Notes) */}
          {!isRoot && !isRenaming && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setContextMenuFolderId(prev => prev === f.id ? null : f.id);
                setMovingFolderId(null);
              }}
              style={{
                opacity: isSelected || contextMenuFolderId === f.id ? 0.8 : 0,
                background: "transparent", border: "none", cursor: "pointer", fontSize: 14, color: bg.muted,
                padding: "0 2px", flexShrink: 0, transition: "opacity 0.2s"
              }}
              onMouseEnter={e => e.currentTarget.style.opacity = 1}
            >
              ⋯
            </button>
          )}

          {/* Context menu dropdown */}
          {renderFolderContextMenu(f)}
        </div>

        {/* Children (only if expanded) */}
        {isExpanded && children.map(c => renderFolderItem(c, depth + 1))}

        {/* Inline subfolder creation input */}
        {isCreatingSub && isExpanded && (
          <div style={{ marginLeft: (depth + 1) * 14 + 22, padding: "4px 0" }}>
            <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
              <span style={{ fontSize: 12 }}>📁</span>
              <input
                autoFocus
                value={creatingSubfolderName}
                onChange={e => setCreatingSubfolderName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter") addSubfolder(f.id, creatingSubfolderName);
                  if (e.key === "Escape") { setCreatingSubfolderId(null); setCreatingSubfolderName(""); }
                }}
                onBlur={() => { if (creatingSubfolderName.trim()) addSubfolder(f.id, creatingSubfolderName); else { setCreatingSubfolderId(null); setCreatingSubfolderName(""); } }}
                placeholder={isAr ? "اسم المجلد..." : "Folder name..."}
                style={{
                  flex: 1, background: "rgba(0,0,0,0.3)", border: `1px solid ${accent}`, borderRadius: 6,
                  padding: "4px 8px", fontSize: 12, color: bg.text, outline: "none"
                }}
              />
            </div>
          </div>
        )}
        {isCreatingSub && !isExpanded && (
          <div style={{ marginLeft: (depth + 1) * 14 + 22, padding: "4px 0" }}>
            <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
              <span style={{ fontSize: 12 }}>📁</span>
              <input
                autoFocus
                value={creatingSubfolderName}
                onChange={e => setCreatingSubfolderName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter") addSubfolder(f.id, creatingSubfolderName);
                  if (e.key === "Escape") { setCreatingSubfolderId(null); setCreatingSubfolderName(""); }
                }}
                onBlur={() => { if (creatingSubfolderName.trim()) addSubfolder(f.id, creatingSubfolderName); else { setCreatingSubfolderId(null); setCreatingSubfolderName(""); } }}
                placeholder={isAr ? "اسم المجلد..." : "Folder name..."}
                style={{
                  flex: 1, background: "rgba(0,0,0,0.3)", border: `1px solid ${accent}`, borderRadius: 6,
                  padding: "4px 8px", fontSize: 12, color: bg.text, outline: "none"
                }}
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="notes-container" style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 60px)", width: "100%", color: bg.text, overflow: "hidden", position: "relative" }}>
      <div style={{ display: "flex", flex: 1, height: "100%", overflow: "hidden", minHeight: 0, gap: 12, padding: 8 }}>
      
      {/* COLUMN 1: FOLDERS TREE */}
      {!isSidebarCollapsed && (
        <GlassPanel style={{ width: 240, flexShrink: 0, display: "flex", flexDirection: "column", padding: 12, height: "100%", overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: accent, letterSpacing: 1.5 }}>STRIDE NOTES</div>
            <button onClick={() => setIsSidebarCollapsed(true)} style={{ background: "transparent", border: "none", color: bg.muted, cursor: "pointer" }}>←</button>
          </div>

          {/* + New Folder button */}
          <button
            onClick={() => setShowNewFolderInput(prev => !prev)}
            style={{
              width: "100%", background: showNewFolderInput ? `${accent}22` : "rgba(255,255,255,0.04)",
              border: `1px dashed ${showNewFolderInput ? accent : bg.border + "55"}`, borderRadius: 10,
              padding: "7px 10px", color: showNewFolderInput ? accent : bg.muted, cursor: "pointer",
              fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 6,
              marginBottom: 8, transition: "all 0.2s"
            }}
          >
            <span style={{ fontSize: 14 }}>+</span> {isAr ? "مجلد جديد" : "New Folder"}
          </button>

          {/* Inline new folder input */}
          {showNewFolderInput && (
            <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
              <input
                autoFocus
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter") createFolder(null, newFolderName);
                  if (e.key === "Escape") { setShowNewFolderInput(false); setNewFolderName(""); }
                }}
                placeholder={isAr ? "اسم المجلد..." : "Folder name..."}
                style={{ flex: 1, background: "rgba(0,0,0,0.2)", border: `1px solid ${accent}55`, borderRadius: 8, padding: "6px 10px", fontSize: 12, color: bg.text, outline: "none" }}
              />
              <button onClick={() => createFolder(null, newFolderName)} style={{ width: 30, background: accent, border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", fontWeight: 700, fontSize: 14 }}>✓</button>
            </div>
          )}

          {/* Folder tree */}
          <div className="custom-scrollbar" style={{ flex: 1, overflowY: "auto" }}>
            {/* All Notes (root) */}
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
              style={{
                display: "flex", alignItems: "center", gap: 8, padding: "9px 10px", borderRadius: 10, cursor: "pointer",
                background: activeFolderId === ROOT_NOTES_FOLDER_ID ? `${accent}15` : "transparent",
                marginBottom: 4,
                borderRight: activeFolderId === ROOT_NOTES_FOLDER_ID ? `3px solid ${accent}` : "none"
              }}
              onMouseEnter={e => activeFolderId !== ROOT_NOTES_FOLDER_ID && (e.currentTarget.style.background = "rgba(255,255,255,0.05)")}
              onMouseLeave={e => activeFolderId !== ROOT_NOTES_FOLDER_ID && (e.currentTarget.style.background = "transparent")}
            >
              <span style={{ width: 16 }} />
              <span style={{ fontSize: 14 }}><FolderIcon color={isAr ? "#facc15" : "#facc15"} size={16} /></span>
              <span style={{ fontSize: 12, fontWeight: 700, flex: 1 }}>{isAr ? "كل الملاحظات" : "All Notes"}</span>
              <span style={{ fontSize: 10, color: bg.muted, background: "rgba(255,255,255,0.06)", borderRadius: 10, padding: "1px 6px", fontWeight: 600 }}>
                {notesList.length}
              </span>
            </div>

            {/* Top-level folders */}
            {folderChildren(null).filter(f => f.id !== ROOT_NOTES_FOLDER_ID).map(f => renderFolderItem(f))}
          </div>
        </GlassPanel>
      )}

      {/* COLUMN 2: NOTES LIST */}
      <GlassPanel style={{ width: 280, flexShrink: 0, display: "flex", flexDirection: "column", padding: 12, height: "100%", overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          {isSidebarCollapsed && <button onClick={() => setIsSidebarCollapsed(false)} style={{ background: "transparent", border: "none", color: bg.muted, cursor: "pointer", fontSize: 18 }}>→</button>}
          <div style={{ position: "relative", flex: 1 }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder={isAr ? "بحث..." : "Search..."} style={{ width: "100%", background: "rgba(0,0,0,0.2)", border: `1px solid ${bg.border}55`, borderRadius: 10, padding: "8px 10px 8px 32px", fontSize: 13, color: bg.text }} />
            <span style={{ position: "absolute", left: 10, top: 8, opacity: 0.5 }}>🔍</span>
          </div>
          <button onClick={createNote} style={{ width: 34, height: 34, background: accent, border: "none", borderRadius: 10, color: "#fff", fontWeight: 800, cursor: "pointer", boxShadow: `0 4px 12px ${accent}44`, flexShrink: 0 }}>+</button>
        </div>

        <div className="custom-scrollbar notes-list-scroll" style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
          {filtered.length === 0 && <div style={{ textAlign: "center", marginTop: 40, color: bg.muted, fontSize: 13 }}>{isAr ? "لا توجد ملاحظات" : "No notes found"}</div>}
          {filtered.map(n => {
            const isSelected = active === n.id;
            const snippet = n.html.replace(/<[^>]+>/g, ' ').slice(0, 60);
            return (
              <div 
                key={n.id} 
                onClick={() => setActive(n.id)}
                className={`note-item ${isSelected ? 'selected' : ''}`}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("noteId", n.id);
                  e.currentTarget.style.opacity = '0.5';
                }}
                onDragEnd={(e) => {
                  e.currentTarget.style.opacity = '1';
                }}
                style={{ 
                  padding: 12, borderRadius: 12, cursor: "pointer", position: "relative",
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
                  <div style={{ flex: 1, fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: isSelected ? accent : bg.text }}>{n.title}</div>
                  <button 
                    className="delete-note-btn"
                    onClick={(e) => deleteNote(n.id, e)} 
                    style={{ 
                      background: "transparent", border: "none", color: "#ef4444", cursor: "pointer", 
                      fontSize: 18, padding: "0 4px", display: "flex", alignItems: "center", justifyContent: "center"
                    }}
                  >
                    ×
                  </button>
                </div>
                <div style={{ fontSize: 11, color: bg.muted, lineHeight: 1.4, height: 30, overflow: "hidden" }}>{snippet || "..."}</div>
                <div style={{ fontSize: 10, color: bg.muted, marginTop: 6, textAlign: isAr ? "left" : "right", opacity: 0.5 }}>{n.created}</div>
              </div>
            );
          })}
        </div>
      </GlassPanel>

      {/* COLUMN 3: EDITOR */}
      <GlassPanel style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", overflow: "hidden", height: "100%" }}>
        {activeNote ? (
          <>
            {/* --- TOOLBAR --- */}
            <div style={{ padding: "10px 20px", borderBottom: `1px solid ${bg.border}33`, background: "rgba(255,255,255,0.01)", flexShrink: 0 }}>
              {/* Row 1: Title + Main Actions */}
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                <div 
                  style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(0,0,0,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}
                >
                  <FolderIcon color={activeNote.folderId === ROOT_NOTES_FOLDER_ID ? "#facc15" : folders.find(f => f.id === activeNote.folderId)?.color} size={24} />
                </div>
                <input 
                  value={activeNote.title} 
                  onChange={e => patchNote(activeNote.id, { title: e.target.value })} 
                  style={{ flex: 1, background: "transparent", border: "none", fontSize: 20, fontWeight: 800, color: bg.text, outline: "none", minWidth: 0 }} 
                />
              </div>

              {/* Row 2: Action Buttons */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                {/* AI Summary */}
                <button 
                  onClick={() => handleAIAction("summary")} 
                  disabled={isAiLoading} 
                  style={{ 
                    background: "linear-gradient(135deg, #a855f7, #ec4899)", border: "none", borderRadius: 10, 
                    padding: "7px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer", 
                    opacity: isAiLoading ? 0.5 : 1, display: "flex", alignItems: "center", gap: 5,
                    boxShadow: "0 2px 10px rgba(168,85,247,0.3)", transition: "all 0.2s"
                  }}
                  onMouseEnter={e => !isAiLoading && (e.currentTarget.style.transform = "translateY(-1px)")}
                  onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
                >
                  {isAiLoading ? <span className="ai-spinner">⏳</span> : "✨"} {isAr ? "تلخيص" : "Summary"}
                </button>

                {/* AI Logic */}
                <button 
                  onClick={() => handleAIAction("logic")} 
                  disabled={isAiLoading} 
                  style={{ 
                    background: "linear-gradient(135deg, #3b82f6, #06b6d4)", border: "none", borderRadius: 10, 
                    padding: "7px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer", 
                    opacity: isAiLoading ? 0.5 : 1, display: "flex", alignItems: "center", gap: 5,
                    boxShadow: "0 2px 10px rgba(59,130,246,0.3)", transition: "all 0.2s"
                  }}
                  onMouseEnter={e => !isAiLoading && (e.currentTarget.style.transform = "translateY(-1px)")}
                  onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
                >
                  {isAiLoading ? <span className="ai-spinner">⏳</span> : "🪄"} {isAr ? "تنظيم" : "Logic"}
                </button>

                {/* Separator */}
                <div style={{ width: 1, height: 24, background: `${bg.border}55`, margin: "0 4px" }} />

                {/* Record */}
                <div style={{ position: "relative" }}>
                  <button 
                    onClick={() => isRecording ? stopRecording() : setShowRecordingMenu(!showRecordingMenu)} 
                    style={{ 
                      background: isRecording ? "linear-gradient(135deg, #ef4444, #dc2626)" : "linear-gradient(135deg, #f59e0b, #f97316)", 
                      border: "none", borderRadius: 10, padding: "7px 14px", color: "#fff", fontWeight: 700, 
                      fontSize: 12, cursor: "pointer", display: "flex", gap: 5, alignItems: "center",
                      boxShadow: isRecording ? "0 2px 10px rgba(239,68,68,0.4)" : "0 2px 10px rgba(245,158,11,0.3)",
                      animation: isRecording ? "pulse-recording 1.5s infinite" : "none", transition: "all 0.2s"
                    }}
                  >
                    <span>{isRecording ? "⏹️" : "🎙️"}</span>
                    {isRecording ? formatTime(recordingTime) : (isAr ? "تسجيل" : "Record")}
                  </button>
                  {showRecordingMenu && !isRecording && (
                    <div style={{ position: "absolute", top: "110%", right: 0, background: bg.card, padding: 8, borderRadius: 12, border: `1px solid ${bg.border}`, boxShadow: "0 10px 40px rgba(0,0,0,0.5)", zIndex: 1000, width: 200 }}>
                      <div style={{ fontSize: 11, color: bg.muted, padding: "4px 10px", fontWeight: 700, marginBottom: 4 }}>{isAr ? "اختر مصدر الصوت" : "Choose audio source"}</div>
                      <button onClick={() => startRecording("mic")} style={{ width: "100%", background: "transparent", border: "none", color: bg.text, padding: "10px 12px", textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>🎙️ {isAr ? "الميكروفون" : "Microphone"}</button>
                      <button onClick={() => startRecording("system")} style={{ width: "100%", background: "transparent", border: "none", color: bg.text, padding: "10px 12px", textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>🔊 {isAr ? "صوت النظام" : "System Audio"}</button>
                      <button onClick={() => startRecording("both")} style={{ width: "100%", background: "transparent", border: "none", color: bg.text, padding: "10px 12px", textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>📻 {isAr ? "كلاهما" : "Both (Mic + System)"}</button>
                    </div>
                  )}
                </div>

                {/* Separator */}
                <div style={{ width: 1, height: 24, background: `${bg.border}55`, margin: "0 4px" }} />

                {/* Export PDF */}
                <button 
                  onClick={exportToPDF} 
                  style={{ 
                    background: "linear-gradient(135deg, #10b981, #059669)", border: "none", borderRadius: 10, 
                    padding: "7px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 5,
                    boxShadow: "0 2px 10px rgba(16,185,129,0.3)", transition: "all 0.2s"
                  }}
                  onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
                  onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
                >
                  📄 PDF
                </button>

                {/* Export Word */}
                <button 
                  onClick={exportToWord} 
                  style={{ 
                    background: "linear-gradient(135deg, #2563eb, #1d4ed8)", border: "none", borderRadius: 10, 
                    padding: "7px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 5,
                    boxShadow: "0 2px 10px rgba(37,99,235,0.3)", transition: "all 0.2s"
                  }}
                  onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
                  onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
                >
                  📝 Word
                </button>

                {/* Attachments count badge */}
                {(activeNote.attachments || []).length > 0 && (
                  <span style={{ 
                    fontSize: 11, color: "#f59e0b", background: "rgba(245,158,11,0.12)", 
                    borderRadius: 20, padding: "4px 10px", fontWeight: 700, marginLeft: "auto"
                  }}>
                    🎙️ {activeNote.attachments.length} {isAr ? "تسجيل" : activeNote.attachments.length === 1 ? "recording" : "recordings"}
                  </span>
                )}
              </div>
            </div>

            {/* --- RECORDING IN PROGRESS BANNER --- */}
            {isRecording && (
              <div style={{ 
                padding: "10px 20px", display: "flex", alignItems: "center", gap: 12,
                background: "linear-gradient(90deg, rgba(239,68,68,0.15), rgba(239,68,68,0.05))",
                borderBottom: `1px solid rgba(239,68,68,0.2)`, flexShrink: 0
              }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ef4444", animation: "pulse-dot 1s infinite" }} />
                <span style={{ fontSize: 13, color: "#ef4444", fontWeight: 600 }}>{isAr ? "جاري التسجيل..." : "Recording..."}</span>
                <span style={{ fontSize: 18, fontWeight: 800, color: bg.text, fontFamily: "monospace" }}>{formatTime(recordingTime)}</span>
                <button onClick={stopRecording} style={{ marginLeft: "auto", background: "#ef4444", border: "none", borderRadius: 8, padding: "6px 16px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
                  ⏹️ {isAr ? "إيقاف" : "Stop"}
                </button>
              </div>
            )}

            {/* --- EDITOR AREA --- */}
            <div className="notes-editor-wrap" style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", padding: "0 16px 16px", height: "100%", position: "relative" }}>
              <ReactQuill 
                ref={editorRef} 
                theme="snow" 
                value={localContent} 
                onChange={handleEditorChange} 
                modules={modules} 
                style={{ flex: 1, display: "flex", flexDirection: "column", color: bg.text }} 
              />
              
              {/* Layer for draggable images */}
              {activeNote?.images?.map(img => (
                <ResizableImage
                  key={img.id}
                  img={img}
                  accent={accent}
                  cs={bg}
                  onUpdate={(patch) => {
                    updateStore(s => ({
                      ...s,
                      notes: s.notes.map(n => n.id === active ? {
                        ...n,
                        images: (n.images || []).map(i => i.id === img.id ? { ...i, ...patch } : i)
                      } : n)
                    }));
                  }}
                  onDelete={() => {
                    updateStore(s => ({
                      ...s,
                      notes: s.notes.map(n => n.id === active ? {
                        ...n,
                        images: (n.images || []).filter(i => i.id !== img.id)
                      } : n)
                    }));
                  }}
                />
              ))}
            </div>

            {/* --- ATTACHMENTS PANEL --- */}
            {(activeNote.attachments || []).length > 0 && (
              <div style={{ 
                borderTop: `1px solid ${bg.border}33`, padding: "12px 20px", flexShrink: 0, 
                maxHeight: 180, overflowY: "auto",
                background: "rgba(0,0,0,0.08)"
              }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: accent, letterSpacing: 1, marginBottom: 8 }}>
                  📎 {isAr ? "التسجيلات" : "RECORDINGS"}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {(activeNote.attachments || []).map(att => (
                    <div key={att.id} style={{ 
                      display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", 
                      borderRadius: 10, background: "rgba(255,255,255,0.04)", 
                      border: `1px solid ${bg.border}33`,
                      transition: "all 0.2s"
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.08)"}
                    onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
                    >
                      <div style={{ 
                        width: 32, height: 32, borderRadius: 8, 
                        background: "linear-gradient(135deg, #f59e0b, #f97316)",
                        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0
                      }}>🎙️</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{att.name}</div>
                        <div style={{ fontSize: 11, color: bg.muted, display: "flex", gap: 8 }}>
                          <span>⏱️ {att.duration || "—"}</span>
                          <span>{att.createdAt ? new Date(att.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}</span>
                        </div>
                      </div>
                      {att.data && (
                        <audio controls style={{ height: 32, maxWidth: 200, flexShrink: 0 }}>
                          <source src={att.data} />
                        </audio>
                      )}
                      <button 
                        onClick={() => deleteAttachment(att.id)} 
                        style={{ 
                          background: "transparent", border: "none", color: "#ef4444", 
                          cursor: "pointer", fontSize: 16, padding: 4, borderRadius: 6, flexShrink: 0,
                          opacity: 0.5, transition: "opacity 0.2s"
                        }}
                        onMouseEnter={e => e.currentTarget.style.opacity = 1}
                        onMouseLeave={e => e.currentTarget.style.opacity = 0.5}
                      >
                        🗑️
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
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
        .ql-toolbar.ql-snow { border: none !important; background: rgba(0,0,0,0.1) !important; border-radius: 8px !important; margin: 8px 0 !important; flex-shrink: 0 !important; }
        .ql-container.ql-snow { border: none !important; font-family: inherit !important; font-size: 16px !important; line-height: 1.8 !important; flex: 1 !important; display: flex !important; flex-direction: column !important; overflow: hidden !important; }
        .ql-editor { flex: 1 !important; overflow-y: auto !important; }
        .notes-editor-wrap .quill { display: flex !important; flex-direction: column !important; height: 100% !important; flex: 1 !important; }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: ${accent}88; }
        .delete-note-btn { opacity: 0; transition: opacity 0.2s; }
        .note-item:hover .delete-note-btn { opacity: 0.6; }
        .note-item.selected .delete-note-btn { opacity: 0.6; }
        .delete-note-btn:hover { opacity: 1 !important; transform: scale(1.2); }
        @keyframes pulse-recording {
          0%, 100% { box-shadow: 0 2px 10px rgba(239,68,68,0.4); }
          50% { box-shadow: 0 2px 20px rgba(239,68,68,0.7); }
        }
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.8); }
        }
        @keyframes ai-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .ai-spinner { display: inline-block; animation: ai-spin 1s linear infinite; }
        audio::-webkit-media-controls-panel { background: rgba(255,255,255,0.08); border-radius: 8px; }
      `}
      </style>

      </div>
    </div>
  );
}
