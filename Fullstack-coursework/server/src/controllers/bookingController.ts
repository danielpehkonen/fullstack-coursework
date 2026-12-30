import type { Request, Response, NextFunction } from "express";
import { validationResult } from "express-validator";
import { Temporal } from "@js-temporal/polyfill";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import BookingSystem from "../models/BookingSystem.js";
import { getBookableSlots } from "../utils/getBookableSlots.js";
import type { CustomRequest } from "../middleware/authMiddleware.js";
import { isObjectIdOrHexString } from "mongoose";

// @desc    Create a new booking
// @route   POST /api/booking-systems/:id/bookings
// @access  Public
export const createBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const errors = validationResult(req)

        if(!errors.isEmpty()) {
            res.status(400)
            throw new Error(errors.array()[0]?.msg ?? 'Invalid input')
        }

        const {id} = req.params

        const {customerName, customerEmail, date, startTime} = req.body

        // Find the calendar and its booking settings
        const bookingSystem = await BookingSystem.findOne({
            _id: id,
            isPublic: true
        })
            .select(
                'timeZone slotMinutes bookingWindowDays minimumNoticeHours weeklyAvailability availabilityOverrides'
            )

        if(!bookingSystem) {
            res.status(404)
            throw new Error('Calendar not found')
        }

        // Recalculate allowed appointment times before booking
        const slots = getBookableSlots(bookingSystem, date)

        // Find appointment selected by the customer
        const selectedSlot = slots.find((slot) => slot.startTime === startTime)

        if(!selectedSlot) {
            res.status(400)
            throw new Error('Selected time not available')
        }
        // Convert selected date into a Temporal date
        const bookingDate = Temporal.PlainDate.from(date)

        // Combine the date and start time using the calendar's time zone
        const start = bookingDate
            .toPlainDateTime(selectedSlot.startTime)
            .toZonedDateTime(bookingSystem.timeZone, {
                disambiguation: 'reject'
            })

        // Calculate end time
        const end = bookingDate
            .toPlainDateTime(selectedSlot.endTime)
            .toZonedDateTime(bookingSystem.timeZone, {
                disambiguation: 'reject'
            })

        const booking = await Booking.create({
            bookingSystemId: bookingSystem._id,
            customerName,
            customerEmail,
            startTime: new Date(start.epochMilliseconds),
            endTime: new Date(end.epochMilliseconds)
        })

        res.status(201).json({
            message: 'Booking confirmed',
            id: booking.id,
            date,
            startTime: selectedSlot.startTime,
            endTime: selectedSlot.endTime,
            status: booking.status
        })


    } catch (error) {
        if(error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
            res.status(409)
            next(new Error('This slot has already been booked'))
            return
        }
        next(error)

    }
}

// @desc    Get confirmed bookings for a calendar
// @route   GET /api/booking-systems/:id/bookings
// @access  Private
export const getBookings = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {
        const {id} = req.params
        const {start, end} = req.query

        if(!req.user) {
            res.status(401)
            throw new Error('Not authorized')
        }

        if (!isObjectIdOrHexString(id)) {
            res.status(400)
            throw new Error('Invalid calendar ID')
        }

        if (typeof start !== 'string' || typeof end !== 'string') {
            res.status(400)
            throw new Error('Start and end dates required')
        }

        const startDate = new Date(start)
        const endDate = new Date(end)

        // Validate the requested date range
        if (
            Number.isNaN(startDate.getTime()) ||
            Number.isNaN(endDate.getTime()) ||
            startDate >= endDate
        ) {
            res.status(400)
            throw new Error('Invalid date range')
        }

        const bookingSystem = await BookingSystem.findOne({
            _id: id,
            ownerId: req.user.id
        })

        if (!bookingSystem) {
            res.status(404)
            throw new Error('Calendar not found')
        }

        // Find confirmed bookings overlapping with the visible calendar range
        const bookings = await Booking.find({
            bookingSystemId: bookingSystem._id,
            status: 'confirmed',
            startTime: {$lt: endDate},
            endTime: {$gt: startDate}
        })
            .select('customerName customerEmail startTime endTime status')
            .sort({startTime: 1})

        res.status(200).json(bookings)
    } catch(error) {
        next(error)
    }
}

// @desc    Cancel a booking
// @route   PATCH /api/booking-systems/:id/bookings/:bookingId/cancel
// @access  Private
export const cancelBooking = async(req: CustomRequest, res: Response, next: NextFunction) => {
    try {
        const {id, bookingId} = req.params

        if(!req.user) {
            res.status(401)
            throw new Error('Not authorized')
        }

        if (!isObjectIdOrHexString(id) || !isObjectIdOrHexString(bookingId)) {
            res.status(400)
            throw new Error('Invalid calendar or booking ID')
        }

        const bookingSystem = await BookingSystem.findOne({
            _id: id,
            ownerId: req.user.id
        })

        if(!bookingSystem) {
            res.status(404)
            throw new Error('Calendar not found')
        }

        const booking = await Booking.findOneAndUpdate({
            _id: bookingId,
            bookingSystemId: bookingSystem._id,
            status: 'confirmed'
        },
        {
            $set: {status: 'cancelled'}
        },
        {
            returnDocument: 'after',
            runValidators: true
        })

        if(!booking) {
            res.status(404)
            throw new Error('Booking not found or already cancelled')
        }

        res.status(200).json({
            message: 'Booking cancelled successfully',
            id: booking.id,
            status: booking.status
        })
    } catch(error) {
        next(error)
    }
}

