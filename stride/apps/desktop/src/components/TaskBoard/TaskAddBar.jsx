import { useState } from "react";
import { TrashIcon, LucideIcon } from "../icons/Icons";
import RepeatEditor from "./RepeatEditor";
import { ADD_BAR_FIELD_IDS, ADD_BAR_INPUT_STYLES } from "../../utils/stores/addBarPrefsStore";
import { isDarkHex } from "../../utils/helpers";

export default function TaskAddBar({
  bg, bgBorder22, accent, t, isRTL, isMobile,
  title, setTitle, addTask, folderId, setFolderId, folders,
  priority, setPriority, taskType, setTaskType,
  startDate, setStartDate, dueDate, setDueDate, dueTime, setDueTime,
  repeat, setRepeat, repeatRule, setRepeatRule, reminder, setReminder, reminder2, setReminder2,
  reminderChannel, setReminderChannel, reminderSound, setReminderSound,
  constantReminder, setConstantReminder, estimateMin, setEstimateMin,
  tagsInput, setTagsInput, subtaskInput, setSubtaskInput,
  note, setNote, location, setLocation,
  advancedOpen, setAdvancedOpen,
  fieldStyle, iconBtnBase,
  quickAddOpen, setQuickAddOpen, quickTitle, setQuickTitle, quickAddTask,
  quickFolderId, setQuickFolderId, quickPriority, setQuickPriority,
  quickTaskType, setQuickTaskType, quickDate, setQuickDate,
  quickDateLabel, quickDateMenuOpen, setQuickDateMenuOpen,
  quickMetaMenuOpen, setQuickMetaMenuOpen, TODAY, quickTomorrow, uiMode,
  smartQuickAdd, quickSegments, quickDisabledKinds, cancelQuickKind, restoreQuickKind,
  addBarPrefs, updateAddBarPrefs, applyAddBarTemplate, onShiftEnterNote
}) {
  // Y09: add-bar customization (device-local prefs from the parent store).
  const [custOpen, setCustOpen] = useState(false);
  const [tplName, setTplName] = useState("");
  const addBarOrder = addBarPrefs?.order || ADD_BAR_FIELD_IDS;
  const inputBoxStyle = (addBarPrefs?.inputStyle || "filled") === "outline"
    ? { background: "transparent", border: `2px solid ${accent}66`, boxShadow: "none" }
    : (addBarPrefs?.inputStyle || "filled") === "soft"
      ? { background: bg.surface, border: "1px solid transparent", boxShadow: "none" }
      : { background: `linear-gradient(145deg, ${bg.bg}cc, ${bg.surface}dd)`, border: `1px solid ${bg.border}66`, boxShadow: `inset 0 1px 0 ${bg.card}88` };
  const advFieldStyle = { ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px", colorScheme: isDarkHex(bg.bg) ? "dark" : "light" };
  const FIELD_LABELS = {
    type: ["Type", "النوع"], due: ["Due date", "تاريخ الاستحقاق"], start: ["Start date", "تاريخ البدء"],
    time: ["Time", "الوقت"], repeat: ["Repeat", "التكرار"], repeatRule: ["Repeat rule", "قاعدة التكرار"],
    reminder: ["Reminder", "التذكير"], reminder2: ["Reminder 2", "تذكير 2"], channel: ["Channel", "القناة"],
    sound: ["Sound", "الصوت"], constant: ["Constant reminder", "تذكير مستمر"], estimate: ["Estimate", "التقدير"],
    tags: ["Tags", "الوسوم"], subtasks: ["Subtasks", "مهام فرعية"], location: ["Location", "الموقع"], note: ["Notes", "ملاحظات"],
  };
  const addBarFields = {
    type: <select key="type" value={taskType} onChange={e => setTaskType(e.target.value)} style={advFieldStyle}>
      <option value="personal">{t.personal}</option><option value="work">{t.work}</option><option value="study">{t.study}</option>
    </select>,
    due: <input key="due" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={advFieldStyle} />,
    start: <input key="start" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} placeholder={t.startDate} style={advFieldStyle} />,
    time: <input key="time" type="time" value={dueTime} onChange={e => setDueTime(e.target.value)} style={advFieldStyle} />,
    repeat: !repeatRule ? (
      <select key="repeat" value={repeat} onChange={e => setRepeat(e.target.value)} style={advFieldStyle}>
        <option value="none">{t.noRepeat}</option><option value="daily">{t.daily}</option><option value="weekdays">{t.weekdays}</option><option value="weekly">{t.weekly}</option><option value="monthly">{t.monthly}</option>
      </select>
    ) : null,
    repeatRule: <RepeatEditor key="repeatRule" value={repeatRule} onChange={setRepeatRule} baseDate={dueDate} bg={bg} accent={accent} lang={isRTL ? "ar" : "en"} />,
    reminder: <select key="reminder" value={reminder} onChange={e => setReminder(e.target.value)} style={advFieldStyle}>
      <option value="none">{t.noReminder}</option><option value="at_time">{t.atTime}</option><option value="15m">{t.before15}</option><option value="60m">{t.before60}</option><option value="1d">{t.beforeDay}</option>
    </select>,
    reminder2: <select key="reminder2" value={reminder2} onChange={e => setReminder2(e.target.value)} style={advFieldStyle}>
      <option value="none">{t.noReminder}</option><option value="at_time">{t.atTime}</option><option value="15m">{t.before15}</option><option value="60m">{t.before60}</option><option value="1d">{t.beforeDay}</option>
    </select>,
    channel: <select key="channel" value={reminderChannel} onChange={e => setReminderChannel(e.target.value)} style={advFieldStyle}>
      <option value="notification">In-app</option><option value="voice">Voice</option><option value="silent">Silent</option>
    </select>,
    sound: <select key="sound" value={reminderSound} onChange={e => setReminderSound(e.target.value)} style={advFieldStyle}>
      <option value="tick">Tick</option><option value="soft">Soft Bell</option><option value="focus">Focus</option><option value="urgent">Urgent</option><option value="silent">Silent</option>
    </select>,
    constant: <label key="constant" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: bg.muted, padding: "0 8px", borderRadius: 14, background: bg.surface, border: `1px solid ${bg.border}66`, minHeight: 44 }}>
      <input type="checkbox" checked={constantReminder} onChange={e => setConstantReminder(e.target.checked)} />
      <span>{isRTL ? "تذكير مستمر" : "Constant reminder"}</span>
    </label>,
    estimate: <input key="estimate" type="number" min="0" max="600" value={estimateMin} onChange={e => setEstimateMin(e.target.value)} placeholder={t.estimate + " (min)"} style={advFieldStyle} />,
    tags: <input key="tags" value={tagsInput} onChange={e => setTagsInput(e.target.value)} placeholder={t.tags} style={advFieldStyle} />,
    subtasks: <input key="subtasks" value={subtaskInput} onChange={e => setSubtaskInput(e.target.value)} placeholder={t.subtaskHint || "Subtasks (| separated)"} style={advFieldStyle} />,
    location: <input key="location" value={location} onChange={e => setLocation(e.target.value)} placeholder={t.location || "Location"} style={advFieldStyle} />,
    note: <textarea key="note" id="addbar-note-input" value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder={t.taskNotes || "Notes..."} style={{ ...advFieldStyle, gridColumn: "1 / -1", resize: "vertical" }} />,
  };
  const currentTemplateFields = { taskType, priority, dueTime, repeat, repeatRule, reminder, reminder2, reminderChannel, reminderSound, constantReminder, estimateMin, tags: tagsInput, note };

  const shellBg = `linear-gradient(145deg, ${bg.card}f0, ${bg.surface}e6)`;
  const shellBorder = `1px solid ${accent}26`;
  const innerGlow = `0 18px 48px ${accent}14`;
  const metaChipBase = {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    borderRadius: 999,
    padding: "8px 12px",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 0.2,
    border: `1px solid ${bg.border}66`,
    background: bg.surface,
    color: bg.text,
    cursor: "pointer",
    transition: "transform 0.15s ease, border-color 0.15s ease, background 0.15s ease, color 0.15s ease"
  };

  return (
    <>
      {/* Add Task Bar */}
      <div style={{
        position: "relative",
        background: shellBg,
        border: shellBorder,
        borderRadius: 20,
        padding: "14px 14px 12px",
        marginBottom: 10,
        boxShadow: innerGlow,
        overflow: "hidden",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)"
      }}>
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: `radial-gradient(circle at 18% 18%, ${accent}18 0%, transparent 28%), radial-gradient(circle at 82% 0%, ${accent}0f 0%, transparent 22%)` }} />
        <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
              <div style={{ width: 10, height: 10, borderRadius: 999, background: `linear-gradient(135deg, ${accent}, ${accent}cc)`, boxShadow: `0 0 0 4px ${accent}18` }} />
              <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.4, textTransform: "uppercase", color: bg.muted }}>{uiMode === "pro" ? (isRTL ? "إنشاء سريع" : "Quick Composer") : (isRTL ? "إضافة سريعة" : "Quick Add")}</div>
            </div>
            <div style={{ fontSize: 13, color: bg.muted, lineHeight: 1.4 }}>
              {isRTL ? "أضف مهمة بسرعة مع إبقاء التفاصيل متاحة عند الحاجة" : "Create a task fast, then expand for full details only when needed."}
            </div>
          </div>
          <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            <span style={{ ...metaChipBase, background: bg.surface + "cc", color: bg.muted, border: `1px solid ${bg.border}66` }}>
              <LucideIcon name="sparkles" size={14} color={accent} />
              <span>{isRTL ? "بلس" : "Plus"}</span>
            </span>
            <button onClick={() => setAdvancedOpen(v => !v)} title={advancedOpen ? t.hideOptions : t.moreOptions} style={{ ...metaChipBase, background: advancedOpen ? accent + "18" : bg.surface, border: `1px solid ${advancedOpen ? accent + "55" : bg.border}66`, color: advancedOpen ? accent : bg.text }}>
              <LucideIcon name="settings-2" size={14} color={advancedOpen ? accent : bg.muted} />
              <span>{advancedOpen ? (isRTL ? "إخفاء" : "Hide") : (isRTL ? "تفاصيل" : "Details")}</span>
            </button>
            {updateAddBarPrefs && (
              <button data-testid="addbar-customize-btn" onClick={() => setCustOpen(v => !v)} title={isRTL ? "تخصيص شريط الإضافة" : "Customize add bar"} style={{ ...metaChipBase, background: custOpen ? accent + "18" : bg.surface, border: `1px solid ${custOpen ? accent + "55" : bg.border}66`, color: custOpen ? accent : bg.text }}>
                <LucideIcon name="sliders-horizontal" size={14} color={custOpen ? accent : bg.muted} />
              </button>
            )}
            {custOpen && updateAddBarPrefs && (
              <div data-testid="addbar-customize-pop" className="addbar-customize-pop" onClick={e => e.stopPropagation()} style={{ position: "absolute", top: "calc(100% + 8px)", insetInlineEnd: 0, width: 300, maxHeight: 420, overflowY: "auto", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 14, boxShadow: "0 16px 32px #0006", padding: 10, zIndex: 40, ["--ab-scroll-thumb"]: `${bg.muted}88`, colorScheme: isDarkHex(bg.bg) ? "dark" : "light" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: bg.text, marginBottom: 8 }}>{isRTL ? "تخصيص شريط الإضافة" : "Customize add bar"}</div>
                <div style={{ fontSize: 11, color: bg.muted, marginBottom: 6 }}>{isRTL ? "نمط مربع الإدخال" : "Input box style"}</div>
                <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
                  {ADD_BAR_INPUT_STYLES.map(st => (
                    <button key={st} data-testid={`addbar-style-${st}`} onClick={() => updateAddBarPrefs(p => ({ ...p, inputStyle: st }))} style={{ flex: 1, padding: "6px 8px", borderRadius: 8, border: `1px solid ${(addBarPrefs?.inputStyle || "filled") === st ? accent : bg.border}`, background: (addBarPrefs?.inputStyle || "filled") === st ? accent + "22" : "transparent", color: (addBarPrefs?.inputStyle || "filled") === st ? accent : bg.muted, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>
                      {st === "filled" ? (isRTL ? "ممتلئ" : "Filled") : st === "outline" ? (isRTL ? "محدد" : "Outline") : (isRTL ? "ناعم" : "Soft")}
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <div style={{ fontSize: 11, color: bg.muted }}>{isRTL ? "ترتيب الحقول" : "Field order"}</div>
                  <button onClick={() => updateAddBarPrefs(p => ({ ...p, order: ADD_BAR_FIELD_IDS.slice() }))} style={{ border: "none", background: "transparent", color: accent, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{isRTL ? "إعادة ضبط" : "Reset"}</button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 2, marginBottom: 12 }}>
                  {(addBarPrefs?.order || ADD_BAR_FIELD_IDS).map((fid, i, arr) => (
                    <div key={fid} style={{ display: "flex", alignItems: "center", gap: 6, padding: "3px 4px", borderRadius: 7 }}>
                      <span style={{ flex: 1, fontSize: 12, color: bg.text }}>{(FIELD_LABELS[fid] || [fid])[isRTL ? 1 : 0]}</span>
                      <button aria-label={`move ${fid} up`} disabled={i === 0} onClick={() => updateAddBarPrefs(p => { const o = p.order.slice(); const j = Math.max(0, i - 1); if (i !== j) { [o[i], o[j]] = [o[j], o[i]]; } return { ...p, order: o }; })} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${bg.border}`, background: "transparent", color: i === 0 ? bg.border : bg.muted, cursor: i === 0 ? "default" : "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                        <LucideIcon name="chevron-up" size={12} color={i === 0 ? bg.border : bg.muted} />
                      </button>
                      <button aria-label={`move ${fid} down`} disabled={i === arr.length - 1} onClick={() => updateAddBarPrefs(p => { const o = p.order.slice(); const j = Math.min(o.length - 1, i + 1); if (i !== j) { [o[i], o[j]] = [o[j], o[i]]; } return { ...p, order: o }; })} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${bg.border}`, background: "transparent", color: i === arr.length - 1 ? bg.border : bg.muted, cursor: i === arr.length - 1 ? "default" : "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                        <LucideIcon name="chevron-down" size={12} color={i === arr.length - 1 ? bg.border : bg.muted} />
                      </button>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: 11, color: bg.muted, marginBottom: 6 }}>{isRTL ? "قوالب" : "Templates"}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 8 }}>
                  {(addBarPrefs?.templates || []).map(tpl => (
                    <div key={tpl.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 6px", borderRadius: 8, border: `1px solid ${bg.border}55` }}>
                      <span style={{ flex: 1, fontSize: 12, color: bg.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tpl.name}</span>
                      <button onClick={() => { applyAddBarTemplate && applyAddBarTemplate(tpl.fields); setCustOpen(false); }} style={{ border: "none", background: "transparent", color: accent, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{isRTL ? "تطبيق" : "Apply"}</button>
                      <button onClick={() => updateAddBarPrefs(p => ({ ...p, templates: p.templates.filter(x => x.id !== tpl.id) }))} style={{ border: "none", background: "transparent", color: "#f87171", cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{isRTL ? "حذف" : "Delete"}</button>
                    </div>
                  ))}
                  {(addBarPrefs?.templates || []).length === 0 && (
                    <div style={{ fontSize: 11, color: bg.muted }}>{isRTL ? "لا قوالب محفوظة بعد" : "No saved templates yet."}</div>
                  )}
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <input value={tplName} onChange={e => setTplName(e.target.value)} placeholder={isRTL ? "اسم القالب" : "Template name"} style={{ flex: 1, minWidth: 0, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 8px", color: bg.text, fontSize: 12, outline: "none" }} />
                  <button onClick={() => { const n = tplName.trim(); if (!n) return; updateAddBarPrefs(p => { const kept = {}; for (const k of Object.keys(currentTemplateFields)) { if (currentTemplateFields[k] !== undefined) kept[k] = currentTemplateFields[k]; } const tpl = { id: `tpl_${Date.now()}`, name: n, fields: kept }; return { ...p, templates: [...p.templates.filter(x => x.name !== n), tpl].slice(-20) }; }); setTplName(""); }} style={{ padding: "6px 10px", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{isRTL ? "حفظ" : "Save"}</button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div data-testid="addbar-input-box" data-input-style={addBarPrefs?.inputStyle || "filled"} style={{ position: "relative", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 18, ...inputBoxStyle }}>
          <div style={{ width: 40, height: 40, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", background: `linear-gradient(145deg, ${accent}22, ${accent}0f)`, border: `1px solid ${accent}26`, flexShrink: 0, boxShadow: `0 10px 24px ${accent}12` }}>
            <LucideIcon name="plus" size={18} color={accent} />
          </div>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); onShiftEnterNote && onShiftEnterNote(false); } else if (e.key === "Enter") addTask(); }}
            placeholder={`${t.addTask}...`}
            style={{ flex: 1, background: "transparent", border: "none", color: bg.text, outline: "none", fontSize: 16, padding: "6px 0", minWidth: 0, fontWeight: 500, letterSpacing: 0.2 }}
          />
          {uiMode === "pro" && (
            <select value={folderId} onChange={e => setFolderId(e.target.value)} style={{ ...fieldStyle, minWidth: 146, maxWidth: 170, padding: "9px 12px", fontSize: 13.5, background: bg.surface, border: `1px solid ${bg.border}66`, color: bg.text, borderRadius: 14, boxShadow: `inset 0 1px 0 ${bg.card}` }}>
              {(folders || []).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          )}
          {uiMode === "pro" && (
            <select value={priority} onChange={e => setPriority(e.target.value)} style={{ ...fieldStyle, minWidth: 112, maxWidth: 126, padding: "9px 12px", fontSize: 13.5, background: bg.surface, border: `1px solid ${bg.border}66`, color: bg.text, borderRadius: 14, boxShadow: `inset 0 1px 0 ${bg.card}` }}>
              <option value="low">{t.low}</option><option value="medium">{t.medium}</option><option value="high">{t.high}</option>
            </select>
          )}
          <button onClick={addTask} style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 16px",
            borderRadius: 14,
            border: "none",
            background: `linear-gradient(135deg, ${accent}, ${accent}cc)`,
            color: "#fff",
            cursor: "pointer",
            fontSize: 13,
            fontWeight: 800,
            boxShadow: `0 12px 26px ${accent}30`,
            flexShrink: 0,
            transition: "transform 0.15s ease, box-shadow 0.15s ease"
          }}>
            <LucideIcon name="sparkles" size={14} color="#fff" />
            <span>{isRTL ? "إضافة" : "Add"}</span>
          </button>
        </div>
        {advancedOpen && (
          <div data-testid="addbar-advanced-grid" style={{ marginTop: 10, paddingTop: 12, borderTop: `1px solid ${bg.border}22`, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 8 }}>
            {addBarOrder.map(fid => addBarFields[fid] || null)}
          </div>
        )}
      </div>

      {/* Quick Add Modal */}
      {quickAddOpen && (
        <div onClick={() => setQuickAddOpen(false)} style={{ position: "fixed", inset: 0, background: "#0008", zIndex: 220, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "78px 16px 16px" }}>
          <div onClick={e => e.stopPropagation()} style={{ width: "min(900px,100%)", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: 12, boxShadow: "0 20px 40px #0007" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 10 }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700 }}>{t.addTask}</div>
              <button onClick={() => setQuickAddOpen(false)} style={{ width: 28, height: 28, borderRadius: 7, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted, cursor: "pointer", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <LucideIcon name="x" size={14} />
              </button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, marginBottom: 8 }}>
              <input autoFocus value={quickTitle} onChange={e => setQuickTitle(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); onShiftEnterNote && onShiftEnterNote(true); } else if (e.key === "Enter") quickAddTask(); }} placeholder={smartQuickAdd ? (isRTL ? "مثال: تقرير غدًا 5م أولوية عالية #عمل" : "e.g. report tomorrow 5pm high priority #work") : t.taskTitle} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "10px", color: bg.text, outline: "none" }} />
              <button onClick={quickAddTask} style={{ background: accent, border: "none", borderRadius: 9, color: "#fff", padding: "0 14px", fontWeight: 700, cursor: "pointer" }}>{t.addTask}</button>
            </div>
            {smartQuickAdd && (quickSegments || []).some(s => s.kind) && (
              <div data-testid="quick-add-chips" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                {(quickSegments || []).filter(s => s.kind).map((s, i) => (
                  <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: accent + "1e", border: `1px solid ${accent}55`, borderRadius: 999, padding: "4px 8px", fontSize: 11, color: accent, fontWeight: 700 }}>
                    <span style={{ color: bg.muted, fontWeight: 600 }}>{{ date: isRTL ? "تاريخ" : "date", time: isRTL ? "وقت" : "time", repeat: isRTL ? "تكرار" : "repeat", priority: isRTL ? "أولوية" : "priority", tag: isRTL ? "وسم" : "tag" }[s.kind] || s.kind}:</span>
                    <span>{s.text}</span>
                    <button aria-label={`cancel ${s.kind}`} onClick={() => cancelQuickKind && cancelQuickKind(s.kind)} style={{ border: "none", background: "transparent", color: accent, cursor: "pointer", padding: 0, display: "inline-flex", lineHeight: 1 }}>×</button>
                  </span>
                ))}
                {(quickDisabledKinds || []).map(k => (
                  <button key={k} onClick={() => restoreQuickKind && restoreQuickKind(k)} style={{ border: `1px dashed ${bg.border}`, background: "transparent", borderRadius: 999, padding: "4px 8px", fontSize: 11, color: bg.muted, cursor: "pointer" }}>
                    {isRTL ? "إرجاع" : "restore"} {k}
                  </button>
                ))}
              </div>
            )}
            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <button
                onClick={() => { setQuickDateMenuOpen(v => !v); setQuickMetaMenuOpen(false); }}
                style={{ display: "inline-flex", alignItems: "center", gap: 8, background: bg.surface, border: `1px solid ${quickDateMenuOpen ? accent : bg.border}`, borderRadius: 9, padding: "7px 12px", color: quickDateMenuOpen ? accent : bg.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12 }}
              >
                <LucideIcon name="calendar" size={14} color={quickDateMenuOpen ? accent : bg.muted} />
                <span>{quickDateLabel}</span>
                <LucideIcon name="chevron-down" size={10} color={bg.muted} className={quickDateMenuOpen ? "rotate-180" : ""} style={{ transition: "transform 0.2s" }} />
              </button>
              <button
                onClick={() => { setQuickMetaMenuOpen(v => !v); setQuickDateMenuOpen(false); }}
                style={{ display: "inline-flex", alignItems: "center", gap: 8, background: bg.surface, border: `1px solid ${quickMetaMenuOpen ? accent : bg.border}`, borderRadius: 9, padding: "7px 12px", color: quickMetaMenuOpen ? accent : bg.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12 }}
              >
                <LucideIcon name="settings-2" size={14} color={quickMetaMenuOpen ? accent : bg.muted} />
                <span>{isRTL ? "خيارات" : "Options"}</span>
              </button>
              <span style={{ fontSize: 11, color: bg.muted }}>
                {(folders || []).find(f => f.id === quickFolderId)?.name || "Inbox"} · {t[quickPriority] || quickPriority} · {t[quickTaskType] || quickTaskType}
              </span>

              {quickDateMenuOpen && (
                <div style={{ position: "absolute", top: "calc(100% + 8px)", left: 0, minWidth: 260, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10, boxShadow: "0 16px 32px #0006", zIndex: 3 }}>
                  <div style={{ fontSize: 11, color: bg.muted, marginBottom: 8 }}>{isRTL ? "تاريخ المهمة" : "Task date"}</div>
                  <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                    <button onClick={() => setQuickDate(TODAY)} style={{ padding: "6px 10px", borderRadius: 999, border: `1px solid ${quickDate === TODAY ? accent : bg.border}`, background: quickDate === TODAY ? accent + "22" : "transparent", color: quickDate === TODAY ? accent : bg.muted, cursor: "pointer", fontSize: 11 }}>{isRTL ? "اليوم" : "Today"}</button>
                    <button onClick={() => setQuickDate(quickTomorrow)} style={{ padding: "6px 10px", borderRadius: 999, border: `1px solid ${quickDate === quickTomorrow ? accent : bg.border}`, background: quickDate === quickTomorrow ? accent + "22" : "transparent", color: quickDate === quickTomorrow ? accent : bg.muted, cursor: "pointer", fontSize: 11 }}>{isRTL ? "غدًا" : "Tomorrow"}</button>
                  </div>
                  <input type="date" value={quickDate} onChange={e => setQuickDate(e.target.value)} style={{ width: "100%", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px", color: bg.text, colorScheme: isDarkHex(bg.bg) ? "dark" : "light" }} />
                </div>
              )}

              {quickMetaMenuOpen && (
                <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 280, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10, boxShadow: "0 16px 32px #0006", zIndex: 3 }}>
                  <div style={{ fontSize: 11, color: bg.muted, marginBottom: 6 }}>{isRTL ? "الأولوية" : "Priority"}</div>
                  <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                    {[{ id: "high", c: "#ef4444", l: t.high }, { id: "medium", c: "#f59e0b", l: t.medium }, { id: "low", c: "#3b82f6", l: t.low }].map(p => (
                      <button key={p.id} onClick={() => setQuickPriority(p.id)} style={{ flex: 1, padding: "6px 8px", borderRadius: 8, border: `1px solid ${quickPriority === p.id ? p.c : bg.border}`, background: quickPriority === p.id ? p.c + "22" : "transparent", color: quickPriority === p.id ? p.c : bg.muted, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{p.l}</button>
                    ))}
                  </div>
                  <div style={{ fontSize: 11, color: bg.muted, marginBottom: 6 }}>{isRTL ? "القسم" : "Folder"}</div>
                  <select value={quickFolderId} onChange={e => setQuickFolderId(e.target.value)} style={{ width: "100%", marginBottom: 10, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px", color: bg.text }}>
                    {(folders || []).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                  <div style={{ fontSize: 11, color: bg.muted, marginBottom: 6 }}>{isRTL ? "النوع" : "Type"}</div>
                  <select value={quickTaskType} onChange={e => setQuickTaskType(e.target.value)} style={{ width: "100%", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px", color: bg.text }}>
                    <option value="personal">{t.personal}</option>
                    <option value="work">{t.work}</option>
                    <option value="study">{t.study}</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
