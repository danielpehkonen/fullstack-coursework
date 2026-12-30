import { Temporal } from "@js-temporal/polyfill";

// Used for both opening hours and individual appointments
export interface TimeRange {
    startTime: string,
    endTime: string
}

export const generateTimeSlots = (ranges: TimeRange[], slotMinutes: number): TimeRange[] => {
    if (![15, 30, 60].includes(slotMinutes)) {
        throw new Error('Invalid appointment duration')
    }

    const slots: TimeRange[] = []

    // Process each opening time range seperately
    for (const range of ranges) {
        let start = Temporal.PlainTime.from(range.startTime)
        const end = Temporal.PlainTime.from(range.endTime)

        // Generate appointments that fit in the opening hours
        while (start.until(end).total('minutes') >= slotMinutes) {
            const slotEnd = start.add({minutes: slotMinutes})

            // Store appointments in HH:mm format
            slots.push({
                startTime: start.toString({smallestUnit: 'minute'}),
                endTime: slotEnd.toString({smallestUnit: 'minute'})
            })

            // Continue from the end of previous appointment
            start = slotEnd
        }
    }

    // Return appointment slots in chronological order
    return slots.sort((a,b) => a.startTime.localeCompare(b.startTime))
}