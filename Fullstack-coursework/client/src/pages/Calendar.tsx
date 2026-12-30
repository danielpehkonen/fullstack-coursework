import { useEffect, useState, useRef } from 'react'
import { useParams } from 'react-router'
import { useAuth } from '../context/AuthContext'
import WeeklyHoursDialog, { type WeeklySchedule } from '../components/WeeklyHoursDialog'
import BookingDetailsDialog from '../components/BookingDetailsDialog'
import AvailabilityDialog from '../components/AvailabilityDialog'
import EditCalendarDialog from '../components/EditCalendarDialog'
import { Temporal } from 'temporal-polyfill'
import FullCalendar, { type CalendarRef, type EventInput } from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/react/daygrid'
import timeGridPlugin from '@fullcalendar/react/timegrid'
import themePlugin from '@fullcalendar/react/themes/monarch'
import interactionPlugin from '@fullcalendar/react/interaction'
import { Copy, Check, Pencil } from 'lucide-react'


interface ICalendarDetails extends WeeklySchedule {
    name: string,
    description?: string,
    isPublic: boolean,
    timeZone: string,
    availabilityOverrides: IAvailabilityOverride[]
}

export interface IBooking {
    _id: string,
    customerName: string,
    customerEmail: string,
    startTime: string,
    endTime: string,
    status: 'confirmed' | 'cancelled'
}

// Individual opening hours
export interface ITimeRange {
    startTime: string,
    endTime: string
}

// Custom opening hours for a specific date
export interface IAvailabilityOverride {
    date: string,
    ranges: ITimeRange[]
}

// Date and optional time range selected from the calendar
export interface IAvailabilitySelection {
    date: string,
    range?: ITimeRange
}

// Currently visible date range in FullCalendar
interface IVisibleRange {
    start: string,
    end: string,
    isMonth: boolean
}



type CalendarResult = { id: string, calendar: ICalendarDetails } | { id: string, error: string }

const calendarPlugins = [themePlugin, timeGridPlugin, dayGridPlugin, interactionPlugin]

