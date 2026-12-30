import type { Request, Response, NextFunction } from 'express'

import type { CustomRequest } from '../middleware/authMiddleware.js'
import { validationResult } from 'express-validator'
import BookingSystem from '../models/BookingSystem.js'
import { isObjectIdOrHexString } from 'mongoose'
import { getBookableSlots } from '../utils/getBookableSlots.js'
import Booking from '../models/Booking.js'
import { Temporal } from '@js-temporal/polyfill'
import { availabilityOverrideParams } from '../validators/bookingSystemValidators.js'
import mongoose from 'mongoose'

interface AvailableSlot {
    date: string,
    startTime: string,
    endTime: string
}

// @desc    Create a booking system
// @route   POST /api/booking-systems
// @access  Private
export const createBookingSystem = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            res.status(401)
            throw new Error('Not authorized')
        }

        const errors = validationResult(req)

        if (!errors.isEmpty()) {
            res.status(400)
            throw new Error(errors.array()[0]?.msg ?? 'Invalid input')
        }

        const { name, description, slotMinutes } = req.body

        // Use authenticated user as owner
        const bookingSystem = await BookingSystem.create({
            ownerId: req.user.id,
            name,
            description,
            slotMinutes
        })

        res.status(201).json(bookingSystem)
    } catch (error) {
        next(error)
    }
}

// @desc    Get current user's booking systems
// @route   GET /api/booking-systems
// @access  Private
export const getBookingSystems = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            res.status(401)
            throw new Error('Not authorized')
        }

        // Return user's owned booking systems
        const bookingSystems = await BookingSystem.find({
            ownerId: req.user.id,
        }).sort({ createdAt: -1 })

        res.status(200).json(bookingSystems)
    } catch (error) {
        next(error)
    }
}

// @desc    Get one calendar owned by the current user
// @route   GET /api/booking-systems/:id
// @access  Private
export const getBookingSystem = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            res.status(401)
            throw new Error('Not authorized')
        }

        const { id } = req.params

        if (typeof id !== 'string' || !isObjectIdOrHexString(id)) {
            res.status(400)
            throw new Error('Invalid calendar ID')
        }

        // Match requested calendar and authenticated owner
        const calendar = await BookingSystem.findOne({
            _id: id,
            ownerId: req.user.id,
        }).select('name description timeZone slotMinutes bookingWindowDays minimumNoticeHours weeklyAvailability isPublic availabilityOverrides')

        if (!calendar) {
            res.status(404)
            throw new Error('Calendar not found')
        }

        res.json(calendar)
    } catch (error) {
        next(error)
    }
}

// @desc    Delete one calendar owned by the current user
// @route   DELETE /api/booking-systems/:id
// @access  Private
export const deleteBookingSystem = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            res.status(401)
            throw new Error('Not authorized')
        }

        const { id } = req.params

        if (typeof id !== 'string' || !isObjectIdOrHexString(id)) {
            res.status(400)
            throw new Error('Invalid calendar ID')
        }

        // Delete calendar belonging to the authenticated user
        const deletedCalendar = await BookingSystem.findOneAndDelete({
            _id: id,
            ownerId: req.user.id
        })

        if (!deletedCalendar) {
            res.status(404)
            throw new Error('Calendar not found')
        }

        // Permanently delete all bookings associated with the calendar
        await Booking.deleteMany({
            bookingSystemId: deletedCalendar._id
        })

        res.status(204).end()
    } catch (error) {
        next(error)
    }
}

// @desc    Update calendar's weekly hours
// @route   PUT /api/booking-systems/:id/availability
// @access  Private
export const updateAvailability = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            res.status(401)
            throw new Error('Not authorized')
        }

        const { id } = req.params

        if (typeof id !== 'string' || !isObjectIdOrHexString(id)) {
            res.status(400)
            throw new Error('Invalid calendar ID')
        }

        const errors = validationResult(req)

        if (!errors.isEmpty()) {
            res.status(400)
            throw new Error(errors.array()[0]?.msg ?? 'Invalid availability')
        }

        const { weeklyAvailability, slotMinutes, bookingWindowDays, minimumNoticeHours } = req.body

        const calendar = await BookingSystem.findOneAndUpdate(
            { _id: id, ownerId: req.user.id },
            { $set: { weeklyAvailability, slotMinutes, bookingWindowDays, minimumNoticeHours } },
            { returnDocument: 'after', runValidators: true }
        )

        if (!calendar) {
            res.status(404)
            throw new Error('Calendar not found')
        }

        res.json({
            weeklyAvailability: calendar.weeklyAvailability,
            slotMinutes: calendar.slotMinutes,
            bookingWindowDays: calendar.bookingWindowDays,
            minimumNoticeHours: calendar.minimumNoticeHours
        })
    } catch (error) {
        next(error)
    }
}

