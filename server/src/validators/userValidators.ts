import { body } from "express-validator";

export const registerValidators = [
     body('email')
        .isString()
        .withMessage('Email is required')
        .bail()
        .trim()
        .isEmail()
        .withMessage('Enter a valid email address')
        .toLowerCase(),
    
    body('password')
        .isString()
        .withMessage('Password is required')
        .bail()
        .isLength({min: 8})
        .withMessage('Password must contain at least 8 characters')
]

export const loginValidators = [
    body('email')
        .isString()
        .withMessage('Email is required')
        .bail()
        .trim()
        .isEmail()
        .withMessage('Enter a valid email address')
        .toLowerCase(),
    
    body('password')
        .isString()
        .withMessage('Password is required')
        .bail()
        .notEmpty()
        .withMessage('Password is required'),
]