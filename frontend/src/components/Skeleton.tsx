import './Skeleton.css'

interface SkeletonProps {
  variant?: 'value' | 'cards' | 'profile' | 'table'
  count?: number
}

export default function Skeleton({
  variant = 'value',
  count = 3,
}: SkeletonProps) {

  if (variant === 'value') {
    return (
      <span
        className="rr-skeleton rr-skeleton-value"
        aria-hidden="true"
      />
    )
  }

  if (variant === 'profile') {
    return (
      <div
        className="rr-skeleton-profile"
        aria-hidden="true"
      >
        <div className="rr-skeleton-profile-header">
          <span className="rr-skeleton rr-skeleton-avatar-large" />

          <div className="rr-skeleton-lines">
            <span className="rr-skeleton rr-skeleton-heading" />
            <span className="rr-skeleton rr-skeleton-medium" />
            <span className="rr-skeleton rr-skeleton-short" />
          </div>
        </div>

        <div className="rr-skeleton-grid">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              className="rr-skeleton-card"
              key={index}
            >
              <span className="rr-skeleton rr-skeleton-heading" />
              <span className="rr-skeleton rr-skeleton-long" />
              <span className="rr-skeleton rr-skeleton-medium" />
              <span className="rr-skeleton rr-skeleton-short" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (variant === 'table') {
    return (
      <div
        className="rr-skeleton-table"
        aria-hidden="true"
      >
        {Array.from({ length: count }, (_, index) => (
          <div
            className="rr-skeleton-table-row"
            key={index}
          >
            {Array.from({ length: 5 }, (_, column) => (
              <span
                className="rr-skeleton rr-skeleton-cell"
                key={column}
              />
            ))}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div
      className="rr-skeleton-grid"
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          className="rr-skeleton-card"
          key={index}
        >
          <div className="rr-skeleton-card-header">
            <span className="rr-skeleton rr-skeleton-avatar" />

            <div className="rr-skeleton-lines">
              <span className="rr-skeleton rr-skeleton-heading" />
              <span className="rr-skeleton rr-skeleton-medium" />
            </div>
          </div>

          <span className="rr-skeleton rr-skeleton-long" />
          <span className="rr-skeleton rr-skeleton-medium" />
          <span className="rr-skeleton rr-skeleton-long" />

          <div className="rr-skeleton-card-footer">
            <span className="rr-skeleton rr-skeleton-short" />
            <span className="rr-skeleton rr-skeleton-button" />
          </div>
        </div>
      ))}
    </div>
  )
}