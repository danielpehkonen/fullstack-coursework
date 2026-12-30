import express from "express";
import { createBooking, getBookings, cancelBooking } from "../controllers/bookingController.js";
import { createBookingValidator } from "../validators/bookingValidators.js";
import { protect } from "../middleware/authMiddleware.js";

const bookingRouter = express.Router()

bookingRouter.post('/:id/bookings', createBookingValidator, createBooking)
bookingRouter.get('/:id/bookings', protect, getBookings)
bookingRouter.patch('/:id/bookings/:bookingId/cancel', protect, cancelBooking)


export default bookingRouter