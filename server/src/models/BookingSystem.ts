import mongoose, {Schema, model} from 'mongoose'

const availabilityWindowSchema = new Schema({
    dayOfWeek: {type: Number, required: true, min: 0, max: 6},
    startTime: {type: String, required: true},
    endTime: {type: String, required: true}
},
{_id: false})

// Indiviudal opening hours for a specific date
const timeRangeSchema = new mongoose.Schema({
    startTime: {type: String, required: true},
    endTime: {type: String, required: true},
}, {_id: false})

// Override regular weekly schedule for a specific date
const availabilityOverrideSchema = new mongoose.Schema({
    date: {type: String, required: true},

    // Empty array means day is closed
    ranges:{type: [timeRangeSchema], default: []}
}, {_id: false})

const bookingSystemSchema = new Schema({
    ownerId: {type: Schema.Types.ObjectId, ref: 'User', required: true},
    name: {type: String, required: true, trim: true, maxlength: 80},
    description: {type: String, trim: true, default: '', maxLength: 1000},
    isPublic: {type: Boolean, default: false, required: true},

    // Duration of one time slot
    slotMinutes: {type: Number, required: true, enum: [15, 30, 60], default: 30},

    // Calendar days available for booking
    bookingWindowDays: {type: Number, enum: [7, 14, 30, 60, 90], default: 30, required: true},

    minimumNoticeHours: {type: Number, enum: [0, 1, 2, 12, 24], default: 1, required: true},
    timeZone: {type: String, required: true, default: 'Europe/Helsinki'},

    // Default recurring weekly opening hours
    weeklyAvailability: {type: [availabilityWindowSchema], default: []},

    // Date-specific opening hours that replace weekly availability
    availabilityOverrides: {type: [availabilityOverrideSchema], default: []}
},
{
    timestamps: true,
    optimisticConcurrency: true
})

const BookingSystem = model('BookingSystem', bookingSystemSchema)

export default BookingSystem