// @desc    Get available appointment slots for specific date
// @route   GET /api/booking-systems/:id/availability
// @access  Public
export const getAvailableSlots = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const errors = validationResult(req)

        if (!errors.isEmpty()) {
            res.status(400)
            throw new Error(errors.array()[0]?.msg ?? 'Invalid input')
        }

        const { id } = req.params
        const { date } = req.query
        const days = Number(req.query.days ?? 1)

        if (typeof date !== 'string') {
            res.status(400)
            throw new Error('Invalid date')
        }

        const bookingSystem = await BookingSystem.findOne({
            _id: id,
            isPublic: true
        })
            .select(
                'timeZone slotMinutes bookingWindowDays minimumNoticeHours weeklyAvailability availabilityOverrides'
            )

        if (!bookingSystem) {
            res.status(404)
            throw new Error('Calendar not found')
        }

        const slots = getBookableSlots(bookingSystem, date)

        const requestedDate = Temporal.PlainDate.from(date)

        const rangeStart = requestedDate.toZonedDateTime(bookingSystem.timeZone)

        const rangeEnd = requestedDate.add({ days }).toZonedDateTime(bookingSystem.timeZone)

        // Find confirmed bookings overlappign the requested day
        const bookings = await Booking.find({
            bookingSystemId: bookingSystem._id,
            status: 'confirmed',
            startTime: {
                $lt: new Date(rangeEnd.epochMilliseconds)
            },
            endTime: {
                $gt: new Date(rangeStart.epochMilliseconds)
            }
        }).select('startTime endTime')

        const availableSlots: AvailableSlot[] = []

        // Generate appointments for each requested day
        for (let i = 0; i < days; i++) {
            const currentDate = requestedDate.add({ days: i })

            const slots = getBookableSlots(
                bookingSystem,
                currentDate.toString()
            )

            // Check individual appointments
            for (const slot of slots) {
                const start = currentDate
                    .toPlainDateTime(slot.startTime)
                    .toZonedDateTime(bookingSystem.timeZone, {
                        disambiguation: 'reject'
                    })

                const end = currentDate
                    .toPlainDateTime(slot.endTime)
                    .toZonedDateTime(bookingSystem.timeZone, {
                        disambiguation: 'reject'
                    })

                const overlaps = bookings.some((booking) =>
                    start.epochMilliseconds < booking.endTime.getTime() &&
                    end.epochMilliseconds > booking.startTime.getTime()
                )

                if (!overlaps) {
                    availableSlots.push({
                        date: currentDate.toString(),
                        startTime: slot.startTime,
                        endTime: slot.endTime
                    })
                }
            }
        }

        const responseSlots = req.query.days === undefined
            ? availableSlots.map(({ startTime, endTime }) => ({
                startTime,
                endTime
            }))
            : availableSlots

        res.status(200).json({
            date,
            slotMinutes: bookingSystem.slotMinutes,
            slots: availableSlots
        })
    } catch (error) {
        next(error)
    }
}

// @desc    Get public calendar information for customers
// @route   GET /api/booking-systems/:id/public
// @access  Public
export const getPublicBookingSystem = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params

        if (!isObjectIdOrHexString(id)) {
            res.status(400)
            throw new Error('Invalid calendar ID')
        }

        const bookingSystem = await BookingSystem.findOne({
            _id: id,
            isPublic: true
        })
            .select(
                'name description timeZone slotMinutes bookingWindowDays'
            )

        if (!bookingSystem) {
            res.status(404)
            throw new Error('Calendar not found')
        }

        // Calculate the booking window in the calendar's time zone
        const today = Temporal.Now.plainDateISO(
            bookingSystem.timeZone
        )

        const lastBookingDate = today.add({
            days: (bookingSystem.bookingWindowDays ?? 30) - 1
        })

        res.status(200).json({
            name: bookingSystem.name,
            description: bookingSystem.description,
            timeZone: bookingSystem.timeZone,
            slotMinutes: bookingSystem.slotMinutes,
            minDate: today.toString(),
            maxDate: lastBookingDate.toString()
        })
    } catch (error) {
        next(error)
    }
}

