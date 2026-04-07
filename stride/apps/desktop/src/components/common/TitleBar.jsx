import React, { useState, useEffect } from 'react';

export const TitleBar = ({ cs, accent, t, isRTL, cloudSync, syncIcon, logout, isDemoMode, appIconBtnBase }) => {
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

  return (
    <nav style={{
      height: 32,
      width: '100%',
      background: 'transparent',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 0 0 12px',
      WebkitAppRegion: 'drag',
      userSelect: 'none',
      zIndex: 9999,
      position: 'absolute',
      top: 0,
      left: 0,
      flexShrink: 0
    }}>
      {/* Left side empty to avoid overlap, keeping bar draggable */}
      <div style={{ flex: 1, height: '100%' }} />

      {/* Sync Status and Logout (Integrated) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, WebkitAppRegion: 'no-drag', marginRight: 8 }}>
        <span style={{ fontSize: 13, color: cloudSync?.status === "error" ? "#fca5a5" : cloudSync?.status === "synced" ? "#10b981" : "#94a3b8", display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
          <span style={{ display: "inline-block", animation: cloudSync?.status === "saving" ? "spinSync 1.1s linear infinite" : "none" }}>{syncIcon}</span>
          <span style={{ fontWeight: 600 }}>{cloudSync?.status === "saving" ? "Syncing" : cloudSync?.status === "synced" ? "Synced" : cloudSync?.status === "error" ? "Error" : "Ready"}</span>
        </span>
        
        {!isDemoMode && (
          <button onClick={logout} style={{ background: "transparent", border: "none", color: "#94a3b8", padding: 4, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "color 0.2s" }} onMouseEnter={e => e.currentTarget.style.color = "#fff"} onMouseLeave={e => e.currentTarget.style.color = "#94a3b8"} title="Logout">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
          </button>
        )}
      </div>

      {/* Right: Controls (Standard Right Side) */}
      <div style={{ display: 'flex' }}>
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
