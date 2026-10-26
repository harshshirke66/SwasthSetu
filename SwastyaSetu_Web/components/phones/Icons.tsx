/** Minimal Ionicons-style SVGs for phone demos */

type IconProps = { size?: number; color?: string; className?: string };

export function IconPeople({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M16 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3ZM8 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3ZM8.2 13.2c-2.5.3-4.2 1.5-4.2 3.3V19h8.4v-2.5c0-1.5-1.2-2.7-4.2-3.3ZM15.8 13.2c-.4 0-.8 0-1.2.1 1.3.7 2.1 1.8 2.1 3.2V19H21v-2.5c0-1.8-1.7-3-5.2-3.3Z"
        fill={color}
      />
    </svg>
  );
}

export function IconCalendar({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7 3v2M17 3v2M4 9h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconHeart({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 20s-7-4.4-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.8C19 15.6 12 20 12 20Z"
        fill={color}
      />
    </svg>
  );
}

export function IconCall({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7.5 3.5 10 6.2l-1.7 2.1a12.5 12.5 0 0 0 5.4 5.4l2.1-1.7 2.7 2.5-1.2 1.3A4 4 0 0 1 14 17.5C8.2 17.5 3.5 12.8 3.5 7a4 4 0 0 1 2.7-3.8L7.5 3.5Z"
        fill={color}
      />
    </svg>
  );
}

export function IconLocation({ size = 14, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z"
        stroke={color}
        strokeWidth="2"
      />
      <circle cx="12" cy="10" r="2.2" fill={color} />
    </svg>
  );
}

export function IconShield({ size = 14, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3 5 6v5c0 5 3 8.5 7 10 4-1.5 7-5 7-10V6l-7-3Z"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="m9.5 12 1.8 1.8 3.7-3.8" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IconCheck({ size = 14, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" fill={color} />
      <path d="m8.5 12.2 2.3 2.3 4.7-4.8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IconHome({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-8.5Z"
        fill={color}
      />
    </svg>
  );
}

export function IconClipboard({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 4h6v2H9V4Zm-2 2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-1"
        stroke={color}
        strokeWidth="2"
      />
      <path d="M9 12h6M9 16h4" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IconRupee({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7 6h10M7 10h10M7 6c4 0 6 2 6 5s-2 5-6 5H9l6 5"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconGlobe({ size = 14, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2" />
      <path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" stroke={color} strokeWidth="1.6" />
    </svg>
  );
}

export function IconMap({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="m3 7 6-2 6 2 6-2v14l-6 2-6-2-6 2V7Z"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M9 5v14M15 7v14" stroke={color} strokeWidth="2" />
    </svg>
  );
}

export function IconAlert({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 4 3 20h18L12 4Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 10v5M12 17.5v.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IconPersonAdd({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="10" cy="8" r="3.5" stroke={color} strokeWidth="2" />
      <path d="M3.5 19c.8-3 3-4.5 6.5-4.5s5.7 1.5 6.5 4.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <path d="M18 8v6M15 11h6" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IconChevron({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="m9 6 6 6-6 6" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconTime({ size = 13, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8.5" stroke={color} strokeWidth="2" />
      <path d="M12 7.5V12l3 2" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IconSettings({ size = 10, color = "#fff" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="3" fill={color} />
      <path
        d="M12 2.5v2.2M12 19.3V21.5M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12H21.5M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
