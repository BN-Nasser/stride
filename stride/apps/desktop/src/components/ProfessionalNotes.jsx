import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import html2pdf from "html2pdf.js";
import { fmtDateTime } from "../utils/timeDisplay";
import { marked } from "marked";
import "react-quill-new/dist/quill.snow.css";

// Imports from new module structure
import { ROOT_NOTES_FOLDER_ID, NOTE_ICON_LIST, NOTE_COLORS } from "./notes/constants.js";
import { setupQuill } from "./notes/quillSetup.js";
import { GlassPanel } from "./notes/Shared.jsx";
import Sidebar from "./notes/Sidebar.jsx";
import NotesList from "./notes/NotesList.jsx";
import EditorArea from "./notes/EditorArea.jsx";
import PdfPreviewModal from "./PdfPreviewModal.jsx";
import { drawingToSvg, drawingToPngDataUrl, escapeHtml } from "../utils/drawingSvg.js";
import { buildCoverHtml, pageNumberPreview } from "../utils/exportTemplates.js";
import { DEFAULT_PDF_SETTINGS, loadPdfSettings, PAGE_SIZES } from "../utils/pdfSettingsDefaults.js";
import { LucideIcon } from "./icons/Icons.jsx";
import { ResizeHandle, usePanelWidth } from "./common/ResizeHandle.jsx";

// Initialize Quill globally
setupQuill();

