import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import RegisterLogin from './pages/RegisterLogin'
import Todos from './pages/Todos'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<RegisterLogin />} />
        <Route path="/todos" element={<Todos />} />
      </Routes>
    </BrowserRouter>
  )
}