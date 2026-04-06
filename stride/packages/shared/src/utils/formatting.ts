import type { SyntheticEvent } from "react";

/** Markdown checklist toggle in textarea (Quill / plain textarea) */
export function handleMarkdownChecklistClick(e: SyntheticEvent<HTMLTextAreaElement>): void {
  const el = e.target as HTMLTextAreaElement;
  if (el.tagName !== "TEXTAREA") return;
  const cursor = el.selectionStart;
  if (el.selectionStart !== el.selectionEnd) return;

  const text = el.value;
  const lastNewline = text.lastIndexOf("\n", cursor - 1);
  const lineStart = lastNewline === -1 ? 0 : lastNewline + 1;
  const nextNewline = text.indexOf("\n", cursor);
  const lineEnd = nextNewline === -1 ? text.length : nextNewline;

  const line = text.substring(lineStart, lineEnd);
  const match = line.match(/^(\s*(?:-|\*)\s*\[)(.)(\]\s*)/);
  if (match) {
    const bracketIndex = lineStart + match[1].length - 1;
    if (cursor >= lineStart && cursor <= bracketIndex + 4) {
      const char = match[2] === " " ? "x" : " ";
      const newLine = match[1] + char + match[3] + line.substring(match[0].length);
      const newText = text.substring(0, lineStart) + newLine + text.substring(lineEnd);

      el.value = newText;
      const event = new Event("input", { bubbles: true });
      const tracker = (el as HTMLTextAreaElement & { _valueTracker?: { setValue: (v: string) => void } })
        ._valueTracker;
      if (tracker) tracker.setValue(text);
      el.dispatchEvent(event);

      setTimeout(() => {
        el.focus();
        el.setSelectionRange(cursor, cursor);
      }, 0);
    }
  }
}

export function notePreview(text: string, max = 100): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max)}…`;
}

export function formatStatNumber(n: number): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(n);
}
