import { useMemo, useState } from 'react'
import { useTodos } from './useTodos'

type SortKey = 'title' | 'isComplete' | 'createdAt'
type SortDir = 'asc' | 'desc'
type FilterKey = 'all' | 'active' | 'completed'

export default function Todos() {
    const {
        todos, loading, error, email, creating,
        editingId, editTitle, addTitle,
        setEditTitle, setAddTitle,
        saveComplete, startEdit, cancelEdit,
        saveEdit, handleTodoCreation, handleLogout,
    } = useTodos()

    const [filter, setFilter] = useState<FilterKey>('all')
    const [search, setSearch] = useState('')
    const [sortKey, setSortKey] = useState<SortKey>('createdAt')
    const [sortDir, setSortDir] = useState<SortDir>('asc')

    function toggleSort(key: SortKey) {
        if (key === sortKey) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
        else { setSortKey(key); setSortDir('asc') }
    }

    const visible = useMemo(() => {
        let arr = todos
        if (filter === 'active') arr = arr.filter((t) => !t.isComplete)
        if (filter === 'completed') arr = arr.filter((t) => t.isComplete)
        if (search.trim()) {
            const q = search.toLowerCase()
            arr = arr.filter((t) => t.title.toLowerCase().includes(q))
        }
        return [...arr].sort((a, b) =>
            `${a[sortKey]}`.localeCompare(`${b[sortKey]}`) * (sortDir === 'asc' ? 1 : -1)
        )
    }, [todos, filter, search, sortKey, sortDir])

    if (loading) return <p>Loading…</p>

    const indicator = (key: SortKey) =>
        key === sortKey ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''

    return (
        <>
            <h1>Todos for {email}</h1>
            {error && <p role="alert">{error}</p>}

            <header>
                <form onSubmit={handleTodoCreation}>
                    <input
                        type="text"
                        placeholder="What needs doing?"
                        value={addTitle}
                        onChange={(e) => setAddTitle(e.target.value)}
                        required
                    />
                    <button type="submit" disabled={creating || !addTitle.trim()}>
                        {creating ? 'Adding…' : 'Add'}
                    </button>
                </form>
                <form>
                    <input
                        type="search"
                        placeholder="Search titles…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value as FilterKey)}
                    >
                        <option value="all">All</option>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                    </select>
                </form>
                <button className="logout-button" type="button" onClick={handleLogout}>
                    Log out
                </button>
            </header>

            <table>
                <thead>
                    <tr>
                        <th className="todo-status">
                            <button type="button" onClick={() => toggleSort('isComplete')}>
                                Done{indicator('isComplete')}
                            </button>
                        </th>
                        <th className="todo-title">
                            <button type="button" onClick={() => toggleSort('title')}>
                                Title{indicator('title')}
                            </button>
                        </th>
                        <th className="todo-creation">
                            <button type="button" onClick={() => toggleSort('createdAt')}>
                                Created{indicator('createdAt')}
                            </button>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {todos.length === 0 ? (
                        <tr><td /><td>No todos</td><td /></tr>
                    ) : visible.length === 0 ? (
                        <tr><td /><td>No todos match filters</td><td /></tr>
                    ) : (
                        visible.map((tt) => (
                            <tr key={tt.id}>
                                <td className="todo-status">
                                    <input
                                        type="checkbox"
                                        checked={tt.isComplete}
                                        onChange={() => saveComplete(tt)}
                                    />
                                </td>
                                <td className="todo-title">
                                    {editingId === tt.id ? (
                                        <input
                                            className="title-edit"
                                            type="text"
                                            value={editTitle}
                                            autoFocus
                                            onChange={(e) => setEditTitle(e.target.value)}
                                            onBlur={() => saveEdit(tt)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') saveEdit(tt)
                                                if (e.key === 'Escape') cancelEdit()
                                            }}
                                        />
                                    ) : (
                                        <button
                                            type="button"
                                            className="title-edit"
                                            onClick={() => startEdit(tt)}
                                        >
                                            {tt.title}
                                        </button>
                                    )}
                                </td>
                                <td className="todo-creation">
                                    {new Date(tt.createdAt).toLocaleString()}
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </>
    )
}