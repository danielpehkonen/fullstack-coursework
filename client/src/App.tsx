import Header from './components/Header'
import {BrowserRouter, Route, Routes, Navigate} from 'react-router'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Calendar from './pages/Calendar'
import { useAuth } from './context/AuthContext'
import BookingPage from './pages/BookingPage'

function App() {
  const {token} = useAuth()
  return (
    <BrowserRouter>
      <Header />
      
      <Routes>
        <Route path="/" element={<Navigate to={token ? '/dashboard' : '/login'} replace />} />
        <Route path='/login' element={ token ? <Navigate to ="/dashboard" replace /> : <Login /> } />
        <Route path='/register' element={ token ? <Navigate to ="/dashboard" replace /> : <Register /> } />
        <Route path='/dashboard' element={ token ? <Dashboard /> : <Navigate to ="/login" replace />  } />
        <Route path='dashboard/calendars/:id' element={ token ? <Calendar /> : <Navigate to ="/login" replace />  } />
        <Route path='/book/:id' element={<BookingPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
