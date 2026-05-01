import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import Todos from '.'
import { useTodos } from './useTodos'

vi.mock('./useTodos')

const mockUseTodos = vi.mocked(useTodos)

const makeTodo = (overrides = {}) => ({
    id: crypto.randomUUID(),
    title: 'Test todo',
    isComplete: false,
    createdAt: new Date().toISOString(),
    ...overrides,
})

type TodoHook = ReturnType<typeof useTodos>

const defaultHook: TodoHook = {
    todos: [],
    loading: false,
    error: '',
    email: 'test@example.com',
    creating: false,
    editingId: null,
    addTitle: '',
    editTitle: '',
    setEditTitle: vi.fn(),
    setAddTitle: vi.fn(),
    saveComplete: vi.fn(),
    startEdit: vi.fn(),
    cancelEdit: vi.fn(),
    saveEdit: vi.fn(),
    handleTodoCreation: vi.fn(),
    handleLogout: vi.fn(),
}

beforeEach(() => {
    mockUseTodos.mockReturnValue({ ...defaultHook })
})

describe('loading', () => {
    it('shows loading indicator', () => {
        mockUseTodos.mockReturnValue({ ...defaultHook, loading: true })
        render(<Todos />)
        expect(screen.getByText('Loading…')).toBeInTheDocument()
    })
})

describe('empty state', () => {
    it('shows empty message when no todos', () => {
        render(<Todos />)
        expect(screen.getByText('No todos')).toBeInTheDocument()
    })
})

describe('error', () => {
    it('displays error message', () => {
        mockUseTodos.mockReturnValue({ ...defaultHook, error: 'Something went wrong' })
        render(<Todos />)
        expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
    })
})

describe('rendering todos', () => {
    it('renders todo titles', () => {
        mockUseTodos.mockReturnValue({
            ...defaultHook,
            todos: [makeTodo({ title: 'Buy milk' }), makeTodo({ title: 'Walk dog' })],
        })
        render(<Todos />)
        expect(screen.getByText('Buy milk')).toBeInTheDocument()
        expect(screen.getByText('Walk dog')).toBeInTheDocument()
    })

    it('renders completed todos with checkbox checked', () => {
        mockUseTodos.mockReturnValue({
            ...defaultHook,
            todos: [makeTodo({ title: 'Done thing', isComplete: true })],
        })
        render(<Todos />)
        expect(screen.getByRole('checkbox')).toBeChecked()
    })

    it('shows email in heading', () => {
        render(<Todos />)
        expect(screen.getByText('Todos for test@example.com')).toBeInTheDocument()
    })
})

describe('filtering', () => {
    const todos = [
        makeTodo({ title: 'Active todo', isComplete: false }),
        makeTodo({ title: 'Completed todo', isComplete: true }),
    ]

    beforeEach(() => {
        mockUseTodos.mockReturnValue({ ...defaultHook, todos })
    })

    it('shows all todos by default', () => {
        render(<Todos />)
        expect(screen.getByText('Active todo')).toBeInTheDocument()
        expect(screen.getByText('Completed todo')).toBeInTheDocument()
    })

    it('filters to active only', async () => {
        render(<Todos />)
        await userEvent.selectOptions(screen.getByRole('combobox'), 'active')
        expect(screen.getByText('Active todo')).toBeInTheDocument()
        expect(screen.queryByText('Completed todo')).not.toBeInTheDocument()
    })

    it('filters to completed only', async () => {
        render(<Todos />)
        await userEvent.selectOptions(screen.getByRole('combobox'), 'completed')
        expect(screen.getByText('Completed todo')).toBeInTheDocument()
        expect(screen.queryByText('Active todo')).not.toBeInTheDocument()
    })
})

describe('search', () => {
    beforeEach(() => {
        mockUseTodos.mockReturnValue({
            ...defaultHook,
            todos: [makeTodo({ title: 'Buy milk' }), makeTodo({ title: 'Walk dog' })],
        })
    })

    it('filters by search term', async () => {
        render(<Todos />)
        await userEvent.type(screen.getByRole('searchbox'), 'milk')
        expect(screen.getByText('Buy milk')).toBeInTheDocument()
        expect(screen.queryByText('Walk dog')).not.toBeInTheDocument()
    })

    it('is case insensitive', async () => {
        render(<Todos />)
        await userEvent.type(screen.getByRole('searchbox'), 'MILK')
        expect(screen.getByText('Buy milk')).toBeInTheDocument()
    })

    it('shows no match message when nothing matches', async () => {
        render(<Todos />)
        await userEvent.type(screen.getByRole('searchbox'), 'zzz')
        expect(screen.getByText('No todos match filters')).toBeInTheDocument()
    })
})

describe('interactions', () => {
    it('calls handleLogout when logout clicked', async () => {
        const handleLogout = vi.fn()
        mockUseTodos.mockReturnValue({ ...defaultHook, handleLogout })
        render(<Todos />)
        await userEvent.click(screen.getByText('Log out'))
        expect(handleLogout).toHaveBeenCalledOnce()
    })

    it('calls saveComplete when checkbox toggled', async () => {
        const saveComplete = vi.fn()
        const todo = makeTodo({ title: 'Toggle me' })
        mockUseTodos.mockReturnValue({ ...defaultHook, todos: [todo], saveComplete })
        render(<Todos />)
        await userEvent.click(screen.getByRole('checkbox'))
        expect(saveComplete).toHaveBeenCalledWith(todo)
    })

    it('calls startEdit when todo title clicked', async () => {
        const startEdit = vi.fn()
        const todo = makeTodo({ title: 'Click me' })
        mockUseTodos.mockReturnValue({ ...defaultHook, todos: [todo], startEdit })
        render(<Todos />)
        await userEvent.click(screen.getByText('Click me'))
        expect(startEdit).toHaveBeenCalledWith(todo)
    })

    it('shows edit input when editingId matches todo', () => {
        const todo = makeTodo({ title: 'Editing' })
        mockUseTodos.mockReturnValue({
            ...defaultHook,
            todos: [todo],
            editingId: todo.id,
            editTitle: 'Editing',
        })
        render(<Todos />)
        expect(screen.getByDisplayValue('Editing')).toBeInTheDocument()
    })

    it('calls cancelEdit on Escape during edit', async () => {
        const cancelEdit = vi.fn()
        const todo = makeTodo({ title: 'Editing' })
        mockUseTodos.mockReturnValue({
            ...defaultHook,
            todos: [todo],
            editingId: todo.id,
            editTitle: 'Editing',
            cancelEdit,
        })
        render(<Todos />)
        await userEvent.keyboard('{Escape}')
        expect(cancelEdit).toHaveBeenCalledOnce()
    })
})

describe('sorting', () => {
    it('shows ascending indicator on default sort column', () => {
        mockUseTodos.mockReturnValue({
            ...defaultHook,
            todos: [makeTodo()],
        })
        render(<Todos />)
        expect(screen.getByText('Created ↑')).toBeInTheDocument()
    })

    it('toggles sort direction when column clicked', async () => {
        mockUseTodos.mockReturnValue({
            ...defaultHook,
            todos: [makeTodo()],
        })
        render(<Todos />)
        await userEvent.click(screen.getByText('Created ↑'))
        expect(screen.getByText('Created ↓')).toBeInTheDocument()
    })
})