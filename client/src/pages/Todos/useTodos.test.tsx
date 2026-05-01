import { renderHook, act, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { useTodos } from './useTodos'

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async (importOriginal) => {
    const actual = await importOriginal<typeof import('react-router-dom')>()
    return { ...actual, useNavigate: () => mockNavigate }
})

const wrapper = ({ children }: { children: React.ReactNode }) => (
    <MemoryRouter>{children}</MemoryRouter>
)

const makeTodo = (overrides = {}) => ({
    id: crypto.randomUUID(),
    title: 'Test todo',
    isComplete: false,
    createdAt: new Date().toISOString(),
    ...overrides,
})

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const emptyOk = () => new Response(null, { status: 200 })
const unauthorized = () => new Response(null, { status: 401 })
const serverError = () => new Response(null, { status: 500 })
const fakeSubmit = { preventDefault: vi.fn() } as unknown as React.SubmitEvent<HTMLFormElement>

function setupLoad(todos: unknown[] = [], email = 'test@example.com') {
    vi.mocked(fetch).mockImplementation((url) => {
        if ((url as string).includes('/api/todos')) return Promise.resolve(json(todos))
        return Promise.resolve(json({ email }))
    })
}

async function loadedHook(todos: unknown[] = []) {
    setupLoad(todos)
    const hook = renderHook(() => useTodos(), { wrapper })
    await waitFor(() => expect(hook.result.current.loading).toBe(false))
    return hook
}

