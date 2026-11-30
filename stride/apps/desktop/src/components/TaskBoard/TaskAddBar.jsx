import { TrashIcon, LucideIcon } from "../icons/Icons";
import RepeatEditor from "./RepeatEditor";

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
  smartQuickAdd, quickSegments, quickDisabledKinds, cancelQuickKind, restoreQuickKind
}) {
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
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            <span style={{ ...metaChipBase, background: bg.surface + "cc", color: bg.muted, border: `1px solid ${bg.border}66` }}>
              <LucideIcon name="sparkles" size={14} color={accent} />
              <span>{isRTL ? "بلس" : "Plus"}</span>
            </span>
            <button onClick={() => setAdvancedOpen(v => !v)} title={advancedOpen ? t.hideOptions : t.moreOptions} style={{ ...metaChipBase, background: advancedOpen ? accent + "18" : bg.surface, border: `1px solid ${advancedOpen ? accent + "55" : bg.border}66`, color: advancedOpen ? accent : bg.text }}>
              <LucideIcon name="settings-2" size={14} color={advancedOpen ? accent : bg.muted} />
              <span>{advancedOpen ? (isRTL ? "إخفاء" : "Hide") : (isRTL ? "تفاصيل" : "Details")}</span>
            </button>
          </div>
        </div>

        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 18, background: `linear-gradient(145deg, ${bg.bg}cc, ${bg.surface}dd)`, border: `1px solid ${bg.border}66`, boxShadow: `inset 0 1px 0 ${bg.card}88` }}>
          <div style={{ width: 40, height: 40, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", background: `linear-gradient(145deg, ${accent}22, ${accent}0f)`, border: `1px solid ${accent}26`, flexShrink: 0, boxShadow: `0 10px 24px ${accent}12` }}>
            <LucideIcon name="plus" size={18} color={accent} />
          </div>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => e.key === "Enter" && addTask()}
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
          <div style={{ marginTop: 10, paddingTop: 12, borderTop: `1px solid ${bg.border}22`, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 8 }}>
            <select value={taskType} onChange={e => setTaskType(e.target.value)} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }}>
              <option value="personal">{t.personal}</option><option value="work">{t.work}</option><option value="study">{t.study}</option>
            </select>
            <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }} />
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} placeholder={t.startDate} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }} />
            <input type="time" value={dueTime} onChange={e => setDueTime(e.target.value)} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }} />
            {!repeatRule && (
            <select value={repeat} onChange={e => setRepeat(e.target.value)} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }}>
              <option value="none">{t.noRepeat}</option><option value="daily">{t.daily}</option><option value="weekdays">{t.weekdays}</option><option value="weekly">{t.weekly}</option><option value="monthly">{t.monthly}</option>
            </select>
            )}
            <select value={reminder} onChange={e => setReminder(e.target.value)} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }}>
              <option value="none">{t.noReminder}</option><option value="at_time">{t.atTime}</option><option value="15m">{t.before15}</option><option value="60m">{t.before60}</option><option value="1d">{t.beforeDay}</option>
            </select>
            <select value={reminder2} onChange={e => setReminder2(e.target.value)} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }}>
              <option value="none">{t.noReminder}</option><option value="at_time">{t.atTime}</option><option value="15m">{t.before15}</option><option value="60m">{t.before60}</option><option value="1d">{t.beforeDay}</option>
            </select>
            <select value={reminderChannel} onChange={e => setReminderChannel(e.target.value)} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }}>
              <option value="notification">In-app</option><option value="voice">Voice</option><option value="silent">Silent</option>
            </select>
            <select value={reminderSound} onChange={e => setReminderSound(e.target.value)} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }}>
              <option value="tick">Tick</option><option value="soft">Soft Bell</option><option value="focus">Focus</option><option value="urgent">Urgent</option><option value="silent">Silent</option>
            </select>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: bg.muted, padding: "0 8px", borderRadius: 14, background: bg.surface, border: `1px solid ${bg.border}66`, minHeight: 44 }}>
              <input type="checkbox" checked={constantReminder} onChange={e => setConstantReminder(e.target.checked)} />
              <span>{isRTL ? "تذكير مستمر" : "Constant reminder"}</span>
            </label>
            <input type="number" min="0" max="600" value={estimateMin} onChange={e => setEstimateMin(e.target.value)} placeholder={t.estimate + " (min)"} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }} />
            <input value={tagsInput} onChange={e => setTagsInput(e.target.value)} placeholder={t.tags} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }} />
            <input value={subtaskInput} onChange={e => setSubtaskInput(e.target.value)} placeholder={t.subtaskHint || "Subtasks (| separated)"} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }} />
            <input value={location} onChange={e => setLocation(e.target.value)} placeholder={t.location || "Location"} style={{ ...fieldStyle, background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }} />
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder={t.taskNotes || "Notes..."} style={{ ...fieldStyle, gridColumn: "1 / -1", resize: "vertical", background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 14, padding: "10px 12px" }} />
            <RepeatEditor value={repeatRule} onChange={setRepeatRule} baseDate={dueDate} bg={bg} accent={accent} lang={isRTL ? "ar" : "en"} />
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
              <input autoFocus value={quickTitle} onChange={e => setQuickTitle(e.target.value)} onKeyDown={e => e.key === "Enter" && quickAddTask()} placeholder={smartQuickAdd ? (isRTL ? "مثال: تقرير غدًا 5م أولوية عالية #عمل" : "e.g. report tomorrow 5pm high priority #work") : t.taskTitle} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "10px", color: bg.text, outline: "none" }} />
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
                  <input type="date" value={quickDate} onChange={e => setQuickDate(e.target.value)} style={{ width: "100%", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px", color: bg.text }} />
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
