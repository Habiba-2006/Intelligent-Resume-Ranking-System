import { useId, useState } from 'react'

interface FieldHelpProps {
  label: string
  description: string
}

export default function FieldHelp({
  label,
  description,
}: FieldHelpProps) {
  const [open, setOpen] = useState(false)
  const helpId = useId()

  return (
    <div
      className="rr-field-help"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false)
        }
      }}
    >
      <button
        type="button"
        className="rr-help-trigger"
        aria-label={`Help: ${label}`}
        aria-expanded={open}
        aria-controls={helpId}
        onClick={() => setOpen(!open)}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 7h.01" />
        </svg>
      </button>

      <div
        id={helpId}
        className="rr-help-content"
        hidden={!open}
      >
        {description}
      </div>
    </div>
  )
}