beforeEach(() => {
    mockNavigate.mockReset()
    vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('initial load', () => {
    it('loads todos and email', async () => {
        const todo = makeTodo({ title: 'Loaded todo' })
        setupLoad([todo], 'user@example.com')
        const { result } = renderHook(() => useTodos(), { wrapper })
        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.todos[0].title).toBe('Loaded todo')
        expect(result.current.email).toBe('user@example.com')
    })

    it('navigates to /login on 401', async () => {
        vi.mocked(fetch).mockImplementation((url) => {
            if ((url as string).includes('/api/todos')) return Promise.resolve(unauthorized())
            return Promise.resolve(json({ email: 'x@example.com' }))
        })
        renderHook(() => useTodos(), { wrapper })
        await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/login'))
    })

    it('sets error when todos fetch fails', async () => {
        vi.mocked(fetch).mockImplementation((url) => {
            if ((url as string).includes('/api/todos')) return Promise.resolve(serverError())
            return Promise.resolve(json({ email: 'x@example.com' }))
        })
        const { result } = renderHook(() => useTodos(), { wrapper })
        await waitFor(() => expect(result.current.error).toBe('Failed to load todos'))
    })

    it('sets error on network failure', async () => {
        vi.mocked(fetch).mockRejectedValue(new Error())
        const { result } = renderHook(() => useTodos(), { wrapper })
        await waitFor(() => expect(result.current.error).toBe('Network error'))
    })
})

describe('startEdit / cancelEdit', () => {
it('sets and clears editing state', async () => {
    const { result } = await loadedHook()
    const todo = makeTodo({ title: 'Edit me' })
    act(() => result.current.startEdit(todo))
    expect(result.current.editingId).toBe(todo.id)
    expect(result.current.editTitle).toBe('Edit me')
    act(() => result.current.cancelEdit())
    expect(result.current.editingId).toBeNull()
    expect(result.current.editTitle).toBe('')
})
})

describe('saveComplete', () => {
    it('toggles isComplete on success', async () => {
        const todo = makeTodo({ isComplete: false })
        const { result } = await loadedHook([todo])
        vi.mocked(fetch).mockResolvedValue(emptyOk())
        await act(async () => result.current.saveComplete(result.current.todos[0]))
        expect(result.current.todos[0].isComplete).toBe(true)
    })

    it('optimistically updates then reverts on API failure', async () => {
        const todo = makeTodo({ isComplete: false })
        const { result } = await loadedHook([todo])

        let resolvePatch!: (v: Response) => void
        vi.mocked(fetch).mockReturnValue(new Promise(r => { resolvePatch = r }))

        act(() => { result.current.saveComplete(result.current.todos[0]) })
        expect(result.current.todos[0].isComplete).toBe(true)

        await act(async () => resolvePatch(serverError()))
        expect(result.current.todos[0].isComplete).toBe(false)
        expect(result.current.error).toBe('Failed to update todo')
    })

    it('reverts on network error', async () => {
        const todo = makeTodo({ isComplete: false })
        const { result } = await loadedHook([todo])
        vi.mocked(fetch).mockRejectedValue(new Error())
        await act(async () => result.current.saveComplete(result.current.todos[0]))
        expect(result.current.todos[0].isComplete).toBe(false)
        expect(result.current.error).toBe('Network error')
    })

    it('navigates to /login on 401', async () => {
        const todo = makeTodo()
        const { result } = await loadedHook([todo])
        vi.mocked(fetch).mockResolvedValue(unauthorized())
        await act(async () => result.current.saveComplete(result.current.todos[0]))
        expect(mockNavigate).toHaveBeenCalledWith('/login')
    })
})

describe('saveTitleEdit', () => {
    it('does nothing if title is unchanged', async () => {
        const todo = makeTodo({ title: 'Same' })
        const { result } = await loadedHook([todo])
        const callsBefore = vi.mocked(fetch).mock.calls.length
        act(() => result.current.startEdit(result.current.todos[0]))
        await act(async () => result.current.saveEdit(result.current.todos[0]))
        expect(vi.mocked(fetch).mock.calls.length).toBe(callsBefore)
    })

    it('does nothing if title is empty', async () => {
        const todo = makeTodo({ title: 'Original' })
        const { result } = await loadedHook([todo])
        const callsBefore = vi.mocked(fetch).mock.calls.length
        act(() => result.current.startEdit(result.current.todos[0]))
        act(() => result.current.setEditTitle(''))
        await act(async () => result.current.saveEdit(result.current.todos[0]))
        expect(vi.mocked(fetch).mock.calls.length).toBe(callsBefore)
    })

    it('optimistically updates then reverts on API failure', async () => {
        const todo = makeTodo({ title: 'Old' })
        const { result } = await loadedHook([todo])

        let resolvePatch!: (v: Response) => void
        vi.mocked(fetch).mockReturnValue(new Promise(r => { resolvePatch = r }))

        act(() => result.current.startEdit(result.current.todos[0]))
        act(() => result.current.setEditTitle('New'))
        act(() => { result.current.saveEdit(result.current.todos[0]) })
        expect(result.current.todos[0].title).toBe('New')

        await act(async () => resolvePatch(serverError()))
        expect(result.current.todos[0].title).toBe('Old')
        expect(result.current.error).toBe('Failed to update todo')
    })

    it('clears editing state immediately', async () => {
        const todo = makeTodo({ title: 'Old' })
        const { result } = await loadedHook([todo])

        let resolvePatch!: (v: Response) => void
        vi.mocked(fetch).mockReturnValue(new Promise(r => { resolvePatch = r }))

        act(() => result.current.startEdit(result.current.todos[0]))
        act(() => result.current.setEditTitle('New'))
        act(() => { result.current.saveEdit(result.current.todos[0]) })

        expect(result.current.editingId).toBeNull()
        expect(result.current.editTitle).toBe('')
        await act(async () => resolvePatch(emptyOk()))
    })
})

describe('handleTodoCreation', () => {
    it('adds created todo to list and clears draft', async () => {
        const { result } = await loadedHook([])
        const newTodo = makeTodo({ title: 'New todo' })
        vi.mocked(fetch).mockResolvedValue(json(newTodo))
        act(() => result.current.setAddTitle('New todo'))
        await act(async () => result.current.handleTodoCreation(fakeSubmit))
        expect(result.current.todos).toHaveLength(1)
        expect(result.current.todos[0].title).toBe('New todo')
        expect(result.current.addTitle).toBe('')
    })

    it('does nothing if title is empty', async () => {
        const { result } = await loadedHook([])
        const callsBefore = vi.mocked(fetch).mock.calls.length
        await act(async () => result.current.handleTodoCreation(fakeSubmit))
        expect(vi.mocked(fetch).mock.calls.length).toBe(callsBefore)
    })

    it('sets error on API failure', async () => {
        const { result } = await loadedHook([])
        vi.mocked(fetch).mockResolvedValue(serverError())
        act(() => result.current.setAddTitle('New todo'))
        await act(async () => result.current.handleTodoCreation(fakeSubmit))
        expect(result.current.error).toBe('Failed to create todo')
    })

    it('navigates to /login on 401', async () => {
        const { result } = await loadedHook([])
        vi.mocked(fetch).mockResolvedValue(unauthorized())
        act(() => result.current.setAddTitle('New todo'))
        await act(async () => result.current.handleTodoCreation(fakeSubmit))
        expect(mockNavigate).toHaveBeenCalledWith('/login')
    })
})

describe('handleLogout', () => {
    it('navigates to /login', async () => {
        const { result } = await loadedHook()
        vi.mocked(fetch).mockResolvedValue(emptyOk())
        await act(async () => result.current.handleLogout())
        expect(mockNavigate).toHaveBeenCalledWith('/login')
    })
})