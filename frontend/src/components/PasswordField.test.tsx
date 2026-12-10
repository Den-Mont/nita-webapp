import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PasswordField } from './PasswordField'

describe('PasswordField visibility', () => {
  it('reveals and masks with decorative icons while preserving value and keyboard focus', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<PasswordField id="password" value="secret" onChange={onChange} />)
    const input = screen.getByPlaceholderText('Password')
    const toggle = screen.getByRole('button', { name: 'Show password' })
    expect(input).toHaveAttribute('type', 'password')
    expect(toggle.textContent).toBe('')
    expect(toggle).toHaveAttribute('title', 'Show password')
    expect(toggle).toHaveAttribute('aria-controls', input.id)
    expect(toggle.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(toggle.querySelector('circle')).toBeInTheDocument()
    input.focus()
    await user.tab()
    expect(toggle).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(input).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAccessibleName('Hide password')
    expect(toggle).toHaveAttribute('title', 'Hide password')
    expect(toggle.querySelector('circle')).not.toBeInTheDocument()
    expect(toggle).toHaveFocus()
    await user.keyboard(' ')
    expect(input).toHaveAttribute('type', 'password')
    expect(toggle).toHaveAccessibleName('Show password')
    expect(toggle).toHaveFocus()
    expect(input).toHaveValue('secret')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('cannot reveal a disabled field', async () => {
    const user = userEvent.setup()
    render(<PasswordField value="secret" onChange={vi.fn()} disabled />)
    const toggle = screen.getByRole('button', { name: 'Show password' })
    expect(toggle).toBeDisabled()
    await user.click(toggle)
    expect(screen.getByPlaceholderText('Password')).toHaveAttribute('type', 'password')
  })
})

describe('PasswordField generation notifications', () => {
  it('notifies both callbacks with the same generated value', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const onGenerate = vi.fn()
    render(<PasswordField value="" onChange={onChange} onGenerate={onGenerate} />)
    await user.click(screen.getByRole('button', { name: 'Generate' }))
    const generated = onChange.mock.calls[0][0]
    expect(generated).toHaveLength(16)
    expect(onChange).toHaveBeenCalledExactlyOnceWith(generated)
    expect(onGenerate).toHaveBeenCalledExactlyOnceWith(generated)
  })

  it('only calls onChange for manual typing', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const onGenerate = vi.fn()
    render(<PasswordField value="" onChange={onChange} onGenerate={onGenerate} />)
    await user.type(screen.getByPlaceholderText('Password'), 'x')
    expect(onChange).toHaveBeenCalledExactlyOnceWith('x')
    expect(onGenerate).not.toHaveBeenCalled()
  })

  it('supports consumers without a generation callback', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<PasswordField value="" onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Generate' }))
    expect(onChange).toHaveBeenCalledOnce()
    expect(onChange.mock.calls[0][0]).toHaveLength(16)
  })
})
