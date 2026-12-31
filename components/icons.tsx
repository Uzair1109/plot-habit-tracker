import type { SVGProps } from "react";

const PATHS = {
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  moon: "M20.4 14.2A8.6 8.6 0 0 1 9.8 3.6 8.6 8.6 0 1 0 20.4 14.2Z",
  leaf: "M20 4c-8 0-14 3.4-14 9.5A5.5 5.5 0 0 0 11.5 19C17.6 19 20 12 20 4ZM4 21c2.2-5.4 5.8-8.7 11.5-10.5",
  calendar: "M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM4 10h16M8 3v4M16 3v4",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3.2 2",
  timer: "M12 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 10v4l2.4 1.6M9 2h6M12 2v4M19 6l1.5 1.5",
  target: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z",
  wallet: "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7ZM4 8h16M15 12h5v4h-5a2 2 0 0 1 0-4Z",
  image: "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM4 16l5-5 4 4 3-3 4 4M9 9.5a1 1 0 1 0 0 .01",
  sparkles: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16ZM5 3l.6 1.6L7 5l-1.4.4L5 7l-.6-1.6L3 5l1.4-.4L5 3Z",
  check: "M5 12.5l4.2 4.2L19 7",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  x: "M6 6l12 12M18 6L6 18",
  chevronDown: "M6 9l6 6 6-6",
  chevronLeft: "M15 6l-6 6 6 6",
  chevronRight: "M9 6l6 6-6 6",
  arrowRight: "M4 12h16M14 6l6 6-6 6",
  arrowUpRight: "M7 17L17 7M8 7h9v9",
  arrowDownRight: "M7 7l10 10M17 8v9H8",
  droplet: "M12 3s6 6.2 6 11a6 6 0 0 1-12 0c0-4.8 6-11 6-11ZM9 14a3 3 0 0 0 3 3",
  heart: "M12 20s-7.5-4.4-7.5-10.1A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 7.5 2.9C19.5 15.6 12 20 12 20Z",
  cloudRain: "M7 15a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17.4 9 3.5 3.5 0 0 1 17 16M8 19l-1 2M12 19l-1 2M16 19l-1 2",
  play: "M8 5.5v13l11-6.5-11-6.5Z",
  pause: "M8 5v14M16 5v14",
  rotate: "M4 4v6h6M4.5 10a8 8 0 1 1 2 7.5",
  skip: "M6 6l9 6-9 6V6ZM18 6v12",
  maximize: "M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5",
  minimize: "M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5",
  panelRight: "M4 4h16v16H4V4ZM14 4v16",
  star: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  pencil: "M4 20l4.2-1L19 8.2 15.8 5 5 15.8 4 20ZM13.8 7l3.2 3.2",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5L20 20",
  flag: "M6 21V4M6 4h11l-2 4 2 4H6",
  briefcase: "M4 8h16v11H4V8ZM9 8V5h6v3M4 13h16",
  dumbbell: "M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12M1.5 10v4M22.5 10v4",
  bookOpen: "M12 6C9.5 4.4 6.5 4 3.5 4.5V19c3-.5 6-.1 8.5 1.5 2.5-1.6 5.5-2 8.5-1.5V4.5C17.5 4 14.5 4.4 12 6ZM12 6v14.5",
  palette: "M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 0-4H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 21 8.5C21 5.4 17 3 12 3ZM7.5 10a1 1 0 1 0 0 .01M10 7a1 1 0 1 0 0 .01M15 7.5a1 1 0 1 0 0 .01",
  logout: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2ZM10 21h4",
  flame: "M12 3c1 4-3 5-3 8.5a3 3 0 0 0 6 0c0-1.5-.6-2.5-.6-2.5 2.4 1.4 3.6 3.2 3.6 5.5a6 6 0 0 1-12 0C6 9 10.5 6.5 12 3Z",
  layers: "M12 3l9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v6M12 7.5v.2",
  undo: "M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10h-1",
  volume: "M4 10v4h3l5 4V6L7 10H4ZM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11",
  quote: "M5 11h5v6H4v-5c0-4 2-6 5-7M15 11h5v6h-6v-5c0-4 2-6 5-7",
  home: "M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5",
  mapPin: "M12 21s7-5.8 7-11a7 7 0 1 0-14 0c0 5.2 7 11 7 11ZM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z",
  lock: "M6 11h12v9H6v-9ZM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 15v2",
  trendDown: "M4 7l6 6 4-4 6 6M15 15h5v-5",
  trendUp: "M4 17l6-6 4 4 6-6M15 9h5v5",
  grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name, className = "h-4 w-4", strokeWidth = 1.7, title, ...rest
}: { name: IconName; className?: string; strokeWidth?: number; title?: string } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden={title ? undefined : true} role={title ? "img" : undefined} {...rest}>
      {title ? <title>{title}</title> : null}
      <path d={PATHS[name]} />
    </svg>
  );
}

export function MorphIcon({ on, a, b, className = "" }: { on: boolean; a: IconName; b: IconName; className?: string }) {
  return (
    <span className={`icon-swap ${className}`} aria-hidden="true">
      <Icon name={a} data-on={!on} className="h-full w-full" />
      <Icon name={b} data-on={on} className="h-full w-full" />
    </span>
  );
}