function Calendar() {
    const { id } = useParams()
    const { token, logout } = useAuth()
    const [result, setResult] = useState<CalendarResult | null>(null)

    const [copied, setCopied] = useState(false)
    const [copyError, setCopyError] = useState('')

    const [selectedBooking, setSelectedBooking] = useState<IBooking | null>(null)
    const calendarRef = useRef<CalendarRef>(null)

    const [availabilitySelection, setAvailabilitySelection] = useState<IAvailabilitySelection | null>(null)
    const [visibleRange, setVisibleRange] = useState<IVisibleRange | null>(null)

    const [isEditingCalendar, setIsEditingCalendar] = useState(false)

    const [isUpdatingVisibility, setIsUpdatingVisibility] = useState(false)
    const [visibilityError, setVisibilityError] = useState('')

    useEffect(() => {
        if (!id || !token) return

        const controller = new AbortController()

        const fetchCalendar = async () => {
            try {
                const response = await fetch(`/api/booking-systems/${encodeURIComponent(id)}`, {
                    headers: { Authorization: `Bearer ${token}` },
                    signal: controller.signal
                })

                if (controller.signal.aborted) return

                if (response.status === 401) {
                    logout()
                    return
                }

                if (!response.ok) {
                    setResult({
                        id,
                        error: response.status === 404 ? 'Calendar not found.' : 'Could not load calendar.'
                    })
                    return
                }

                const calendar: ICalendarDetails = await response.json()

                if (!controller.signal.aborted) {
                    setResult({ id, calendar })
                }
            } catch {
                if (!controller.signal.aborted) {
                    setResult({ id, error: 'Could not load calendar.' })
                }
            }


        }

        void fetchCalendar()

        return () => controller.abort()
    }, [id, token, logout])

    const copyBookingLink = async () => {
        if (!id) return
        setCopyError('')

        try {
            // Generate public booking link using the current domain
            const bookingLink = `${window.location.origin}/book/${encodeURIComponent(id)}`

            // Copy URL to user's clipboard
            await navigator.clipboard.writeText(bookingLink)

            setCopied(true)
        } catch (error) {
            console.error(error)
            setCopyError('Could not copy booking link')
        }
    }

    // Reset the copy confirmation after two seconds
    useEffect(() => {
        if (!copied) return

        const timeout = setTimeout(() => {
            setCopied(false)
        }, 2000)

        return () => clearTimeout(timeout)
    }, [copied])

    // Only display the response that belongs to the current URL
    const current = result?.id === id ? result : null

    const calendar = current && 'calendar' in current ? current.calendar : null

    // Generate background events for the visible opening hours
    const openingHours: EventInput[] = []

    if (calendar && visibleRange) {
        let day = Temporal.PlainDate.from(visibleRange.start)
        const end = Temporal.PlainDate.from(visibleRange.end)

        while (Temporal.PlainDate.compare(day, end) < 0) {
            const date = day.toString()

            // Match weekday numbering to db
            const dayOfWeek = day.dayOfWeek % 7

            // Find custom opening hours for this date
            const override = calendar.availabilityOverrides?.find(
                (item) => item.date === date
            )

            // Custom opening hours take priority over weekly schedule
            const ranges = override?.ranges ??
                calendar.weeklyAvailability.filter(
                    (range) => range.dayOfWeek === dayOfWeek
                )

            // Highlight entire day in the monthly view
            if (visibleRange.isMonth && ranges.length > 0) {
                openingHours.push({
                    start: date,
                    allDay: true,
                    display: 'background',
                    color: '#16a34a'
                })
            } else {
                // Display individual opening hours in weekly view
                for (const range of ranges) {
                    openingHours.push({
                        start: `${date}T${range.startTime}`,
                        end: `${date}T${range.endTime}`,
                        display: 'background',
                        color: '#16a34a'
                    })
                }
            }
            // Move to te next calendar day
            day = day.add({ days: 1 })
        }
    }

    // Find existing custom opening hours for selected date
    const selectedOverride = calendar?.availabilityOverrides?.find(
        (override) => override.date === availabilitySelection?.date
    )

    // Convert Temporal weekday numbering to database format
    const selectedWeekday = availabilitySelection
        ? Temporal.PlainDate.from(availabilitySelection.date).dayOfWeek % 7 : null

    // Find regular opening hours for selected weekday
    const weeklyRanges = calendar?.weeklyAvailability?.filter(
        (range) => range.dayOfWeek === selectedWeekday
    ) ?? []

    // Custom hours take priority over weekly hours
    const initialRanges = selectedOverride?.ranges ?? weeklyRanges

    const fetchBookings = async (info: {
        startStr: string,
        endStr: string
    }) => {
        if (!id || !token) return []

        const params = new URLSearchParams({
            start: info.startStr,
            end: info.endStr
        })

        const response = await fetch(`/api/booking-systems/${encodeURIComponent(id)}/bookings?${params}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })

        if (response.status === 401) {
            logout()
            return []
        }

        if (!response.ok) {
            throw new Error('Could not load bookings')
        }

        const bookings: IBooking[] = await response.json()

        // Convert database bookings into FullCalendar events
        return bookings.map((booking) => ({
            id: booking._id,
            title: booking.customerName,
            start: booking.startTime,
            end: booking.endTime,
            color: '#2563eb',
            contrastColor: '#ffffff',
            extendedProps: {
                booking
            }
        }))
    }

    const toggleVisibility = async (isPublic: boolean) => {
        if (!id || !token || isUpdatingVisibility) return

        setIsUpdatingVisibility(true)
        setVisibilityError('')

        try {
            const response = await fetch(`/api/booking-systems/${encodeURIComponent(id)}/visibility`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ isPublic })
                })

            if (response.status === 401) {
                logout()
                return
            }

            if (!response.ok) {
                setVisibilityError('Could not update visibility')
                return
            }

            const data = await response.json()

            setResult((previous) => {
                if (
                    !previous ||
                    previous.id !== id ||
                    !('calendar' in previous)
                ) {
                    return previous
                }
                return {
                    id: previous.id,
                    calendar: {
                        ...previous.calendar,
                        isPublic: data.isPublic
                    }
                }
            })
        } catch (error) {
            console.error(error)
            setVisibilityError('Could not update calendar visibility')
        } finally {
            setIsUpdatingVisibility(false)
        }
    }


    return (
        <div className='mx-auto max-w-6xl space-y-6 px-4 py-8'>
            {!current && <p role='status'>Loading calendar...</p>}

            {current && 'error' in current && (
                <p className='text-red-600'>{current.error}</p>
            )}

            {current && 'calendar' in current && (
                <>
                    <div className='flex items-start justify-between gap-4'>
                        <div className='min-w-0'>
                            <h1 className='text-2xl font-bold'>
                                <button
                                    type='button'
                                    onClick={() => setIsEditingCalendar(true)}
                                    className='group inline-flex cursor-pointer items-center gap-3 text-left'
                                >
                                    {current.calendar.name}
                                    <Pencil
                                        size={18}
                                        className='shrink-0 text-slate-400 transition-opacity duration-200 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group hover:text-blue-600 group-focus-visible:opacity-100'
                                    />
                                </button>
                            </h1>
                            {current.calendar.description && (
                                <p className='mt-1 text-slate-600'>{current.calendar.description}</p>
                            )}
                        </div>

                        <div className='flex items-center gap-3'>
                            <span className='text-sm font-medium text-slate-700'>
                                {current.calendar.isPublic ? 'Public' : 'Private'}
                            </span>
                            <div className='toggle'>
                                <input
                                    id='calendar-visibility'
                                    type='checkbox'
                                    role='switch'
                                    checked={current.calendar.isPublic ?? false}
                                    disabled={isUpdatingVisibility}
                                    onChange={(event) => {void toggleVisibility(event.target.checked)}}
                                />
                                <label htmlFor="calendar-visibility"></label>
                                
                            </div>
                        </div>

                        {visibilityError && (
                            <p role='alert' className='text-sm text-red-600'>
                                {visibilityError}
                            </p>
                        )}

                    </div>

                    {isEditingCalendar && token && (
                        <EditCalendarDialog
                            calendarId={current.id}
                            calendar={current.calendar}
                            token={token}
                            onClose={() => setIsEditingCalendar(false)}
                            onUnauthorized={(logout)}
                            onSaved={(updated) => {
                                setResult((previous) => {
                                    if (
                                        !previous ||
                                        previous.id !== current.id ||
                                        !('calendar' in previous)
                                    ) {
                                        return previous
                                    }

                                    return {
                                        id: previous.id,
                                        calendar: {
                                            ...previous.calendar,
                                            ...updated
                                        }
                                    }
                                })
                                setIsEditingCalendar(false)
                            }}
                        />
                    )}

                    <div className='flex items-center justify-between gap-3'>
                        {token && (
                            <WeeklyHoursDialog
                                key={current.id}
                                calendarId={current.id}
                                token={token}
                                schedule={{
                                    slotMinutes: current.calendar.slotMinutes ?? 30,
                                    bookingWindowDays: current.calendar.bookingWindowDays ?? 30,
                                    minimumNoticeHours: current.calendar.minimumNoticeHours ?? 1,
                                    weeklyAvailability: current.calendar.weeklyAvailability ?? []
                                }}
                                onUnauthorized={logout}
                                onSaved={(saved) => {
                                    setResult((previous) => {
                                        if (!previous || previous.id !== current.id || !('calendar' in previous)) {
                                            return previous
                                        }

                                        return {
                                            id: previous.id,
                                            calendar: { ...previous.calendar, ...saved }
                                        }
                                    })
                                }}
                            />
                        )}

                        {/* Copy public booking link*/}
                        <button
                            type='button'
                            onClick={copyBookingLink}
                            className='flex items-center gap-2 rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700'
                        >
                            {copied ? (
                                <>
                                    <Check size={18} />
                                    Link copied!
                                </>
                            ) : (
                                <>
                                    <Copy size={18} />
                                    Copy booking link
                                </>
                            )}
                        </button>

                    </div>

                    {copyError && (
                        <p role='alert' className='text-sm text-red-600'>
                            {copyError}
                        </p>
                    )}

                    <FullCalendar
                        plugins={calendarPlugins}
                        ref={calendarRef}
                        initialView='timeGridWeek'
                        firstDay={1}
                        datesSet={(info) => {
                            // Store currently visible calendar dates
                            setVisibleRange({
                                start: info.startStr.slice(0, 10),
                                end: info.endStr.slice(0, 10),
                                isMonth: info.view.type === 'dayGridMonth'
                            })
                        }}
                        navLinks={true}
                        navLinkDayClick={(date) => {
                            // Format the selected date using the calendar's time zone
                            const selectedDate = calendarRef.current?.getApi().formatIso(date, true)

                            if (!selectedDate) return

                            // Open entire day's availability for editing
                            setAvailabilitySelection({
                                date: selectedDate
                            })
                        }}
                        timeZone={current.calendar.timeZone}
                        allDaySlot={false}
                        selectable={true}
                        selectMirror={true}
                        selectMinDistance={0}
                        dateClick={(info) => {
                            if (!info.allDay) return

                            setAvailabilitySelection({
                                date: info.dateStr.slice(0, 10)
                            })
                        }}

                        select={(info) => {
                            // Monthly view selection contains whole days
                            if (info.allDay) {
                                setAvailabilitySelection({
                                    date: info.startStr.slice(0, 10)
                                })

                                calendarRef.current?.getApi().unselect()
                                return
                            }

                            // Extract selected dates

                            const startDate = info.startStr.slice(0, 10)
                            const endDate = info.endStr.slice(0, 10)

                            // Only allow time ranges within a single day
                            if (startDate !== endDate) {
                                calendarRef.current?.getApi().unselect()
                                return
                            }

                            // Store the selected date and time range
                            setAvailabilitySelection({
                                date: startDate,
                                range: {
                                    startTime: info.startStr.slice(11, 16),
                                    endTime: info.endStr.slice(11, 16)
                                }
                            })

                            // Clear the temporary selection from the calendar
                            calendarRef.current?.getApi().unselect()
                        }}
                        // Match calendar grid interval with appointment duration
                        slotDuration={{ minutes: current.calendar.slotMinutes ?? 30 }}

                        eventClick={(info) => {
                            const booking = info.event.extendedProps.booking

                            if (booking) {
                                setSelectedBooking(booking)
                            }
                        }}

                        // Display recurring business hours
                        eventSources={[
                            {
                                // Opening hours
                                events: openingHours
                            },
                            {
                                // Confirmed customer bookings
                                events: fetchBookings
                            }

                        ]}

                        eventSourceFailure={(error) => {
                            console.error('Could not load bookings', error)
                        }}

                        slotHeaderFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
                        headerToolbar={{
                            left: 'prev,next today',
                            center: 'title',
                            right: 'timeGridWeek,dayGridMonth'
                        }}
                        height={700}
                    />

                    {/* Calendar color legend */}
                    <div className='flex flex-wrap items-center justify-center gap-6 text-sm text-slate-600'>
                        <div className='flex items-center gap-2'>
                            <span className='h-4 w-4 rounded border border-green-300 bg-green-100' />
                            <span>Opening hours</span>
                        </div>

                        <div className='flex items-center gap-2'>
                            <span className='h-4 w-4 rounded bg-blue-600' />
                            <span>Confirmed bookings</span>
                        </div>
                    </div>



                    {selectedBooking && token && id && (
                        <BookingDetailsDialog
                            booking={selectedBooking}
                            calendarId={id}
                            timeZone={current.calendar.timeZone}
                            token={token}
                            onUnauthorized={logout}
                            onClose={() => {
                                setSelectedBooking(null)
                            }}
                            onCancelled={() => {
                                setSelectedBooking(null)
                                calendarRef.current?.getApi().refetchEvents()
                            }}
                        />
                    )}
                </>
            )}


            {/* Temporary preview of the selected availability */}
            {availabilitySelection && token && id && (
                <AvailabilityDialog
                    calendarId={id}
                    token={token}
                    selection={availabilitySelection}
                    initialRanges={initialRanges}
                    hasOverride={Boolean(selectedOverride)}
                    onUnauthorized={logout}

                    onClose={() => {
                        setAvailabilitySelection(null)
                    }}

                    onSaved={(overrides) => {
                        // Update the calendar with the saved opening hours
                        setResult((previous) => {
                            if (
                                !previous ||
                                previous.id !== id ||
                                !('calendar' in previous)
                            ) {
                                return previous
                            }

                            return {
                                id: previous.id,
                                calendar: {
                                    ...previous.calendar,
                                    availabilityOverrides: overrides
                                }
                            }
                        })

                        setAvailabilitySelection(null)
                    }}
                />
            )}
        </div>

    )
}

export default Calendar