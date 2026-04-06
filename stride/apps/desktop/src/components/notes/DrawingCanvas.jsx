import React, { useRef, useState, useEffect, useCallback, useMemo } from "react";

const COLORS = ['#ef4444','#f97316','#eab308','#22c55e','#06b6d4','#3b82f6','#8b5cf6','#ec4899','#ffffff','#64748b'];

const I = ({ d, w = 18 }) => <svg viewBox="0 0 24 24" width={w} height={w} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;

const TOOLS = [
  { id:'select', tip:'Select & Move', icon:<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/><path d="M13 13l6 6"/></svg> },
  { id:'pen', tip:'Pen', icon:<I d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/> },
  { id:'highlighter', tip:'Highlight', icon:<I d="M9 11l-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/> },
  { id:'eraser', tip:'Eraser', icon:<I d="M7 21l-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21M22 21H7"/> },
  { id:'line', tip:'Line', icon:<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="19" x2="19" y2="5"/></svg> },
  { id:'arrow', tip:'Arrow', icon:<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg> },
  { id:'rect', tip:'Rectangle', icon:<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg> },
  { id:'circle', tip:'Circle', icon:<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/></svg> },
];

const Btn = ({ on, onClick, children, title, onPointerDown: customPD }) => (
  <button title={title} onClick={onClick} onPointerDown={e => { e.stopPropagation(); if(customPD) customPD(e); }} style={{
    width:32, height:32, borderRadius:8, border:'none', cursor:'pointer',
    background: on ? 'rgba(99,102,241,0.3)' : 'transparent',
    color: on ? '#818cf8' : '#94a3b8',
    display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.15s',
    outline: on ? '1.5px solid #818cf8' : 'none', flexShrink: 0
  }}
  onMouseEnter={e=>{if(!on)e.currentTarget.style.background='rgba(255,255,255,0.08)'}}
  onMouseLeave={e=>{if(!on)e.currentTarget.style.background='transparent'}}
  >{children}</button>
);

const Sep = () => <div style={{width:1,height:24,background:'rgba(255,255,255,0.1)',margin:'0 4px', flexShrink: 0}}/>;

// Generate SVG path for freehand
const getSvgPath = (pts) => {
  if (!pts || !pts.length) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` Q ${pts[i-1].x} ${pts[i-1].y} ${(pts[i-1].x+pts[i].x)/2} ${(pts[i-1].y+pts[i].y)/2}`;
  }
  return d;
};

// Compute bounding box for a stroke
const getBounds = (s) => {
  let minX=Infinity, minY=Infinity, maxX=-Infinity, maxY=-Infinity;
  const process = (x,y) => { minX=Math.min(minX,x); maxX=Math.max(maxX,x); minY=Math.min(minY,y); maxY=Math.max(maxY,y); };
  if ((s.tool==='pen'||s.tool==='highlighter') && s.points) { s.points.forEach(p=>process(p.x,p.y)); }
  else if (s.start && s.end) {
    if (s.tool==='circle') {
      const rx=Math.abs(s.start.x-s.end.x)/2, ry=Math.abs(s.start.y-s.end.y)/2;
      const cx=(s.start.x+s.end.x)/2, cy=(s.start.y+s.end.y)/2;
      process(cx-rx, cy-ry); process(cx+rx, cy+ry);
    } else {
      process(s.start.x,s.start.y); process(s.end.x,s.end.y);
    }
  }
  const pad = s.width || 4;
  return { x:minX-pad, y:minY-pad, w:maxX-minX+pad*2, h:maxY-minY+pad*2 };
};

