import React, { useRef, useState, useEffect, useCallback } from "react";
import { freehandPath, strokeBounds as getBounds, dashArray, shapePoints, textBox, textLines } from "../../utils/drawingSvg.js";

// Advanced canvas over the note (Excalidraw-style): pen, highlighter, text,
// lines/arrows (single+double), rect/diamond/ellipse/triangle, fill, dash,
// opacity, hand-drawn roughness, duplicate/layers/flip, keyboard shortcuts.
// Strokes persist in the note via onSaveDrawing({ strokes }) and are rendered
// into PDF/Word exports by utils/drawingSvg.js. Old stroke data still loads.

const COLORS = ['#ef4444','#f97316','#eab308','#22c55e','#14b8a6','#06b6d4','#3b82f6','#6366f1','#8b5cf6','#ec4899','#f8fafc','#94a3b8','#1e293b'];
const FILLS = ['none','#ef4444','#f97316','#eab308','#22c55e','#06b6d4','#3b82f6','#8b5cf6','#ec4899','#f8fafc'];

const I = ({ d, w = 18 }) => <svg viewBox="0 0 24 24" width={w} height={w} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;
const S = ({ children }) => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{children}</svg>;

const TOOLS = [
  { id:'select', en:'Select / move (V)', ar:'تحديد / نقل', icon:<S><path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/><path d="M13 13l6 6"/></S> },
  { id:'pen', en:'Pen (P)', ar:'قلم', icon:<I d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/> },
  { id:'highlighter', en:'Highlighter (H)', ar:'قلم تمييز', icon:<I d="M9 11l-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/> },
  { id:'text', en:'Text (T)', ar:'نص', icon:<S><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></S> },
  { id:'line', en:'Line (L)', ar:'خط', icon:<S><line x1="5" y1="19" x2="19" y2="5"/></S> },
  { id:'arrow', en:'Arrow (A)', ar:'سهم', icon:<S><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></S> },
  { id:'doubleArrow', en:'Double arrow', ar:'سهم مزدوج', icon:<S><line x1="4" y1="12" x2="20" y2="12"/><polyline points="8 6 4 12 8 18"/><polyline points="16 6 20 12 16 18"/></S> },
  { id:'rect', en:'Rectangle (R)', ar:'مستطيل', icon:<S><rect x="3" y="5" width="18" height="14" rx="2"/></S> },
  { id:'diamond', en:'Diamond (D)', ar:'معيّن', icon:<S><polygon points="12 3 21 12 12 21 3 12"/></S> },
  { id:'circle', en:'Ellipse (O)', ar:'دائرة', icon:<S><circle cx="12" cy="12" r="9"/></S> },
  { id:'triangle', en:'Triangle', ar:'مثلث', icon:<S><polygon points="12 4 21 20 3 20"/></S> },
  { id:'eraser', en:'Eraser (E)', ar:'ممحاة', icon:<I d="M7 21l-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21M22 21H7"/> },
];
const SHAPE_TOOLS = ['line','arrow','doubleArrow','rect','diamond','circle','triangle'];
const uid = () => `s_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const Btn = ({ on, onClick, children, title, onPointerDown: customPD }) => (
  <button title={title} aria-label={title} onClick={onClick} onPointerDown={e => { e.stopPropagation(); if (customPD) customPD(e); }} style={{
    width:32, height:32, borderRadius:9, border:'none', cursor:'pointer', flexShrink:0,
    background: on ? 'linear-gradient(135deg,rgba(99,102,241,.45),rgba(139,92,246,.45))' : 'transparent',
    color: on ? '#c7d2fe' : '#94a3b8', display:'flex', alignItems:'center', justifyContent:'center',
    transition:'all .15s', outline: on ? '1.5px solid #818cf8' : 'none',
  }}
  onMouseEnter={e=>{if(!on)e.currentTarget.style.background='rgba(255,255,255,.08)'}}
  onMouseLeave={e=>{if(!on)e.currentTarget.style.background='transparent'}}>{children}</button>
);
const Sep = () => <div style={{width:1,height:24,background:'rgba(255,255,255,.12)',margin:'0 3px',flexShrink:0}}/>;
const Label = ({ children }) => <div style={{fontSize:10,fontWeight:800,letterSpacing:.8,textTransform:'uppercase',color:'#94a3b8',margin:'10px 0 6px'}}>{children}</div>;
const Dot = ({ c, on, onPick, none }) => (
  <button title={none ? 'No fill' : c} onPointerDown={e=>e.stopPropagation()} onClick={onPick} style={{
    width:24,height:24,borderRadius:'50%',cursor:'pointer',flexShrink:0,padding:0,
    background: none ? 'repeating-linear-gradient(45deg,#334155 0 4px,#1e293b 4px 8px)' : c,
    border: on ? '2px solid #fff' : '2px solid rgba(255,255,255,.18)', boxShadow: on ? '0 0 0 2px #818cf8' : 'none',
  }}/>
);

export default function DrawingCanvas({ isActive, drawingData, onSaveDrawing, pushHistory, bg, isAr, undo, redo }) {
  const containerRef = useRef(null);
  const [tool, setTool] = useState('pen');
  const [style, setStyle] = useState({ color:'#ef4444', fill:'none', fillOpacity:.35, width:3, dash:'solid', opacity:1, rough:false, fontSize:26 });
  const [strokes, setStrokes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [showStyle, setShowStyle] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [editing, setEditing] = useState(null); // {id?, x, y, value}
  const [erasePos, setErasePos] = useState(null);
  const interaction = useRef({ mode:'idle' });
  const clipboard = useRef(null);
  const toolbarRef = useRef(null);
  const dragState = useRef({ active:false, startX:0, startY:0, currentX:16, currentY:16 });
  const strokesRef = useRef(strokes); strokesRef.current = strokes;
  const t = (en, ar) => (isAr ? ar : en);
  const sel = strokes.find(s => s.id === selectedId) || null;

  const saveState = useCallback((next, history = true) => {
    if (history && pushHistory) pushHistory();
    setStrokes(next);
    onSaveDrawing({ strokes: next });
  }, [pushHistory, onSaveDrawing]);

  useEffect(() => { setStrokes(drawingData?.strokes || []); }, [drawingData]);

  const [dims, setDims] = useState({ w:800, h:2000 });
  useEffect(() => {
    if (!containerRef.current) return;
    const p = containerRef.current.parentElement;
    if (!p) return;
    const syn = () => setDims({ w:p.scrollWidth, h:p.scrollHeight });
    syn();
    const ob = new MutationObserver(syn); ob.observe(p, { childList:true, subtree:true });
    // Toolbar follows the scroll (keeping the user's drag offset) so the
    // tools stay reachable anywhere in a long note.
    const place = () => {
      if (!isActive || dragState.current.active) return;
      dragState.current.currentY = (p.scrollTop || 0) + (dragState.current.offsetY ?? 14);
      if (toolbarRef.current) toolbarRef.current.style.transform = `translate(${dragState.current.currentX}px, ${dragState.current.currentY}px)`;
    };
    place();
    p.addEventListener('scroll', place, { passive:true });
    return () => { ob.disconnect(); p.removeEventListener('scroll', place); };
  }, [isActive]);

  // Toolbar drag (window-level so fast drags don't lose the handle)
  useEffect(() => {
    const move = (e) => {
      if (!dragState.current.active || !toolbarRef.current) return;
      toolbarRef.current.style.transform = `translate(${dragState.current.currentX + e.clientX - dragState.current.startX}px, ${dragState.current.currentY + e.clientY - dragState.current.startY}px)`;
    };
    const up = (e) => {
      if (!dragState.current.active) return;
      dragState.current.active = false;
      dragState.current.currentX += e.clientX - dragState.current.startX;
      dragState.current.currentY += e.clientY - dragState.current.startY;
      const scroller = containerRef.current?.parentElement;
      dragState.current.offsetY = dragState.current.currentY - (scroller?.scrollTop || 0);
      document.body.style.userSelect = '';
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, []);

  const gp = (e) => { const r = containerRef.current.getBoundingClientRect(); return { x:e.clientX - r.left, y:e.clientY - r.top }; };

  const applyStyle = (patch, history = false) => {
    setStyle(prev => ({ ...prev, ...patch }));
    if (selectedId) saveState(strokesRef.current.map(s => s.id === selectedId ? { ...s, ...patch } : s), history);
  };
  const pickTool = (id) => { setTool(id); if (id !== 'select') setSelectedId(null); };

  const duplicate = useCallback((id = selectedId) => {
    const src = strokesRef.current.find(s => s.id === id);
    if (!src) return;
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = uid(); copy.dx = (copy.dx || 0) + 22; copy.dy = (copy.dy || 0) + 22;
    saveState([...strokesRef.current, copy]);
    setSelectedId(copy.id); setTool('select');
  }, [selectedId, saveState]);

  const moveLayer = (dir) => {
    const i = strokes.findIndex(s => s.id === selectedId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= strokes.length) return;
    const next = [...strokes]; [next[i], next[j]] = [next[j], next[i]];
    saveState(next);
  };
  const flip = (axis) => {
    if (!sel) return;
    const b = getBounds(sel); const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const f = (pt) => pt ? { x: axis === 'x' ? 2 * cx - pt.x : pt.x, y: axis === 'y' ? 2 * cy - pt.y : pt.y } : pt;
    saveState(strokes.map(s => s.id !== sel.id ? s : { ...s, start:f(s.start), end:f(s.end), points:s.points?.map(f) }));
  };
  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    saveState(strokesRef.current.filter(s => s.id !== selectedId));
    setSelectedId(null);
  }, [selectedId, saveState]);

  // Keyboard: tools, delete, duplicate, copy/paste, nudge. Never while typing.
  useEffect(() => {
    const onKey = (e) => {
      const el = e.target;
      if (el?.tagName === 'INPUT' || el?.tagName === 'TEXTAREA' || el?.isContentEditable) return;
      if (!isActive && !selectedId) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'd') { e.preventDefault(); duplicate(); return; }
      if ((e.ctrlKey || e.metaKey) && k === 'c' && sel) { clipboard.current = JSON.parse(JSON.stringify(sel)); return; }
      if ((e.ctrlKey || e.metaKey) && k === 'v' && clipboard.current) {
        e.preventDefault();
        const copy = JSON.parse(JSON.stringify(clipboard.current));
        copy.id = uid(); copy.dx = (copy.dx || 0) + 26; copy.dy = (copy.dy || 0) + 26;
        saveState([...strokesRef.current, copy]); setSelectedId(copy.id); return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) { e.preventDefault(); deleteSelected(); return; }
      if (e.key === 'Escape') { setSelectedId(null); setShowStyle(false); setTool('select'); return; }
      if (e.key.startsWith('Arrow') && sel) {
        e.preventDefault();
        const d = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0;
        const dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0;
        saveState(strokesRef.current.map(s => s.id === sel.id ? { ...s, dx:(s.dx||0)+dx, dy:(s.dy||0)+dy } : s), false);
        return;
      }
      if (!isActive) return;
      const map = { v:'select', p:'pen', h:'highlighter', t:'text', l:'line', a:'arrow', r:'rect', d:'diamond', o:'circle', e:'eraser' };
      if (map[k]) pickTool(map[k]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isActive, selectedId, sel, duplicate, deleteSelected, saveState]);

  const eraseAt = (p) => {
    const next = strokesRef.current.filter(s => {
      const b = getBounds(s);
      const x = b.x + (s.dx || 0), y = b.y + (s.dy || 0);
      if (p.x < x - 8 || p.x > x + b.w + 8 || p.y < y - 8 || p.y > y + b.h + 8) return true;
      if ((s.tool === 'pen' || s.tool === 'highlighter') && s.points)
        return !s.points.some(pt => Math.hypot(pt.x + (s.dx||0) - p.x, pt.y + (s.dy||0) - p.y) < 16);
      return false; // shape/text whose box is touched
    });
    if (next.length !== strokesRef.current.length) saveState(next, false);
  };

  const commitText = () => {
    if (!editing) return;
    const value = editing.value.replace(/\s+$/, '');
    if (editing.id) {
      saveState(value ? strokes.map(s => s.id === editing.id ? { ...s, text:value } : s)
                      : strokes.filter(s => s.id !== editing.id));
      if (!value) setSelectedId(null);
    } else if (value.trim()) {
      const s = { id:uid(), tool:'text', text:value, start:{ x:editing.x, y:editing.y }, end:{ x:editing.x, y:editing.y },
        color:style.color, width:style.width, fontSize:style.fontSize, opacity:style.opacity, dx:0, dy:0 };
      saveState([...strokes, s]); setSelectedId(s.id); setTool('select');
    }
    setEditing(null);
  };

  const onPointerDown = (e) => {
    if (!isActive || e.target.closest('.drawing-toolbar') || e.target.closest('.shape-mini-toolbar')) return;
    if (e.target.closest('.resize-handle')) return;
    e.preventDefault(); // keep focus: a following mousedown would blur/commit the text editor empty
    const p = gp(e);
    if (tool === 'text') { if (editing) commitText(); setEditing({ x:p.x, y:p.y, value:'' }); return; }
    if (tool === 'select') { if (!e.target.closest('g[data-stroke-id]')) setSelectedId(null); return; }
    containerRef.current.setPointerCapture(e.pointerId);
    if (tool === 'eraser') {
      if (pushHistory) pushHistory();
      interaction.current = { mode:'erase' }; setErasePos(p); eraseAt(p); return;
    }
    setSelectedId(null);
    interaction.current = { mode:'draw', pts:[p] };
    setDraft({ id:uid(), tool, ...style, points:(tool==='pen'||tool==='highlighter') ? [p] : null, start:p, end:p, dx:0, dy:0 });
  };

  const onPointerMove = (e) => {
    const m = interaction.current;
    if (m.mode === 'idle') return;
    if (!isActive && m.mode !== 'drag-shape' && m.mode !== 'drag-handle') return;
    const p = gp(e);
    if (m.mode === 'erase') { setErasePos(p); eraseAt(p); return; }
    if (m.mode === 'draw' && draft) {
      if (draft.tool === 'pen' || draft.tool === 'highlighter') {
        m.pts.push(p); setDraft({ ...draft, points:[...m.pts] });
      } else {
        let end = p;
        if (e.shiftKey) {
          if (draft.tool === 'line' || draft.tool === 'arrow' || draft.tool === 'doubleArrow') {
            const dx = p.x - draft.start.x, dy = p.y - draft.start.y;
            const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12);
            const len = Math.hypot(dx, dy);
            end = { x:draft.start.x + len * Math.cos(ang), y:draft.start.y + len * Math.sin(ang) };
          } else {
            const side = Math.max(Math.abs(p.x - draft.start.x), Math.abs(p.y - draft.start.y));
            end = { x:draft.start.x + Math.sign(p.x - draft.start.x || 1) * side, y:draft.start.y + Math.sign(p.y - draft.start.y || 1) * side };
          }
        }
        setDraft({ ...draft, end });
      }
      return;
    }
    if (m.mode === 'drag-shape') {
      setStrokes(pr => pr.map(s => s.id === m.shapeId ? { ...s, dx:m.initDx + p.x - m.startP.x, dy:m.initDy + p.y - m.startP.y } : s));
      return;
    }
    if (m.mode === 'drag-handle') {
      const shape = strokesRef.current.find(s => s.id === m.shapeId);
      if (!shape) return;
      const lx = p.x - (shape.dx || 0), ly = p.y - (shape.dy || 0);
      setStrokes(pr => pr.map(s => {
        if (s.id !== m.shapeId) return s;
        if (s.tool === 'text') {
          const ratio = Math.max(.35, (ly - s.start.y) / Math.max(20, m.initBox.h));
          return { ...s, fontSize: Math.round(Math.min(96, Math.max(12, m.initFont * ratio))) };
        }
        if (s.tool === 'line' || s.tool === 'arrow' || s.tool === 'doubleArrow')
          return m.handleIdx === 0 ? { ...s, start:{ x:lx, y:ly } } : { ...s, end:{ x:lx, y:ly } };
        if (m.handleIdx === 0) return { ...s, start:{ x:lx, y:ly } };
        if (m.handleIdx === 1) return { ...s, start:{ ...s.start, y:ly }, end:{ ...s.end, x:lx } };
        if (m.handleIdx === 2) return { ...s, end:{ x:lx, y:ly } };
        return { ...s, start:{ ...s.start, x:lx }, end:{ ...s.end, y:ly } };
      }));
    }
  };

  const onPointerUp = () => {
    const m = interaction.current;
    if (m.mode === 'draw' && draft) {
      const tiny = (draft.tool === 'pen' || draft.tool === 'highlighter')
        ? draft.points.length < 2
        : Math.hypot(draft.start.x - draft.end.x, draft.start.y - draft.end.y) < 3;
      if (!tiny) {
        saveState([...strokesRef.current, draft]);
        if (SHAPE_TOOLS.includes(draft.tool)) { setTool('select'); setSelectedId(draft.id); }
      }
      setDraft(null);
    } else if (m.mode === 'drag-shape' || m.mode === 'drag-handle') {
      onSaveDrawing({ strokes: strokesRef.current });
    } else if (m.mode === 'erase') {
      onSaveDrawing({ strokes: strokesRef.current }); setErasePos(null);
    }
    interaction.current = { mode:'idle' };
  };

  const startShapeDrag = (e, shape) => {
    if (isActive && tool !== 'select') return;
    e.stopPropagation(); e.preventDefault();
    if (pushHistory) pushHistory();
    setSelectedId(shape.id);
    setStyle(prev => ({ ...prev, color:shape.color || prev.color, fill:shape.fill || 'none', width:shape.width || prev.width,
      dash:shape.dash || 'solid', opacity:shape.opacity ?? 1, rough:!!shape.rough, fontSize:shape.fontSize || prev.fontSize }));
    containerRef.current.setPointerCapture(e.pointerId);
    interaction.current = { mode:'drag-shape', shapeId:shape.id, startP:gp(e), initDx:shape.dx || 0, initDy:shape.dy || 0 };
  };
  const startHandleDrag = (e, shape, idx) => {
    e.stopPropagation(); e.preventDefault();
    if (pushHistory) pushHistory();
    containerRef.current.setPointerCapture(e.pointerId);
    interaction.current = { mode:'drag-handle', shapeId:shape.id, handleIdx:idx, initBox:getBounds(shape), initFont:shape.fontSize || 26 };
  };

  const renderShape = (s) => {
    const w = s.tool === 'highlighter' ? (s.width || 3) * 4 : s.width || 3;
    const op = (s.tool === 'highlighter' ? .35 : 1) * (s.opacity ?? 1);
    const common = { stroke:s.color, strokeWidth:w, opacity:op, strokeLinecap:'round', strokeLinejoin:'round', strokeDasharray:dashArray(s) };
    const fill = s.fill && s.fill !== 'none' ? s.fill : 'none';
    const fillOp = s.fill && s.fill !== 'none' ? (s.fillOpacity ?? .35) : undefined;
    const head = (from, to) => {
      const ang = Math.atan2(to.y - from.y, to.x - from.x), hs = 13 + w * 2;
      return `M ${to.x} ${to.y} L ${to.x - hs * Math.cos(ang - .45)} ${to.y - hs * Math.sin(ang - .45)} M ${to.x} ${to.y} L ${to.x - hs * Math.cos(ang + .45)} ${to.y - hs * Math.sin(ang + .45)}`;
    };
    if (s.tool === 'pen' || s.tool === 'highlighter') return <path d={freehandPath(s.points)} fill="none" {...common}/>;
    if (s.tool === 'line') return <line x1={s.start.x} y1={s.start.y} x2={s.end.x} y2={s.end.y} {...common}/>;
    if (s.tool === 'arrow' || s.tool === 'doubleArrow') return (
      <g fill="none" {...common}>
        <line x1={s.start.x} y1={s.start.y} x2={s.end.x} y2={s.end.y}/>
        <path d={head(s.start, s.end)}/>
        {s.tool === 'doubleArrow' && <path d={head(s.end, s.start)}/>}
      </g>);
    if (s.tool === 'rect') {
      const x = Math.min(s.start.x, s.end.x), y = Math.min(s.start.y, s.end.y);
      return <rect x={x} y={y} width={Math.abs(s.start.x - s.end.x)} height={Math.abs(s.start.y - s.end.y)} rx={Math.min(14, w * 2)} fill={fill} fillOpacity={fillOp} {...common}/>;
    }
    if (s.tool === 'circle') return <ellipse cx={(s.start.x + s.end.x) / 2} cy={(s.start.y + s.end.y) / 2}
      rx={Math.max(1, Math.abs(s.start.x - s.end.x) / 2)} ry={Math.max(1, Math.abs(s.start.y - s.end.y) / 2)} fill={fill} fillOpacity={fillOp} {...common}/>;
    if (s.tool === 'diamond' || s.tool === 'triangle') return <polygon points={shapePoints(s)} fill={fill} fillOpacity={fillOp} {...common}/>;
    if (s.tool === 'text') {
      if (editing?.id === s.id) return null;
      const fs = s.fontSize || 26, rtl = /[\u0600-\u06FF]/.test(s.text || '');
      const lines = textLines(s).map((l, i) => (
        <text key={i} x={s.start.x} y={s.start.y + fs * 1.05 + i * fs * 1.3} fontSize={fs} fontWeight="600"
          fontFamily="Cairo, Tahoma, Arial, sans-serif" fill={s.color} opacity={op}
          {...(rtl ? { direction:'rtl', textAnchor:'end' } : {})}>{l}</text>));
      return rtl ? <g transform={`translate(${textBox(s).w} 0)`}>{lines}</g> : <g>{lines}</g>;
    }
    return null;
  };

  const renderGroup = (s, isDraft = false) => {
    const selected = selectedId === s.id && !isDraft;
    const b = selected ? getBounds(s) : null;
    const isLine = ['line','arrow','doubleArrow'].includes(s.tool);
    return (
      <g key={s.id} data-stroke-id={s.id} transform={`translate(${s.dx || 0} ${s.dy || 0})`}
        style={{ cursor:(isActive && tool !== 'select') ? 'crosshair' : 'move', pointerEvents:'auto' }}
        filter={s.rough ? 'url(#stride-rough)' : undefined}
        onPointerDown={e => !isDraft && startShapeDrag(e, s)}
        onDoubleClick={e => { if (s.tool === 'text') { e.stopPropagation(); setEditing({ id:s.id, x:s.start.x + (s.dx||0), y:s.start.y + (s.dy||0), value:s.text || '' }); } }}>
        {!isDraft && (!isActive || tool === 'select') && s.tool !== 'text' &&
          <g stroke="transparent" strokeWidth="26" fill="none" pointerEvents="stroke">{renderShape({ ...s, rough:false })}</g>}
        {!isDraft && s.tool === 'text' && (() => { const tb = textBox(s);
          return <rect x={s.start.x} y={s.start.y} width={tb.w} height={tb.h} fill="transparent" pointerEvents="all"/>; })()}
        {renderShape(s)}
        {selected && b && (
          <g>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="rgba(99,102,241,.06)" stroke="#818cf8" strokeWidth="1.2" strokeDasharray="5 4" rx="4"/>
            {(isLine
              ? [{ x:s.start.x, y:s.start.y, c:'grab' }, { x:s.end.x, y:s.end.y, c:'grab' }]
              : [{ x:b.x, y:b.y, c:'nwse-resize' }, { x:b.x + b.w, y:b.y, c:'nesw-resize' },
                 { x:b.x + b.w, y:b.y + b.h, c:'nwse-resize' }, { x:b.x, y:b.y + b.h, c:'nesw-resize' }]
            ).map((pt, i) => (
              <circle key={i} cx={pt.x} cy={pt.y} r="6" fill="#fff" stroke="#6366f1" strokeWidth="2"
                style={{ cursor:pt.c }} className="resize-handle" onPointerDown={e => startHandleDrag(e, s, i)}/>
            ))}
          </g>
        )}
      </g>
    );
  };

  const selBox = sel ? getBounds(sel) : null;
  const glass = { background:'rgba(10,15,30,.96)', backdropFilter:'blur(16px)', border:'1px solid rgba(255,255,255,.12)', boxShadow:'0 14px 44px rgba(0,0,0,.55)' };

  const stylePanel = (
    <div className="drawing-style-panel" onPointerDown={e => e.stopPropagation()} style={{
      position:'absolute', top:'calc(100% + 8px)', left:0, width:308, maxHeight:'72vh', overflowY:'auto', borderRadius:14, padding:'4px 14px 14px', ...glass, zIndex:1002, color:'#e2e8f0',
    }}>
      <Label>{t('Stroke color', 'لون الخط')}</Label>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',alignItems:'center'}}>
        {COLORS.map(c => <Dot key={c} c={c} on={style.color === c} onPick={() => applyStyle({ color:c }, true)}/>)}
        <input type="color" value={style.color} title={t('Custom color','لون مخصص')} onChange={e => applyStyle({ color:e.target.value })}
          style={{width:34,height:24,border:'none',borderRadius:6,cursor:'pointer',background:'transparent',padding:0}}/>
      </div>
      <Label>{t('Fill', 'التعبئة')}</Label>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',alignItems:'center'}}>
        {FILLS.map(c => <Dot key={c} c={c} none={c === 'none'} on={style.fill === c} onPick={() => applyStyle({ fill:c }, true)}/>)}
        <input type="color" value={style.fill === 'none' ? '#6366f1' : style.fill} title={t('Custom fill','تعبئة مخصصة')}
          onChange={e => applyStyle({ fill:e.target.value })} style={{width:34,height:24,border:'none',borderRadius:6,cursor:'pointer',background:'transparent',padding:0}}/>
      </div>
      <Label>{t('Width', 'السمك')} · {style.width}px</Label>
      <input type="range" min="1" max="24" value={style.width} style={{width:'100%',accentColor:'#818cf8'}}
        onPointerDown={() => pushHistory && pushHistory()} onChange={e => applyStyle({ width:Number(e.target.value) })}/>
      <Label>{t('Stroke style', 'نمط الخط')}</Label>
      <div style={{display:'flex',gap:6}}>
        {[['solid','—', 'متصل'],['dashed','- - -','متقطع'],['dotted','· · ·','منقّط']].map(([id, glyph, ar]) => (
          <button key={id} onClick={() => applyStyle({ dash:id }, true)} style={{
            flex:1,padding:'6px 0',borderRadius:8,cursor:'pointer',fontSize:13,fontWeight:700,
            background:style.dash === id ? 'rgba(99,102,241,.4)' : 'rgba(255,255,255,.06)',
            color:style.dash === id ? '#c7d2fe' : '#94a3b8',border:style.dash === id ? '1.5px solid #818cf8' : '1px solid rgba(255,255,255,.1)',
          }}>{isAr ? ar : glyph}</button>
        ))}
      </div>
      <Label>{t('Opacity', 'الشفافية')} · {Math.round(style.opacity * 100)}%</Label>
      <input type="range" min="15" max="100" value={Math.round(style.opacity * 100)} style={{width:'100%',accentColor:'#818cf8'}}
        onPointerDown={() => pushHistory && pushHistory()} onChange={e => applyStyle({ opacity:Number(e.target.value) / 100 })}/>
      <Label>{t('Text size', 'حجم النص')} · {style.fontSize}px</Label>
      <input type="range" min="14" max="72" value={style.fontSize} style={{width:'100%',accentColor:'#818cf8'}}
        onPointerDown={() => pushHistory && pushHistory()} onChange={e => applyStyle({ fontSize:Number(e.target.value) })}/>
      <div style={{display:'flex',gap:6,marginTop:12}}>
        {[['rough', t('Hand-drawn','رسم يدوي')],['grid', t('Dot grid','شبكة نقاط')]].map(([id, label]) => {
          const on = id === 'rough' ? style.rough : showGrid;
          return <button key={id} onClick={() => id === 'rough' ? applyStyle({ rough:!style.rough }, true) : setShowGrid(!showGrid)} style={{
            flex:1,padding:'7px 0',borderRadius:8,cursor:'pointer',fontSize:12,fontWeight:700,
            background:on ? 'rgba(99,102,241,.4)' : 'rgba(255,255,255,.06)', color:on ? '#c7d2fe' : '#94a3b8',
            border:on ? '1.5px solid #818cf8' : '1px solid rgba(255,255,255,.1)' }}>{label}</button>;
        })}
      </div>
      {sel && <>
        <Label>{t('Element', 'العنصر')}</Label>
        <div style={{display:'flex',gap:6}}>
          {[[t('Duplicate','تكرار'), () => duplicate()], [t('Forward','للأمام'), () => moveLayer(1)],
            [t('Back','للخلف'), () => moveLayer(-1)], [t('Flip ↔','قلب أفقي'), () => flip('x')],
            [t('Flip ↕','قلب رأسي'), () => flip('y')]].map(([label, fn]) => (
            <button key={label} onClick={fn} style={{flex:1,padding:'6px 2px',borderRadius:8,cursor:'pointer',fontSize:11,fontWeight:700,
              background:'rgba(255,255,255,.06)',color:'#cbd5e1',border:'1px solid rgba(255,255,255,.1)'}}>{label}</button>
          ))}
        </div>
      </>}
    </div>
  );

  return (
    <>
      {isActive && (
        <div ref={toolbarRef} className="drawing-toolbar" style={{
          position:'absolute', top:0, left:0, zIndex:1000,
          transform:`translate(${dragState.current.currentX}px, ${dragState.current.currentY}px)`,
          display:'flex', alignItems:'center', gap:2, padding:'6px 8px 6px 2px', borderRadius:14, flexWrap:'wrap', maxWidth:620, direction:'ltr', ...glass,
        }}>
          <div title={t('Drag toolbar','اسحب شريط الأدوات')} style={{padding:'0 5px',cursor:'grab',display:'flex',alignItems:'center',opacity:.5,height:32}}
            onPointerDown={e => { e.stopPropagation(); dragState.current = { ...dragState.current, active:true, startX:e.clientX, startY:e.clientY }; document.body.style.userSelect = 'none'; }}>
            <svg width="12" height="24" viewBox="0 0 12 24" fill="#94a3b8">
              <circle cx="4" cy="6" r="1.5"/><circle cx="4" cy="12" r="1.5"/><circle cx="4" cy="18" r="1.5"/>
              <circle cx="8" cy="6" r="1.5"/><circle cx="8" cy="12" r="1.5"/><circle cx="8" cy="18" r="1.5"/>
            </svg>
          </div>
          {TOOLS.map(toolDef => (
            <Btn key={toolDef.id} on={tool === toolDef.id} title={isAr ? toolDef.ar : toolDef.en}
              onClick={e => { e.stopPropagation(); pickTool(toolDef.id); }}>{toolDef.icon}</Btn>
          ))}
          <Sep/>
          <div style={{position:'relative'}}>
            <Btn on={showStyle} title={t('Style: color, fill, width, dash','التنسيق: اللون والتعبئة والسمك')}
              onClick={e => { e.stopPropagation(); setShowStyle(!showStyle); }}>
              <span style={{position:'relative',display:'flex'}}><I d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>
                <span style={{position:'absolute',insetInlineEnd:-3,bottom:-3,width:10,height:10,borderRadius:'50%',background:style.color,border:'1.5px solid #0f172a'}}/></span>
            </Btn>
            {showStyle && stylePanel}
          </div>
          <Sep/>
          <Btn onClick={undo} title={t('Undo (Ctrl+Z)','تراجع')}><I d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></Btn>
          <Btn onClick={redo} title={t('Redo','إعادة')}><I d="m15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></Btn>
          {sel
            ? <Btn onClick={deleteSelected} title={t('Delete selected (Del)','حذف المحدد')}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#f87171" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></Btn>
            : <Btn onClick={() => { if (strokes.length) { saveState([]); setSelectedId(null); } }} title={t('Clear all drawing','مسح كل الرسم')}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#f87171" strokeWidth="2" strokeLinecap="round"><path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><line x1="18" y1="9" x2="12" y2="15"/><line x1="12" y1="9" x2="18" y2="15"/></svg></Btn>}
        </div>
      )}

      {sel && selBox && !editing && (
        <div className="shape-mini-toolbar" onPointerDown={e => e.stopPropagation()} style={{
          position:'absolute', top:Math.max(4, selBox.y + (sel.dy || 0) - 48), left:Math.max(4, selBox.x + (sel.dx || 0)),
          zIndex:1005, display:'flex', alignItems:'center', gap:2, padding:'4px 6px', borderRadius:11, ...glass,
        }}>
          <Btn onClick={() => duplicate()} title={t('Duplicate (Ctrl+D)','تكرار')}><I d="M8 8h12v12H8zM4 4h12v12"/></Btn>
          <Btn onClick={() => moveLayer(1)} title={t('Bring forward','للأمام')}><I d="m5 15 7-7 7 7"/></Btn>
          <Btn onClick={() => moveLayer(-1)} title={t('Send back','للخلف')}><I d="m5 9 7 7 7-7"/></Btn>
          {sel.tool === 'text' && <Btn onClick={() => setEditing({ id:sel.id, x:sel.start.x + (sel.dx||0), y:sel.start.y + (sel.dy||0), value:sel.text || '' })}
            title={t('Edit text','تحرير النص')}><I d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></Btn>}
          <Btn onClick={deleteSelected} title={t('Delete','حذف')}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#f87171" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></Btn>
        </div>
      )}

      {editing && (
        <textarea autoFocus dir="auto" value={editing.value} placeholder={t('Type… (Ctrl+Enter to save)','اكتب…')}
          onChange={e => setEditing({ ...editing, value:e.target.value })}
          onBlur={commitText}
          onKeyDown={e => { if (e.key === 'Escape') setEditing(null); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) commitText(); e.stopPropagation(); }}
          onPointerDown={e => e.stopPropagation()}
          style={{ position:'absolute', top:editing.y, left:editing.x, zIndex:1010, minWidth:220, minHeight:44,
            fontSize:style.fontSize, fontWeight:600, fontFamily:'Cairo, Tahoma, Arial, sans-serif', color:style.color,
            background:'rgba(10,15,30,.92)', border:'1.5px dashed #818cf8', borderRadius:10, padding:'6px 10px', outline:'none', resize:'both' }}/>
      )}

      <svg ref={containerRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
        style={{ position:'absolute', top:0, left:0, width:dims.w, height:dims.h, pointerEvents:'none',
          cursor:isActive ? (tool === 'eraser' ? 'cell' : tool === 'select' ? 'default' : tool === 'text' ? 'text' : 'crosshair') : 'default',
          zIndex:5, touchAction:'none', overflow:'visible' }}>
        <defs>
          <filter id="stride-rough"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" result="n"/>
            <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2"/></filter>
          <pattern id="stride-dotgrid" width="26" height="26" patternUnits="userSpaceOnUse">
            <circle cx="1.6" cy="1.6" r="1.6" fill="rgba(129,140,248,.35)"/></pattern>
        </defs>
        {isActive && showGrid && <rect width="100%" height="100%" fill="url(#stride-dotgrid)" pointerEvents="none"/>}
        {isActive && <rect width="100%" height="100%" fill="transparent" pointerEvents="auto"
          style={{ cursor:tool === 'eraser' ? 'cell' : tool === 'select' ? 'default' : tool === 'text' ? 'text' : 'crosshair' }}/>}
        {strokes.map(s => renderGroup(s))}
        {draft && renderGroup(draft, true)}
        {erasePos && <circle cx={erasePos.x} cy={erasePos.y} r="16" fill="rgba(248,113,113,.15)" stroke="#f87171" strokeDasharray="4 3" pointerEvents="none"/>}
      </svg>
    </>
  );
}
