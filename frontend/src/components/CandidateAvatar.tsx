import { useState } from 'react'
import './CandidateAvatar.css'

const API_URL = 'http://127.0.0.1:8000'

interface CandidateAvatarProps {
  name: string
  hasPhoto?: boolean
  photoUrl?: string | null
  className?: string
  size?: 'small' | 'medium' | 'large'
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join('') || '?'
  )
}

function CandidateAvatar({
  name,
  hasPhoto = false,
  photoUrl = null,
  className = '',
  size = 'medium',
}: CandidateAvatarProps) {

  const [failedUrl, setFailedUrl] =
    useState<string | null>(null)

  const imageUrl =
    hasPhoto &&
    photoUrl &&
    /^\/candidates\/[1-9]\d*\/photo$/.test(photoUrl)
      ? `${API_URL}${photoUrl}`
      : null

  const showPhoto =
    imageUrl !== null && failedUrl !== imageUrl

  return (
    <span
      className={[
        'resume-candidate-avatar',
        `resume-candidate-avatar-${size}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      role="img"
      aria-label={
        showPhoto
          ? `Extracted resume image for ${name}`
          : `Initials of ${name}`
      }
      title={
        showPhoto
          ? 'Extracted resume image (unverified)'
          : name
      }
    >
      {showPhoto ? (
        <img
          key={imageUrl}
          src={imageUrl}
          alt=""
          className="resume-candidate-avatar-image"
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setFailedUrl(imageUrl)}
        />
      ) : (
        <span
          className="resume-candidate-avatar-initials"
          aria-hidden="true"
        >
          {getInitials(name)}
        </span>
      )}
    </span>
  )
}

export default CandidateAvatar