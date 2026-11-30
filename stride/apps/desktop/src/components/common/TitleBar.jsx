import React, { useState, useEffect } from 'react';

export const TitleBar = ({ cs, accent, t, isRTL, cloudSync, logout, isDemoMode, isDirty, manualSync, appIconBtnBase, signedIn = true }) => {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    if (window.electron && window.electron.windowControls) {
      const cleanup = window.electron.windowControls.onMaximizedChange((state) => {
        setIsMaximized(state);
      });
      return cleanup;
    }
  }, []);

  const handleMinimize = () => window.electron?.windowControls.minimize();
  const handleMaximize = () => window.electron?.windowControls.toggleMaximize();
  const handleClose = () => window.electron?.windowControls.close();

  const buttonStyle = {
    width: 48,
    height: 32,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: 'none',
    background: 'transparent',
    color: 'var(--text-primary)',
    transition: 'background 0.2s',
    WebkitAppRegion: 'no-drag',
    cursor: 'pointer',
    opacity: 0.9,
    flexShrink: 0
  };

  const localOnly = !signedIn;
  const syncColor = localOnly ? "#94a3b8" : cloudSync?.status === "conflict" || cloudSync?.status === "error"
    ? "#f87171"
    : isDirty
    ? "#fbbf24"
    : cloudSync?.status === "error"
    ? "#fca5a5"
    : cloudSync?.status === "synced"
      ? "#34d399"
      : "#94a3b8";

  const syncText = localOnly ? "Local only" : cloudSync?.status === "conflict"
    ? "Sync paused: choose"
    : cloudSync?.status === "error"
    ? "Not synced (error)"
    : isDirty
    ? "Unsaved"
    : cloudSync?.status === "saving"
    ? "Syncing"
    : cloudSync?.status === "synced"
      ? "Synced"
      : cloudSync?.status === "error"
        ? "Error"
        : "Ready";

  const isSyncing = cloudSync?.status === "saving";

  const onSyncClick = () => {
    if (!isDirty || isSyncing) return;
    manualSync?.();
  };

  return (
    <nav style={{
      height: 32,
      width: '100%',
      background: cs.isLight ? `linear-gradient(180deg, ${cs.surface}, ${cs.bg})` : 'linear-gradient(180deg, rgba(7,10,16,0.9), rgba(8,11,18,0.62))',
      borderBottom: `1px solid ${cs.border}3a`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 0 0 12px',
      WebkitAppRegion: 'drag',
      userSelect: 'none',
      zIndex: 9999,
      position: 'relative',
      flexShrink: 0
    }}>
      {/* Left side empty to avoid overlap, keeping bar draggable */}
      <div style={{ flex: 1, height: '100%' }} />

      {/* Sync Status and Logout (Integrated) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, WebkitAppRegion: 'no-drag', marginRight: 10 }}>
        <span style={{ fontSize: 12, color: syncColor, display: "flex", alignItems: "center", gap: 7, whiteSpace: "nowrap", background: "linear-gradient(145deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))", border: `1px solid ${syncColor}33`, borderRadius: 999, padding: "4px 10px", boxShadow: `0 0 20px ${syncColor}18` }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: syncColor, boxShadow: `0 0 10px ${syncColor}` }} />
          <button
            type="button"
            onClick={onSyncClick}
            disabled={localOnly || !isDirty || isSyncing}
            title={localOnly ? "Sign in to sync" : "Sync now"}
            style={{
              width: 18,
              height: 18,
              padding: 0,
              border: "none",
              background: "transparent",
              color: syncColor,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: !isDirty || isSyncing ? "default" : "pointer",
              opacity: !isDirty && !isSyncing ? 0.75 : 1,
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ animation: isSyncing ? "spinSync 1.1s linear infinite" : "none" }}
            >
              <path d="M21 2v6h-6" />
              <path d="M3 22v-6h6" />
              <path d="M21 8a9 9 0 0 0-15-3l-3 3" />
              <path d="M3 16a9 9 0 0 0 15 3l3-3" />
            </svg>
          </button>
          <span style={{ fontWeight: 700, letterSpacing: 0.2 }} title={localOnly ? "Data is saved on this device only. Sign in under Settings > Account to sync." : cloudSync?.status === "error" ? (cloudSync?.error || "Sync failed. Your data is safe on this device.") : cloudSync?.status === "conflict" ? "Cloud and this device differ. Nothing is syncing until you choose." : undefined}>{localOnly ? (isRTL ? "محلي فقط" : "Local only") : cloudSync?.status === "conflict" ? (isRTL ? "المزامنة متوقفة: اختر" : "Sync paused: choose") : cloudSync?.status === "error" ? (isRTL ? "لم تتم المزامنة (خطأ)" : "Not synced (error)") : `cloud ${syncText}`}</span>
        </span>
        
        {!isDemoMode && (
          <button onClick={logout} style={{ background: "transparent", border: `1px solid ${cs.border}66`, borderRadius: 8, color: "#94a3b8", padding: 4, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }} onMouseEnter={e => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = `${accent}88`; e.currentTarget.style.background = `${accent}1a`; }} onMouseLeave={e => { e.currentTarget.style.color = "#94a3b8"; e.currentTarget.style.borderColor = `${cs.border}66`; e.currentTarget.style.background = "transparent"; }} title="Logout">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
          </button>
        )}
      </div>

      {/* Right: Controls (Standard Right Side) */}
      <div style={{ display: 'flex', borderInlineStart: `1px solid ${cs.border}33` }}>
        <button 
          onClick={handleMinimize}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          style={buttonStyle}
          title="Minimize"
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/></svg>
        </button>
        
        <button 
          onClick={handleMaximize}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          style={buttonStyle}
          title="Maximize"
        >
          {isMaximized ? (
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>
          ) : (
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>
          )}
        </button>
        
        <button 
          onClick={handleClose}
          onMouseEnter={e => { e.currentTarget.style.background = '#e81123'; e.currentTarget.style.color = '#fff'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#fff'; }}
          style={buttonStyle}
          title="Close"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    </nav>
  );
};

