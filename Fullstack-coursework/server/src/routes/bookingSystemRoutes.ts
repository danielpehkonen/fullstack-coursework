import express from 'express'
import {protect} from '../middleware/authMiddleware.js'
import { 
    createBookingSystem,
    getBookingSystems, getBookingSystem,
    deleteBookingSystem,
    updateAvailability,
    getAvailableSlots,
    updateAvailabilityOverride,
    deleteAvailabilityOverride, 
    updateBookingSystem,
    updateVisibility
} from '../controllers/bookingSystemController.js'
import {
    createBookingSystemValidators,
    updateAvailabilityValidators,
    getAvailableSlotsValidators,
    availabilityOverrideParams,
    updateAvailabilityOverrideValidators,
    updateBookingSystemsValidators
} from '../validators/bookingSystemValidators.js'
import { getPublicBookingSystem } from '../controllers/bookingSystemController.js'

const bookingSystemRouter = express.Router()

bookingSystemRouter.post('/', protect, createBookingSystemValidators, createBookingSystem)
bookingSystemRouter.get('/', protect, getBookingSystems)
bookingSystemRouter.get('/:id', protect, getBookingSystem)
bookingSystemRouter.get('/:id/availability', getAvailableSlotsValidators, getAvailableSlots)
bookingSystemRouter.delete('/:id', protect, deleteBookingSystem)
bookingSystemRouter.put('/:id/availability', protect, updateAvailabilityValidators, updateAvailability)
bookingSystemRouter.get('/:id/public', getPublicBookingSystem)
bookingSystemRouter.put('/:id/availability-overrides/:date', protect, updateAvailabilityOverrideValidators, updateAvailabilityOverride)
bookingSystemRouter.delete('/:id/availability-overrides/:date', protect, availabilityOverrideParams, deleteAvailabilityOverride)
bookingSystemRouter.patch('/:id/', protect, updateBookingSystemsValidators, updateBookingSystem)
bookingSystemRouter.patch('/:id/visibility', protect, updateVisibility)



export default bookingSystemRouter