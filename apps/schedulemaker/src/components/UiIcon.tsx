// Icons for the app's own buttons — not the sheet's. Stroked in currentColor
// so a button's text colour is the icon's, disabled state included.

const base = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: "false" as const,
};

export function AdminIcon() {
  return (
    <svg {...base} width={18} height={18}>
      <path d="M12 2 3.5 5.5V11c0 5.2 3.7 8.7 8.5 11 4.8-2.3 8.5-5.8 8.5-11V5.5Z" />
      <path d="m8.5 12 2.4 2.4 4.8-5" />
    </svg>
  );
}

export function ShoppingBagIcon() {
  return (
    <svg {...base}>
      <path d="M5 8h14l1.5 13h-17L5 8Z" />
      <path d="M8.5 11V6a3.5 3.5 0 0 1 7 0v5" />
    </svg>
  );
}

/** Three dots: there is more to do with this. */
export function MoreIcon() {
  return (
    <svg {...base} width={18} height={18}>
      <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} />
    </svg>
  );
}

/** Two sheets, one behind the other. */
export function CopyIcon() {
  return (
    <svg {...base}>
      <rect x="9" y="9" width="11" height="11" rx="2.5" />
      <path d="M15 5.5A1.5 1.5 0 0 0 13.5 4H5.5A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15" />
    </svg>
  );
}

export function TrashIcon() {
  return (
    <svg {...base}>
      <path d="M4 7h16M9.5 7V4h5v3M6.5 7l1 13h9l1-13M10.5 11v5M13.5 11v5" />
    </svg>
  );
}

/** A printer: paper in, paper out. */
export function PrintIcon() {
  return (
    <svg {...base}>
      <path d="M7 9V4h10v5" />
      <rect x="3" y="9" width="18" height="8" rx="2" />
      <path d="M7 14h10v6H7z" />
    </svg>
  );
}

/** A die showing five: chance. */
export function DiceIcon() {
  return (
    <svg {...base}>
      <rect x="4" y="4" width="16" height="16" rx="3.5" />
      <path d="M8.6 8.6h.01M15.4 8.6h.01M12 12h.01M8.6 15.4h.01M15.4 15.4h.01" strokeWidth={2.4} />
    </svg>
  );
}

/** A circled "i": something worth knowing, not something wrong. */
export function InfoIcon() {
  return (
    <svg {...base}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.7h.01" />
    </svg>
  );
}

/** An arrow coming round to where it started. */
export function RestartIcon() {
  return (
    <svg {...base}>
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M4 4v4.5h4.5" />
    </svg>
  );
}

/** One thing going out to several: the usual share mark. */
export function ShareIcon() {
  return (
    <svg {...base}>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M8.2 10.9l7.6-3.8M8.2 13.1l7.6 3.8" />
    </svg>
  );
}

/** A page with its corner folded and an arrow down into it: a file to keep. */
export function PdfIcon() {
  return (
    <svg {...base}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M12 11v6m-2.5-2.5L12 17l2.5-2.5" />
    </svg>
  );
}

/** A page slid into a folder: kept, to be found again. */
export function SaveIcon() {
  return (
    <svg {...base}>
      <path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <path d="M9 13l2.2 2.2L15.5 11" />
    </svg>
  );
}

/** A closed padlock, for what a plan keeps shut. Drawn small: it sits on a 26px dot. */
export function LockIcon() {
  return (
    <svg {...base} width={12} height={12} strokeWidth={2.6}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
