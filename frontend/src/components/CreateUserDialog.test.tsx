import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from '../api/client'
import { CreateUserDialog } from './CreateUserDialog'

vi.mock('../api/client', () => ({ apiFetch: vi.fn() }))

const created = { id: 42, username: 'alice', email: '', role: 'user', is_active: true }
const password = 'Strong-password-42!'

function response(ok = true, data: unknown = created) {
  return { ok, json: async () => data } as Response
}

async function setup() {
  const user = userEvent.setup()
  const onCreated = vi.fn()
  render(<CreateUserDialog onCancel={vi.fn()} onCreated={onCreated} />)
  await user.type(screen.getByLabelText('Username'), 'alice')
  await user.type(screen.getByLabelText('Password'), password)
  return { user, onCreated, submit: screen.getByRole('button', { name: 'Create user' }) }
}

beforeEach(() => {
  vi.mocked(apiFetch).mockReset()
  vi.mocked(apiFetch).mockResolvedValue(response())
})

describe('CreateUserDialog password confirmation', () => {
  it('provides a masked confirmation field and disables inputs during creation', async () => {
    let resolve!: (value: Response) => void
    vi.mocked(apiFetch).mockReturnValue(new Promise<Response>(done => { resolve = done }))
    const { user, submit } = await setup()
    const confirmation = screen.getByLabelText('Confirm password')
    expect(confirmation).toHaveAttribute('type', 'password')
    expect(confirmation).toHaveAttribute('autocomplete', 'new-password')
    await user.type(confirmation, password)
    await user.click(submit)
    expect(confirmation).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Show confirm password' })).toBeDisabled()
    expect(screen.getByLabelText('Password')).toBeDisabled()
    expect(submit).toBeDisabled()
    await act(async () => resolve(response()))
    expect(confirmation).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Show confirm password' })).toBeEnabled()
  })

  it('toggles confirmation independently without changing values or making requests', async () => {
    const { user } = await setup()
    const primary = screen.getByLabelText('Password')
    const confirmation = screen.getByLabelText('Confirm password')
    await user.type(confirmation, password)
    const toggle = screen.getByRole('button', { name: 'Show confirm password' })
    expect(toggle.textContent).toBe('')
    expect(toggle.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(toggle.querySelector('circle')).toBeInTheDocument()
    expect(toggle).toHaveAttribute('type', 'button')
    expect(toggle).toHaveAttribute('aria-controls', confirmation.id)
    await user.click(toggle)
    expect(confirmation).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAccessibleName('Hide confirm password')
    expect(toggle.textContent).toBe('')
    expect(toggle.querySelector('circle')).not.toBeInTheDocument()
    expect(primary).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(primary).toHaveAttribute('type', 'text')
    expect(confirmation).toHaveAttribute('type', 'text')
    await user.click(toggle)
    expect(confirmation).toHaveAttribute('type', 'password')
    expect(primary).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAccessibleName('Show confirm password')
    expect(primary).toHaveValue(password)
    expect(confirmation).toHaveValue(password)
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('supports Enter and Space without losing focus', async () => {
    const { user } = await setup()
    const toggle = screen.getByRole('button', { name: 'Show confirm password' })
    screen.getByLabelText('Confirm password').focus()
    await user.tab()
    expect(toggle).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute('type', 'text')
    expect(toggle).toHaveFocus()
    await user.keyboard(' ')
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute('type', 'password')
    expect(toggle).toHaveFocus()
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('starts masked again when the dialog is reopened', async () => {
    const user = userEvent.setup()
    const props = { onCancel: vi.fn(), onCreated: vi.fn() }
    const { rerender } = render(<CreateUserDialog {...props} />)
    await user.click(screen.getByRole('button', { name: 'Show confirm password' }))
    rerender(<></>)
    rerender(<CreateUserDialog {...props} />)
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Show confirm password' }).querySelector('circle')).toBeInTheDocument()
  })

  it('still blocks mismatches after changing visibility', async () => {
    const { user, submit } = await setup()
    await user.type(screen.getByLabelText('Confirm password'), 'different')
    await user.click(screen.getByRole('button', { name: 'Show confirm password' }))
    await user.click(submit)
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords must match.')
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('requires confirmation before sending a request', async () => {
    const { user, submit } = await setup()
    await user.click(submit)
    expect(screen.getByRole('alert')).toHaveTextContent('Please confirm the password.')
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it.each(['different-password', password.toLowerCase(), ` ${password}`, `${password} `])(
    'rejects a nonmatching confirmation (%s)', async confirmation => {
      const { user, submit } = await setup()
      await user.type(screen.getByLabelText('Confirm password'), confirmation)
      await user.click(submit)
      expect(screen.getByRole('alert')).toHaveTextContent('Passwords must match.')
      expect(apiFetch).not.toHaveBeenCalled()
    },
  )

  it('allows correction and sends only the existing payload fields', async () => {
    const { user, submit, onCreated } = await setup()
    const confirmation = screen.getByLabelText('Confirm password')
    await user.type(confirmation, 'incorrect')
    await user.click(submit)
    expect(apiFetch).not.toHaveBeenCalled()
    await user.clear(confirmation)
    await user.type(confirmation, password)
    await user.click(submit)
    expect(apiFetch).toHaveBeenCalledExactlyOnceWith('/api/v1/users/', {
      method: 'POST',
      body: JSON.stringify({ username: 'alice', email: '', role: 'user', password }),
    })
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(created))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('fills confirmation from Generate and submits without retyping it', async () => {
    const { user, submit, onCreated } = await setup()
    await user.click(screen.getByRole('button', { name: 'Generate' }))
    const generated = (screen.getByLabelText('Password') as HTMLInputElement).value
    expect(generated).toHaveLength(16)
    expect(screen.getByLabelText('Confirm password')).toHaveValue(generated)
    await user.click(submit)
    expect(apiFetch).toHaveBeenCalledExactlyOnceWith('/api/v1/users/', {
      method: 'POST',
      body: JSON.stringify({ username: 'alice', email: '', role: 'user', password: generated }),
    })
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(created))
  })

  it.each(['matching', 'mismatched'])('replaces both %s entries on regeneration', async state => {
    const { user } = await setup()
    await user.click(screen.getByRole('button', { name: 'Generate' }))
    const previous = (screen.getByLabelText('Password') as HTMLInputElement).value
    if (state === 'mismatched') {
      await user.clear(screen.getByLabelText('Confirm password'))
      await user.type(screen.getByLabelText('Confirm password'), 'manual-confirmation')
    }
    await user.click(screen.getByRole('button', { name: 'Generate' }))
    const regenerated = (screen.getByLabelText('Password') as HTMLInputElement).value
    expect(regenerated).toHaveLength(16)
    expect(regenerated).not.toBe(previous)
    expect(screen.getByLabelText('Confirm password')).toHaveValue(regenerated)
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('does not fill confirmation when a password is typed manually', async () => {
    await setup()
    expect(screen.getByLabelText('Password')).toHaveValue(password)
    expect(screen.getByLabelText('Confirm password')).toHaveValue('')
  })

  it.each(['Password', 'Confirm password'])('rechecks a manual edit to %s after generation', async field => {
    const { user, submit } = await setup()
    await user.click(screen.getByRole('button', { name: 'Generate' }))
    await user.type(screen.getByLabelText(field), 'changed')
    await user.click(submit)
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords must match.')
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('keeps the dialog open and shows backend validation errors', async () => {
    vi.mocked(apiFetch).mockResolvedValue(response(false, { password: ['This password is too common.'] }))
    const { user, submit, onCreated } = await setup()
    await user.type(screen.getByLabelText('Confirm password'), password)
    await user.click(submit)
    expect(await screen.findByRole('alert')).toHaveTextContent('password: This password is too common.')
    expect(screen.getByLabelText('Confirm password')).toHaveValue(password)
    expect(submit).toBeEnabled()
    expect(onCreated).not.toHaveBeenCalled()
  })
})
