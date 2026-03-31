import React from "react";

export const GlassPanel = ({ children, style, ...props }) => (
  <div 
    style={{ 
      background: "rgba(255, 255, 255, 0.03)", 
      backdropFilter: "blur(12px)", 
      WebkitBackdropFilter: "blur(12px)", 
      border: "1px solid rgba(255, 255, 255, 0.08)", 
      borderRadius: 16, 
      boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.2)",
      ...style 
    }} 
    {...props}
  >
    {children}
  </div>
);

export const FolderIcon = ({ color, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
    <path d="M10 4H4C2.89 4 2.01 4.89 2.01 6L2 18C2 19.11 2.89 20 4 20H20C21.11 20 22 19.11 22 18V8C22 6.89 21.11 6 20 6H12L10 4Z" 
      fill={color || "#3b82f6"} fillOpacity="0.9" />
    <path d="M10 4L12 6H20C21.11 6 22 6.89 22 8V9H2L2.01 6C2.01 4.89 2.89 4 4 4H10Z" 
      fill="white" fillOpacity="0.2" />
  </svg>
);
