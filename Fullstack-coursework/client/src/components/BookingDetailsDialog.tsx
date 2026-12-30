import { useEffect, useRef, useState } from "react";
import type { IBooking } from "../pages/Calendar";

interface BookingDetaisDialogProps {
    booking: IBooking,
    calendarId: string,
    timeZone: string,
    token: string,
    onClose: () => void,
    onCancelled: () => void,
    onUnauthorized: () => void
}

function BookingDetailsDialog({
    booking,
    calendarId,
    timeZone,
    token,
    onClose,
    onCancelled,
    onUnauthorized
}: BookingDetaisDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const [confirmCancel, setConfirmCancel] = useState(false)
    const [isCancelling, setIsCancelling] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        const dialog = dialogRef.current

        dialog?.showModal()

        return () => dialog?.close()

    }, [])

    // Format the booking date in the calendar's time zone
    const formattedDate = new Date(booking.startTime)
        .toLocaleDateString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone
        })

    // Format appointment times using the same time zone
    const formatTime = (time: string) => {
        return new Date(time).toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone
        })
    }

    const cancelBooking = async () => {
        if (isCancelling) return

        setIsCancelling(true)
        setError('')

        try {
            const response = await fetch(`/api/booking-systems/${encodeURIComponent(calendarId)}/bookings/${encodeURIComponent(booking._id)}/cancel`, {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })

            if (response.status === 401) {
                onUnauthorized()
                return
            }

            if (!response.ok) {
                const data = await response.json().catch(() => null)

                setError(data?.message ?? 'Could not cancel booking')
                return
            }

            onCancelled()
        } catch (error) {
            console.error(error)
            setError('Could not cancel booking. Please try again.')
        } finally {
            setIsCancelling(false)
        }

    }

    return (
        <dialog
            ref={dialogRef}
            onCancel={(event) => {
                event.preventDefault()

                if (!isCancelling) {
                    onClose()
                }
            }}
            className="fixed inset-0 m-auto w-11/12 max-w-md rounded-xl bg-white p-6 shadow-xl backdrop:bg-black/50"
        >
            <h2 className="text-2xl font-semibold">
                Booking details
            </h2>

            <div className="mt-6 space-y-4">
                <div>
                    <p className="text-sm text-slate-500">
                        Customer
                    </p>

                    <p className="font-medium">
                        {booking.customerName}
                    </p>
                </div>

                <div>
                    <p className="text-sm text-slate-500">
                        Email
                    </p>

                    <p className="break-words font-medium">
                        {booking.customerEmail}
                    </p>
                </div>

                <div>
                    <p className="text-sm text-slate-500">
                        Date
                    </p>

                    <p className="font-medium">
                        {formattedDate}
                    </p>
                </div>

                <div>
                    <p className="text-sm text-slate-500">
                        Time
                    </p>

                    <p className="font-medium">
                        {formatTime(booking.startTime)} - {formatTime(booking.endTime)}
                    </p>
                </div>

                <div>
                    <p className="text-sm text-slate-500">
                        Status
                    </p>

                    <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium capitalize text-green-700">
                        {booking.status}
                    </span>
                </div>

                {/* Cancellation confirmatino   */}
                {confirmCancel && (
                    <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4">
                        <p className="font-medium text-red-800">
                            Are you sure you want to cancel this booking?
                        </p>
                    </div>
                )}

                {error && (
                    <p role="alert" className="mt-4 text-sm text-red-600">
                        {error}
                    </p>
                )}

                {/* Dialog actions  */}
                <div className="mt-6 flex justify-between gap-3">
                    {confirmCancel ? (
                        <>
                            <button
                                type="button"
                                disabled={isCancelling}
                                onClick={() => {
                                    setConfirmCancel(false)
                                    setError('')
                                }}
                                className="cursor-pointer rounded border border-slate-300 px-4 py-2 hover:bg-slate-100"
                            >
                                Go back
                            </button>

                            <button
                                type="button"
                                disabled={isCancelling}
                                onClick={cancelBooking}
                                className="cursor-pointer rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
                            >
                                {isCancelling ? 'Cancelling...' : 'Confirm cancellation'}
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={onClose}
                                className="cursor-pointer rounded border border-slate-300 px-4 py-2 hover:bg-slate-100"
                            >
                                Close
                            </button>

                            <button
                                type="button"
                                onClick={() => setConfirmCancel(true)}
                                className="cursor-pointer rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
                            >
                                Cancel booking
                            </button>
                        </>
                    )}

                </div>

            </div>

        </dialog>
    )


}

export default BookingDetailsDialog