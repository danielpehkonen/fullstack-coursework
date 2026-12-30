import { Link } from 'react-router'
import { useAuth } from '../context/AuthContext'

function Header() {
  const { token, logout } = useAuth()


  return (
    <header className="border-b border-slate-200 bg-white">
      <div className='mx-auto flex flex-wrap items-center justify-between gap-4 px-4 py-4'>
        <Link to="/" className='text-xl font-bold'>
          Booking System
        </Link>

        <ul className='flex gap-6 text-slate-700'>
          {token ? (
            <>
              <li>
                <Link to="/dashboard" className='hover:text-blue-700'>
                  Dashboard
                </Link>
              </li>

              <li>
                <button type='button' onClick={logout} className='hover:text-blue-700'>
                  Logout
                </button>
              </li>
            </>) : (
            <>
              <li>
                <Link to="/login" className='hover:text-blue-700'>
                  Login
                </Link>
              </li>
              <li>
                <Link to="/register" className='text-white rounded bg-blue-600 px-4 py-2 hover:bg-blue-700'>
                  Register
                </Link>
              </li>
            </>)}
        </ul>
      </div>

    </header>
  )
}

export default Header
