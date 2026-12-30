import { useState } from "react"
import { useNavigate } from "react-router"
import { useAuth } from "../context/AuthContext"

function Register() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const navigate = useNavigate()
  const {login} = useAuth()

  const fetchData = async (email: string, password: string) => {
    // Clear previous error
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/users/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          password
        })
      })

      const data = await response.json()

      if(!response.ok) {
        setError(data.message ?? 'Registration failed')
        return
      }

      // Use the registration token to sign in immediately.
      login(data.token)

      navigate('/dashboard', {replace: true})

    } catch (error) {
      console.error('Error when trying to register:', error)
      setError('Could not complete registration. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="rounded-md mx-auto max-w-md px-4 py-10 border border-slate-200 my-4">
      <h1 className="text-2xl">Register</h1>

      <form
        className="mt-6 space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          void fetchData(email, password)
          
          if (password !== confirmPassword) {
            setError('Passwords do not match')
            return
          }
        }}
      >
        <label htmlFor="email" className="mb-1 block font-medium">Email</label>
        <input id="email" name='email' type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded border border-slate-300 px-2 py-1" />

        <label htmlFor="password" className="mb-1 block font-medium">Password</label>
        <input id="password" name='password' type="password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded border border-slate-300 px-2 py-1" />

        <label htmlFor="confirmPassword" className="mb-1 block font-medium">Confirm Password</label>
        <input id="confirmPassword" name='confirmPassword' type="Password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="w-full rounded border border-slate-300 px-2 py-1" />
        
        {error && (
          <p role="alert" className="text-sm text-red-600">{error}</p>
        )}

        <button type="submit" disabled={isSubmitting} className="w-full rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50">Register</button>
      </form>

    </div>
  )
}

export default Register