// @desc    Create or update opening hours for a specific date
// @route   PUT /api/booking-systems/:id/availability-overrides/:date
// @access  Private
export const updateAvailabilityOverride = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {
        const errors = validationResult(req)

        if (!errors.isEmpty()) {
            res.status(400)
            throw new Error(errors.array()[0]?.msg ?? 'Invalid input')
        }

        if (!req.user) {
            res.status(401)
            throw new Error('Not authorized')
        }

        const { id, date } = req.params
        const { ranges } = req.body

        const bookingSystem = await BookingSystem.findOne({
            _id: id,
            ownerId: req.user.id
        })

        if (!bookingSystem) {
            res.status(404)
            throw new Error('Calendar not found')
        }

        // Check if custom opening hours exist for this date
        const existingOverride = bookingSystem.availabilityOverrides.find(
            (override) => override.date === date
        )

        if (existingOverride) {
            // Replace existing opening hours
            existingOverride.set('ranges', ranges)
        } else {
            // Add custom opening hours for a new date
            bookingSystem.availabilityOverrides.push({
                date,
                ranges
            })
        }

        await bookingSystem.save()

        res.status(200).json({
            availabilityOverrides: bookingSystem.availabilityOverrides
        })
    } catch (error) {
        if (error instanceof mongoose.Error.VersionError) {
            res.status(409)
            next(new Error('Calendar has changed. Please refresh and try again.'))
        }
        next(error)
    }
}

// @desc    Restore regular weekly hours for a specific date
// @route   DELETE /api/booking-systems/:id/availability-overrides/:date
// @access  Private
export const deleteAvailabilityOverride = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {
        const errors = validationResult(req)

        if (!errors.isEmpty()) {
            res.status(400)
            throw new Error(errors.array()[0]?.msg ?? 'Invalid input')
        }

        if (!req.user) {
            res.status(401)
            throw new Error('Not authorized')
        }

        const { id, date } = req.params

        // Remove override and restore regualr weekly hours
        const bookingSystem = await BookingSystem.findOneAndUpdate(
            {
                _id: id,
                ownerId: req.user.id
            },
            {
                $pull: {
                    availabilityOverrides: { date }
                },
                // Invalidate older document versions
                $inc: { __v: 1 }
            },
            {
                returnDocument: 'after'
            }
        )

        if (!bookingSystem) {
            res.status(404)
            throw new Error('Calendar not found')
        }

        res.status(200).json({
            availabilityOverrides: bookingSystem.availabilityOverrides
        })
    } catch (error) {
        next(error)
    }
}

// @desc    Update calendar name and description
// @route   PATCH /api/booking-systems/:id
// @access  Private
export const updateBookingSystem = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {


        const errors = validationResult(req)

        if (!errors.isEmpty()) {
            res.status(400)
            throw new Error(errors.array()[0]?.msg ?? 'Invalid input')
        }

        if (!req.user) {
            res.status(401)
            throw new Error('Not authorized')
        }

        const { id } = req.params
        const { name, description } = req.body

        const bookingSystem = await BookingSystem.findOneAndUpdate(
            {
                _id: id,
                ownerId: req.user.id
            },
            {
                $set: {
                    name,
                    description
                }
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        ).select('name description')

        if (!bookingSystem) {
            res.status(404)
            throw new Error('Calendar not found')
        }

        res.status(200).json({
            name: bookingSystem.name,
            description: bookingSystem.description
        })
    } catch (error) {
        next(error)
    }
}

// @desc    Update calendar visiblity
// @route   PATCH /api/booking-systems/:id/visibility
// @access  Private
export const updateVisibility = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {

        const {id} = req.params
        const {isPublic} = req.body ?? {}
        if(!req.user) {
            res.status(401)
            throw new Error('Not authorized')
        }

        if (!isObjectIdOrHexString(id)) {
            res.status(400)
            throw new Error('Invalid calendar or booking ID')
        }

        if (typeof isPublic !== 'boolean') {
            res.status(400)
            throw new Error('Invalid visibility value')
        }

        const bookingSystem = await BookingSystem.findOneAndUpdate(
            {
                _id: id,
                ownerId: req.user.id
            },
            {
                $set: {isPublic}
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        ).select('isPublic')

        if(!bookingSystem) {
            res.status(404)
            throw new Error('Calendar not found')
        }

        res.status(200).json({
            isPublic: bookingSystem.isPublic
        })

        
    } catch (error) {
        next(error)
    }
}