import { useEffect, useRef, useState } from 'react'
import { Temporal } from 'temporal-polyfill'
import type { IAvailableSlot } from '../pages/BookingPage'

interface BookingDialogProps {
    calendarId: string,
    slot: IAvailableSlot,
    timeZone: string,
    onClose: () => void
    onBooked: () => void
    onConflict: () => void
}

function BookingDialog({
    calendarId,
    slot,
    timeZone,
    onClose,
    onBooked,
    onConflict
}: BookingDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)

    const [customerName, setCustomerName] = useState('')
    const [customerEmail, setCustomerEmail] = useState('')

    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        const dialog = dialogRef.current

        dialog?.showModal()

        return () => dialog?.close()
    }, [])

    const createBooking = async () => {
        if (isSubmitting) return

        setIsSubmitting(true)
        setError('')

        try {
            const response = await fetch(`/api/booking-systems/${encodeURIComponent(calendarId)}/bookings`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        customerName: customerName.trim(),
                        customerEmail: customerEmail.trim(),
                        date: slot.date,
                        startTime: slot.startTime
                    })
                }
            )

            // Booked by another customer
            if (response.status === 409) {
                onConflict()
                return
            }

            // Display validation errors returned by backend
            if (!response.ok) {
                const data = await response.json().catch(() => null)

                setError(data?.message ?? 'Could not create booking')
                return
            }

            // Notify parent component about successful booking
            onBooked()
        } catch (error) {
            console.error(error)
            setError('Failed to confirm the booking.')
        } finally {
            setIsSubmitting(false)
        }
    }

    // Format selected date into more readable format
    const formattedDate = Temporal.PlainDate
        .from(slot.date)
        .toLocaleString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        })
    return (
        <dialog
            ref={dialogRef}
            onCancel={(event) => {
                event.preventDefault()

                if (!isSubmitting) {
                    onClose()
                }
            }}
            className='fixed inset-0 m-auto w-11/12 max-w-md rounded-xl bg-white p-6 shadow-xl backdrop:bg-black/50'
        >
            <h2 className='text-2xl font-semibold'>
                Book an appointment
            </h2>

            {/* Appointment details*/}
            <div className='mt-4 rounded-lg bg-slate-100 p-4'>
                <p className='font-medium'>
                    {formattedDate}
                </p>

                <p className='mt-1 text-slate-700'>
                    {slot.startTime} - {slot.endTime}
                </p>

                <p className='mt-1 text-sm text-slate-500'>
                    {timeZone}
                </p>
            </div>

            <form
                className='mt-6'
                onSubmit={(event) => {
                    event.preventDefault()
                    void createBooking()
                }}
            >
                <fieldset
                    disabled={isSubmitting}
                    className='space-y-4'
                >
                    <div>
                        <label 
                            htmlFor="customerName"
                            className='mb-1 block font-medium'
                        >
                            Full name
                        </label>

                        <input 
                            type="text"
                            name="customerName"
                            id="customerName" 
                            autoComplete='name'
                            required
                            value={customerName}
                            onChange={(event) => 
                                setCustomerName(event.target.value)
                            }
                            className='w-full rounded border border-slate-300 px-3 py-2'
                        />
                    </div>

                    <div>
                        <label 
                            htmlFor="customerEmail"
                            className='mb-1 block font-medium'
                        >
                            Email
                        </label>

                        <input 
                            type="text"
                            name="customerEmail"
                            id="customerEmail" 
                            autoComplete='email'
                            required
                            value={customerEmail}
                            onChange={(event) => 
                                setCustomerEmail(event.target.value)
                            }
                            className='w-full rounded border border-slate-300 px-3 py-2'
                        />
                    </div>

                    {error && (
                        <p role='alert' className='text-sm text-red-600'>
                            {error}
                        </p>
                    )}

                    <div className='flex justify-between gap-4 pt-2'>
                        <button
                            type='button'
                            onClick={onClose}
                            className='rounded border border-slate-300 px-4 py-2 hover:bg-slate-100'
                        >
                            Cancel
                        </button>

                        <button
                            type='submit'
                            className='rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50'
                        >
                            {isSubmitting ? 'Booking...' : 'Confirm booking'}
                        </button>
                    </div>

                </fieldset>
            </form>


        </dialog>
    )
}

export default BookingDialog