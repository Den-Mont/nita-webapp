import { useState } from 'react'
import { PasswordVisibilityButton } from './PasswordVisibilityButton'

interface PasswordFieldProps {
  value: string
  onChange: (value: string) => void
  onGenerate?: (value: string) => void
  helperPlacement?: 'inline' | 'below' | 'compact'
  disabled?: boolean
  placeholder?: string
  id?: string
}

const PASSWORD_ALPHABET =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*'

function generatePassword(length = 16): string {
  const values = new Uint32Array(length)
  crypto.getRandomValues(values)
  let out = ''
  for (let i = 0; i < length; i++) {
    out += PASSWORD_ALPHABET[values[i] % PASSWORD_ALPHABET.length]
  }
  return out
}

/** Text input for a password with client-side generate and copy helpers. */
export function PasswordField({
  value,
  onChange,
  onGenerate,
  helperPlacement = 'inline',
  disabled,
  placeholder,
  id,
}: PasswordFieldProps) {
  const [show, setShow] = useState(false)
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard unavailable — ignore */
    }
  }

  return (
    <div className={helperPlacement === 'compact' ? 'password-compact-row' : helperPlacement === 'below' ? 'password-input-row' : 'password-inline-row'}>
      <div className="password-input-shell">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          disabled={disabled}
          placeholder={placeholder ?? 'Password'}
          autoComplete="new-password"
          className="flex-1 min-w-0 w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-gray-200 font-mono text-sm disabled:opacity-40 focus:outline-none focus:border-indigo-500"
        />
        <PasswordVisibilityButton
          shown={show}
          onClick={() => setShow(s => !s)}
          disabled={disabled}
          inputId={id}
        />
      </div>
      <div className={helperPlacement === 'compact' ? 'password-compact-helpers' : helperPlacement === 'below' ? 'col-span-full flex items-center gap-2' : 'password-inline-helpers'}>
        <button
          type="button"
          onClick={() => {
            const generated = generatePassword()
            onChange(generated)
            onGenerate?.(generated)
          }}
          disabled={disabled}
          className="px-2 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-colors disabled:opacity-50"
          title="Generate a strong password"
        >
          Generate
        </button>
        <button
          type="button"
          onClick={handleCopy}
          disabled={disabled || !value}
          className="px-2 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-colors disabled:opacity-50"
          title="Copy password to clipboard"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  )
}
