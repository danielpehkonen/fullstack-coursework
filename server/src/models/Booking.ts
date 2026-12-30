import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
    bookingSystemId: {type: mongoose.Schema.Types.ObjectId, ref: 'BookingSystem', required: true},
    customerName: {type: String, required: true, trim: true},
    customerEmail: {type: String, required: true, trim: true, lowercase: true},
    startTime: {type: Date, required: true},
    endTime: {type: Date, required: true},
    status: {type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed', required: true},
    // Prevent overlaps in db
    occupiedMinutes: {type: [Date], required: true, select: false}
}, {timestamps: true})

// Generate occupied minutes before validating a booking
bookingSchema.pre('validate', function() {
    if (!this.startTime || !this.endTime) return

    const start = this.startTime.getTime()
    const end = this.endTime.getTime()

    const duration = (end - start) / 60_000

    // Only allow supported durations aligned to whole minutes
    if (![15, 30, 60].includes(duration) || start % 60_000 !== 0) {
        this.invalidate('endTime', 'Invalid appointment duration or start time')
        return
    }

    const minutes: Date[] = []

    //Reserve each minute until the appointment ends
    for (let time = start; time < end; time += 60_000) {
        minutes.push(new Date(time))
    }

    this.set('occupiedMinutes', minutes)
})

// Prevent overlapping confirmed bookings
bookingSchema.index(
    {
        bookingSystemId: 1,
        occupiedMinutes: 1
    },
    {
        unique: true,
        partialFilterExpression: {
            status: 'confirmed'
        }
    }
)

const Booking = mongoose.model('Booking', bookingSchema)

export default Booking