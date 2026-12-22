interface AppIconProps {
  name: string
  size?: number
}

export default function AppIcon({
  name,
  size = 20,
}: AppIconProps) {
  const paths: Record<string, React.ReactNode> = {
    Dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),

    'Rank Resumes': (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12" />
        <path d="M14 2v6h6l-6-6" />
        <circle cx="15" cy="15" r="4" />
        <path d="m18 18 4 4M8 9h2M8 13h2" />
      </>
    ),

    'Ranking History': (
      <>
        <path d="M3 12a9 9 0 1 1 3 6.7" />
        <path d="M3 4v8h8M12 7v5l3 2" />
      </>
    ),

    Candidates: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-2a7 7 0 0 1 14 0v2" />
        <path d="M16 3a4 4 0 0 1 0 8M22 21v-2a7 7 0 0 0-4-6" />
      </>
    ),

    'DSA Explorer': (
      <>
        <rect x="9" y="2" width="6" height="6" rx="1" />
        <rect x="2" y="16" width="6" height="6" rx="1" />
        <rect x="16" y="16" width="6" height="6" rx="1" />
        <path d="M12 8v4M5 16v-4h14v4" />
      </>
    ),

    'About Project': (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 7h.01" />
      </>
    ),

    '01': (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h8" />
      </>
    ),

    '02': (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-2a7 7 0 0 1 14 0v2" />
        <path d="m16 13 2 2 4-4" />
      </>
    ),

    '03': (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M7 16v-3M12 16V8M17 16v-5" />
      </>
    ),

    '04': (
      <>
        <path d="M8 21h8M12 17v4M7 3h10v8a5 5 0 0 1-10 0Z" />
        <path d="M7 5H3v3a4 4 0 0 0 4 4M17 5h4v3a4 4 0 0 1-4 4" />
      </>
    ),

    '05': (
      <>
        <path d="M3 3v18h18M7 15l5-5 4 4 5-7" />
        <path d="M16 7h5v5" />
      </>
    ),

    '06': (
      <>
        <path d="m12 3 10 18H2Z" />
        <path d="M12 9v5M12 17h.01" />
      </>
    ),
  }

  return (
    <svg
      className="rr-app-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name] ?? paths['About Project']}
    </svg>
  )
}