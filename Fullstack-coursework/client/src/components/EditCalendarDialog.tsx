import { useEffect, useRef, useState } from "react";

interface ICalendarDetails {
    name: string,
    description?: string
}

interface EditCalendarDialogProps {
    calendarId: string,
    calendar: ICalendarDetails,
    token: string,
    onClose: () => void,
    onSaved: (updated: ICalendarDetails) => void
    onUnauthorized: () => void
}

function EditCalendarDialog({
    calendarId,
    calendar,
    token,
    onClose,
    onSaved,
    onUnauthorized
}: EditCalendarDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)

    const [name, setName] = useState(calendar.name)
    const [description, setDescription] = useState(calendar.description ?? '')

    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        const dialog = dialogRef.current
        dialog?.showModal()

        return () => dialog?.close()
    }, [])

    const saveChanges = async () => {
        if (isSaving) return

        setIsSaving(true)
        setError('')

        try {
            const response = await fetch(
                `/api/booking-systems/${encodeURIComponent(calendarId)}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        name,
                        description
                    })
                }

                
            )

            if (response.status === 401) {
                    onUnauthorized()
                    return
            }

            if(!response.ok) {
                const data = await response.json().catch(() => null)
                setError(data?.message ?? 'Could not update calendar')
                return
            }

            // Send updated calendar details to the parent
            const updated: ICalendarDetails = await response.json()

            onSaved(updated)
        } catch (error) {
            console.error(error)
            setError('Could not update calendar. Please try again')
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <dialog
            ref={dialogRef}
            onCancel={(event) => {
                event.preventDefault()

                if(!isSaving) {
                    onClose()
                }
            }}
            className="fixed inset-0 m-auto w-11/12 max-w-md rounded-xl bg-white p-6 shadow-xl backdrop:bg-black/50"
        >
            <h2 className="text-2xl font-semibold">
                Edit calendar
            </h2>

            <form
                className="mt-6"
                onSubmit={(event) => {
                    event.preventDefault()
                    void saveChanges()
                }}
            >
                <fieldset disabled={isSaving} className="space-y-4">
                    <div>
                        <label className="mb-1 block font-medium">
                            Calendar name
                        </label>
                        
                        <input
                            type="text"
                            required
                            maxLength={80}
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            className="w-full rounded border border-slate-300 px-3 py-2"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block font-medium">
                            Description
                        </label>
                        
                        <textarea
                            rows={4}
                            maxLength={1000}
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                            className="w-full resize-y rounded border border-slate-300 px-3 py-2"
                        />
                    </div>

                    {error && (
                        <p role="alert" className="text-sm text-red-600">
                            {error}
                        </p>
                    )}

                    <div className="flex justify-between gap-3 border-t border-slate-200 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer rounded border border-slate-300 px-4 py-2 hover:bg-slate-100"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={isSaving || !name.trim()}
                            className="cursor-pointer rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSaving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </fieldset>
            </form>
        </dialog>
    )
}

export default EditCalendarDialog