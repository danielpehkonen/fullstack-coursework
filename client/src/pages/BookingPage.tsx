import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { Temporal } from 'temporal-polyfill'
import BookingDialog from '../components/BookingDialog'

import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/react/timegrid'
import themePlugin from '@fullcalendar/react/themes/monarch'


interface IPublicCalendar {
  name: string,
  description?: string
  timeZone: string,
  slotMinutes: number,
  minDate: string,
  maxDate: string
}

export interface IAvailableSlot {
  date: string,
  startTime: string,
  endTime: string
}

const calendarPlugins = [themePlugin, timeGridPlugin]

function BookingPage() {
  const { id } = useParams()

  const [calendar, setCalendar] = useState<IPublicCalendar | null>(null)
  const [slots, setSlots] = useState<IAvailableSlot[]>([])
  const [selectedSlot, setSelectedSlot] = useState<IAvailableSlot | null>(null)
  const [startDate, setStartDate] = useState('')
  const [days, setDays] = useState(7)

  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingSlots, setIsLoadingSlots] = useState(false)

  const [error, setError] = useState('')
  const [slotsError, setSlotsError] = useState('')

  const [refreshKey, setRefreshKey] = useState(0)
  const [bookingSuccess, setBookingSuccess] = useState('')
  const [bookingError, setBookingError] = useState('')

  useEffect(() => {
    if (!id) return

    const controller = new AbortController()
    const fetchCalendar = async () => {
      try {
        setIsLoading(true)
        setError('')
        setCalendar(null)
        setSelectedSlot(null)
        setStartDate('')
        setSlots([])
        setBookingSuccess('')
        setBookingError('')

        const response = await fetch(`/api/booking-systems/${encodeURIComponent(id)}/public`,
          {
            signal: controller.signal
          }
        )

        if (controller.signal.aborted) return

        if (!response.ok) {
          setError(
            response.status === 404 ? 'Calendar not found' : 'Could not load calendar'
          )
          return
        }

        const data: IPublicCalendar = await response.json()

        if (!controller.signal.aborted) {
          setCalendar(data)
        }
      } catch {
        if (controller.signal.aborted) return

        setError('Could not load calendar')
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }
    void fetchCalendar()

    // Cancel unfinished request upon leaving the page
    return () => controller.abort()
  }, [id])

  // Fetch available slots
  useEffect(() => {
    if (!id || !startDate || !calendar) return

    const controller = new AbortController()

    const fetchSlots = async () => {
      try {
        setIsLoadingSlots(true)
        setSlotsError('')
        setSlots([])

        const response = await fetch(`/api/booking-systems/${encodeURIComponent(id)}/availability?date=${startDate}&days=${days}`,
          {
            signal: controller.signal
          }
        )

        if (controller.signal.aborted) return

        if (!response.ok) {
          setSlotsError('Could not load available slots')
          return
        }

        const data = await response.json()

        if (!controller.signal.aborted) {
          setSlots(data.slots)
        }

      } catch {
        if (controller.signal.aborted) return

        setSlotsError('Could not load available slots')
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingSlots(false)
        }
      }
    }

    void fetchSlots()

    return () => controller.abort()
  }, [id, startDate, days, calendar, refreshKey])

  // Convert available slots into FullCalendar events
  const events = slots.map((slot) => ({
    id: `${slot.date}-${slot.startTime}`,
    title: 'Available',
    start: `${slot.date}T${slot.startTime}`,
    end: `${slot.date}T${slot.endTime}`,
    color: '#16a34a'
  }))




  if (isLoading) {
    return (
      <p className='mt-10 text-center' role='status'>
        Loading calendar...
      </p>
    )
  }

  if (error || !calendar) {
    return (
      <p className='mt-10 text-center text-red-600' role='alert'>
        {error || 'Calendar not found'}
      </p>
    )
  }

  // FullCalendar excludes end date from the valid range
  const calendarEnd = Temporal.PlainDate
    .from(calendar.maxDate)
    .add({ days: 1 })
    .toString()

  return (
    <div className='mx-auto max-w-6xl space-y-6 px-4 py-8'>

      {/* Calendar info */}
      <div>
        <h1 className='text-3xl font-bold'>
          {calendar.name}
        </h1>

        {calendar.description && (
          <p className='mt-2 text-slate-600'>
            {calendar.description}
          </p>
        )}
      </div>

      {/* Booking instructions  */}
      <div>
        <h2 className='text-xl font-semibold'>
          Select an appointment
        </h2>

        <p className='mt-1 text-slate-500'>
          Choose available time below to book your appointment
        </p>

        <p className='mt-2 text-sm text-slate-500'>
          Duration: {calendar.slotMinutes} minutes - {calendar.timeZone}
        </p>
      </div>

      {isLoadingSlots && (
        <p role='status'>Loading available slots...</p>
      )}

      {slotsError && (
        <p role='alert' className='text-red-600'>
          {slotsError}
        </p>
      )}

      {!isLoadingSlots && !slotsError && startDate && slots.length === 0 && (
        <p className='text-slate-500'>
          No available slots during this period.
        </p>
      )}

      {bookingSuccess && (
        <p role='status' className='rounded-lg border border-green-200 bg-green-50 p-4 text-green-800'>
          {bookingSuccess}
        </p>
      )}

      {bookingError && (
        <p role='alert' className='rounded-lg border border-red-200 bg-red-50 p-4 text-red-800'>
          {bookingError}
        </p>
      )}

      {/* Customer's booking calendar */}
      <FullCalendar
        plugins={calendarPlugins}
        initialView='timeGridWeek'
        initialDate={calendar.minDate}
        firstDay={1}
        timeZone={calendar.timeZone}
        allDaySlot={false}
        height={700}

        validRange={{
          start: calendar.minDate,
          end: calendarEnd
        }}

        slotDuration={{
          minutes: calendar.slotMinutes
        }}

        slotHeaderFormat={{
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        }}

        eventTimeFormat={{
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        }}

        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'timeGridWeek,timeGridDay'
        }}

        events={events}

        datesSet={(info) => {
          const start = Temporal.PlainDate.from(
            info.startStr.slice(0, 10)
          )

          const end = Temporal.PlainDate.from(
            info.endStr.slice(0, 10)
          )

          console.log('Start date:', start.toString())
          console.log('End date:', end.toString())
          console.log('Days:', start.until(end).days)


          setStartDate(start.toString())
          setDays(start.until(end).days)
        }}

        eventClick={(info) => {
          const slot = slots.find((slot) => `${slot.date}-${slot.startTime}` === info.event.id)

          if (slot) {
            setBookingSuccess('')
            setBookingError('')
            setSelectedSlot(slot)
          }
        }}
      />

      {selectedSlot && id && (
        <BookingDialog
          calendarId={id}
          slot={selectedSlot}
          timeZone={calendar.timeZone}
          onClose={() => {
            setSelectedSlot(null)
          }}
          onBooked={() => {
            // Close dialog and show confirmation
            setBookingSuccess(`Booking confirrmed for ${selectedSlot.date} at ${selectedSlot.startTime}`)
            setSelectedSlot(null)

            // Fetch updated availability
            setRefreshKey((current) => current + 1)
          }}
          onConflict={() => {
            setBookingError(
              'This appointment has already been booked. Please select another time'
            )
            setSelectedSlot(null)
            setRefreshKey((current) => current + 1)
          }}
        />
      )}
    </div>
  )
}

export default BookingPage