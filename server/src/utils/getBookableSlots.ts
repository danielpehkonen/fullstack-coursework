import { Temporal } from "@js-temporal/polyfill";
import { generateTimeSlots } from "./generateTimeslots.js";
import type { TimeRange } from "./generateTimeslots.js";

// Regular weekly opening hours
interface WeeklyTimeRange extends TimeRange {
    dayOfWeek: number
}

// Custom opening hours for a specific date
interface AvailabilityOverride {
    date: string,
    ranges: TimeRange[]
}

// Calendar settings required to calculate bookable slots
interface AvailabilitySettings {
    timeZone: string,
    slotMinutes: number,
    bookingWindowDays: number,
    minimumNoticeHours: number,
    weeklyAvailability: WeeklyTimeRange[],
    availabilityOverrides?: AvailabilityOverride[]
}




export const getBookableSlots = (calendar: AvailabilitySettings, date: string): TimeRange[] => {
    const {timeZone, slotMinutes, weeklyAvailability, availabilityOverrides} = calendar

    const bookingWindowDays = calendar.bookingWindowDays ?? 30
    const minimumNoticeHours = calendar.minimumNoticeHours ?? 1

    // Get current date and time in calendar's time zone
    const now = Temporal.Now.zonedDateTimeISO(timeZone)
    const today = now.toPlainDate()

    // Convert requested date into Temporal date
    const requestedDate = Temporal.PlainDate.from(date)

    // Calculate first date outside the booking window
    const windowEnd = today.add({
        days: bookingWindowDays
    })

    // Reject past dates and dates outside the booking window
    if (
        Temporal.PlainDate.compare(requestedDate, today) < 0 ||
        Temporal.PlainDate.compare(requestedDate, windowEnd) >= 0
    ) {
        return []
    }

    // Match weekday numbering to database
    const dayOfWeek = requestedDate.dayOfWeek % 7

    // Check if custom opening hours exist for requested date
    const override = availabilityOverrides?.find(
        (item) => item.date === date
    )

    // Use custom opening hours, otherwise use weekly hours
    const ranges = override ? override.ranges : weeklyAvailability.filter((range) => range.dayOfWeek === dayOfWeek)

    // Generate individual time slots
    const slots = generateTimeSlots(ranges, slotMinutes)

    // Calculate earliest allowed appointment time
    const earliestStart = now.add({
        hours: minimumNoticeHours
    })

    // Remove appointments that start too soon
    return slots.filter((slot) => {
        try {
            const start = requestedDate.toPlainDateTime(slot.startTime).toZonedDateTime(timeZone, {disambiguation: 'reject'})

            const end = requestedDate.toPlainDateTime(slot.endTime).toZonedDateTime(timeZone, {disambiguation: 'reject'})

            const duration = end.epochMilliseconds - start.epochMilliseconds

            return(Temporal.ZonedDateTime.compare(start, earliestStart) >= 0 && duration === slotMinutes * 60_000)
        } catch (error) {
            if (error instanceof RangeError) return false
            throw error
        }
    })
}