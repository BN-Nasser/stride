// ═══════════════════════════════════════════════════════════════
// Helper Functions
// ═══════════════════════════════════════════════════════════════

export const toDateKey = (value = new Date()) => {
  const d = value instanceof Date ? value : new Date(value);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export const reorderByIds = (list, fromId, toId) => {
  const arr = Array.isArray(list) ? [...list] : [];
  const fromIndex = arr.indexOf(fromId);
  const toIndex = arr.indexOf(toId);
  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return arr;
  const [item] = arr.splice(fromIndex, 1);
  arr.splice(toIndex, 0, item);
  return arr;
};

export const makeSubId = () => {
  return `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
};

export const handleMarkdownChecklistClick = (e) => {
  const el = e.target;
  if (el.tagName !== "TEXTAREA") return;
  const cursor = el.selectionStart;
  if (el.selectionStart !== el.selectionEnd) return;

  const text = el.value;
  const lastNewline = text.lastIndexOf('\n', cursor - 1);
  const lineStart = lastNewline === -1 ? 0 : lastNewline + 1;
  const nextNewline = text.indexOf('\n', cursor);
  const lineEnd = nextNewline === -1 ? text.length : nextNewline;
  
  const line = text.substring(lineStart, lineEnd);
  // Match `- [ ] ` or `- [x] ` or `* [ ] `
  const match = line.match(/^(\s*(?:-|\*)\s*\[)(.)(\]\s*)/);
  if (match) {
    const bracketIndex = lineStart + match[1].length - 1; 
    // allow clicks roughly around the brackets
    if (cursor >= lineStart && cursor <= bracketIndex + 4) {
      const char = match[2] === ' ' ? 'x' : ' ';
      const newLine = match[1] + char + match[3] + line.substring(match[0].length);
      const newText = text.substring(0, lineStart) + newLine + text.substring(lineEnd);
      
      el.value = newText;
      const event = new Event('input', { bubbles: true });
      const tracker = el._valueTracker;
      if (tracker) tracker.setValue(text);
      el.dispatchEvent(event);
      
      setTimeout(() => {
        el.focus();     
        el.setSelectionRange(cursor, cursor); 
      }, 0);
    }
  }
};
