// Inline icons used across the dashboard.

// Profile/avatar icon from the Figma (header and Recent Activity cards).
export function ProfileIcon({ className, label }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : "true"}
    >
      <circle cx="12" cy="12" r="11" fill="#000" />
      <circle cx="12" cy="12" r="9.2" fill="#fff" />
      <circle cx="12" cy="9.6" r="3.6" fill="#000" />
      <path
        fill="#000"
        d="M4.9 18.4c1.3-3 4-4.4 7.1-4.4s5.8 1.4 7.1 4.4A9.2 9.2 0 0 1 12 21.2a9.2 9.2 0 0 1-7.1-2.8z"
      />
    </svg>
  );
}

// Home tile icons.
export function NewReferralIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#fff"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10.5" />
      <path d="M12 6.5v11M6.5 12h11" />
    </svg>
  );
}

export function LookupIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#fff"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="9.5" cy="9.5" r="6.5" />
      <path d="M14.5 14.5L21 21" />
    </svg>
  );
}

export function MetricsIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="#fff"
      stroke="#fff"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4" fill="none" />
    </svg>
  );
}

export function ArrowLeftIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19 12H5M11 6l-6 6 6 6"
      />
    </svg>
  );
}
