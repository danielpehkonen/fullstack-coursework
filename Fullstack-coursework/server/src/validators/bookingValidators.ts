import {body, param} from 'express-validator';
import { Temporal } from '@js-temporal/polyfill';

export const createBookingValidator = [
    // Validate calendar ID from the URL
    param('id')
        .isMongoId()
        .withMessage('Invalid calendar ID'),
    body('customerName')
        .isString()
        .withMessage('Name is required')
        .bail()
        .trim()
        .isLength({min: 2, max: 100})
        .withMessage('Name must contain between 2 and 100 characters'),
    body('customerEmail')
            .isString()
            .withMessage('Email is required')
            .bail()
            .trim()
           .isEmail()
            .withMessage('Enter a valid email address')
            .toLowerCase(),
    body('date')
        .isString()
        .withMessage('Date is required')
        .bail()
        .matches(/^\d{4}-\d{2}-\d{2}$/)
        .withMessage('Use YYYY-MM-DD format')
        .bail()
        // Validate date being an actual date not just numbers in correct format
        .custom((value: string) => {
            Temporal.PlainDate.from(value)
            return true
        })
        .withMessage('Invalid date')
]
