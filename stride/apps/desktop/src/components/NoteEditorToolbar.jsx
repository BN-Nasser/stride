import React from "react";
import { LucideIcon } from "./icons/Icons";

export function NoteEditorToolbar({ isMobile, accent, textareaId }) {
  const btnStyle = {
    display: "flex", alignItems: "center", justifyContent: "center",
    width: 30, height: 30, borderRadius: 7,
    background: "transparent", border: "none", color: "#7a8899", cursor: "pointer",
    transition: "all 0.15s ease"
  };
  const activeStyle = { ...btnStyle, background: accent + "22", color: accent, boxShadow: `0 0 8px ${accent}22` };
  const divider = <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.06)", margin: "0 3px" }} />;
  
  const hoverIn = e => { 
    if (e.currentTarget.style.color !== accent) {
      e.currentTarget.style.background = "rgba(255,255,255,0.07)"; 
      e.currentTarget.style.color = "#e2e8f0";
    }
  };
  const hoverOut = e => { 
    if (e.currentTarget.style.color !== accent) {
      e.currentTarget.style.background = "transparent"; 
      e.currentTarget.style.color = "#7a8899";
    }
  };

  const insertText = (prefix, suffix = "") => {
    if (!textareaId) return;
    const el = document.getElementById(textareaId);
    if (!el) return;
    
    el.focus();
    
    if (typeof el.selectionStart === "number") {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const text = el.value;
      
      const before = text.substring(0, start);
      const selected = text.substring(start, end);
      const after = text.substring(end, text.length);
      
      const newText = before + prefix + selected + suffix + after;
      
      el.value = newText;
      
      const event = new Event('input', { bubbles: true });
      const tracker = el._valueTracker;
      if (tracker) tracker.setValue(text);
      el.dispatchEvent(event);
      
      setTimeout(() => {
        el.focus();
        el.setSelectionRange(start + prefix.length, end + prefix.length);
      }, 0);
    }
  };

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 1, padding: "4px 8px",
      background: "linear-gradient(135deg, rgba(15,18,28,0.95), rgba(22,26,40,0.95))",
      border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10,
      overflowX: "auto", flexShrink: 0,
      boxShadow: "0 2px 12px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.04)"
    }} className="hide-scrollbar">
      <button style={btnStyle} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Expand"><LucideIcon name="maximize" size={14} /></button>
      {divider}
      <button onClick={() => insertText("### ", "")} style={{...btnStyle, fontWeight: 700, fontSize: 13}} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Heading">H</button>
      <button onClick={() => insertText("**", "**")} style={{...btnStyle, fontWeight: 800, fontSize: 13}} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Bold">B</button>
      <button onClick={() => insertText("==", "==")} style={activeStyle} title="Highlight">A</button>
      {divider}
      <button onClick={() => insertText("- [ ] ", "")} style={btnStyle} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Task List"><LucideIcon name="check-square" size={15} /></button>
      <button onClick={() => insertText("- ", "")} style={btnStyle} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Bullet List"><LucideIcon name="list" size={15} /></button>
      <button onClick={() => insertText("1. ", "")} style={btnStyle} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Numbered List"><LucideIcon name="list-ordered" size={15} /></button>
      {divider}
      <button onClick={() => insertText("_", "_")} style={{...btnStyle, fontStyle: "italic", fontFamily: "serif", fontWeight: 700, fontSize: 14}} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Italic">I</button>
      <button onClick={() => insertText("<u>", "</u>")} style={{...btnStyle, textDecoration: "underline", fontWeight: 700, fontSize: 13}} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Underline">U</button>
      <button onClick={() => insertText("~~", "~~")} style={{...btnStyle, textDecoration: "line-through", fontWeight: 700, fontSize: 13}} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Strikethrough">S</button>
      <button onClick={() => insertText("\n---\n", "")} style={btnStyle} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Divider"><LucideIcon name="minus" size={15} /></button>
      <button onClick={() => {
        document.execCommand("undo");
      }} style={btnStyle} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Undo/History"><LucideIcon name="rotate-ccw" size={15} /></button>
      {divider}
      <button onClick={() => insertText("[", "](url)")} style={btnStyle} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Link"><LucideIcon name="link" size={15} /></button>
      <button onClick={() => insertText("`", "`")} style={btnStyle} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Code"><LucideIcon name="code" size={15} /></button>
      <button onClick={() => insertText("> ", "")} style={{...btnStyle, fontWeight: 800, fontSize: 18, lineHeight: "10px"}} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Quote">"</button>
      {divider}
      <label style={{...btnStyle, cursor: "pointer"}} onMouseEnter={hoverIn} onMouseLeave={hoverOut} title="Attachment">
        <input 
          type="file" 
          multiple 
          accept="image/*,audio/*,.pdf,.doc,.docx,.txt,.zip"
          style={{ display: "none" }} 
          onChange={(e) => {
             const files = Array.from(e.target.files);
             if (!files.length) return;
             let txt = "";
             files.forEach(f => {
                const path = f.path ? `file://${f.path}` : URL.createObjectURL(f);
                if (f.type.startsWith('image/')) txt += `![${f.name}](${path})\n`;
                else if (f.type.startsWith('audio/')) txt += `[🔊 ${f.name}](${path})\n`;
                else txt += `[📎 ${f.name}](${path})\n`;
             });
             insertText(txt);
             e.target.value = "";
          }}
        />
        <LucideIcon name="paperclip" size={15} />
      </label>
    </div>
  );
}
