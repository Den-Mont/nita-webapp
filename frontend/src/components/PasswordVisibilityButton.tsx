interface PasswordVisibilityButtonProps {
  shown: boolean
  onClick: () => void
  disabled?: boolean
  inputId?: string
  fieldName?: string
}

export function PasswordVisibilityButton({
  shown,
  onClick,
  disabled,
  inputId,
  fieldName = 'password',
}: PasswordVisibilityButtonProps) {
  const label = `${shown ? 'Hide' : 'Show'} ${fieldName}`

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-controls={inputId}
      title={label}
      className="absolute right-1 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded text-gray-400 hover:text-gray-100 transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-400"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {shown ? (
          <>
            <path d="m3 3 18 18M10.58 10.58a2 2 0 0 0 2.84 2.84M9.88 5.09A10.94 10.94 0 0 1 12 5c7 0 10 7 10 7a17.2 17.2 0 0 1-3.12 4.47M6.61 6.61A18.54 18.54 0 0 0 2 12s3 7 10 7a10.94 10.94 0 0 0 5.39-1.39" />
          </>
        ) : (
          <>
            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
          </>
        )}
      </svg>
    </button>
  )
}
