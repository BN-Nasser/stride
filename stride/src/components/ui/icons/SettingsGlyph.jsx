import { MoreIcon } from "./MoreIcon";

export function SettingsGlyph({ icon, size = 14, color = "currentColor" }) {
  const common = { stroke: color, strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", fill: "none" };
  switch (icon) {
    case "account":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="8" r="3.2" {...common} /><path d="M5 19C5 15.8 7.8 14 12 14C16.2 14 19 15.8 19 19" {...common} /></svg>;
    case "premium":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4 8L8.5 12L12 6L15.5 12L20 8L18.5 18H5.5L4 8Z" {...common} /></svg>;
    case "features":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M9 4H4V9H9V4Z" {...common} /><path d="M20 4H15V9H20V4Z" {...common} /><path d="M9 15H4V20H9V15Z" {...common} /><path d="M20 15H15V20H20V15Z" {...common} /></svg>;
    case "smartlist":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 6H20" {...common} /><path d="M8 12H20" {...common} /><path d="M8 18H20" {...common} /><circle cx="4.5" cy="6" r="1" fill={color} /><circle cx="4.5" cy="12" r="1" fill={color} /><circle cx="4.5" cy="18" r="1" fill={color} /></svg>;
    case "notifications":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M6 16H18L16.8 14V10.2C16.8 7.45 14.75 5.2 12 5.2C9.25 5.2 7.2 7.45 7.2 10.2V14L6 16Z" {...common} /><path d="M10 18C10.4 19.1 11.1 19.7 12 19.7C12.9 19.7 13.6 19.1 14 18" {...common} /></svg>;
    case "datetime":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="7" {...common} /><path d="M12 8V12L14.8 13.8" {...common} /></svg>;
    case "appearance":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M12 4C7.6 4 4 7.6 4 12C4 16.4 7.6 20 12 20C13.7 20 15 18.7 15 17C15 16.2 14.7 15.5 14.3 14.9C13.9 14.4 13.6 13.9 13.6 13.2C13.6 11.8 14.7 10.7 16.1 10.7H18.1C19.6 10.7 20.8 9.5 20.8 8C20.8 5.8 16.6 4 12 4Z" {...common} /><circle cx="8" cy="10" r="1" fill={color} /><circle cx="10" cy="7.5" r="1" fill={color} /></svg>;
    case "more":
      return <MoreIcon size={size} color={color} />;
    case "integrations":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M7.5 9.5L4.5 12L7.5 14.5" {...common} /><path d="M16.5 9.5L19.5 12L16.5 14.5" {...common} /><path d="M10.2 17L13.8 7" {...common} /></svg>;
    case "collaborate":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="8" cy="8" r="2.5" {...common} /><circle cx="16" cy="9.5" r="2.5" {...common} /><path d="M3.8 18C4.5 15.8 6.2 14.6 8.5 14.6C10.8 14.6 12.4 15.8 13.1 18" {...common} /><path d="M12.5 18C13.1 16.5 14.3 15.6 16 15.6C17.7 15.6 18.9 16.5 19.5 18" {...common} /></svg>;
    case "shortcuts":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="3.8" y="6" width="16.4" height="12" rx="2.2" {...common} /><path d="M7 10H9" {...common} /><path d="M11 10H13" {...common} /><path d="M15 10H17" {...common} /><path d="M7 14H14" {...common} /></svg>;
    case "about":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="8" {...common} /><path d="M12 10V16" {...common} /><circle cx="12" cy="7.4" r="1" fill={color} /></svg>;
    case "calendar":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="4" y="6" width="16" height="14" rx="2" {...common} /><path d="M8 4V8" {...common} /><path d="M16 4V8" {...common} /><path d="M4 10H20" {...common} /></svg>;
    case "today":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" {...common} /><path d="M8 3V7" {...common} /><path d="M16 3V7" {...common} /><path d="M4 10H20" {...common} /></svg>;
    case "tasks":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 7H20" {...common} /><path d="M8 12H20" {...common} /><path d="M8 17H20" {...common} /><path d="M4 7L5.4 8.4L7 6.8" {...common} /><path d="M4 12L5.4 13.4L7 11.8" {...common} /></svg>;
    case "notes":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M7 4H15L19 8V20H7Z" {...common} /><path d="M15 4V8H19" {...common} /><path d="M10 12H16" {...common} /><path d="M10 15H16" {...common} /></svg>;
    case "settings":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="3" {...common} /><path d="M19 12C19 11.5 18.9 11 18.8 10.6L20.4 9.4L18.8 6.6L16.9 7.2C16.2 6.6 15.4 6.2 14.5 6L14.2 4H9.8L9.5 6C8.6 6.2 7.8 6.6 7.1 7.2L5.2 6.6L3.6 9.4L5.2 10.6C5.1 11 5 11.5 5 12C5 12.5 5.1 13 5.2 13.4L3.6 14.6L5.2 17.4L7.1 16.8C7.8 17.4 8.6 17.8 9.5 18L9.8 20H14.2L14.5 18C15.4 17.8 16.2 17.4 16.9 16.8L18.8 17.4L20.4 14.6L18.8 13.4C18.9 13 19 12.5 19 12Z" {...common} /></svg>;
    case "cloud":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M7.5 18H16.5C18.4 18 20 16.4 20 14.5C20 12.8 18.8 11.3 17.2 10.9C16.7 8.7 14.8 7 12.5 7C10.4 7 8.6 8.4 8 10.4C6.1 10.5 4.6 12 4.6 13.9C4.6 16.1 5.8 18 7.5 18Z" {...common} /></svg>;
    case "link":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M10 13L14 9" {...common} /><path d="M8.2 15.2L6.5 16.9C5.1 18.3 2.9 18.3 1.5 16.9C0.1 15.5 0.1 13.3 1.5 11.9L4.7 8.7C6.1 7.3 8.3 7.3 9.7 8.7" {...common} /><path d="M14.3 15.3C15.7 16.7 17.9 16.7 19.3 15.3L22.5 12.1C23.9 10.7 23.9 8.5 22.5 7.1C21.1 5.7 18.9 5.7 17.5 7.1L15.8 8.8" {...common} /></svg>;
    case "language":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="8" {...common} /><path d="M4 12H20" {...common} /><path d="M12 4C14.5 6.2 16 9 16 12C16 15 14.5 17.8 12 20" {...common} /><path d="M12 4C9.5 6.2 8 9 8 12C8 15 9.5 17.8 12 20" {...common} /></svg>;
    default:
      return <MoreIcon size={size} color={color} />;
  }
}