export default function ProfessionalNotes({ notes, setNotes, t, bg, accent, settings = {}, setSettings, tasks = [] }) {
  const [notesSidebarW, setNotesSidebarW] = usePanelWidth(settings, setSettings || (() => {}), "notesSidebar");
  const [notesListW, setNotesListW] = usePanelWidth(settings, setSettings || (() => {}), "notesList");
  const isAr = settings.lang === "ar";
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
  const activeRef = useRef(active);
  // Keep ref synchronized immediately to avoid races with delayed onChange callbacks.
  activeRef.current = active;
  const editorSessionRef = useRef(0);
  const [activeFolderId, setActiveFolderId] = useState(ROOT_NOTES_FOLDER_ID);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState("");

  // Recording & AI State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showRecordingMenu, setShowRecordingMenu] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showNamingModal, setShowNamingModal] = useState(false);
  const [namingModalInput, setNamingModalInput] = useState("");
  const [pendingSource, setPendingSource] = useState("mic");

  // Editor State
  const [localContent, setLocalContent] = useState("");
  const [draftContentById, setDraftContentById] = useState({});

  // Modals & Pickers
  const [editingFolderId, setEditingFolderId] = useState(null);
  const [editingFolderName, setEditingFolderName] = useState("");
  const [editingFolderIcon, setEditingFolderIcon] = useState("");
  const [editingFolderColor, setEditingFolderColor] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [cairoRegularBase64, setCairoRegularBase64] = useState("");
  const [cairoBoldBase64, setCairoBoldBase64] = useState("");

  // Folder tree state
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [contextMenuFolderId, setContextMenuFolderId] = useState(null);
  const [renamingFolderId, setRenamingFolderId] = useState(null);
  const [renamingFolderName, setRenamingFolderName] = useState("");
  const [creatingSubfolderId, setCreatingSubfolderId] = useState(null);
  const [creatingSubfolderName, setCreatingSubfolderName] = useState("");
  const [movingFolderId, setMovingFolderId] = useState(null);
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);

  // Formatting utility
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const normalizeStore = (raw) => {
    if (raw && typeof raw === "object" && !Array.isArray(raw) && Array.isArray(raw.notes) && Array.isArray(raw.folders)) {
      return {
        version: 2,
        folders: raw.folders.length ? raw.folders.map(f => ({ ...f, color: f.color || "#3b82f6" })) : [{ id: ROOT_NOTES_FOLDER_ID, name: isAr ? "كل الملاحظات" : "All Notes", parentId: null, createdAt: TODAY }],
        notes: raw.notes.map(n => ({ ...n, folderId: n.folderId || ROOT_NOTES_FOLDER_ID, images: n.images || [] })),
      };
    }
    const legacy = Array.isArray(raw) ? raw : [];
    return {
      version: 2,
      folders: [{ id: ROOT_NOTES_FOLDER_ID, name: isAr ? "كل الملاحظات" : "All Notes", parentId: null, createdAt: TODAY, color: "#3b82f6" }],
      notes: legacy.map(n => ({
        id: n.id || `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: n.title || (isAr ? "بدون عنوان" : "Untitled"),
        html: n.html || "",
        folderId: n.folderId || ROOT_NOTES_FOLDER_ID,
        created: n.created || TODAY,
        updatedAt: Date.now(),
        attachments: Array.isArray(n.attachments) ? n.attachments : [],
        cover: n.cover || null,
        icon: n.icon || "file-text",
        images: n.images || []
      })),
    };
  };

  const store = useMemo(() => normalizeStore(notes), [notes, isAr]);
  const folders = (store.folders || []).filter(f => !f.trashedAt);
  const notesList = (store.notes || []).filter(n => !n.trashedAt);

  useEffect(() => {
    // Keep active note only if it still exists; don't auto-open first note
    if (active && store.notes.some(n => n.id === active)) return;
    setActive(null);
  }, [store.notes, active]);

  useEffect(() => {
    let canceled = false;
    const toBase64 = async (url) => {
      const res = await fetch(url);
      const blob = await res.blob();
      const buf = await blob.arrayBuffer();
      let binary = "";
      const bytes = new Uint8Array(buf);
      for (let i = 0; i < bytes.byteLength; i += 1) {
        binary += String.fromCharCode(bytes[i]);
      }
      return btoa(binary);
    };

    (async () => {
      try {
        let regular = "";
        let bold = "";

        if (window.strideDesktop?.getFontBase64) {
          [regular, bold] = await Promise.all([
            window.strideDesktop.getFontBase64("Cairo-Regular.woff2"),
            window.strideDesktop.getFontBase64("Cairo-Bold.woff2"),
          ]);
        } else {
          const regularUrl = new URL("../assets/fonts/Cairo-Regular.woff2", import.meta.url).href;
          const boldUrl = new URL("../assets/fonts/Cairo-Bold.woff2", import.meta.url).href;
          [regular, bold] = await Promise.all([
            toBase64(regularUrl),
            toBase64(boldUrl),
          ]);
        }

        if (!canceled) {
          setCairoRegularBase64(regular || "");
          setCairoBoldBase64(bold || "");
        }
      } catch (error) {
        console.error("Failed to preload Cairo fonts from bridge:", error);
      }
    })();
    return () => {
      canceled = true;
    };
  }, []);

  useEffect(() => {
    const note = notesList.find(n => n.id === active);
    if (note) setLocalContent(draftContentById[note.id] ?? (note.html || ""));
    else setLocalContent("");
  }, [active, notesList, draftContentById]);

  useEffect(() => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = null;
    }
  }, [active]);

  const openNote = useCallback((noteId) => {
    editorSessionRef.current += 1;
    activeRef.current = noteId;
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = null;
    }
    setActive(noteId);
  }, []);



  // Close context menu on outside click + close note when clicking outside editor
  useEffect(() => {
    const handler = (e) => {
      // Close folder context menu
      if (contextMenuFolderId || movingFolderId) {
        if (!e.target.closest(".folder-ctx-menu")) {
          setContextMenuFolderId(null);
          setMovingFolderId(null);
        }
      }
      // Close active note when clicking outside the editor area
      if (active && !e.target.closest(".notes-editor")) {
        setActive(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [contextMenuFolderId, movingFolderId, active]);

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
    if (activeFolderId === null) return [];
    return notesList.filter(n => {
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
  const activeEditorContent = activeNote
    ? (draftContentById[activeNote.id] ?? (activeNote.html || ""))
    : "";

  const patchNote = (id, updates) => {
    updateStore(s => ({
      ...s,
      notes: s.notes.map(n => n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n)
    }));
  };

  const createNote = () => {
    const id = `note_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const folderId = activeFolderId || ROOT_NOTES_FOLDER_ID;
    editorSessionRef.current += 1;
    activeRef.current = id;
    setLocalContent("");
    setDraftContentById(prev => ({ ...prev, [id]: "" }));
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    updateStore(s => ({
      ...s,
      notes: [{ id, title: isAr ? "ملاحظة جديدة" : "New Note", html: "", folderId, created: TODAY, updatedAt: Date.now(), attachments: [], icon: "file-text" }, ...s.notes]
    }));
    setActive(id);
  };

  const createFolder = (parentId, name) => {
    const finalName = (name || newFolderName).trim();
    if (!finalName) return;
    const id = `fld_${Date.now()}`;
    updateStore(s => ({
      ...s,
      folders: [...s.folders, { id, name: finalName, parentId: parentId ?? null, createdAt: TODAY, color: "#3b82f6" }]
    }));
    setNewFolderName("");
    setShowNewFolderInput(false);
    if (parentId) {
      setExpandedFolders(prev => new Set([...prev, parentId]));
    }
  };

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

  const changeFolderColor = (folderId, hexColor) => {
    if (!hexColor) return;
    const colorStr = String(hexColor).trim();
    updateStore(s => ({
      ...s,
      folders: s.folders.map(f => f.id === folderId ? { ...f, color: colorStr } : f)
    }));
    setContextMenuFolderId(null);
  };

  const addSubfolder = (parentId, name) => {
    if (!name.trim()) { setCreatingSubfolderId(null); setCreatingSubfolderName(""); return; }
    const id = `fld_${Date.now()}`;
    updateStore(s => ({
      ...s,
      folders: [...s.folders, { id, name: name.trim(), parentId, createdAt: TODAY, color: "#3b82f6" }]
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
      folders: s.folders.map(f => descendantIds.has(f.id) && f.id !== ROOT_NOTES_FOLDER_ID ? { ...f, trashedAt: Date.now() } : f),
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
    updateStore(s => ({ ...s, notes: s.notes.map(n => n.id === id ? { ...n, trashedAt: Date.now() } : n) }));
    if (active === id) {
      setActive(null);
    }
  };

  const handleEditorChange = (content, noteId, editorSession) => {
    const targetNoteId = noteId || activeRef.current;
    if (!targetNoteId) return;
    // Drop stale events emitted from a previously mounted editor.
    if (editorSession != null && editorSession !== editorSessionRef.current) return;
    if (targetNoteId !== activeRef.current) return;
    setLocalContent(content);
    setDraftContentById(prev => ({ ...prev, [targetNoteId]: content }));
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      if (targetNoteId) patchNote(targetNoteId, { html: content });
    }, 800);
  };

  const startRecording = (source = "mic") => {
    setPendingSource(source);
    setNamingModalInput(`${source.toUpperCase()} Rec - ${fmtDateTime(new Date(), settings)}`);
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
          const ctx = new window.AudioContext();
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

  // --- Export: detect document direction from note state/content ---
  const detectExportDir = (note, html = "") => {
    if (!note) return "ltr";
    if (note.noteAlign === "right") return "rtl";
    if (note.noteAlign === "left") return "ltr";
    const source = String(html || note.html || "").replace(/<[^>]*>?/gm, "");
    const ar = (source.match(/[\u0600-\u06FF]/g) || []).length;
    const en = (source.match(/[a-zA-Z]/g) || []).length;
    if (ar >= 8) return "rtl";
    return ar >= en ? "rtl" : "ltr";
  };

  // Inject images into the HTML at their approximate vertical position
  const injectImagesIntoHtml = (html, images) => {
    const imagesToInject = (images || []).filter(img => !img.isInline);
    if (imagesToInject.length === 0) return html;
    
    // Parse HTML into blocks (split by closing tags of block elements)
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${html || ''}</div>`, 'text/html');
    const container = doc.body.firstChild;
    const children = Array.from(container.childNodes);
    
    // Sort images by their Y position
    const sortedImages = [...images].sort((a, b) => (a.y || 0) - (b.y || 0));
    
    // Estimate each block's cumulative height (~40px per block element)
    const BLOCK_HEIGHT = 40;
    let result = '';
    let imageIndex = 0;
    let cumulativeY = 0;
    
    for (const child of children) {
      const childHtml = child.outerHTML || child.textContent || '';
      
      // Insert any images that should appear before this block
      while (imageIndex < sortedImages.length && (sortedImages[imageIndex].y || 0) <= cumulativeY + BLOCK_HEIGHT) {
        const img = sortedImages[imageIndex];
        result += `<div style="margin: 12px 0; text-align: center; page-break-inside: avoid;"><img src="${img.src}" style="max-width: ${img.width ? img.width + 'px' : '100%'}; height: auto; border-radius: 6px; border: 1px solid #e2e8f0;" /></div>`;
        imageIndex++;
      }
      
      result += childHtml;
      cumulativeY += BLOCK_HEIGHT;
    }
    
    // Append any remaining images at the end
    while (imageIndex < sortedImages.length) {
      const img = sortedImages[imageIndex];
      result += `<div style="margin: 12px 0; text-align: center; page-break-inside: avoid;"><img src="${img.src}" style="max-width: ${img.width ? img.width + 'px' : '100%'}; height: auto; border-radius: 6px; border: 1px solid #e2e8f0;" /></div>`;
      imageIndex++;
    }
    
    return result;
  };


  // Quill stores every list as <ol><li data-list="bullet|ordered|checked">.
  // Browsers/Word then number everything. Rebuild real ul/ol runs for export.
  const normalizeListsForExport = (html) => {
    if (!html || !html.includes("data-list")) return html;
    try {
      const doc = new DOMParser().parseFromString(`<div id="root">${html}</div>`, "text/html");
      const root = doc.getElementById("root");
      root.querySelectorAll("ol, ul").forEach((list) => {
        const items = [...list.children].filter((el) => el.tagName === "LI");
        if (!items.some((li) => li.hasAttribute("data-list"))) return;
        const frag = doc.createDocumentFragment();
        let current = null, currentType = null;
        items.forEach((li) => {
          const type = li.getAttribute("data-list") || "ordered";
          const tag = type === "ordered" ? "ol" : "ul";
          if (!current || currentType !== type) {
            current = doc.createElement(tag);
            currentType = type;
            frag.appendChild(current);
          }
          li.querySelectorAll(".ql-ui").forEach((n) => n.remove());
          if (type === "checked" || type === "unchecked") {
            li.style.listStyle = "none";
            li.insertBefore(doc.createTextNode(type === "checked" ? "☑ " : "☐ "), li.firstChild);
          }
          current.appendChild(li);
        });
        list.replaceWith(frag);
      });
      return root.innerHTML;
    } catch {
      return html;
    }
  };

  const buildPdfDocumentHtml = (noteData = null, settings = null, embeddedFonts = null) => {
    const note = noteData || activeNote;
    const pdfSettings = { ...DEFAULT_PDF_SETTINGS, ...(settings || loadPdfSettings()), ...(!settings ? {
      textAlign: 'default', imageQuality: 'high', imageBorder: false, embedFonts: true,
    } : {}) };
    if (false) { const _legacyDefaults = {
      pageSize: 'a4',
      orientation: 'portrait',
      margins: 'normal',
      customMargins: { top: 20, bottom: 20, left: 20, right: 20 },
      fontFamily: 'Cairo',
      fontSize: 14,
      lineHeight: 1.6,
      textAlign: 'left',
      textColor: '#222222',
      backgroundColor: '#ffffff',
      imageSize: 100,
      imageAlignment: 'center',
      imagePosition: 'inline',
      maxImageWidth: 90,
      imageQuality: 'high',
      imageBorder: false,
      embedFonts: true,
      headerText: '',
      footerText: '',
      includePageNumbers: false,
    }; }
    // Legacy field aliases from older stored settings
    if (pdfSettings.includePageNumbers !== undefined && settings?.showPageNumbers === undefined) pdfSettings.showPageNumbers = pdfSettings.includePageNumbers;
    pdfSettings.headerText = pdfSettings.headerText || pdfSettings.headerContent || "";
    pdfSettings.footerText = pdfSettings.footerText || pdfSettings.footerContent || "";

    const quill = editorRef.current?.getEditor?.();
    const root = quill?.root;
    const liveHtml = root?.innerHTML || activeEditorContent || note?.html || "";
    const dir = detectExportDir(note, liveHtml);
    const isRtl = dir === "rtl";

    // Determine margins in mm
    let marginTop = 20, marginBottom = 20, marginLeft = 20, marginRight = 20;
    if (pdfSettings.margins === 'normal') {
      marginTop = marginBottom = marginLeft = marginRight = 20;
    } else if (pdfSettings.margins === 'narrow') {
      marginTop = marginBottom = marginLeft = marginRight = 12;
    } else if (pdfSettings.margins === 'wide') {
      marginTop = marginBottom = marginLeft = marginRight = 32;
    } else if (pdfSettings.margins === 'custom') {
      marginTop = pdfSettings.customMargins.top;
      marginBottom = pdfSettings.customMargins.bottom;
      marginLeft = pdfSettings.customMargins.left;
      marginRight = pdfSettings.customMargins.right;
    }

    // Convert mm to cm for CSS (1cm = 10mm)
    const marginTopCm = (marginTop / 10).toFixed(2);
    const marginBottomCm = (marginBottom / 10).toFixed(2);
    const marginLeftCm = (marginLeft / 10).toFixed(2);
    const marginRightCm = (marginRight / 10).toFixed(2);

    // Handle image embedding
    const processedHtml = normalizeListsForExport(injectImagesIntoHtml(liveHtml, note?.images));
    const imageScalePercent = Number(
      pdfSettings.imageSize || pdfSettings.maxImageWidth || 90
    );
    const imageWidthStyle = `max-width: ${imageScalePercent}%;`;
    const imageAlign = pdfSettings.imageAlignment || 'center';
    const imagePosition = pdfSettings.imagePosition || 'inline';
    const imageMarginStyle = imageAlign === 'left'
      ? 'margin: 10px auto 10px 0;'
      : imageAlign === 'right'
        ? 'margin: 10px 0 10px auto;'
        : 'margin: 10px auto;';
    const imageDisplayStyle = imagePosition === 'inline' ? 'display: inline-block;' : 'display: block;';
    const imageBorderStyle = pdfSettings.imageBorder ? 'border: 1px solid #d1d5db;' : '';

    const regularFontBase64 = embeddedFonts?.regular || cairoRegularBase64;
    const boldFontBase64 = embeddedFonts?.bold || cairoBoldBase64;
    const hasEmbeddedCairo = Boolean(regularFontBase64);

    // Construct font-family with offline-safe Arabic fallback stack.
    const systemArabicFontStack = "'Arial Unicode MS', 'Tahoma', 'Microsoft Sans Serif', 'Arial', sans-serif";
    let fontStack = pdfSettings.fontFamily;
    if (pdfSettings.fontFamily === 'Cairo') {
      fontStack = "'Cairo', 'Arial', sans-serif";
    } else if (pdfSettings.fontFamily === 'Amiri') {
      fontStack = "'Amiri', 'Arial', serif";
    } else if (pdfSettings.fontFamily === 'Tajawal') {
      fontStack = "'Tajawal', 'Arial', sans-serif";
    } else if (pdfSettings.fontFamily === 'Georgia') {
      fontStack = "'Georgia', serif";
    } else if (pdfSettings.fontFamily === 'Times New Roman') {
      fontStack = "'Times New Roman', serif";
    }
    const resolvedFontStack = isRtl
      ? (hasEmbeddedCairo
        ? "'Cairo', 'Arial Unicode MS', 'Tahoma', 'Microsoft Sans Serif', 'Arial', sans-serif"
        : systemArabicFontStack)
      : fontStack;

    const cairoFontFaceCss = hasEmbeddedCairo
      ? `
            @font-face {
              font-family: 'Cairo';
              src: url('data:font/woff2;base64,${regularFontBase64}') format('woff2');
              font-weight: 400;
              font-style: normal;
              unicode-range: U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF;
            }
            ${boldFontBase64 ? `@font-face {
              font-family: 'Cairo';
              src: url('data:font/woff2;base64,${boldFontBase64}') format('woff2');
              font-weight: 700;
              font-style: normal;
              unicode-range: U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF;
            }` : ''}
      `
      : '';

    const textAlignValue = (!pdfSettings.textAlign || pdfSettings.textAlign === 'default')
      ? (isRtl ? 'right' : 'left')
      : pdfSettings.textAlign;

    // Attachments section
    const attachmentsHtml = (note?.attachments || []).length > 0
      ? `
        <hr style="margin: ${pdfSettings.fontSize * 1.2}pt 0 ${pdfSettings.fontSize * 0.8}pt; border: none; border-top: 1px solid #e5e7eb;" />
        <div class="word-attachments-title">${isRtl ? "المرفقات" : "Attachments"} (${note.attachments.length})</div>
        ${note.attachments.map(a => `<div class="word-attachment">${a.name}${a.duration ? ` — ${a.duration}` : ""}</div>`).join("")}
      `
      : "";

    const headerMarkup = "";
    const footerMarkup = "";
    const pageDims = PAGE_SIZES[pdfSettings.pageSize] || PAGE_SIZES.a4;
    const pageHmm = pdfSettings.orientation === 'landscape' ? pageDims.width : pageDims.height;
    const cover = buildCoverHtml(note, pdfSettings, { isRtl, heightMm: Math.max(120, pageHmm - marginTop - marginBottom - 2) });
    const drawingSvg = drawingToSvg(note?.drawing?.strokes, { background: pdfSettings.backgroundColor });
    const drawingFigure = drawingSvg
      ? `<figure class="stride-drawing">${drawingSvg}<figcaption>${isRtl ? 'رسم الملاحظة' : 'Note drawing'}</figcaption></figure>` : "";
    const pnPos = pdfSettings.pageNumberPosition || 'bottom-center';
    const previewPageNumber = pdfSettings.__preview && pdfSettings.showPageNumbers
      ? `<div class="stride-pn-preview" style="${pnPos.startsWith('top') ? 'top:6mm' : 'bottom:6mm'};${pnPos.endsWith('left') ? 'left:8mm' : pnPos.endsWith('right') ? 'right:8mm' : 'left:50%;transform:translateX(-50%)'}">${pageNumberPreview(pdfSettings.pageNumberFormat, isRtl)}</div>` : "";

    return `
      <!doctype html>
      <html dir="${dir}" lang="${isRtl ? 'ar' : 'en'}">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>${escapeHtml(note.title)}</title>
          <style>
            ${cairoFontFaceCss}

            @page {
              size: ${pdfSettings.pageSize.toUpperCase()} ${pdfSettings.orientation};
              margin: ${marginTopCm}cm ${marginRightCm}cm ${marginBottomCm}cm ${marginLeftCm}cm;
            }

            html, body {
              margin: 0;
              padding: 0;
              background: ${pdfSettings.backgroundColor};
            }

            body {
              font-family: ${resolvedFontStack};
              color: ${pdfSettings.textColor};
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
              direction: ${dir};
              text-align: ${textAlignValue};
              font-size: ${pdfSettings.fontSize}pt;
              line-height: ${pdfSettings.lineHeight};
              font-kerning: normal;
            }

            * {
              font-family: ${resolvedFontStack} !important;
            }

            .word-page {
              box-sizing: border-box;
              width: 100%;
              direction: ${dir};
              unicode-bidi: embed;
            }

            .word-title {
              margin: 0 0 ${pdfSettings.fontSize * 0.5}pt;
              font-size: ${pdfSettings.fontSize * 1.7}pt;
              line-height: 1.25;
              font-weight: 700;
              color: ${pdfSettings.textColor};
              text-align: ${textAlignValue};
              unicode-bidi: isolate;
              page-break-after: avoid;
            }

            .word-meta {
              font-size: ${pdfSettings.fontSize * 0.75}pt;
              color: #64748b;
              margin: 0 0 ${pdfSettings.fontSize * 0.5}pt;
              text-align: ${textAlignValue};
              page-break-after: avoid;
            }

            .word-header {
              font-size: ${pdfSettings.fontSize * 0.75}pt;
              color: ${pdfSettings.textColor};
              text-align: ${textAlignValue};
              border-bottom: 1px solid #e5e7eb;
              padding-bottom: ${pdfSettings.fontSize * 0.25}pt;
              margin-bottom: ${pdfSettings.fontSize * 0.5}pt;
            }

            .word-footer {
              font-size: ${pdfSettings.fontSize * 0.75}pt;
              color: #64748b;
              text-align: ${textAlignValue};
              border-top: 1px solid #e5e7eb;
              padding-top: ${pdfSettings.fontSize * 0.25}pt;
              margin-top: ${pdfSettings.fontSize * 0.5}pt;
            }

            .word-body {
              font-size: ${pdfSettings.fontSize}pt;
              line-height: ${pdfSettings.lineHeight};
              color: ${pdfSettings.textColor};
              direction: ${dir};
              text-align: ${textAlignValue};
              unicode-bidi: isolate;
              overflow-wrap: anywhere;
              word-break: break-word;
            }

            .word-body * {
              direction: inherit;
              unicode-bidi: inherit;
            }

            .word-body p,
            .word-body h1,
            .word-body h2,
            .word-body h3,
            .word-body h4,
            .word-body h5,
            .word-body h6,
            .word-body li,
            .word-body blockquote {
              margin: 0 0 ${pdfSettings.fontSize * 0.4}pt;
              unicode-bidi: inherit;
              overflow-wrap: anywhere;
              word-break: break-word;
            }

            .word-body h1 { font-size: ${pdfSettings.fontSize * 1.8}pt; font-weight: 700; }
            .word-body h2 { font-size: ${pdfSettings.fontSize * 1.6}pt; font-weight: 700; }
            .word-body h3 { font-size: ${pdfSettings.fontSize * 1.4}pt; font-weight: 700; }
            .word-body h4 { font-size: ${pdfSettings.fontSize * 1.2}pt; font-weight: 600; }
            .word-body h5 { font-size: ${pdfSettings.fontSize * 1.1}pt; font-weight: 600; }
            .word-body h6 { font-size: ${pdfSettings.fontSize}pt; font-weight: 600; }

            .word-body .ql-align-center { text-align: center !important; }
            .word-body .ql-align-right { text-align: right !important; }
            .word-body .ql-align-left { text-align: left !important; }
            .word-body .ql-align-justify { text-align: justify !important; }
            .word-body .ql-direction-rtl { direction: rtl !important; text-align: right !important; unicode-bidi: isolate !important; }
            .word-body .ql-direction-ltr { direction: ltr !important; text-align: left !important; unicode-bidi: isolate !important; }

            .word-body ul,
            .word-body ol {
              margin: 0 0 ${pdfSettings.fontSize * 0.4}pt;
              padding-inline-start: 1.65em;
              list-style-position: outside;
            }

            .word-body[dir="rtl"] ul,
            .word-body[dir="rtl"] ol,
            .word-page[dir="rtl"] ul,
            .word-page[dir="rtl"] ol {
              padding-inline-start: 0;
              padding-inline-end: 1.65em;
            }

            .word-body table {
              border-collapse: collapse;
              width: 100%;
              margin: 0 0 ${pdfSettings.fontSize * 0.4}pt;
              page-break-inside: avoid;
            }

            .word-body td,
            .word-body th {
              border: 1px solid #d1d5db;
              padding: ${pdfSettings.fontSize * 0.4}pt;
              vertical-align: top;
              text-align: ${textAlignValue};
            }

            .word-body img {
              ${imageDisplayStyle}
              ${imageMarginStyle}
              height: auto;
              page-break-inside: avoid;
              ${imageBorderStyle}
              border-radius: 4px;
            }
            /* Dynamically inserted widths for inline images from preview settings */
            ${(note?.images || []).filter(img => img.isInline && img.id).map(img => `#${img.id} { max-width: ${img.width}px !important; width: ${img.width}px !important; }`).join('\n')}

            .word-body li { list-style-position: inside; }
            .word-body li[data-list="bullet"] { list-style-type: disc; }
            .word-body li[data-list="ordered"] { list-style-type: decimal; }
            .word-body li[data-list="checked"] { list-style-type: "\\2611  "; }
            .word-body li[data-list="unchecked"] { list-style-type: "\\2610  "; }
            .word-body .ql-code-block-container { direction: ltr; text-align: left; background: #f3f4f6;
              padding: ${pdfSettings.fontSize * 0.5}pt; border-radius: 4px; margin: 0 0 ${pdfSettings.fontSize * 0.4}pt;
              font-family: Consolas, 'Courier New', monospace; font-size: ${pdfSettings.fontSize * 0.85}pt; page-break-inside: avoid; }
            .word-body .ql-code-block { direction: ltr; text-align: left; white-space: pre-wrap; }
            .word-body pre { direction: ltr; text-align: left;
              white-space: pre-wrap;
              overflow-wrap: anywhere;
              background: #f3f4f6;
              padding: ${pdfSettings.fontSize * 0.5}pt;
              border-radius: 4px;
              page-break-inside: avoid;
            }

            .word-body blockquote {
              border-${isRtl ? 'right' : 'left'}: 4px solid #e5e7eb;
              padding-${isRtl ? 'right' : 'left'}: ${pdfSettings.fontSize * 0.75}pt;
              margin-${isRtl ? 'right' : 'left'}: 0;
            }

            .word-body strong { font-weight: 700; }
            .word-body em { font-style: italic; }
            .word-body u { text-decoration: underline; }
            .word-body s { text-decoration: line-through; }

            .word-attachments-title {
              font-size: ${pdfSettings.fontSize * 1.1}pt;
              color: #6366f1;
              font-weight: 700;
              margin-bottom: ${pdfSettings.fontSize * 0.5}pt;
              page-break-after: avoid;
            }

            .word-attachment {
              font-size: ${pdfSettings.fontSize * 0.9}pt;
              color: #64748b;
              margin-bottom: ${pdfSettings.fontSize * 0.3}pt;
            }

            /* RTL support */
            [dir="rtl"] { direction: rtl; text-align: right; }
            [dir="ltr"] { direction: ltr; text-align: left; }

            ${cover.css}
            .stride-drawing { margin: 0 0 14pt; text-align: center; page-break-inside: avoid; }
            .stride-drawing svg { max-width: 100%; max-height: 95mm; width: auto; height: auto; border: 1px solid #e2e8f0; border-radius: 8px; }
            .stride-drawing figcaption { font-size: 9pt; color: #64748b; margin-top: 4pt; }
            .stride-pn-preview { position: fixed; z-index: 50; font-size: 10pt; color: #475569;
              background: rgba(241,245,249,.92); border: 1px solid #cbd5e1; border-radius: 999px; padding: 2px 12px; }
            /* Print styles */
            @media print {
              body { margin: 0; padding: 0; }
              .word-page { break-inside: avoid; }
            }
          </style>
        </head>
        <body dir="${dir}">
          ${previewPageNumber}
          ${cover.html}
          <div class="word-page">
            ${cover.html && pdfSettings.showTitleAfterCover !== true ? "" : `<h1 class="word-title">${escapeHtml(note.title)}</h1>
            <div class="word-meta">${isRtl ? 'تاريخ الإنشاء' : 'Created'}: ${escapeHtml(note.created || "")} | ${isRtl ? 'تاريخ التصدير' : 'Exported'}: ${new Date().toLocaleDateString(isRtl ? 'ar-EG' : 'en-GB')}</div>`}
            ${drawingFigure}
            <div class="word-body ql-editor">${processedHtml || "<p></p>"}</div>
            ${attachmentsHtml}
          </div>
        </body>
      </html>
    `;
  };

  // --- PDF Modal Handler ---
  const openPdfExportModal = useCallback(() => {
    if (!activeNote) return;
    setShowPdfModal(true);
  }, [activeNote]);

  // --- Export Functions ---
  const exportToPDF = async (noteData = null, settings = null) => {
    const note = noteData || activeNote;
    if (!note) return;

    const pdfSettings = { ...DEFAULT_PDF_SETTINGS, ...(settings || loadPdfSettings()) };
    if (false) { const _legacy = {
      pageSize: 'a4',
      orientation: 'portrait',
      margins: 'normal',
      customMargins: { top: 20, bottom: 20, left: 20, right: 20 },
      fontFamily: 'Cairo',
      fontSize: 14,
      lineHeight: 1.6,
      textAlign: 'left',
      textColor: '#222222',
      backgroundColor: '#ffffff',
      maxImageWidth: 90,
      imageQuality: 'high',
      imageBorder: false,
      embedFonts: true,
      headerText: '',
      footerText: '',
      includePageNumbers: false,
    }; }

    let embeddedFonts = { regular: cairoRegularBase64, bold: cairoBoldBase64 };
    if (window.strideDesktop?.getFontBase64 && !embeddedFonts.regular) {
      try {
        const [regular, bold] = await Promise.all([
          window.strideDesktop.getFontBase64("Cairo-Regular.woff2"),
          window.strideDesktop.getFontBase64("Cairo-Bold.woff2"),
        ]);
        embeddedFonts = { regular: regular || "", bold: bold || "" };
      } catch (error) {
        console.error("Failed to load Cairo base64 at export time:", error);
      }
    }

    const pdfHtml = buildPdfDocumentHtml(note, pdfSettings, embeddedFonts);
    const sanitizedTitle = note.title.replace(/[^a-zA-Z0-9\u0600-\u06FF ]/g, "_");
    const filename = pdfSettings.fileName
      ? `${pdfSettings.fileName.replace(/[^a-zA-Z0-9\u0600-\u06FF ]/g, "_")}.pdf`
      : `${sanitizedTitle}.pdf`;

    if (window.strideDesktop?.savePdf) {
      try {
        const marginMm = pdfSettings.margins === 'narrow' ? 12 : pdfSettings.margins === 'wide' ? 32
          : pdfSettings.margins === 'custom' ? null : 20;
        await window.strideDesktop.savePdf(pdfHtml, filename, {
          pageSize: pdfSettings.pageSize,
          orientation: pdfSettings.orientation,
          marginsMm: marginMm ? { top: marginMm, bottom: marginMm, left: marginMm, right: marginMm } : pdfSettings.customMargins,
          showPageNumbers: pdfSettings.showPageNumbers !== false,
          pageNumberPosition: pdfSettings.pageNumberPosition || 'bottom-center',
          pageNumberFormat: pdfSettings.pageNumberFormat || 'page-full',
          headerText: pdfSettings.headerText || pdfSettings.headerContent || "",
          footerText: pdfSettings.footerText || pdfSettings.footerContent || "",
          isRtl: detectExportDir(note, note.html) === 'rtl',
        });
      } catch (err) {
        console.error("Native PDF export failed:", err);
        alert(isAr ? "فشل تصدير PDF" : "Failed to export PDF");
      }
      return;
    }

    // Fallback: iframe print (for web/dev mode to preserve exact Arabic rendering)
    try {
      const printIframe = document.createElement("iframe");
      printIframe.style.position = "fixed";
      printIframe.style.right = "0";
      printIframe.style.bottom = "0";
      printIframe.style.width = "0";
      printIframe.style.height = "0";
      printIframe.style.border = "0";
      printIframe.srcdoc = pdfHtml;
      
      document.body.appendChild(printIframe);
      
      printIframe.onload = () => {
        setTimeout(() => {
          try {
            printIframe.contentWindow.focus();
            printIframe.contentWindow.print();
          } catch (e) {
            console.error("Print failed", e);
          }
          // Cleanup iframe after printing dialog closes (or some time passes)
          setTimeout(() => {
            if (document.body.contains(printIframe)) {
              document.body.removeChild(printIframe);
            }
          }, 60000); // 1-minute timeout to allow interaction
        }, 500); // Wait briefly for browser to finish parsing/rendering fonts
      };
    } catch (err) {
      console.error("Fallback PDF export failed:", err);
      alert(isAr ? "فشل تصدير PDF" : "Failed to export PDF");
    }
  };

  const directPdfExport = useCallback(() => {
    if (!activeNote) return;
    exportToPDF(activeNote, null);
  }, [activeNote]);

  const exportToWord = async () => {
    if (!activeNote) return;
    const pdfSettings = { ...DEFAULT_PDF_SETTINGS, ...loadPdfSettings() };
    const quill = editorRef.current?.getEditor?.();
    const liveHtml = quill?.root?.innerHTML || activeEditorContent || activeNote.html || "";
    const dir = detectExportDir(activeNote, liveHtml);
    const isRtl = dir === "rtl";
    const fontFamily = isRtl ? "Tahoma, Arial, 'DejaVu Sans', sans-serif" : "'Segoe UI', Arial, sans-serif";
    const contentWithImages = normalizeListsForExport(injectImagesIntoHtml(liveHtml, activeNote.images));
    const cover = buildCoverHtml(activeNote, pdfSettings, { isRtl, word: true });
    const drawingPng = await drawingToPngDataUrl(activeNote.drawing?.strokes, { background: "#ffffff" });
    // Word header/footer with real PAGE / NUMPAGES fields at the chosen position.
    const pnPos = pdfSettings.pageNumberPosition || "bottom-center";
    const pnAlign = pnPos.endsWith("left") ? "left" : pnPos.endsWith("right") ? "right" : "center";
    const field = (name) => `<span style='mso-field-code:" ${name} \\* MERGEFORMAT "'>1</span>`;
    const pnText = pdfSettings.showPageNumbers === false ? ""
      : pdfSettings.pageNumberFormat === "page" ? `${isRtl ? "صفحة" : "Page"} ${field("PAGE")}`
      : pdfSettings.pageNumberFormat === "page-count" ? `${field("PAGE")} / ${field("NUMPAGES")}`
      : pdfSettings.pageNumberFormat === "page-full" ? `${isRtl ? "صفحة" : "Page"} ${field("PAGE")} ${isRtl ? "من" : "of"} ${field("NUMPAGES")}`
      : field("PAGE");
    const headerText = escapeHtml(pdfSettings.headerText || pdfSettings.headerContent || "");
    const footerText = escapeHtml(pdfSettings.footerText || pdfSettings.footerContent || "");
    const topLine = [headerText, pnPos.startsWith("top") ? pnText : ""].filter(Boolean).join(" — ");
    const bottomLine = [footerText, pnPos.startsWith("bottom") ? pnText : ""].filter(Boolean).join(" — ");

    const htmlContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"><title>${escapeHtml(activeNote.title)}</title>
      <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]-->
      <style>
        @page { size: A4; margin: 2cm;
          ${topLine ? "mso-header: url('#stride-header') h1;" : ""}
          ${bottomLine ? "mso-footer: url('#stride-footer') f1;" : ""} }
        body { font-family: ${fontFamily}; color: #1a1a2e; line-height: 1.8; direction: ${dir}; text-align: ${isRtl ? 'right' : 'left'}; font-size: 12pt; }
        h1 { font-size: 22pt; color: #1a1a2e; border-bottom: 3px solid #6366f1; padding-bottom: 12px; text-align: ${isRtl ? 'right' : 'left'}; }
        h2 { font-size: 17pt; } h3 { font-size: 14pt; } h4 { font-size: 12.5pt; }
        h2, h3, h4, h5, h6 { color: #334155; text-align: ${isRtl ? 'right' : 'left'}; margin: 14pt 0 6pt; }
        p { margin: 0 0 8pt; }
        ul, ol { padding-inline-start: 24px; margin: 0 0 8pt; }
        li { margin: 4px 0; }
        blockquote { border-${isRtl ? 'right' : 'left'}: 4px solid #6366f1; margin: 12px 0; padding: 10px 16px; color: #475569; }
        table { border-collapse: collapse; width: 100%; direction: ${dir}; margin: 0 0 10pt; }
        td, th { border: 1px solid #cbd5e1; padding: 8px; text-align: ${isRtl ? 'right' : 'left'}; vertical-align: top; }
        th { background: #eef2ff; }
        img { max-width: 100%; height: auto; }
        pre, code { font-family: Consolas, 'Courier New', monospace; background: #f3f4f6; direction: ltr; text-align: left; }
        pre { padding: 10px; white-space: pre-wrap; }
        .ql-align-center { text-align: center !important; } .ql-align-right { text-align: right !important; }
        .ql-align-left { text-align: left !important; } .ql-align-justify { text-align: justify !important; }
        .ql-direction-rtl { direction: rtl !important; text-align: right !important; }
        .ql-direction-ltr { direction: ltr !important; text-align: left !important; }
        li[data-list="bullet"] { list-style-type: disc; }
        li[data-list="ordered"] { list-style-type: decimal; }
        li[data-list="checked"] { list-style-type: "\\2611  "; }
        li[data-list="unchecked"] { list-style-type: "\\2610  "; }
        .ql-code-block-container { direction: ltr; text-align: left; background: #f3f4f6; padding: 10px;
          font-family: Consolas, 'Courier New', monospace; font-size: 10.5pt; margin: 0 0 8pt; }
        .ql-code-block { direction: ltr; text-align: left; white-space: pre-wrap; }
        .ql-size-small { font-size: 10pt; } .ql-size-large { font-size: 16pt; } .ql-size-huge { font-size: 20pt; }
        ${[1,2,3,4,5,6,7,8].map(i => `.ql-indent-${i} { margin-inline-start: ${i * 24}px; }`).join("\n        ")}
        ${cover.css}
      </style></head>
      <body dir="${dir}">
        ${topLine ? `<div style="mso-element:header" id="stride-header"><p style="text-align:${pnPos.startsWith("top") && pnText ? pnAlign : "center"};font-size:10pt;color:#64748b;">${topLine}</p></div>` : ""}
        ${bottomLine ? `<div style="mso-element:footer" id="stride-footer"><p style="text-align:${pnPos.startsWith("bottom") && pnText ? pnAlign : "center"};font-size:10pt;color:#64748b;">${bottomLine}</p></div>` : ""}
        ${cover.html}
        ${cover.html && pdfSettings.showTitleAfterCover !== true ? "" : `<h1>${escapeHtml(activeNote.title)}</h1>
        <p style="color: #64748b; font-size: 10pt;">${isRtl ? 'تاريخ الإنشاء' : 'Created'}: ${escapeHtml(activeNote.created || "")} | ${isRtl ? 'تاريخ التصدير' : 'Exported'}: ${new Date().toLocaleDateString(isRtl ? 'ar-EG' : 'en-GB')}</p><hr/>`}
        ${drawingPng ? `<p style="text-align:center;"><img style="max-width:100%;height:auto;" width="640" src="${drawingPng}" alt="${isRtl ? 'رسم الملاحظة' : 'Note drawing'}"/></p>` : ""}
        <div dir="${dir}" style="direction: ${dir}; text-align: ${isRtl ? 'right' : 'left'};">
          ${contentWithImages || "<p></p>"}
        </div>
        ${(activeNote.attachments || []).length > 0 ? `
          <hr/><h3>${isRtl ? 'المرفقات' : 'Attachments'}</h3>
          ${activeNote.attachments.map(a => `<p>${escapeHtml(a.name)}${a.duration ? ` — ${escapeHtml(a.duration)}` : ""}</p>`).join("")}
        ` : ""}
        <hr/><p style="text-align:center; font-size:9pt; color:#94a3b8;">Exported from Stride Notes</p>
      </body></html>
    `;
    const blob = new Blob(['\ufeff' + htmlContent], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeNote.title.replace(/[^a-zA-Z0-9\u0600-\u06FF ]/g, "_")}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- Eligible folders for "Move to..." ---
  const getEligibleMoveTargets = (folderId) => {
    const descendantIds = collectFolderIds(folderId);
    return folders.filter(f => f.id !== folderId && !descendantIds.has(f.id));
  };

  return (
    <div className={`notes-container${active ? " has-active-note" : ""}`} style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 60px)", width: "100%", color: bg.text, overflow: "hidden", position: "relative" }}>
      {active && (
        <button type="button" className="notes-mobile-back" onClick={() => setActive(null)} style={{ display: "none" }}>
          {isAr ? "‹ الملاحظات" : "‹ Notes"}
        </button>
      )}
      <div className="notes-panes" style={{ display: "flex", flex: 1, height: "100%", overflow: "hidden", minHeight: 0, gap: 12, padding: 8 }}>
        
        {/* COLUMN 1: FOLDERS TREE */}
        <div className="notes-sidebar" style={{ flexShrink: 0, position: "relative", width: isSidebarCollapsed ? 0 : notesSidebarW, display: isSidebarCollapsed ? "none" : undefined }}>
        {!isSidebarCollapsed && setSettings && <ResizeHandle name="notesSidebar" width={notesSidebarW} onWidthChange={setNotesSidebarW} edge="inline-end" isAr={isAr} color={bg.border} accent={accent} />}
        <Sidebar 
          folders={folders} notesList={notesList} ROOT_NOTES_FOLDER_ID={ROOT_NOTES_FOLDER_ID} 
          isAr={isAr} accent={accent} bg={bg}
          isSidebarCollapsed={isSidebarCollapsed} setIsSidebarCollapsed={setIsSidebarCollapsed}
          activeFolderId={activeFolderId} setActiveFolderId={setActiveFolderId}
          expandedFolders={expandedFolders} setExpandedFolders={setExpandedFolders}
          contextMenuFolderId={contextMenuFolderId} setContextMenuFolderId={setContextMenuFolderId}
          renamingFolderId={renamingFolderId} setRenamingFolderId={setRenamingFolderId}
          renamingFolderName={renamingFolderName} setRenamingFolderName={setRenamingFolderName}
          creatingSubfolderId={creatingSubfolderId} setCreatingSubfolderId={setCreatingSubfolderId}
          creatingSubfolderName={creatingSubfolderName} setCreatingSubfolderName={setCreatingSubfolderName}
          movingFolderId={movingFolderId} setMovingFolderId={setMovingFolderId}
          showNewFolderInput={showNewFolderInput} setShowNewFolderInput={setShowNewFolderInput}
          newFolderName={newFolderName} setNewFolderName={setNewFolderName}
          createFolder={createFolder} folderChildren={folderChildren} countNotesInFolder={countNotesInFolder} 
          toggleFolderExpand={toggleFolderExpand} renameFolder={renameFolder} changeFolderColor={changeFolderColor} 
          addSubfolder={addSubfolder} moveFolderTo={moveFolderTo} deleteFolderAction={deleteFolderAction}
          patchNote={patchNote} getEligibleMoveTargets={getEligibleMoveTargets}
        />
        </div>

        {/* COLUMN 2: NOTES LIST */}
        <div className="notes-list" style={{ flexShrink: 0, position: "relative", width: notesListW }}>
        {setSettings && <ResizeHandle name="notesList" width={notesListW} onWidthChange={setNotesListW} edge="inline-end" isAr={isAr} color={bg.border} accent={accent} />}
        <NotesList 
          isSidebarCollapsed={isSidebarCollapsed} setIsSidebarCollapsed={setIsSidebarCollapsed}
          search={search} setSearch={setSearch}
          createNote={createNote} deleteNote={deleteNote}
          filtered={filtered} active={active} setActive={openNote}
          isAr={isAr} accent={accent} bg={bg} activeFolderId={activeFolderId}
        />
        </div>

        {/* COLUMN 3: EDITOR */}
        <div className="notes-editor" style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
        <EditorArea 
          activeNote={activeNote} localContent={activeEditorContent}
          isRecording={isRecording} recordingTime={recordingTime}
          showRecordingMenu={showRecordingMenu} setShowRecordingMenu={setShowRecordingMenu}
          folders={folders} active={active} editorRef={editorRef}
          isAr={isAr} bg={bg} accent={accent} settings={settings} ROOT_NOTES_FOLDER_ID={ROOT_NOTES_FOLDER_ID}
          patchNote={patchNote} stopRecording={stopRecording} startRecording={startRecording}
          exportToPDF={openPdfExportModal} exportToPDFDirect={directPdfExport} exportToPDFPreview={openPdfExportModal}
          exportToWord={exportToWord} deleteAttachment={deleteAttachment}
          handleEditorChange={handleEditorChange} updateStore={updateStore}
          editorSession={editorSessionRef.current}
          tasks={tasks}
          recentNotes={(notesList || []).slice(0, 8)}
          onCreateNote={createNote}
          onOpenNote={openNote}
        />
        </div>
        
      </div>

      {/* --- MODALS --- */}
      
      {/* PDF Preview & Export Modal */}
      <PdfPreviewModal
        isOpen={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        activeNote={activeNote}
        onExport={exportToPDF}
        buildPdfDocumentHtml={buildPdfDocumentHtml}
      />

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
                {NOTE_ICON_LIST.slice(18, 24).map(e => (
                  <button 
                    key={e} 
                    onClick={() => setEditingFolderIcon(e)} 
                    style={{ 
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 22, background: editingFolderIcon === e ? `${accent}44` : "transparent", 
                      border: "none", cursor: "pointer", padding: 8, borderRadius: 8,
                      outline: editingFolderIcon === e ? `1px solid ${accent}` : "none"
                    }}
                  >
                    <LucideIcon name={e} size={20} color={editingFolderIcon === e ? accent : bg.text} />
                  </button>
                ))}
              </div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 12, color: bg.muted, display: "block", marginBottom: 6 }}>{isAr ? "اللون" : "Color"}</label>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {NOTE_COLORS.slice(0, 10).map(c => <div key={c} onClick={() => setEditingFolderColor(c)} style={{ width: 28, height: 28, borderRadius: "50%", background: c, cursor: "pointer", border: editingFolderColor === c ? "2px solid #fff" : "none" }} />)}
              </div>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button 
                onClick={() => { 
                  updateStore(s => ({ ...s, folders: s.folders.map(f => f.id === editingFolderId ? { ...f, name: editingFolderName, icon: editingFolderIcon, color: editingFolderColor } : f) })); 
                  setEditingFolderId(null); 
                }} 
                style={{ flex: 1, background: accent, border: "none", borderRadius: 10, padding: 12, color: "#fff", fontWeight: 700, cursor: "pointer" }}
              >
                {isAr ? "حفظ" : "Save"}
              </button>
              <button onClick={() => setEditingFolderId(null)} style={{ flex: 1, background: "rgba(255,255,255,0.05)", border: "none", borderRadius: 10, padding: 12, color: bg.text, cursor: "pointer" }}>{isAr ? "إلغاء" : "Cancel"}</button>
            </div>
          </GlassPanel>
        </div>
      )}

      {/* Recording Naming Modal */}
      {showNamingModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10000 }}>
          <GlassPanel style={{ width: 340, padding: 24, background: bg.card }}>
            <h3 style={{ marginTop: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <LucideIcon name="mic" size={20} color={accent} />
              {isAr ? "تسمية التسجيل" : "Name Recording"}
            </h3>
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
        .ql-toolbar.ql-snow { border: none !important; background: rgba(8,11,20,0.97) !important; border-radius: 8px !important; margin: 8px 0 !important; flex-shrink: 0 !important; position: sticky !important; top: 0 !important; z-index: 100 !important; backdrop-filter: blur(12px) !important; }
        .ql-container.ql-snow { border: none !important; font-family: inherit !important; font-size: 16px !important; line-height: 1.8 !important; overflow: visible !important; }
        .ql-editor { overflow: visible !important; height: auto !important; min-height: 300px !important; }
        .notes-editor-wrap .quill { display: block !important; height: auto !important; flex: 1 !important; }
        /* Rich Markdown Rendering in Editor */
        .ql-editor h1 { font-size: 1.8em; font-weight: 800; margin: 20px 0 12px; color: ${accent}; border-bottom: 2px solid ${accent}33; padding-bottom: 8px; }
        .ql-editor h2 { font-size: 1.45em; font-weight: 700; margin: 18px 0 10px; color: #e2e8f0; }
        .ql-editor h3 { font-size: 1.25em; font-weight: 600; margin: 16px 0 8px; color: #cbd5e1; }
        .ql-editor p { margin: 8px 0; line-height: 1.7; }
        .ql-editor blockquote { border-left: 4px solid ${accent}; padding-left: 16px; color: #94a3b8; font-style: italic; margin: 16px 0; }
        .ql-editor ul, .ql-editor ol { padding-left: 24px; margin: 8px 0; }
        .ql-editor li { margin: 4px 0; }
        .ql-editor a { color: ${accent}; text-decoration: underline; text-underline-offset: 2px; }
        
        /* Table Styles (Quill 2.0 Native - GitHub Like) */
        .ql-editor .ql-table-container { margin: 16px 0; overflow-x: auto; background: rgba(255,255,255,0.01); border-radius: 8px; border: 1px solid #334155; position: relative; }
        .ql-editor table { border-collapse: collapse; width: 100%; border: none !important; table-layout: fixed; }
        .ql-editor table td, .ql-editor table th { border: 1px solid #334155 !important; padding: 10px 14px; min-width: 40px; color: ${bg.text}; font-size: 14px; transition: background 0.2s; vertical-align: top; position: relative; }
        .ql-editor table th { background: rgba(255,255,255,0.04); font-weight: 700; text-align: left; }
        .ql-editor table tr:nth-child(even) { background: rgba(255,255,255,0.015); }
        .ql-editor table tr:hover td { background: rgba(255,255,255,0.03); }
        
        /* Resize & Drag cursors */
        .ql-editor .ql-table-container:hover { border-color: ${accent}99; }
        .ql-editor table td:hover { cursor: text; }
        .ql-editor table td::after { content: ''; position: absolute; right: -2px; top: 0; bottom: 0; width: 4px; cursor: col-resize; z-index: 10; }
        .ql-editor table td:hover::after { background: ${accent}44; }
        
        /* Neon Settings Gear */
        .royal-gear-icon { background: #fbbf24 !important; color: #000 !important; border: 2px solid #fff !important; box-shadow: 0 0 15px #fbbf24; animation: gear-pulse 2s infinite; }
        @keyframes gear-pulse { 0% { transform: scale(1) rotate(0deg); } 50% { transform: scale(1.1) rotate(45deg); box-shadow: 0 0 25px #fbbf24; } 100% { transform: scale(1) rotate(0deg); } }
        
        /* Table Resize Corner Handle */
        .royal-table-resizer { width: 12px; height: 12px; background: #3b82f6; border: 2px solid #fff; border-radius: 2px; position: absolute; bottom: -6px; right: -6px; cursor: nwse-resize; z-index: 100; box-shadow: 0 2px 5px rgba(0,0,0,0.5); visibility: hidden; }
        .ql-table-container:hover .royal-table-resizer { visibility: visible; }
        
        /* Selection Highlight for Native Tables */
        .ql-editor td.ql-selected, .ql-editor th.ql-selected { background: ${accent}22 !important; border: 1px solid ${accent} !important; }
        
        /* Editor RTL Fixes for Tables */
        .is-rtl .ql-editor table { direction: rtl; }
        .is-rtl .ql-editor table th { text-align: right; }


        .ql-editor ol { margin: 8px 0; padding-left: 0; padding-inline-start: 24px; }
        .ql-editor li { margin: 4px 0; line-height: 1.7; }
        .ql-editor li::marker { color: ${accent}; }
        .ql-editor blockquote { border-left: 4px solid ${accent}88; margin: 12px 0; padding: 10px 16px; background: rgba(99,102,241,0.06); border-radius: 0 8px 8px 0; font-style: italic; color: #94a3b8; }
        .ql-editor code { background: rgba(0,0,0,0.35); padding: 2px 6px; border-radius: 4px; font-family: 'Fira Code', 'Courier New', monospace; font-size: 0.9em; color: #f59e0b; }
        .ql-editor pre { background: rgba(0,0,0,0.4); padding: 16px; border-radius: 10px; overflow-x: auto; margin: 12px 0; border: 1px solid rgba(255,255,255,0.08); }
        .ql-editor pre code { background: none; padding: 0; color: #e2e8f0; }
        .ql-editor table { border-collapse: collapse; width: 100%; margin: 12px 0; }
        .ql-editor th, .ql-editor td { border: 1px solid rgba(255,255,255,0.12); padding: 10px 14px; text-align: start; }
        .ql-editor th { background: rgba(99,102,241,0.12); font-weight: 700; color: #e2e8f0; }
        .ql-editor tr:nth-child(even) { background: rgba(255,255,255,0.02); }
        .ql-editor hr { border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 16px 0; }
        .ql-editor a { color: ${accent}; text-decoration: underline; text-underline-offset: 2px; }
        .ql-editor p { margin: 6px 0; }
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

        /* ========== LIST SYSTEM CSS - MINIMAL BASE ========== */
        .ql-editor ol, .ql-editor ul {
          margin: 8px 0;
          padding: 0 0 0 40px;
        }
        .ql-editor li {
          margin: 4px 0;
          line-height: 1.7;
        }

        /* Let EditorArea.jsx handle the numbered list styling */
      `}
      </style>
    </div>
  );
}

