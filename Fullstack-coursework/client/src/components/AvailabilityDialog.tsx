import { useEffect, useRef, useState } from 'react'
import { Temporal } from 'temporal-polyfill'
import { Trash, Plus, RotateCcw } from 'lucide-react'
import type { ITimeRange, IAvailabilityOverride, IAvailabilitySelection } from '../pages/Calendar'

// Temporary form row
interface IDraftRow extends ITimeRange {
    rowId: string
}

interface IAvailabilityDialogProps {
    calendarId: string,
    token: string,
    selection: IAvailabilitySelection,
    initialRanges: ITimeRange[],
    hasOverride: boolean,
    onClose: () => void,
    onSaved: (overrides: IAvailabilityOverride[]) => void,
    onUnauthorized: () => void
}



function AvailabilityDialog({
    calendarId,
    token,
    selection,
    initialRanges,
    hasOverride,
    onClose,
    onSaved,
    onUnauthorized
}: IAvailabilityDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)

    
    const [rows, setRows] = useState<IDraftRow[]>(() => {
        const ranges = selection.range ? [selection.range] : initialRanges

        return ranges.map((range) => ({
            ...range,
            rowId: crypto.randomUUID()
        }))
    })


    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState('')

    // Open the dialog when a date is selected
    useEffect(() => {
        const dialog = dialogRef.current

        dialog?.showModal()

        return () => dialog?.close()
    }, [])

    const formattedDate = Temporal.PlainDate
        .from(selection.date)
        .toLocaleString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        })

    // Add new editable time range
    const addRange = () => {
        const row: IDraftRow = {
            rowId: crypto.randomUUID(),
            startTime: '09:00',
            endTime: '17:00'
        }

        setRows((current) => [...current, row])
    }

    // Update selected row
    const updateRow = (rowId: string, changes: Partial<ITimeRange>) => {
        setRows((current) =>
            current.map((row) =>
                row.rowId === rowId
                    ? { ...row, ...changes }
                    : row
            )
        )
    }

    // Remove selected time range
    const removeRange = (rowId: string) => {
        setRows((current) => current.filter((row) => row.rowId !== rowId))
    }


    const saveAvailability = async (method: 'PUT' | 'DELETE') => {
        if (isSaving) return
        setIsSaving(true)
        setError('')

        try {
            // Remove temporary row IDs before sending to backend
            const ranges = rows.map(({ startTime, endTime }) => ({
                startTime,
                endTime
            }))

            const url = `/api/booking-systems/${encodeURIComponent(calendarId)}/availability-overrides/${selection.date}`

            const response = await fetch(url, {
                method,
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },

                //  Only PUT requests need opening hours
                ...(method === 'PUT' && {
                    body: JSON.stringify({ ranges })
                })
            })

            if (response.status === 401) {
                onUnauthorized()
                return
            }

            if (!response.ok) {
                const data = await response.json().catch(() => null)

                setError(data?.message ?? 'Could not update availability')
                return
            }

            const data = await response.json()

            // Update calendar with the saved overrides
            onSaved(data.availabilityOverrides)
        } catch (error) {
            console.error(error)
            setError('Could not update availability. Please try again.')
        } finally {
            setIsSaving(false)
        }
    }


    return (
        <dialog
            ref={dialogRef}
            onCancel={(event) => {
                event.preventDefault()

                if (!isSaving) {
                    onClose()
                }
            }}
            className='fixed inset-0 m-auto max-h-[85vh] w-11/12 max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl backdrop:bg-black/50'
        >
            <h2 className='text-2xl font-semibold'>
                Edit availability
            </h2>

            <p className='mt-1 text-slate-600'>
                {formattedDate}
            </p>

            {selection.range && initialRanges.length > 0 && (
                <p className='mt-2 text-sm text-slate-500'>
                    Saving will replace the existing opening hours for this date
                </p>
            )}

            {/* Show existing hours before replacing them */}
            {selection.range && (
                <div className='mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4'>
                    <h3 className='text-sm font-medium text-slate-700'>
                        Current opening hours
                    </h3>
                        {initialRanges.length > 0 ? (
                            <div className='mt-2 space-y-1'>
                                {initialRanges.map((range) => (
                                    <p
                                        key={`${range.startTime}-${range.endTime}`}
                                        className='text-sm text-slate-600'
                                    >
                                        {range.startTime} - {range.endTime} 
                                    </p>
                                ))}
                            </div>
                        ) : (
                            <p className='mt-1 text-sm text-slate-500'>
                                Closed all day
                            </p>
                        )}
                    
                </div>
            )}

            <form
                className='mt-6'
                onSubmit={(event) => {
                    event.preventDefault()
                    void saveAvailability('PUT')
                }}
            >
                <fieldset disabled={isSaving} className='space-y-5'>


                    {/* Editable opening hours  */}
                    <div className='space-y-3'>
                        <h3 className='font-medium'>
                            {selection.range ? 'New opening hours' : 'Opening hours'}
                        </h3>

                        {rows.length === 0 && (
                            <p className='rounded-lg bg-slate-100 p-3 text-sm text-slate-600'>
                                Closed all day
                            </p>
                        )}

                        {rows.map((row) => (
                            <div
                                key={row.rowId}
                                className='flex items-end gap-3'
                            >
                                <label className='grid flex-1 gap-1 text-sm'>
                                    Start time

                                    <input
                                        type="time"
                                        required
                                        value={row.startTime}
                                        onChange={(event) =>
                                            updateRow(row.rowId, {
                                                startTime: event.target.value
                                            })
                                        }
                                        className='w-full rounded border border-slate-300 p-2'
                                    />
                                </label>

                                <label className='grid flex-1 gap-1 text-sm'>
                                    End time

                                    <input
                                        type="time"
                                        required
                                        value={row.endTime}
                                        onChange={(event) =>
                                            updateRow(row.rowId, {
                                                endTime: event.target.value
                                            })
                                        }
                                        className='w-full rounded border border-slate-300 p-2'
                                    />
                                </label>

                                <button
                                    type='button'
                                    onClick={() => removeRange(row.rowId)}
                                    className='cursor-pointer rounded p-2 text-red-600 hover:bg-red-50'
                                >
                                    <Trash size={20} />
                                </button>
                            </div>
                        ))}
                    </div>

                    {/* Opening hour controls   */}
                        <button
                            type='button'
                            onClick={addRange}
                            className='flex cursor-pointer items-center gap-1 mt-4 px-4 py-2 border text-blue-700 rounded hover:bg-slate-100'
                        >
                            <Plus size={18} />
                            Add time range
                        </button>

                    {/* Restore the original weekly schedule */}
                    {hasOverride && (
                        <button
                            type='button'
                            onClick={() => void saveAvailability('DELETE')}
                            className='flex items-center gap-2 cursor-pointer text-sm text-slate-600  hover:text-slate-900'
                        >
                            <RotateCcw size={16} />
                            Restore weekly hours
                        </button>
                    )}

                    {error && (
                        <p role='alert' className='text-sm text-red-600'>
                            {error}
                        </p>
                    )}

                    {/* Dialog actions */}
                    <div className='flex justify-between gap-3 border-t border-slate-200 pt-4'>
                        <button
                            type='button'
                            onClick={onClose}
                            className='cursor-pointer rounded border border-slate-300 px-4 py-2 hover:bg-slate-100'
                        >
                            Cancel
                        </button>

                        <button
                            type='submit'
                            className='cursor-pointer rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50'
                        >
                            {isSaving ? 'Saving...' : 'Save changes'}
                        </button>
                    </div>
                </fieldset>
            </form>

        </dialog>
    )
}

export default AvailabilityDialog