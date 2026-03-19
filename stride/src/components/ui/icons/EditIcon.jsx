export function EditIcon({ size = 12, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4 20H8L18.2 9.8C18.6418 9.35817 18.6418 8.64183 18.2 8.2L15.8 5.8C15.3582 5.35817 14.6418 5.35817 14.2 5.8L4 16V20Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M13 7L17 11" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
