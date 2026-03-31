import React, { useMemo, useState, useEffect, useRef } from "react";
import ReactQuill, { Quill } from "react-quill";
import { GlassPanel, FolderIcon } from "./Shared.jsx";
import { ResizableImage } from "../ResizableImage.jsx";
import DrawingCanvas from "./DrawingCanvas.jsx";
import { formatTime } from "./utils.js";

const FontAttributor = Quill.import('attributors/style/font');
const SizeAttributor = Quill.import('attributors/style/size');

// Make sure to import styles in the main component

export default function EditorArea({
  activeNote, localContent, isRecording, recordingTime, showRecordingMenu, 
  setShowRecordingMenu, folders, active, editorRef,
  isAr, bg, accent, ROOT_NOTES_FOLDER_ID,
  patchNote, stopRecording, startRecording, exportToPDF, exportToWord, 
  deleteAttachment, handleEditorChange, updateStore
}) {

const PROFESSIONAL_COLORS = [
  "#000000", "#434343", "#666666", "#999999", "#b7b7b7", "#cccccc", "#d9d9d9", "#efefef", "#f3f3f3", "#ffffff",
  "#980000", "#ff0000", "#ff9900", "#ffff00", "#00ff00", "#00ffff", "#4a86e8", "#0000ff", "#9900ff", "#ff00ff",
  "#e6b8af", "#f4cccc", "#fce5cd", "#fff2cc", "#d9ead3", "#d0e0e3", "#c9daf8", "#cfe2f3", "#d9d2e9", "#ead1dc",
  "#dd7e6b", "#ea9999", "#f9cb9c", "#ffe599", "#b6d7a8", "#a2c4c9", "#a4c2f4", "#9fc5e8", "#b4a7d6", "#d5a6bd",
  "#cc4125", "#e06666", "#f6b26b", "#ffd966", "#93c47d", "#76a5af", "#6d9eeb", "#6fa8dc", "#8e7cc3", "#c27ba0",
  "#a61c00", "#cc0000", "#e69138", "#f1c232", "#6aa84f", "#45818e", "#3c78d8", "#3d85c6", "#674ea7", "#a64d79",
  "#85200c", "#990000", "#b45f06", "#bf9000", "#38761d", "#134f5c", "#1155cc", "#0b5394", "#351c75", "#741b47",
  "#5b0f00", "#660000", "#783f04", "#7f6000", "#274e13", "#0c343d", "#1c4587", "#073763", "#20124d", "#4c1130"
];

  const modules = useMemo(() => ({
    toolbar: [
      [{ 'font': FontAttributor ? FontAttributor.whitelist : [] }, { 'size': SizeAttributor ? SizeAttributor.whitelist : [] }],
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike', 'code'],
      [{ 'color': PROFESSIONAL_COLORS }, { 'background': PROFESSIONAL_COLORS }],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }, { 'list': 'check' }],
      ['blockquote', 'code-block'],
      [{ 'align': [] }, { 'direction': 'rtl' }],
      ['link', 'image', 'video'],
      ['clean']
    ],
    clipboard: {
      matchVisual: false,
    },
    history: {
      delay: 500,
      maxStack: 500,
      userOnly: true
    },
    keyboard: {
      bindings: {
        customRedo: {
          key: 'm',
          shortKey: true,
          handler: function(range, context) {
            this.quill.history.redo();
            return false;
          }
        }
      }
    }
  }), [FontAttributor, SizeAttributor]);

  const [drawingActive, setDrawingActive] = useState(false);
  const scrollRef = useRef(null);

  // --- UNIFIED HISTORY (METADATA) ---
  const [metadataHist, setMetadataHist] = useState([]);
  const [metadataRedoHist, setMetadataRedoHist] = useState([]);

  // Snapshots images and drawing only
  const pushMetadataHistory = () => {
    const snap = {
      images: JSON.parse(JSON.stringify(activeNote.images || [])),
      drawing: JSON.parse(JSON.stringify(activeNote.drawing || null))
    };
    setMetadataHist(h => [...h, snap]);
    setMetadataRedoHist([]);
  };

  const undoMetadata = () => {
    if (metadataHist.length === 0) return false;
    const current = {
      images: JSON.parse(JSON.stringify(activeNote.images || [])),
      drawing: JSON.parse(JSON.stringify(activeNote.drawing || null))
    };
    const prev = metadataHist[metadataHist.length - 1];
    setMetadataRedoHist(r => [...r, current]);
    setMetadataHist(h => h.slice(0, -1));
    patchNote(activeNote.id, { images: prev.images, drawing: prev.drawing });
    return true;
  };

  const redoMetadata = () => {
    if (metadataRedoHist.length === 0) return false;
    const current = {
      images: JSON.parse(JSON.stringify(activeNote.images || [])),
      drawing: JSON.parse(JSON.stringify(activeNote.drawing || null))
    };
    const next = metadataRedoHist[metadataRedoHist.length - 1];
    setMetadataHist(h => [...h, current]);
    setMetadataRedoHist(r => r.slice(0, -1));
    patchNote(activeNote.id, { images: next.images, drawing: next.drawing });
    return true;
  };

  // Global Keyboard listener for unified Undo/Redo
  useEffect(() => {
    const handleGlobalKey = (e) => {
      const inEditor = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable;
      if (!(e.ctrlKey || e.metaKey)) return;

      if (e.key.toLowerCase() === 'z') {
        // Priority: Drawing Mode is ON? -> Drawing Undo
        if (drawingActive && metadataHist.length > 0) {
          e.preventDefault();
          undoMetadata();
        } else if (!inEditor && metadataHist.length > 0) {
          // Priority: Not in editor -> Metadata Undo
          e.preventDefault();
          undoMetadata();
        }
        // Else: Bubble to Quill Editor
      } else if (e.key.toLowerCase() === 'm') {
        // Redo Priority
        if (metadataRedoHist.length > 0) {
          e.preventDefault();
          redoMetadata();
        } else if (inEditor && editorRef.current) {
          // If in editor but no metadata redo, try Quill redo
          e.preventDefault();
          editorRef.current.getEditor().history.redo();
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [activeNote, metadataHist, metadataRedoHist, drawingActive]);


  // Smart Document Direction Auto-Detection
  const [docDir, setDocDir] = useState(isAr ? 'rtl' : 'ltr');
  
  useEffect(() => {
    if (!localContent) {
      setDocDir(isAr ? 'rtl' : 'ltr');
      return;
    }
    const rawText = localContent.replace(/<[^>]*>?/gm, '');
    const arTokens = (rawText.match(/[\u0600-\u06FF]/g) || []).length;
    const enTokens = (rawText.match(/[a-zA-Z]/g) || []).length;
    
    if (arTokens > enTokens) {
      setDocDir('rtl');
    } else if (enTokens > arTokens) {
      setDocDir('ltr');
    } else {
      setDocDir(isAr ? 'rtl' : 'ltr');
    }
  }, [localContent, isAr]);

  if (!activeNote) {
    return (
      <GlassPanel style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", overflow: "hidden", height: "100%" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: 0.3 }}>
          <span style={{ fontSize: 80 }}>📄</span>
          <div style={{ fontSize: 20, fontWeight: 700, marginTop: 16 }}>{isAr ? "اختر ملاحظة للبدء" : "Select a note to begin"}</div>
        </div>
      </GlassPanel>
    );
  }

  return (
    <GlassPanel style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", overflow: "hidden", height: "100%" }}>
      {/* --- TOOLBAR --- */}
      <div style={{ padding: "10px 20px", borderBottom: `1px solid ${bg.border}33`, background: "rgba(255,255,255,0.01)", flexShrink: 0 }}>
        {/* Row 1: Title + Main Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <div 
            style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(0,0,0,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}
          >
            <FolderIcon color={activeNote.folderId === ROOT_NOTES_FOLDER_ID ? "#3b82f6" : folders.find(f => f.id === activeNote.folderId)?.color} size={24} />
          </div>
          <input 
            value={activeNote.title} 
            onChange={e => patchNote(activeNote.id, { title: e.target.value })} 
            style={{ flex: 1, background: "transparent", border: "none", fontSize: 20, fontWeight: 800, color: bg.text, outline: "none", minWidth: 0 }} 
          />
        </div>

        {/* Row 2: Action Buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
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

          <div style={{ width: 1, height: 24, background: `${bg.border}55`, margin: "0 4px" }} />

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

          <button 
            onClick={() => setDrawingActive(!drawingActive)} 
            style={{ 
              background: drawingActive ? "linear-gradient(135deg, #8b5cf6, #7c3aed)" : "linear-gradient(135deg, #6366f1, #4f46e5)",
              border: "none", borderRadius: 10, padding: "7px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 5,
              boxShadow: drawingActive ? "0 2px 10px rgba(139,92,246,0.5)" : "0 2px 10px rgba(99,102,241,0.3)",
              transition: "all 0.2s", outline: drawingActive ? '2px solid #a78bfa' : 'none'
            }}
            onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
            onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
          >
            ✏️ {drawingActive ? (isAr ? "إيقاف الرسم" : "Stop Draw") : (isAr ? "رسم" : "Draw")}
          </button>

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
      <div className={`notes-editor-wrap ${docDir === 'rtl' ? 'is-rtl' : ''}`} dir={docDir} style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", padding: "0 16px 16px", height: "100%" }}>
        {/* Single scrollable container for both editor and images */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", position: "relative" }}>
          <ReactQuill 
            ref={editorRef} 
            theme="snow" 
            value={localContent} 
            onChange={handleEditorChange} 
            modules={modules} 
            style={{ minHeight: "100%", display: "flex", flexDirection: "column", color: bg.text }} 
          />
          
          {activeNote?.images?.map(img => (
            <ResizableImage
              key={img.id}
              img={img}
              accent={accent}
              cs={bg}
              onUpdate={(patch) => {
                pushMetadataHistory();
                updateStore(s => ({
                  ...s,
                  notes: s.notes.map(n => n.id === active ? {
                    ...n,
                    images: (n.images || []).map(i => i.id === img.id ? { ...i, ...patch } : i)
                  } : n)
                }));
              }}
              onDelete={() => {
                pushMetadataHistory();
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

          <DrawingCanvas
            isActive={drawingActive}
            drawingData={activeNote?.drawing}
            onSaveDrawing={(data) => patchNote(activeNote.id, { drawing: data })}
            pushHistory={pushMetadataHistory}
            undo={undoMetadata}
            redo={redoMetadata}
            bg={bg}
            isAr={isAr}
          />
        </div>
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
    </GlassPanel>
  );
}
