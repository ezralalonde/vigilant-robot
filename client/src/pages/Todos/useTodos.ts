import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type Todo = { id: string; title: string; isComplete: boolean; createdAt: string }
type TodoUpdate = { title?: string; isComplete?: boolean }

export function useTodos() {
    const navigate = useNavigate()
    const [todos, setTodos] = useState<Todo[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [email, setEmail] = useState('')
    const [creating, setCreating] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [addTitle, setAddTitle] = useState('')
    const [editTitle, setEditTitle] = useState('')

    // load todos and email on login
    useEffect(() => {
        async function load() {
            try {
                const [todosRes, infoRes] = await Promise.all([
                    fetch('/api/todos', { credentials: 'include' }),
                    fetch('/api/manage/info', { credentials: 'include' }),
                ])

                if (todosRes.status === 401) { navigate('/login'); return }

                if (todosRes.ok) setTodos(await todosRes.json())
                else setError('Failed to load todos')

                if (infoRes.ok) {
                    const data = await infoRes.json()
                    setEmail(data.email)
                }
            } catch {
                setError('Network error')
            } finally {
                setLoading(false)
            }
        }
        load()
    }, [navigate])


    // helper class for calling PATCH endoing
    async function patch(todo: Todo, payload: TodoUpdate) {
        return fetch(`/api/todos/${todo.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(payload),
        })
    }

    // update UI locally, revert if failed
    async function withOptimistic(original: Todo, next: Todo, payload: TodoUpdate) {
        // optimistic update
        setTodos((prev) => prev.map((tt) => (tt.id === original.id ? next : tt)))
        try {
            // update db/api
            const res = await patch(original, payload)
            if (res.status === 401) { navigate('/login'); return }
            if (!res.ok) {
                setTodos((prev) => prev.map((tt) => (tt.id === original.id ? original : tt)))
                setError('Failed to update todo')
            }
        } catch {
            // rollback
            setTodos((prev) => prev.map((tt) => (tt.id === original.id ? original : tt)))
            setError('Network error')
        }
    }

    async function saveComplete(todo: Todo) {
        const next = { ...todo, isComplete: !todo.isComplete }
        await withOptimistic(todo, next, { isComplete: next.isComplete })
    }
    function startEdit(todo: Todo) {
        setEditingId(todo.id)
        setEditTitle(todo.title)
    }

    function cancelEdit() {
        setEditingId(null)
        setEditTitle('')
    }

    async function saveEdit(todo: Todo) {
        const title = editTitle.trim()
        cancelEdit()
        if (!title || title === todo.title) return
        await withOptimistic(todo, { ...todo, title }, { title })
    }

    async function handleTodoCreation(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        const title = addTitle.trim()
        if (!title) return
        setCreating(true)
        try {
            const res = await fetch('/api/todos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ title, isComplete: false }),
            })

            if (res.status === 401) { navigate('/login'); return }
            if (!res.ok) { setError('Failed to create todo'); return }

            const created: Todo = await res.json()
            setTodos((prev) => [...prev, created])
            setAddTitle('')
        } catch {
            setError('Network error')
        } finally {
            setCreating(false)
        }
    }

    async function handleLogout() {
        await fetch('/api/logout', { method: 'POST', credentials: 'include' })
        navigate('/login')
    }

    return {
        todos,
        loading,
        error,
        email,
        creating,
        editingId,
        addTitle,
        editTitle,
        setAddTitle,
        setEditTitle,
        saveComplete,
        startEdit,
        cancelEdit,
        saveEdit,
        handleTodoCreation,
        handleLogout,
    }
}