import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const s = ({ size = 18, ...p }: P) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...p,
});

export const IconPlus = (p: P) => (<svg {...s(p)} strokeWidth={2}><path d="M12 5v14M5 12h14" /></svg>);
export const IconMinus = (p: P) => (<svg {...s(p)} strokeWidth={2}><path d="M5 12h14" /></svg>);
export const IconFit = (p: P) => (<svg {...s(p)} strokeWidth={2}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>);
export const IconBack = (p: P) => (<svg {...s(p)} strokeWidth={2}><path d="M15 18l-6-6 6-6" /></svg>);
export const IconChevron = (p: P) => (<svg {...s(p)} strokeWidth={2}><path d="M6 9l6 6 6-6" /></svg>);
export const IconUpload = (p: P) => (<svg {...s(p)}><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5" /><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>);
export const IconMusic = (p: P) => (<svg {...s(p)}><path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /></svg>);
export const IconCopy = (p: P) => (<svg {...s(p)} strokeWidth={2}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a1 1 0 0 1 1-1h10" /></svg>);
export const IconCheck = (p: P) => (<svg {...s(p)} strokeWidth={2.2}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>);
export const IconX = (p: P) => (<svg {...s(p)}><circle cx="12" cy="12" r="9" /><path d="M9 9l6 6M15 9l-6 6" /></svg>);
export const IconRetry = (p: P) => (<svg {...s(p)} strokeWidth={2}><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 5v6h-6" /></svg>);
export const IconMail = (p: P) => (<svg {...s(p)}><path d="M3 7l9 6 9-6" /><rect x="3" y="5" width="18" height="14" rx="2" /></svg>);
export const IconCard = (p: P) => (<svg {...s(p)}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h4" /></svg>);
export const IconMenu = (p: P) => (<svg {...s(p)} strokeWidth={2}><path d="M4 7h16M4 12h16M4 17h16" /></svg>);
export const IconClose = (p: P) => (<svg {...s(p)} strokeWidth={2}><path d="M6 6l12 12M18 6L6 18" /></svg>);
export const IconGrid = (p: P) => (<svg {...s(p)}><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></svg>);
export const IconList = (p: P) => (<svg {...s(p)}><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg>);
export const IconBars = (p: P) => (<svg {...s(p)}><path d="M5 20V10M12 20V4M19 20v-7" /></svg>);
export const IconSliders = (p: P) => (<svg {...s(p)}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>);
export const IconLines = (p: P) => (<svg {...s(p)}><path d="M5 6h14M5 10h14M5 14h10M5 18h7" /></svg>);
export const IconDoc = (p: P) => (<svg {...s(p)}><path d="M7 3h7l4 4v14H7z" /><path d="M10 12h5M10 16h5" /></svg>);
export const IconBranch = (p: P) => (<svg {...s(p)}><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M8.3 11l7.4-4M8.3 13l7.4 4" /></svg>);
export const IconChecklist = (p: P) => (<svg {...s(p)}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8.5 12l2.5 2.5L16 9.5" /></svg>);
