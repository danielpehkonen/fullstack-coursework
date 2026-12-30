import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { Trash } from 'lucide-react'

interface IBookingSystem {
  _id: string,
  name: string,
  description: string,
  slotMinutes: number,
  timeZone: string
}

function Dashboard() {
  const { token, logout } = useAuth()

  const [bookingSystems, setBookingSystems] = useState<IBookingSystem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [calendarToDelete, setCalendarToDelete] = useState<IBookingSystem | null>(null)

  const createDialogRef = useRef<HTMLDialogElement>(null)
  const deleteDialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!token) return

    const controller = new AbortController()

    const fetchData = async () => {
      try {
        const response = await fetch('/api/booking-systems', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal
        })

        // Clear login state if the backend rejects the token
        if (response.status === 401) {
          if (!controller.signal.aborted) {
            logout()
          }
          return
        }

        const data = await response.json()

        if (!response.ok) {
          setLoadError(data.message ?? 'Could not load booking systems')
          return
        }

        setBookingSystems(data)
      } catch (error) {
        // Cancelling a request means we don't need to show error messages to the user
        if (controller.signal.aborted) return
        console.log(error)
        setLoadError('Could not load booking systems. Please try again.')
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void fetchData()

    // Cancel an unfinished request when leaving the page
    return () => controller.abort()
  }, [token, logout])



  const createBookingSystem = async () => {
    if (!token || isSubmitting || isLoading) return

    setError('')
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/booking-systems', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name,
          description
        })
      })

      if (response.status === 401) {
        logout()
        return
      }

      const data = await response.json()

      if (!response.ok) {
        setError(data.message ?? 'Could not create booking system')
        return
      }

      // Add new booking system to the beginning of the list
      setBookingSystems((cur) => [data, ...cur])
      createDialogRef.current?.close()

      // Clear form after successful creation
      setName('')
      setDescription('')
    } catch (error) {
      console.error(error)
      setError('Could not create booking system. Please try again.')

    } finally {
      setIsSubmitting(false)
    }
  }

  const deleteBookingSystem = async (system: IBookingSystem) => {
    if (!token || deletingId !== null) return

    setDeleteError('')
    setDeletingId(system._id)

    try {
      const response = await fetch(`/api/booking-systems/${encodeURIComponent(system._id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.status === 401) {
        logout()
        return
      }

      if (!response.ok) {
        setDeleteError(`Could not delete "${system.name}"`)
        return
      }

      // Remove the card after backend confirms deletion
      setBookingSystems((cur) => cur.filter((calendar) => calendar._id !== system._id))
      deleteDialogRef.current?.close()
    } catch {
      setDeleteError(`Could not delete "${system.name}". Please try again.`)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className='mx-auto max-w-5xl space-y-8 px-4 py-10'>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <h1 className='text-2xl font-semibold'>Your calendars</h1>
        <button
          type='button'
          onClick={() => createDialogRef.current?.showModal()}
          className='rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700'>
          Add new calendar
        </button>
      </div>

      {isLoading && <p role='status'>Loading calendars</p>}

      {loadError && (<p role='alert' className='text-red-600'>{loadError}</p>)}

      {!isLoading && !loadError && bookingSystems.length === 0 && (
        <p className='text-slate-600'> No calendars yet.</p>
      )}

      {deleteError && (<p role='alert' className='text-red-600'>{deleteError}</p>)}

      <div>
        {bookingSystems.map((system) => (
          <article key={system._id} className='relative mt-2'>
            <Link
              to={`/dashboard/calendars/${system._id}`}
              className='block rounded-lg border border-slate-200 p-6 hover:border-blue-400 hover:bg-blue-50'
            >
              <h2 className='text-lg font-semibold'>{system.name}</h2>
              {system.description && (
                <p className='mt-2 text-slate-600'>{system.description}</p>
              )}
            </Link>

            <button
              type='button'
              aria-label={`Delete ${system.name}`}
              disabled={deletingId !== null}
              onClick={() => {
                setCalendarToDelete(system)
                setDeleteError('')
                deleteDialogRef.current?.showModal()
              }}
              className='absolute right-4 top-4 rounded p-2 text-red-700 hover:bg-red-50 disabled:opacity-50'
            >
              {deletingId === system._id ? '...' : (<Trash className='size-5' />)}
            </button>
          </article>
        ))}
      </div>

      <dialog
        ref={createDialogRef}
        aria-labelledby='create-calendar-title'
        className='fixed inset-0 m-auto w-11/12 max-w-lg bg-white p-6 shadow-xl backdrop:bg-black/50'
      >
        <section className='p-6'>
          <h2 className='text-xl'>Create a a new calendar</h2>

          <form className='mt-6 space-y-4'
            onSubmit={(event) => {
              event.preventDefault()
              void createBookingSystem()
            }}
          >
            <div>
              <label htmlFor="name" className='mb-1 block font-medium'>Name</label>

              <input
                id='name'
                name='name'
                type='text'
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className='w-full rounded border border-slate-300 px-3 py-2' />
            </div>

            <div>
              <label htmlFor="description" className='mb-1 block font-medium'>Description</label>

              <textarea
                id='description'
                name='description'
                rows={3}
                maxLength={1000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className='w-full rounded border border-slate-300 px-3 py-2' />
            </div>

            {error && (
              <p role='alert' className='text-sm text-red-600'>
                {error}
              </p>
            )}

            <div className='flex items-center justify-between gap-3'>
              <button
                type='button'
                onClick={() => createDialogRef.current?.close()}
                className='mt-4 rounded border border-slate-300 px-4 py-2 hover:bg-slate-100'>
                Close
              </button>

              <button
                type='submit'
                disabled={isSubmitting || isLoading}
                className='rounded mt-4 bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50'>
                {isSubmitting ? 'Creating...' : 'Create calendar'}
              </button>
            </div>

          </form>
        </section>
      </dialog>

      <dialog
        ref={deleteDialogRef}
        onCancel={(event) => {
          if (deletingId !== null) event.preventDefault()
        }}
        onClose={() => setCalendarToDelete(null)}
        className='fixed inset-0 m-auto w-11/12 max-w-md rounded-lg bg-white p-6 shadow-xl backdrop:bg-black/50'
      >
        <h2 id='delete-calendar-title' className='text-xl font-semibold'>
          Delete calendar?
        </h2>

        <p id='delete-calenar-description' className='mt-2 text-slate-600'>
          "{calendarToDelete?.name} and all associated bookings will be permanently deleted."
        </p>

        {deleteError && (
          <p role='alert' className='mt-3 text-sm text-red-600'>
            {deleteError}
          </p>
        )}

        <div className='mt-6 flex justify-end gap-3'>
          <button
            type='button'
            disabled={deletingId !== null}
            onClick={() => deleteDialogRef.current?.close()}
            className='rounded border border-slate-300 px-4 py-2 disabled:opacity-50'
          >
            Cancel
          </button>

          <button
            type='button'
            disabled={!calendarToDelete || deletingId !== null}
            onClick={() => { if (calendarToDelete) deleteBookingSystem(calendarToDelete) }}
            className='rounded bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800 disabled: opacity-50'
          >
            {deletingId !== null ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </dialog>

    </div>
  )
}

export default Dashboard