export default function DrawingCanvas({ isActive, drawingData, onSaveDrawing, pushHistory, bg, isAr, undo, redo }) {
  const containerRef = useRef(null);
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#ff4444');
  const [lw, setLw] = useState(3);
  const [strokes, setStrokes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [draftStroke, setDraftStroke] = useState(null);
  const [showColors, setShowColors] = useState(false);
  const [showWidth, setShowWidth] = useState(false);
  const interaction = useRef({ mode: 'idle', t: null });
  
  const toolbarRef = useRef(null);
  const dragState = useRef({ active: false, startX: 0, startY: 0, currentX: 16, currentY: 16 });
  
  // Width drag state (for interactive thickness control)
  const widthDragState = useRef({ active: false, startX: 0, initWidth: 3, shapeId: null });
  const shapeMoveState = useRef({ active: false, startX: 0, startY: 0, shapeId: null, initDx: 0, initDy: 0 });

  // Cleanup drag listeners + width drag listeners
  useEffect(() => {
    const handleMove = (e) => {
      // Toolbar drag
      if (dragState.current.active && toolbarRef.current) {
        const dx = e.clientX - dragState.current.startX;
        const dy = e.clientY - dragState.current.startY;
        const newX = dragState.current.currentX + dx;
        const newY = dragState.current.currentY + dy;
        toolbarRef.current.style.transform = `translate(${newX}px, ${newY}px)`;
      }
      // Width drag
      if (widthDragState.current.active) {
        const dx = e.clientX - widthDragState.current.startX;
        const newW = Math.max(1, Math.min(30, Math.round(widthDragState.current.initWidth + dx / 8)));
        setLw(newW);
        setStrokes(pr => pr.map(s => s.id === widthDragState.current.shapeId ? { ...s, width: newW } : s));
      }
      // Shape move from mini-toolbar
      if (shapeMoveState.current.active && containerRef.current) {
        const r = containerRef.current.getBoundingClientRect();
        const px = e.clientX - r.left;
        const py = e.clientY - r.top;
        const dx = px - shapeMoveState.current.startX;
        const dy = py - shapeMoveState.current.startY;
        setStrokes(pr => pr.map(s => s.id === shapeMoveState.current.shapeId ? { ...s, dx: shapeMoveState.current.initDx + dx, dy: shapeMoveState.current.initDy + dy } : s));
      }
    };
    const handleUp = (e) => {
      if (dragState.current.active && toolbarRef.current) {
        dragState.current.active = false;
        const dx = e.clientX - dragState.current.startX;
        const dy = e.clientY - dragState.current.startY;
        dragState.current.currentX += dx;
        dragState.current.currentY += dy;
        document.body.style.userSelect = '';
      }
      if (widthDragState.current.active) {
        widthDragState.current.active = false;
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
        onSaveDrawing({ strokes });
      }
      if (shapeMoveState.current.active) {
        shapeMoveState.current.active = false;
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
        onSaveDrawing({ strokes });
      }
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [strokes]);

  // Sync with prop
  useEffect(() => { 
    setStrokes(drawingData?.strokes || []); 
  }, [drawingData]);

  // Dimensions and Auto-positioning on activation
  const [dims, setDims] = useState({ w: 800, h: 2000 });
  useEffect(() => {
    if (!containerRef.current) return;
    const p = containerRef.current.parentElement;
    if (!p) return;
    const syn = () => setDims({ w: p.scrollWidth, h: p.scrollHeight });
    syn();
    const ob = new MutationObserver(syn); ob.observe(p, {childList:true, subtree:true});
    
    // Position toolbar at current scroll when activated
    if (isActive) {
      const top = p.scrollTop || 0;
      dragState.current.currentY = top + 16;
      if (toolbarRef.current) {
        toolbarRef.current.style.transform = `translate(${dragState.current.currentX}px, ${dragState.current.currentY}px)`;
      }
    }
    
    return () => ob.disconnect();
  }, [isActive, strokes]);

  const saveState = (newStrokes) => {
    if (pushHistory) pushHistory();
    setStrokes(newStrokes);
    onSaveDrawing({ strokes: newStrokes });
  };

  const gp = (e) => {
    const r = containerRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  // Clear selection on outside click if not active
  useEffect(() => {
    const handleOutsideClick = (e) => {
      // Only clear if clicking outside of drawings, toolbars, and the current shape
      if (selectedId && !e.target.closest('g[data-stroke-id]') && !e.target.closest('.shape-mini-toolbar') && !e.target.closest('.drawing-toolbar')) {
        // If we also hit the editor background or other parts, we clear.
        setSelectedId(null);
      }
    };
    window.addEventListener('mousedown', handleOutsideClick);
    return () => window.removeEventListener('mousedown', handleOutsideClick);
  }, [selectedId]);

  const onPointerDown = (e) => {
    if (!isActive) return;
    if (e.target.closest('.drawing-toolbar')) return; // ignore UI
    
    // If selecting, we let SVG elements handle onPointerDown directly (event delegation fallback here)
    if (tool === 'select' && !e.target.closest('g[data-stroke-id]')) {
      setSelectedId(null);
      return;
    }
    
    // Disable generic handling if we touched a handle
    if (e.target.closest('.resize-handle')) return;

    if (tool === 'eraser') {
      interaction.current = { mode: 'erase' };
      containerRef.current.setPointerCapture(e.pointerId);
      eraseAt(gp(e));
      return;
    }

    if (tool !== 'select') {
      // Start Drawing
      interaction.current = { mode: 'draw', pts: [gp(e)], sp: gp(e) };
      containerRef.current.setPointerCapture(e.pointerId);
      setSelectedId(null);
      
      const p = gp(e);
      setDraftStroke({
        id: `s_${Date.now()}`,
        tool, color, width: lw,
        points: (tool==='pen'||tool==='highlighter') ? [p] : null,
        start: p, end: p,
        dx: 0, dy: 0, sx: 1, sy: 1
      });
    }
  };

  const eraseAt = (p) => {
    const R = 25;
    let erased = false;
    const next = strokes.filter(s => {
      const b = getBounds(s);
      const cx = b.x+b.w/2 + (s.dx||0), cy = b.y+b.h/2 + (s.dy||0);
      return !(Math.hypot(cx - p.x, cy - p.y) < Math.max(b.w,b.h)/2 + R);
    });
    if (next.length !== strokes.length) {
      saveState(next);
    }
  };

  const onPointerMove = (e) => {
    const m = interaction.current;
    // Allow drag-shape and drag-handle even when drawing is not active
    if (!isActive && m.mode !== 'drag-shape' && m.mode !== 'drag-handle') return;
    if (m.mode === 'idle') return;
    const p = gp(e);

    if (m.mode === 'erase') {
      eraseAt(p);
      return;
    }

    if (m.mode === 'draw' && draftStroke) {
      if (draftStroke.tool === 'pen' || draftStroke.tool === 'highlighter') {
        m.pts.push(p);
        setDraftStroke({ ...draftStroke, points: [...m.pts] });
      } else {
        let newEnd = p;
        // Shift key to snap horizontal/vertical
        if (e.shiftKey) {
          const dx = Math.abs(p.x - draftStroke.start.x);
          const dy = Math.abs(p.y - draftStroke.start.y);
          if (dx > dy) newEnd = { x: p.x, y: draftStroke.start.y }; // Horizontal
          else newEnd = { x: draftStroke.start.x, y: p.y }; // Vertical
        }
        setDraftStroke({ ...draftStroke, end: newEnd });
      }
      return;
    }

    if (m.mode === 'drag-shape' && m.shapeId) {
      const dx = p.x - m.startP.x;
      const dy = p.y - m.startP.y;
      setStrokes(pr => pr.map(s => s.id === m.shapeId ? { ...s, dx: m.initDx + dx, dy: m.initDy + dy } : s));
      return;
    }
    
    if (m.mode === 'drag-handle' && m.shapeId) {
      const shape = strokes.find(ss => ss.id === m.shapeId);
      if (!shape) return;
      
      const isLine = shape.tool === 'line' || shape.tool === 'arrow';
      
      if (isLine) {
        // For lines/arrows: handle 0 = start point, handle 1 = end point
        if (m.handleIdx === 0) {
          setStrokes(pr => pr.map(s => s.id === m.shapeId ? { ...s, start: { x: p.x - (s.dx||0), y: p.y - (s.dy||0) } } : s));
        } else {
          setStrokes(pr => pr.map(s => s.id === m.shapeId ? { ...s, end: { x: p.x - (s.dx||0), y: p.y - (s.dy||0) } } : s));
        }
      } else {
        // For rects/circles: corner handles reposition start/end
        const dx = p.x - (shape.dx||0);
        const dy = p.y - (shape.dy||0);
        if (m.handleIdx === 0) { // TL
          setStrokes(pr => pr.map(s => s.id === m.shapeId ? { ...s, start: { x: dx, y: dy } } : s));
        } else if (m.handleIdx === 1) { // TR
          setStrokes(pr => pr.map(s => s.id === m.shapeId ? { ...s, start: { ...s.start, y: dy }, end: { ...s.end, x: dx } } : s));
        } else if (m.handleIdx === 2) { // BR
          setStrokes(pr => pr.map(s => s.id === m.shapeId ? { ...s, end: { x: dx, y: dy } } : s));
        } else if (m.handleIdx === 3) { // BL
          setStrokes(pr => pr.map(s => s.id === m.shapeId ? { ...s, start: { ...s.start, x: dx }, end: { ...s.end, y: dy } } : s));
        }
      }
    }
  };

  const onPointerUp = (e) => {
    const m = interaction.current;
    // Allow drag-shape and drag-handle to finalize even when drawing is not active
    if (!isActive && m.mode !== 'drag-shape' && m.mode !== 'drag-handle') return;
    
    if (m.mode === 'draw' && draftStroke) {
      const isTiny = (draftStroke.tool === 'pen' || draftStroke.tool === 'highlighter') 
        ? draftStroke.points.length < 2 
        : Math.hypot(draftStroke.start.x-draftStroke.end.x, draftStroke.start.y-draftStroke.end.y) < 2;
        
      if (!isTiny) {
        saveState([...strokes, draftStroke]);
        if (tool !== 'pen' && tool !== 'highlighter') {
          // auto switch to select for shapes after drawing
          setTool('select');
          setSelectedId(draftStroke.id);
        }
      }
      setDraftStroke(null);
    } else if (m.mode === 'drag-shape' || m.mode === 'drag-handle') {
      onSaveDrawing({ strokes }); // sync to upstream
    }
    
    interaction.current = { mode: 'idle' };
  };

  const startShapeDrag = (e, shape) => {
    if (isActive && tool !== 'select' && e.target.closest('svg')) return; // Allow if from mini-toolbar
    e.stopPropagation();
    e.preventDefault();
    setSelectedId(shape.id);
    containerRef.current.setPointerCapture(e.pointerId);
    interaction.current = { mode: 'drag-shape', shapeId: shape.id, startP: gp(e), initDx: shape.dx||0, initDy: shape.dy||0 };
    
    // Apply current selection styles
    setLw(shape.width);
    setColor(shape.color);
  };

  const startHandleDrag = (e, shape, idx) => {
    e.stopPropagation();
    e.preventDefault();
    containerRef.current.setPointerCapture(e.pointerId);
    interaction.current = { mode: 'drag-handle', shapeId: shape.id, handleIdx: idx, startP: gp(e) };
  };

  // Drawing Actions
  const clearAll = (e) => { if(e) e.stopPropagation(); saveState([]); setSelectedId(null); };
  const deleteSelected = (e) => { 
    if(e) e.stopPropagation(); 
    if(!selectedId) return; 
    saveState(strokes.filter(s=>s.id!==selectedId)); 
    setSelectedId(null); 
  };
  
  // These buttons in the toolbar now call the global history via props
  // const undo = (e) => { if(e) e.stopPropagation(); window.dispatchEvent(new KeyboardEvent('keydown', {ctrlKey:true, key:'z'})); };
  // const redo = (e) => { if(e) e.stopPropagation(); window.dispatchEvent(new KeyboardEvent('keydown', {ctrlKey:true, key:'m'})); };


  const renderShapePath = (s) => {
    const isPen = s.tool === 'pen' || s.tool === 'highlighter';
    const c = s.color;
    const w = s.tool === 'highlighter' ? s.width * 4 : s.width;
    const o = s.tool === 'highlighter' ? 0.35 : 1;
    
    if (isPen) {
      return <path d={getSvgPath(s.points)} fill="none" stroke={c} strokeWidth={w} opacity={o} strokeLinecap="round" strokeLinejoin="round" />;
    }
    if (s.tool === 'line') {
      return <line x1={s.start.x} y1={s.start.y} x2={s.end.x} y2={s.end.y} stroke={c} strokeWidth={w} strokeLinecap="round" />;
    }
    if (s.tool === 'rect') {
      const x = Math.min(s.start.x,s.end.x), y = Math.min(s.start.y,s.end.y);
      const rw = Math.abs(s.start.x-s.end.x), rh = Math.abs(s.start.y-s.end.y);
      return <rect x={x} y={y} width={rw} height={rh} fill="none" stroke={c} strokeWidth={w} rx={w/2} />;
    }
    if (s.tool === 'circle') {
      const cx = (s.start.x+s.end.x)/2, cy = (s.start.y+s.end.y)/2;
      const rx = Math.abs(s.start.x-s.end.x)/2, ry = Math.abs(s.start.y-s.end.y)/2;
      return <ellipse cx={cx} cy={cy} rx={rx||1} ry={ry||1} fill="none" stroke={c} strokeWidth={w} />;
    }
    if (s.tool === 'arrow') {
      const ang = Math.atan2(s.end.y-s.start.y, s.end.x-s.start.x);
      const hs = 15 + w;
      return (
        <g stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
          <line x1={s.start.x} y1={s.start.y} x2={s.end.x} y2={s.end.y} />
          <path d={`M ${s.end.x} ${s.end.y} L ${s.end.x-hs*Math.cos(ang-0.5)} ${s.end.y-hs*Math.sin(ang-0.5)} M ${s.end.x} ${s.end.y} L ${s.end.x-hs*Math.cos(ang+0.5)} ${s.end.y-hs*Math.sin(ang+0.5)}`} />
        </g>
      );
    }
    return null;
  };

  const renderShapeGroup = (s, isDraft = false) => {
    const sel = selectedId === s.id;
    const t = `translate(${s.dx||0}, ${s.dy||0})`;
    const isLine = s.tool === 'line' || s.tool === 'arrow';
    
    // Bounds for selection
    let b = null;
    if (sel && !isDraft) {
      b = getBounds(s);
    }

    return (
      <g 
        key={s.id} 
        data-stroke-id={s.id}
        style={{ cursor: (isActive && tool !== 'select') ? 'crosshair' : 'move', pointerEvents: 'auto' }}
        transform={t}
        onPointerDown={e => !isDraft && startShapeDrag(e, s)}
      >
        {/* HIT DETECTION AREA - ensures clicking the shape "bounds" works even if lines are thin */}
        {!isDraft && b && (
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" pointerEvents="all" />
        )}

        {/* Invisible hit area for easier selecting thin lines */}
        {!isDraft && (!isActive || tool === 'select') && (
           <g stroke="transparent" strokeWidth="30" fill="none" pointerEvents="stroke">{renderShapePath(s)}</g>
        )}
        
        {renderShapePath(s)}

        {sel && !isDraft && b && (
          <g>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke="#6366f1" strokeWidth="1" strokeDasharray="5,5" />
            
            {isLine ? (
              /* For lines/arrows: 2 endpoint handles */
              <>
                <circle cx={s.start.x} cy={s.start.y} r="6" fill="#fff" stroke="#6366f1" strokeWidth="2"
                  style={{ cursor: 'grab' }} className="resize-handle"
                  onPointerDown={e => startHandleDrag(e, s, 0)} />
                <circle cx={s.end.x} cy={s.end.y} r="6" fill="#fff" stroke="#6366f1" strokeWidth="2"
                  style={{ cursor: 'grab' }} className="resize-handle"
                  onPointerDown={e => startHandleDrag(e, s, 1)} />
              </>
            ) : (
              /* For rects/circles: 4 corner handles */
              [
                { x: b.x, y: b.y, cursor: 'nwse-resize' },
                { x: b.x+b.w, y: b.y, cursor: 'nesw-resize' },
                { x: b.x+b.w, y: b.y+b.h, cursor: 'nwse-resize' },
                { x: b.x, y: b.y+b.h, cursor: 'nesw-resize' }
              ].map((pt, i) => (
                <circle 
                  key={i} cx={pt.x} cy={pt.y} r="5" fill="#fff" stroke="#6366f1" strokeWidth="2"
                  style={{ cursor: pt.cursor }} className="resize-handle"
                  onPointerDown={e => startHandleDrag(e, s, i)}
                />
              ))
            )}
          </g>
        )}
      </g>
    );
  };

  const selectedShapeBox = selectedId ? getBounds(strokes.find(s=>s.id===selectedId) || { x:0,y:0,w:0,h:0 }) : null;
  const selShape = strokes.find(s=>s.id===selectedId);

  return (
    <>
      {isActive && (
        <div 
          ref={toolbarRef}
          className="drawing-toolbar"
          style={{
            position:'absolute', top: 0, left: 0, zIndex: 1000, 
            transform: `translate(${dragState.current.currentX}px, ${dragState.current.currentY}px)`,
            display:'flex', alignItems:'center', gap: 2,
            padding:'6px 10px 6px 4px', background:'rgba(10,15,30,0.95)', backdropFilter:'blur(16px)',
            borderRadius:12, border:'1px solid rgba(255,255,255,0.1)',
            boxShadow:'0 10px 40px rgba(0,0,0,0.5)', flexWrap:'wrap', maxWidth: 480
          }}
        >
          {/* DRAG HANDLE */}
          <div 
            style={{ padding: '0 6px', cursor: 'grab', display: 'flex', alignItems: 'center', opacity: 0.5, height: '32px' }}
            onPointerDown={(e) => {
               e.stopPropagation();
               dragState.current = { 
                 active: true, 
                 startX: e.clientX, 
                 startY: e.clientY, 
                 currentX: dragState.current.currentX, 
                 currentY: dragState.current.currentY 
               };
               document.body.style.userSelect = 'none';
            }}
          >
            <svg width="12" height="24" viewBox="0 0 12 24" fill="currentColor">
              <circle cx="4" cy="6" r="1.5" /><circle cx="4" cy="12" r="1.5" /><circle cx="4" cy="18" r="1.5" />
              <circle cx="8" cy="6" r="1.5" /><circle cx="8" cy="12" r="1.5" /><circle cx="8" cy="18" r="1.5" />
            </svg>
          </div>
          <Sep/>

          {TOOLS.map(t=>(
            <Btn key={t.id} on={tool===t.id} onClick={(e)=>{e.stopPropagation();setTool(t.id);setShowColors(false);setShowWidth(false);}} title={t.tip}>{t.icon}</Btn>
          ))}
          <Sep/>
          
          <div style={{position:'relative'}}>
            <Btn on={showColors} onClick={(e)=>{e.stopPropagation();setShowColors(!showColors);setShowWidth(false);}} title="Color">
              <div style={{width:16,height:16,borderRadius:'50%',background:color,border:'2px solid rgba(255,255,255,0.3)'}}/>
            </Btn>
            {showColors && (
              <div style={{position:'absolute',top:'110%',left:0,background:'rgba(10,15,30,0.98)',borderRadius:12,
                padding:8,display:'flex',gap:4,flexWrap:'wrap',width:160,border:'1px solid rgba(255,255,255,0.1)',
                boxShadow:'0 8px 30px rgba(0,0,0,0.5)',zIndex:100}}>
                {COLORS.map(c=>(
                  <div key={c} onPointerDown={e=>e.stopPropagation()} onClick={()=>{setColor(c);setShowColors(false);}} style={{
                    width:24,height:24,borderRadius:'50%',background:c,cursor:'pointer',
                    border:color===c?'2px solid #fff':'2px solid transparent',transition:'all 0.15s'
                  }}/>
                ))}
                <input type="color" value={color} onChange={e=>{setColor(e.target.value);}}
                  style={{width:52,height:24,border:'none',borderRadius:4,cursor:'pointer',background:'transparent'}}/>
              </div>
            )}
          </div>
          
          <div style={{position:'relative'}}>
            <Btn on={showWidth} onClick={(e)=>{e.stopPropagation();setShowWidth(!showWidth);setShowColors(false);}} title="Width">
              <div style={{width:lw*2+4,height:lw*2+4,borderRadius:'50%',background:'currentColor',minWidth:6,maxWidth:20}}/>
            </Btn>
            {showWidth && (
              <div style={{position:'absolute',top:'110%',left:0,background:'rgba(10,15,30,0.98)',borderRadius:12,
                padding:'8px 12px',display:'flex',gap:6,alignItems:'center',border:'1px solid rgba(255,255,255,0.1)',
                boxShadow:'0 8px 30px rgba(0,0,0,0.5)',zIndex:100}}>
                {[1,2,3,5,8,12,20].map(w=>(
                  <div key={w} onPointerDown={e=>e.stopPropagation()} onClick={()=>{setLw(w);setShowWidth(false);}} style={{
                    width:w*2+8,height:w*2+8,borderRadius:'50%',background:lw===w?'#818cf8':'#64748b',
                    cursor:'pointer',transition:'all 0.15s',border:lw===w?'2px solid #fff':'2px solid transparent'
                  }}/>
                ))}
              </div>
            )}
          </div>
          
          <Sep/>
          {selectedId ? (
             <Btn onClick={deleteSelected} title="Delete Selected">
               <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
             </Btn>
          ) : (
            <>
              <Btn onClick={undo} title="Undo (Ctrl+Z)">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
                </svg>
              </Btn>
              <Btn onClick={redo} title="Redo (Ctrl+M)">
                 <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                   <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                 </svg>
              </Btn>
              <Btn onClick={clearAll} title="Clear All">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round">
                  <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><line x1="18" y1="9" x2="12" y2="15"/><line x1="12" y1="9" x2="18" y2="15"/>
                </svg>
              </Btn>
            </>
          )}
        </div>
      )}

      {/* Mini-toolbar for Selected Shape when drawing is inactive or active */}
      {selectedId && selShape && selectedShapeBox && (
        <div 
          className="shape-mini-toolbar"
          style={{
            position: 'absolute',
            top: selectedShapeBox.y + (selShape.dy||0) - 50,
            left: selectedShapeBox.x + (selShape.dx||0),
            zIndex: 1005,
            display: 'flex', alignItems: 'center', gap: 4,
            background: 'rgba(15,23,42,0.98)', border: '1px solid rgba(255,255,255,0.1)',
            padding: '4px 8px', borderRadius: 10, boxShadow: '0 8px 30px rgba(0,0,0,0.6)'
          }}
        >
          {/* Move / Drag Handle */}
          <Btn onClick={()=>{}} title="Drag to move" onPointerDown={(e) => {
            e.preventDefault();
            if (!containerRef.current) return;
            const r = containerRef.current.getBoundingClientRect();
            shapeMoveState.current = {
              active: true,
              startX: e.clientX - r.left,
              startY: e.clientY - r.top,
              shapeId: selShape.id,
              initDx: selShape.dx||0,
              initDy: selShape.dy||0
            };
            document.body.style.userSelect = 'none';
            document.body.style.cursor = 'grabbing';
          }}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{cursor:'grab'}}>
              <polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="19 9 22 12 19 15"/><polyline points="9 19 12 22 15 19"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/>
            </svg>
          </Btn>

          <Sep/>

          {/* Thickness Drag Handle — drag left/right to change width */}
          <div 
            title={`Thickness: ${selShape.width}px — Drag ↔`}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              widthDragState.current = { active: true, startX: e.clientX, initWidth: selShape.width, shapeId: selShape.id };
              document.body.style.userSelect = 'none';
              document.body.style.cursor = 'ew-resize';
            }}
            style={{
              display: 'flex', alignItems: 'center', gap: 4, cursor: 'ew-resize',
              padding: '4px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)', userSelect: 'none'
            }}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round">
              <line x1="4" y1="12" x2="20" y2="12" strokeWidth={Math.min(selShape.width, 8)} />
            </svg>
            <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{selShape.width}</span>
          </div>

          <Sep/>

          {/* Mini Color Picker */}
          <div style={{position:'relative'}}>
            <Btn on={showColors} onClick={(e)=>{e.stopPropagation();setShowColors(!showColors);setShowWidth(false);}} title="Color">
              <div style={{width:16,height:16,borderRadius:'50%',background:selShape.color,border:'2px solid rgba(255,255,255,0.3)'}}/>
            </Btn>
            {showColors && (
              <div style={{position:'absolute',top:'110%',left:0,background:'rgba(10,15,30,0.98)',borderRadius:12,
                padding:8,display:'flex',gap:4,flexWrap:'wrap',width:160,border:'1px solid rgba(255,255,255,0.1)',
                boxShadow:'0 8px 30px rgba(0,0,0,0.5)',zIndex:100}}>
                {COLORS.map(c=>(
                  <div key={c} onPointerDown={e=>{
                      e.stopPropagation();
                      setColor(c);
                      saveState(strokes.map(str => str.id === selectedId ? { ...str, color: c } : str));
                      setShowColors(false);
                  }} style={{
                    width:24,height:24,borderRadius:'50%',background:c,cursor:'pointer',
                    border:selShape.color===c?'2px solid #fff':'2px solid transparent',transition:'all 0.15s'
                  }}/>
                ))}
                <input type="color" value={selShape.color} onChange={e=>{
                    setColor(e.target.value);
                    saveState(strokes.map(str => str.id === selectedId ? { ...str, color: e.target.value } : str));
                  }} onPointerDown={e=>e.stopPropagation()}
                  style={{width:52,height:24,border:'none',borderRadius:4,cursor:'pointer',background:'transparent'}}/>
              </div>
            )}
          </div>

          <Sep/>
          {/* Delete Selected */}
          <Btn onClick={(e)=>{e.stopPropagation();deleteSelected();}} title="Delete">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </Btn>
        </div>
      )}

      {/* The SVG Canvas overlay */}
      <svg 
        ref={containerRef}
        onPointerDown={onPointerDown} 
        onPointerMove={onPointerMove} 
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{
          position:'absolute', top:0, left:0, 
          width: dims.w, height: dims.h,
          pointerEvents: 'none', // pass through by default
          cursor: isActive ? (tool==='eraser'?'cell':tool==='select'?'default':'crosshair') : 'default',
          zIndex: 5, touchAction:'none', overflow: 'visible'
        }}
      >
        {/* Background Click Catcher for Drawing */}
        {isActive && (
          <rect 
            width="100%" height="100%" fill="transparent" 
            pointerEvents="auto" style={{cursor: tool==='eraser'?'cell':tool==='select'?'default':'crosshair'}}
          />
        )}
        {strokes.map(s => renderShapeGroup(s))}
        {draftStroke && renderShapeGroup(draftStroke, true)}
      </svg>
    </>
  );
}
