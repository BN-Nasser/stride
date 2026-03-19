export function TrashIcon({ size = 12, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4 7H20" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9 7V5.8C9 5.35817 9.35817 5 9.8 5H14.2C14.6418 5 15 5.35817 15 5.8V7" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7.5 9L8.1 18.2C8.13531 18.7413 8.58471 19.16 9.12721 19.16H14.8728C15.4153 19.16 15.8647 18.7413 15.9 18.2L16.5 9" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M10.5 11.2V16" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M13.5 11.2V16" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
