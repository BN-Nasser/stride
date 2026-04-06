import { TrashIcon, LucideIcon } from "../icons/Icons";

export default function TaskAddBar({
  bg, bgBorder22, accent, t, isRTL, isMobile,
  title, setTitle, addTask, folderId, setFolderId, folders,
  priority, setPriority, taskType, setTaskType,
  startDate, setStartDate, dueDate, setDueDate, dueTime, setDueTime,
  repeat, setRepeat, reminder, setReminder, reminder2, setReminder2,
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
  quickMetaMenuOpen, setQuickMetaMenuOpen, TODAY, quickTomorrow, uiMode
}) {
  return (
    <>
      {/* Add Task Bar */}
      <div style={{ background: bg.card, border: `1px solid ${bg.border}22`, borderRadius: 12, padding: "10px 12px", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <LucideIcon name="plus" size={18} color={bg.muted} />
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => e.key === "Enter" && addTask()}
            placeholder={`${t.addTask}...`}
            style={{ flex: 1, background: "transparent", border: "none", color: bg.text, outline: "none", fontSize: 15, padding: "4px 0" }}
          />
          {uiMode === "pro" && <select value={folderId} onChange={e => setFolderId(e.target.value)} style={{ ...fieldStyle, padding: "5px 8px", fontSize: 13, maxWidth: 130, background: "transparent", border: "none", color: bg.muted }}>
            {(folders || []).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>}
          {uiMode === "pro" && <select value={priority} onChange={e => setPriority(e.target.value)} style={{ ...fieldStyle, padding: "5px 8px", fontSize: 13, maxWidth: 100, background: "transparent", border: "none", color: bg.muted }}>
            <option value="low">{t.low}</option><option value="medium">{t.medium}</option><option value="high">{t.high}</option>
          </select>}
          <button onClick={() => setAdvancedOpen(v => !v)} title={advancedOpen ? t.hideOptions : t.moreOptions} style={{ ...iconBtnBase, width: 32, height: 32, color: advancedOpen ? accent : bg.muted }}>
            <LucideIcon name="more-horizontal" size={16} />
          </button>
        </div>
        {advancedOpen && (
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${bg.border}22`, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 6 }}>
            <select value={taskType} onChange={e => setTaskType(e.target.value)} style={fieldStyle}>
              <option value="personal">{t.personal}</option><option value="work">{t.work}</option><option value="study">{t.study}</option>
            </select>
            <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={fieldStyle} />
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} placeholder={t.startDate} style={fieldStyle} />
            <input type="time" value={dueTime} onChange={e => setDueTime(e.target.value)} style={fieldStyle} />
            <select value={repeat} onChange={e => setRepeat(e.target.value)} style={fieldStyle}>
              <option value="none">{t.noRepeat}</option><option value="daily">{t.daily}</option><option value="weekdays">{t.weekdays}</option><option value="weekly">{t.weekly}</option><option value="monthly">{t.monthly}</option>
            </select>
            <select value={reminder} onChange={e => setReminder(e.target.value)} style={fieldStyle}>
              <option value="none">{t.noReminder}</option><option value="at_time">{t.atTime}</option><option value="15m">{t.before15}</option><option value="60m">{t.before60}</option><option value="1d">{t.beforeDay}</option>
            </select>
            <select value={reminder2} onChange={e => setReminder2(e.target.value)} style={fieldStyle}>
              <option value="none">{t.noReminder}</option><option value="at_time">{t.atTime}</option><option value="15m">{t.before15}</option><option value="60m">{t.before60}</option><option value="1d">{t.beforeDay}</option>
            </select>
            <select value={reminderChannel} onChange={e => setReminderChannel(e.target.value)} style={fieldStyle}>
              <option value="notification">In-app</option><option value="voice">Voice</option><option value="silent">Silent</option>
            </select>
            <select value={reminderSound} onChange={e => setReminderSound(e.target.value)} style={fieldStyle}>
              <option value="tick">Tick</option><option value="soft">Soft Bell</option><option value="focus">Focus</option><option value="urgent">Urgent</option><option value="silent">Silent</option>
            </select>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: bg.muted, padding: "0 4px" }}>
              <input type="checkbox" checked={constantReminder} onChange={e => setConstantReminder(e.target.checked)} />
              <span>{isRTL ? "تذكير مستمر" : "Constant reminder"}</span>
            </label>
            <input type="number" min="0" max="600" value={estimateMin} onChange={e => setEstimateMin(e.target.value)} placeholder={t.estimate + " (min)"} style={fieldStyle} />
            <input value={tagsInput} onChange={e => setTagsInput(e.target.value)} placeholder={t.tags} style={fieldStyle} />
            <input value={subtaskInput} onChange={e => setSubtaskInput(e.target.value)} placeholder={t.subtaskHint || "Subtasks (| separated)"} style={fieldStyle} />
            <input value={location} onChange={e => setLocation(e.target.value)} placeholder={t.location || "Location"} style={fieldStyle} />
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder={t.taskNotes || "Notes..."} style={{ ...fieldStyle, gridColumn: "1 / -1", resize: "vertical" }} />
          </div>
        )}
      </div>

      {/* Floating Add Task */}
      <button
        onClick={() => setQuickAddOpen(true)}
        title={t.addTask}
        style={{
          position: "fixed",
          bottom: 82,
          [isRTL ? "left" : "right"]: 18,
          width: 56,
          height: 56,
          borderRadius: "50%",
          border: "none",
          background: `linear-gradient(135deg,${accent},${accent}cc)`,
          color: "#fff",
          cursor: "pointer",
          boxShadow: `0 10px 24px ${accent}66, 0 0 0 1px ${accent}88 inset`,
          zIndex: 160,
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <LucideIcon name="plus" size={28} color="#fff" strokeWidth={3} />
      </button>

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
              <input autoFocus value={quickTitle} onChange={e => setQuickTitle(e.target.value)} onKeyDown={e => e.key === "Enter" && quickAddTask()} placeholder={t.taskTitle} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "10px", color: bg.text, outline: "none" }} />
              <button onClick={quickAddTask} style={{ background: accent, border: "none", borderRadius: 9, color: "#fff", padding: "0 14px", fontWeight: 700, cursor: "pointer" }}>{t.addTask}</button>
            </div>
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
