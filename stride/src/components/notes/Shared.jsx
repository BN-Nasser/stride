import React from "react";
import { LucideIcon } from "../icons/Icons.jsx";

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
  <LucideIcon name="folder" size={size} color={color || "#3b82f6"} />
);
