import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function RegisterLogin() {
    const navigate = useNavigate()
    const [email, setEmail] = useState('test@example.org')
    const [password, setPassword] = useState('Password123!')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    async function handleRegister() {
        setError('')
        setLoading(true)
        try {
            const res = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            })

            if (!res.ok) {
                const data = await res.json();
                const firstError = (Object.values(data.errors as Record<string, string[]>)?.[0])?.[0];
                setError(firstError)
                return
            }

            await login('Registered, but auto-login failed. Try logging in.')
        } catch {
            setError('Network error')
        } finally {
            setLoading(false)
        }
    }

    async function login(failureMessage: string) {
        const loginRes = await fetch('/api/login?useCookies=true', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ email, password }),
        })
        if (!loginRes.ok) {
            setError(failureMessage)
            return
        }
        navigate('/todos')
    }

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        setError('')
        setLoading(true)
        try {
            await login('Invalid email or password')
        } catch {
            setError('Network error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <main>
            <h1>Log in</h1>
            <form onSubmit={handleSubmit}>

                <label>
                    Email
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </label>

                <label>
                    Password
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </label>

                <button type="submit" disabled={loading}>
                    {loading ? 'Logging in…' : 'Log in'}
                </button>
                
                <button type="button" onClick={handleRegister} disabled={loading}>
                    Register
                </button>

                {error && <p role="alert">{error}</p>}
            </form>
        </main>
    )
}