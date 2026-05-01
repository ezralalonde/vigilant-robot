import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, it, expect, beforeEach, afterEach, describe } from 'vitest'
import RegisterLogin from './RegisterLogin'

const mockNavigate = vi.fn()
vi.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }))

const ok = () => new Response(null, { status: 200 })
const fail = (errors: Record<string, string[]> = { Email: ['Something went wrong'] }) =>
    new Response(JSON.stringify({ errors }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
    })
const clickButton = (name: string) =>
    userEvent.click(screen.getByRole('button', { name }))
const clickLogin = () => clickButton('Log in')
const clickRegister = () => clickButton('Register')

beforeEach(() => {
    mockNavigate.mockReset()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok()))
})

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('rendering', () => {
    it('shows login form', () => {
        render(<RegisterLogin />)
        expect(screen.getByLabelText('Email')).toBeInTheDocument()
        expect(screen.getByLabelText('Password')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Register' })).toBeInTheDocument()
    })
})

describe('login', () => {
    it('navigates to /todos on success', async () => {
        render(<RegisterLogin />)
        await clickLogin()
        await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/todos'))
    })

    it('shows error on failure', async () => {
        vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 401 }))
        render(<RegisterLogin />)
        await clickLogin()
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password'))
    })

    it('shows network error on fetch failure', async () => {
        vi.mocked(fetch).mockRejectedValue(new Error())
        render(<RegisterLogin />)
        await clickLogin()
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Network error'))
    })

    it('disables buttons while loading', async () => {
        let resolve!: (v: Response) => void
        vi.mocked(fetch).mockReturnValue(new Promise<Response>(r => { resolve = r }))
        render(<RegisterLogin />)
        await clickLogin()
        expect(screen.getByRole('button', { name: 'Logging in…' })).toBeDisabled()
        expect(screen.getByRole('button', { name: 'Register' })).toBeDisabled()
        await act(async () => resolve(ok()))
    })

    it('sends typed email and password', async () => {
        render(<RegisterLogin />)

        const emailInput = screen.getByLabelText('Email')
        const passwordInput = screen.getByLabelText('Password')

        await userEvent.clear(emailInput)
        await userEvent.type(emailInput, 'custom@example.com')
        await userEvent.clear(passwordInput)
        await userEvent.type(passwordInput, 'MyPassword1!')

        await clickLogin()

        await waitFor(() =>
            expect(vi.mocked(fetch)).toHaveBeenCalledWith(
                '/api/login?useCookies=true',
                expect.objectContaining({
                    body: JSON.stringify({ email: 'custom@example.com', password: 'MyPassword1!' }),
                })
            )
        )
    })
})

describe('register', () => {
    it('shows specific error on failed registration', async () => {
        vi.mocked(fetch).mockResolvedValue(fail({ Email: ['Email is already taken'] }))
        render(<RegisterLogin />)
        clickRegister()
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Email is already taken'))
    })

    it('calls register then login and navigates on success', async () => {
        const mockFetch = vi.mocked(fetch)
        mockFetch
            .mockResolvedValueOnce(ok())
            .mockResolvedValueOnce(ok())
        render(<RegisterLogin />)
        clickRegister()
        await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/todos'))
        expect(mockFetch).toHaveBeenCalledTimes(2)
        expect(mockFetch).toHaveBeenNthCalledWith(1, '/api/register', expect.objectContaining({ method: 'POST' }))
        expect(mockFetch).toHaveBeenNthCalledWith(2, '/api/login?useCookies=true', expect.objectContaining({ method: 'POST' }))
    })

    it('shows message when register succeeds but auto-login fails', async () => {
        vi.mocked(fetch)
            .mockResolvedValueOnce(ok())
            .mockResolvedValueOnce(new Response(null, { status: 401 }))
        render(<RegisterLogin />)
        clickRegister()
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Registered, but auto-login failed'))
    })
})