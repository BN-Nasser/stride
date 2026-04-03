import React, { useState, useEffect, useRef, useMemo } from 'react';
import ReactQuill, { Quill } from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { GlassPanel, FolderIcon } from "./Shared.jsx";
import { LucideIcon } from "../icons/Icons.jsx";
import { ResizableImage } from "../ResizableImage.jsx";
import DrawingCanvas from "./DrawingCanvas.jsx";
import { formatTime } from "./utils.js";

// --- CORE TABLE REGISTRATION (v21 Final) ---
// Modules are now registered in main.jsx via setupQuill()

const FontAttributor = Quill.import('attributors/style/font');
const SizeAttributor = Quill.import('attributors/style/size');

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

  // --- IMAGE & METADATA HANDLERS ---
  const handleImageInsert = (blob) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target.result;
      const imgObj = {
        id: `img_${Date.now()}`,
        type: "image",
        src,
        x: 40, y: 40, width: 320, height: "auto"
      };
      updateStore(s => ({
        ...s,
        notes: s.notes.map(n => n.id === activeNote.id ? { ...n, images: [...(n.images || []), imgObj] } : n)
      }));
    };
    reader.readAsDataURL(blob);
  };

  const editorModules = useMemo(() => ({
    toolbar: "#notes-toolbar",
    clipboard: { matchVisual: false },
    table: true,
    keyboard: {
      bindings: {
        'table-enter': {
          key: 'Enter',
          format: ['table-cell'],
          handler: function(range, context) {
            this.quill.insertText(range.index, '\n', 'user');
            this.quill.setSelection(range.index + 1, 'silent');
            return false;
          }
        }
      }
    },
    imageDropAndPaste: {
      handler: (dataUrl, type, imageData) => {
        imageData.toBlob().then(blob => handleImageInsert(blob));
      }
    },
    history: { delay: 500, maxStack: 500, userOnly: true }
  }), [activeNote?.id]);

  const editorFormats = [
    'header', 'font', 'size', 'bold', 'italic', 'underline', 'strike', 'blockquote',
    'list', 'bullet', 'indent', 'link', 'image', 'video', 'color', 'background', 'align', 'direction', 'code-block',
    'table', 'table-container', 'table-row', 'table-cell', 'cell-background', 'cell-width', 'cell-border-color', 'cell-border-width'
  ];

  const [drawingActive, setDrawingActive] = useState(false);
  const [showGridPicker, setShowGridPicker] = useState(false);
  const [hoverGrid, setHoverGrid] = useState({ r: 0, c: 0 });

  // Word-style Professional Palette
  const WORD_PALETTE = [
    { name: 'None', color: 'transparent' },
    { name: 'Dark', color: '#1e293b' },
    { name: 'Slate', color: '#334155' },
    { name: 'Office Blue', color: '#1e40af' },
    { name: 'Soft Blue', color: '#3b82f6' },
    { name: 'Office Green', color: '#065f46' },
    { name: 'Soft Green', color: '#10b981' },
    { name: 'Office Red', color: '#991b1b' },
    { name: 'Soft Red', color: '#ef4444' },
    { name: 'Amber', color: '#b45309' },
    { name: 'Purple', color: '#6d28d9' },
    { name: 'Pink', color: '#be185d' }
  ];


  // Table Context UI State (Quill 2.0 Native)
  const [tableContext, setTableContext] = useState({ visible: false, x: 0, y: 0, node: null, container: null, fullRect: null });
  const [resizing, setResizing] = useState(null); // {type: 'col' | 'table', node, startX, startY, ...}
  const [showTableMenu, setShowTableMenu] = useState(false);

  useEffect(() => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    
    // --- SELECTION CHANGE LISTENER (DISCOVER TOOLS) ---
    const checkSelection = (range) => {
      if (!range) {
        setTableContext(prev => ({ ...prev, visible: false }));
        return;
      }
      const [line] = quill.getLine(range.index);
      if (line && line.domNode) {
        const cell = line.domNode.closest('td, th');
        const container = line.domNode.closest('.ql-table-container');
        
        if (container && cell) {
          const scrollContainer = scrollRef.current;
          const containerRect = container.getBoundingClientRect();
          const scrollRect = scrollContainer.getBoundingClientRect();

          setTableContext({
            visible: true,
            x: containerRect.right - scrollRect.left + scrollContainer.scrollLeft - 35,
            y: containerRect.top - scrollRect.top + scrollContainer.scrollTop - 20,
            node: cell,
            container: container,
            fullRect: {
              left: containerRect.left - scrollRect.left + scrollContainer.scrollLeft,
              top: containerRect.top - scrollRect.top + scrollContainer.scrollTop,
              width: containerRect.width,
              height: containerRect.height,
              right: containerRect.right - scrollRect.left + scrollContainer.scrollLeft,
              bottom: containerRect.bottom - scrollRect.top + scrollContainer.scrollTop
            }
          });
        } else {
          setTableContext(prev => ({ ...prev, visible: false }));
        }
      }
    };

    const handlePaste = (e) => {
      const range = quill.getSelection();
      if (!range) return;

      const [line] = quill.getLine(range.index);
      if (!line || !line.domNode) return;

      const cell = line.domNode.closest('td, th');
      if (!cell) return;

      const clipboardData = e.clipboardData || window.clipboardData;
      const pastedText = clipboardData.getData('text');
      
      if (!pastedText || pastedText.trim().length < 2) return;

      // --- ADVANCED SMART PASTE LOGIC (v2.6 REDUX) ---
      // Use a universal regex for any space-like character (Unicode + Tabs)
      const universalSeparator = /[\s\t\n\u00A0\u1680​\u180e\u2000-\u200a\u202f\u205f\u3000\ufeff]+/;
      
      // 1. Initial split by structural delimiters (Tabs, Double Spaces, Newlines)
      let parts = pastedText.split(/\t|\r?\n| {2,}/).map(p => p.trim()).filter(p => p !== "");
      
      // 2. Aggressive split for Arabic headers and single spaces
      if (parts.length <= 1) {
        const words = pastedText.trim().split(universalSeparator).filter(w => w.length > 0);
        const row = cell.parentElement;
        const totalCols = row ? row.cells.length : 0;
        const currentIdx = cell.cellIndex;
        const remaining = totalCols - currentIdx;

        // If words count fits anywhere from 2 to the remaining columns
        if (words.length > 1 && words.length <= remaining && words.length <= 10) {
          parts = words;
        }
      }

      if (parts.length > 1) {
        e.preventDefault();
        e.stopPropagation();

        let i = 0;
        let currentNode = cell;
        while (i < parts.length && currentNode) {
          const blot = Quill.find(currentNode);
          if (blot) {
            const index = quill.getIndex(blot);
            // Deep clear of cell content
            quill.deleteText(index, currentNode.innerText.length + 2, 'user');
            // Force insert text as a new block to ensure proper rendering
            quill.insertText(index, parts[i], 'user');
          }
          currentNode = currentNode.nextElementSibling;
          i++;
        }
        // Force selection update to refresh UI
        quill.setSelection(quill.getIndex(Quill.find(cell)), 0);
        console.log("Stride: Auto-distributed " + parts.length + " items across table columns.");
      }
    };

    quill.root.addEventListener('paste', handlePaste, true);
    quill.on('selection-change', checkSelection);

    return () => {
      quill.off('selection-change', checkSelection);
      quill.root.removeEventListener('paste', handlePaste, true);
    };
  }, [active, showTableMenu]);

  // --- MOUSE TRACKING FOR TOOLS & RESIZING ---
  const handleEditorMouseMove = (e) => {
    if (resizing) {
      const deltaX = e.clientX - resizing.startX;
      const deltaY = e.clientY - (resizing.startY || 0);
      
      if (resizing.type === 'col') {
        const newWidth = Math.max(40, resizing.startWidth + deltaX);
        resizing.node.style.width = newWidth + 'px';
      } else if (resizing.type === 'total') {
        const newWidth = Math.max(100, resizing.startWidth + deltaX);
        const newHeight = Math.max(40, resizing.startHeight + deltaY);
        resizing.container.style.width = newWidth + 'px';
        resizing.container.style.height = newHeight + 'px';
      } else if (resizing.type === 'move') {
        // Absolute movement logic
        const currentTop = tableContext.fullRect.top;
        const currentLeft = tableContext.fullRect.left;
        resizing.container.style.position = 'relative';
        resizing.container.style.top = deltaY + 'px';
        resizing.container.style.left = deltaX + 'px';
      }
      return;
    }

    // --- HOVER-BASED TOOLS (Reliable) ---
    const target = e.target;
    // Enhanced detection for Quill 2.0
    const cell = target.closest('td, th');
    const container = target.closest('.ql-table-container, table');

    if (container) {
      const actualContainer = container.classList.contains('ql-table-container') ? container : container.closest('.ql-table-container');
      if (!actualContainer) return;

      const scrollContainer = scrollRef.current;
      const containerRect = actualContainer.getBoundingClientRect();
      const scrollRect = scrollContainer.getBoundingClientRect();

      setTableContext({
        visible: true,
        x: containerRect.right - scrollRect.left + scrollContainer.scrollLeft - 35,
        y: containerRect.top - scrollRect.top + scrollContainer.scrollTop - 20,
        node: cell || actualContainer.querySelector('td'),
        container: actualContainer,
        fullRect: {
          left: containerRect.left - scrollRect.left + scrollContainer.scrollLeft,
          top: containerRect.top - scrollRect.top + scrollContainer.scrollTop,
          width: containerRect.width,
          height: containerRect.height,
          right: containerRect.right - scrollRect.left + scrollContainer.scrollLeft,
          bottom: containerRect.bottom - scrollRect.top + scrollContainer.scrollTop
        }
      });
    } else {
      if (!showTableMenu && !resizing) {
        setTableContext(prev => ({ ...prev, visible: false }));
      }
    }
  };


  const handleEditorMouseUp = () => {
    if (resizing) {
      const quill = editorRef.current.getEditor();
      if (resizing.type === 'col') {
        const finalWidth = parseInt(resizing.node.style.width);
        const blot = Quill.find(resizing.node);
        if (blot) {
          quill.setSelection(quill.getIndex(blot), 1);
          quill.format('cell-width', finalWidth + 'px');
        }
      } else if (resizing.type === 'total') {
        // Persistent sizing could be added here
      }
      setResizing(null);
    }
  };


  const handleEditorMouseDown = (e) => {
    // Check if clicking near right border of a cell
    if (e.target.tagName === 'TD' || e.target.tagName === 'TH') {
      const rect = e.target.getBoundingClientRect();
      const isNearRight = (rect.right - e.clientX) < 10;
      if (isNearRight) {
        setResizing({
          type: 'col',
          node: e.target,
          startX: e.clientX,
          startWidth: rect.width
        });
        e.preventDefault();
      }
    }
  };

  const startTotalResize = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setResizing({
      type: 'total',
      container: tableContext.container,
      startX: e.clientX,
      startY: e.clientY,
      startWidth: tableContext.fullRect.width,
      startHeight: tableContext.fullRect.height
    });
  };

  const startTableMove = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setResizing({
      type: 'move',
      container: tableContext.container,
      startX: e.clientX,
      startY: e.clientY
    });
  };



  // Native Table operations for Quill 2.0
  const tableOp = (type) => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    const table = quill.getModule('table');
    if (!table) return;

    switch(type) {
      case 'insert-row-above': table.insertRowAbove(); break;
      case 'insert-row-below': table.insertRowBelow(); break;
      case 'insert-col-left': table.insertColumnLeft(); break;
      case 'insert-col-right': table.insertColumnRight(); break;
      case 'delete-row': table.deleteRow(); break;
      case 'delete-col': table.deleteColumn(); break;
      case 'delete-table': table.deleteTable(); break;
      case 'set-bg': 
        quill.format('cell-background', arguments[1]); 
        break;
      case 'set-border-color':
        quill.format('cell-border-color', arguments[1]);
        break;
      case 'set-border-width':
        quill.format('cell-border-width', arguments[1]);
        break;
      case 'resize-col':
        const currentWidth = parseInt(tableContext.node?.style.width || '100');
        const newWidth = arguments[1] === 'grow' ? currentWidth + 20 : Math.max(40, currentWidth - 20);
        quill.format('cell-width', newWidth + 'px');
        break;
      case 'distribute-headers':
        const currentText = tableContext.node?.innerText || '';
        // Split by spaces, tabs, or newlines
        const parts = currentText.split(/[\s\t\n]+/).filter(p => p.trim() !== "");
        if (parts.length > 1) {
          // Clear current cell
          quill.deleteText(quill.getIndex(Quill.find(tableContext.node)), currentText.length);
          // Insert parts into subsequent cells
          let i = 0;
          let node = tableContext.node;
          while (i < parts.length && node) {
            const nodeBlot = Quill.find(node);
            if (nodeBlot) {
              const idx = quill.getIndex(nodeBlot);
              quill.insertText(idx, parts[i], 'user');
            }
            // Move to next cell in row
            node = node.nextElementSibling;
            i++;
          }
        }
        break;
    }

    // Refresh UI
    setTimeout(() => {
      const range = quill.getSelection();
      if (range) quill.setSelection(range.index, range.length);
    }, 100);
  };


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


  // Smart Document Direction NO LONGER NEEDED due to CSS plaintext fix 

  if (!activeNote) {
    return (
      <GlassPanel style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", overflow: "hidden", height: "100%" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: 0.15 }}>
          <LucideIcon name="file-text" size={80} />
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
                fontSize: 12, cursor: "pointer", display: "flex", gap: 7, alignItems: "center",
                boxShadow: isRecording ? "0 2px 10px rgba(239,68,68,0.4)" : "0 2px 10px rgba(245,158,11,0.3)",
                animation: isRecording ? "pulse-recording 1.5s infinite" : "none", transition: "all 0.2s"
              }}
            >
              <LucideIcon name={isRecording ? "square" : "mic"} size={14} color="#fff" />
              {isRecording ? formatTime(recordingTime) : (isAr ? "تسجيل" : "Record")}
            </button>
            {showRecordingMenu && !isRecording && (
              <div style={{ position: "absolute", top: "110%", right: 0, background: bg.card, padding: 8, borderRadius: 12, border: `1px solid ${bg.border}`, boxShadow: "0 10px 40px rgba(0,0,0,0.5)", zIndex: 1000, width: 200 }}>
                <div style={{ fontSize: 11, color: bg.muted, padding: "4px 10px", fontWeight: 700, marginBottom: 4 }}>{isAr ? "اختر مصدر الصوت" : "Choose audio source"}</div>
                <button onClick={() => startRecording("mic")} style={{ width: "100%", background: "transparent", border: "none", color: bg.text, padding: "10px 12px", textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                  <LucideIcon name="mic" size={14} />
                  {isAr ? "الميكروفون" : "Microphone"}
                </button>
                <button onClick={() => startRecording("system")} style={{ width: "100%", background: "transparent", border: "none", color: bg.text, padding: "10px 12px", textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                  <LucideIcon name="speaker" size={14} />
                  {isAr ? "صوت النظام" : "System Audio"}
                </button>
                <button onClick={() => startRecording("both")} style={{ width: "100%", background: "transparent", border: "none", color: bg.text, padding: "10px 12px", textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                  <LucideIcon name="radio" size={14} />
                  {isAr ? "كلاهما" : "Both (Mic + System)"}
                </button>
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
            <LucideIcon name="file-text" size={14} color="#fff" /> PDF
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
            <LucideIcon name="file-text" size={14} color="#fff" /> Word
          </button>

          <div style={{ position: "relative" }}>
            <button 
              onClick={() => setShowGridPicker(!showGridPicker)} 
              style={{ 
                background: "linear-gradient(135deg, #3b82f6, #2563eb)",
                border: "none", borderRadius: 10, padding: "7px 14px", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 7,
                boxShadow: "0 2px 10px rgba(59,130,246,0.3)",
                transition: "all 0.2s"
              }}
              onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
              onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
            >
              <LucideIcon name="table" size={14} color="#fff" />
              {isAr ? "جدول احترافي" : "Professional Table"}
            </button>

            {showGridPicker && (
              <div style={{
                position: "absolute", top: "100%", left: 0, marginTop: 8, zIndex: 1100,
                background: "#1e293b", border: "1px solid #334155", borderRadius: 12, padding: 12,
                boxShadow: "0 20px 40px rgba(0,0,0,0.6)", width: 220
              }}>
                <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 8, textAlign: "center", fontWeight: 600 }}>
                  {hoverGrid.r > 0 ? `${hoverGrid.r} x ${hoverGrid.c}` : (isAr ? "اختر الأبعاد" : "Select Dimensions")}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: 3 }}>
                  {[...Array(8)].map((_, r) => (
                    [...Array(10)].map((_, c) => {
                      const row = r + 1;
                      const col = c + 1;
                      const active = row <= hoverGrid.r && col <= hoverGrid.c;
                      return (
                        <div 
                          key={`${row}-${col}`}
                          onMouseEnter={() => setHoverGrid({ r: row, c: col })}
                          onClick={() => {
                            try {
                              const quill = editorRef.current.getEditor();
                              const tableModule = quill.getModule('table');
                              if (tableModule) {
                                tableModule.insertTable(row, col);
                              } else {
                                // Fallback for 2.0
                                quill.insertText(quill.getSelection()?.index || 0, '\n');
                                quill.getModule('table').insertTable(row, col);
                              }
                              setShowGridPicker(false);
                              setHoverGrid({ r: 0, c: 0 });
                            } catch (err) {
                              console.error("Insert Table Error:", err);
                              setShowGridPicker(false);
                            }
                          }}
                          style={{
                            width: 16, height: 16, border: "1px solid #334155", borderRadius: 2,
                            background: active ? "#3b82f6" : "rgba(255,255,255,0.05)",
                            cursor: "pointer"
                          }}
                        />
                      );
                    })
                  ))}
                </div>
              </div>
            )}
          </div>





          <button 
            onClick={() => setDrawingActive(!drawingActive)} 
            style={{ 
              background: drawingActive ? "linear-gradient(135deg, #8b5cf6, #7c3aed)" : "linear-gradient(135deg, #6366f1, #4f46e5)",
              border: "none", borderRadius: 10, padding: "7px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 7,
              boxShadow: drawingActive ? "0 2px 10px rgba(139,92,246,0.5)" : "0 2px 10px rgba(99,102,241,0.3)",
              transition: "all 0.2s", outline: drawingActive ? '2px solid #a78bfa' : 'none'
            }}
            onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
            onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
          >
            <LucideIcon name="pencil" size={14} color="#fff" />
            {drawingActive ? (isAr ? "إيقاف الرسم" : "Stop Draw") : (isAr ? "رسم" : "Draw")}
          </button>

          {(activeNote.attachments || []).length > 0 && (
            <span style={{ 
              fontSize: 11, color: "#f59e0b", background: "rgba(245,158,11,0.12)", 
              borderRadius: 20, padding: "5px 12px", fontWeight: 700, marginLeft: "auto",
              display: "flex", alignItems: "center", gap: 6
            }}>
              <LucideIcon name="mic" size={12} color="#f59e0b" />
              {activeNote.attachments.length} {isAr ? "تسجيل" : activeNote.attachments.length === 1 ? "recording" : "recordings"}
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
          <button onClick={stopRecording} style={{ marginLeft: "auto", background: "#ef4444", border: "none", borderRadius: 8, padding: "6px 16px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
            <LucideIcon name="square" size={14} color="#fff" />
            {isAr ? "إيقاف" : "Stop"}
          </button>
        </div>
      )}

      {/* --- EDITOR AREA --- */}
      <div 
        className="notes-editor-wrap" 
        onMouseMove={handleEditorMouseMove}
        onMouseUp={handleEditorMouseUp}
        onMouseDown={handleEditorMouseDown}
        style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", padding: "0 16px 16px", height: "100%" }}
      >
        {/* Single scrollable container for both editor and images */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", position: "relative" }}>
          
          {/* FLOATING IMAGES LAYER */}
          {(activeNote.images || []).map(img => (
            <ResizableImage 
              key={img.id}
              img={img}
              onUpdate={(updates) => {
                patchNote(activeNote.id, {
                  images: activeNote.images.map(i => i.id === img.id ? { ...i, ...updates } : i)
                });
              }}
              onDelete={() => {
                patchNote(activeNote.id, {
                  images: activeNote.images.filter(i => i.id !== img.id)
                });
              }}
              accent={accent}
              bg={bg}
            />
          ))}

          {/* WHOLE TABLE RESIZE CORNER (Kept for utility but visually subtle) */}
          {tableContext.visible && (
            <div 
              className="royal-table-resizer"
              onMouseDown={startTotalResize}
              style={{
                left: tableContext.fullRect.right - 6,
                top: tableContext.fullRect.bottom - 6,
                visibility: resizing ? 'visible' : 'hidden'
              }}
            />
          )}

          {/* TABLE DRAG HANDLE (GLOBAL MOVER) */}
          {tableContext.container && (
            <div 
              title={isAr ? "اسحب لتحريك الجدول" : "Drag to move table"}
              onMouseDown={startTableMove}
              style={{
                position: "absolute", 
                left: tableContext.fullRect.left - 42,
                top: tableContext.fullRect.top,
                width: 32, height: 32, borderRadius: 8, background: "#334155",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fbbf24", cursor: "grab", zIndex: 1001,
                border: "1px solid #fbbf24",
                boxShadow: "0 0 10px rgba(251,191,36,0.3)",
                pointerEvents: "auto"
              }}
            >
              <LucideIcon name="grip-vertical" size={18} color="#fbbf24" />
            </div>
          )}

          {/* INJECTED TOOLBAR TO ENSURE VISIBILITY & FUNCTIONALITY */}
          <div id="notes-toolbar" style={{ 
            display: "flex", flexWrap: "wrap", gap: 4, padding: "8px", 
            background: "rgba(0,0,0,0.4)", borderRadius: 12, marginBottom: 12,
            border: "1px solid rgba(255,255,255,0.1)", backdropFilter: "blur(10px)"
          }}>
            <select className="ql-font" defaultValue="arial">
              <option value="arial">Arial</option>
              <option value="cairo">Cairo</option>
              <option value="tajawal">Tajawal</option>
              <option value="almarai">Almarai</option>
            </select>
            <select className="ql-size" defaultValue="16px">
              <option value="12px">12px</option>
              <option value="14px">14px</option>
              <option value="16px">16px</option>
              <option value="18px">18px</option>
              <option value="24px">24px</option>
            </select>
            <span className="ql-formats">
              <button className="ql-bold" />
              <button className="ql-italic" />
              <button className="ql-underline" />
              <button className="ql-strike" />
            </span>
            <span className="ql-formats">
              <select className="ql-color" />
              <select className="ql-background" />
            </span>
            <span className="ql-formats">
              <button className="ql-list" value="ordered" />
              <button className="ql-list" value="bullet" />
              <button className="ql-indent" value="-1" />
              <button className="ql-indent" value="+1" />
            </span>
            <span className="ql-formats">
              <button className="ql-direction" value="rtl" />
              <button className="ql-align" value="" />
              <button className="ql-align" value="center" />
              <button className="ql-align" value="right" />
            </span>
            <span className="ql-formats">
              <button className="ql-link" />
              <button className="ql-image" />
              <button className="ql-video" />
            </span>
            <span className="ql-formats">
              <button className="ql-clean" />
            </span>

            {/* PROFESSIONAL TABLE QUICK TOOLS (Top Toolbar Integration) */}
            {tableContext.visible && (
              <div 
                className="table-quick-tools"
                style={{ 
                  display: "flex", alignItems: "center", gap: 8, padding: "0 12px", 
                  background: "rgba(59,130,246,0.1)", borderRadius: 10, border: "1px solid rgba(59,130,246,0.2)",
                  animation: "slideInRight 0.3s ease-out"
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, color: "#3b82f6", marginRight: 4 }}>TABLE:</div>
                <button onClick={() => tableOp('insert-row-below')} title={isAr ? "إضافة صف" : "Add Row"} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "#e2e8f0", display: "flex", alignItems: "center", gap: 4, fontWeight: 700 }}><LucideIcon name="plus" size={14} />{isAr ? "صف" : "Row"}</button>
                <button onClick={() => tableOp('insert-col-right')} title={isAr ? "إضافة عمود" : "Add Col"} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "#e2e8f0", display: "flex", alignItems: "center", gap: 4, fontWeight: 700 }}><LucideIcon name="plus" size={14} />{isAr ? "عمود" : "Col"}</button>
                
                <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.1)" }} />
                
                {/* Background Palette */}
                <div style={{ display: "flex", gap: 3 }}>
                  {WORD_PALETTE.slice(0, 5).map(p => (
                    <button 
                      key={p.color} 
                      onClick={() => tableOp('set-bg', p.color)} 
                      style={{ width: 18, height: 18, borderRadius: 4, background: p.color === 'transparent' ? '#334155' : p.color, border: "none", cursor: "pointer" }} 
                    />
                  ))}
                </div>

                <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.1)" }} />

                {/* THE SMART HEADER FIXER */}
                <button 
                  onClick={() => tableOp('distribute-headers')}
                  title={isAr ? "توزيع النص على الأعمدة" : "Distribute Text to Columns"}
                  style={{ 
                    background: "rgba(251,191,36,0.2)", border: "1px solid #fbbf24", color: "#fbbf24", 
                    borderRadius: 6, padding: "4px 10px", fontSize: 11, fontWeight: 700, cursor: "pointer"
                  }}
                >
                  {isAr ? "توزيع العناوين" : "Split Headers"}
                </button>

                <button onClick={() => tableOp('delete-table')} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <LucideIcon name="trash-2" size={14} color="#ef4444" />
                </button>
              </div>
            )}
          </div>

          <ReactQuill 
            theme="snow" 
            ref={editorRef}
            key={activeNote.id}
            value={localContent || ""} 
            onChange={handleEditorChange}
            placeholder={isAr ? "ابدأ الكتابة هنا..." : "Start writing here..."}
            id="notes-quill-editor"
            formats={editorFormats}
            modules={editorModules}
            style={{ 
              minHeight: "600px",
              background: "transparent", 
              color: bg.text,
              fontSize: 16,
              pointerEvents: "auto",
              cursor: "text"
            }}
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
            <LucideIcon name="paperclip" size={14} /> {isAr ? "التسجيلات" : "RECORDINGS"}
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
                <div style={{ width: 34, height: 34, borderRadius: 8, background: "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <LucideIcon name="mic" size={18} color={accent} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{att.name}</div>
                  <div style={{ fontSize: 11, color: bg.muted, display: "flex", gap: 8 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 4 }}><LucideIcon name="clock" size={11} /> {att.duration || "—"}</span>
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
                    background: "transparent", border: "none", color: "#f87171", 
                    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 4
                  }}
                >
                  <LucideIcon name="trash-2" size={14} color="#f87171" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </GlassPanel>
  );
}
