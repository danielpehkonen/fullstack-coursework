import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import type {Request, Response, NextFunction} from 'express'
import type { CustomRequest } from '../middleware/authMiddleware.js';
import { validationResult } from 'express-validator';
import User from "../models/User.js";

// @desc    Register user
// @route   POST /api/user/register
// @access  Public
export const registerUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const errors = validationResult(req)

        if(!errors.isEmpty()) {
            res.status(400)
            throw new Error(errors.array()[0]?.msg ?? 'Invalid input')

        }

        const {email, password} = req.body ?? {}

        // Check if user already exists
        const existingUser = await User.findOne({email})

        if(existingUser) {
            res.status(409)
            throw new Error('Email already in use')
        }

        // Hash password
        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        // Create User
        const user = await User.create({
            email,
            password: hashedPassword
        })

        // Return account details needed by the frontend
        res.status(201).json({
            id: user.id,
            email: user.email,
            token: generateToken(user._id.toString())
        })
    } catch (error: any) {
        next(error)
    }
}

// @desc    Authenticate user
// @route   POST /api/user/login
// @access  Public
export const loginUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const errors = validationResult(req)

        if(!errors.isEmpty()) {
            res.status(400)
            throw new Error(errors.array()[0]?.msg ?? 'Invalid input')

        }

        const {email, password} = req.body ?? {}

        // Check for user's email
        const user = await User.findOne({email})

        // Reject unknown email or an incorrect password
        if (!user || !(await bcrypt.compare(password, user.password))) {
            res.status(401)
            throw new Error('Invalid email or password')
        }

        // Return account details needed by the frontend
        res.status(200).json({
           _id: user.id,
           email: user.email,
           token: generateToken(user._id.toString())
        })
    } catch (error: any) {
        next(error)
    }
    
}

// @desc    Get current user's details
// @route   GET /api/user/me
// @access  Private

export const getMe = (req: CustomRequest, res: Response, next: NextFunction) => {
    if(!req.user) {
        res.status(401)
        next(new Error('Not authorized'))
        return
    }

    res.status(200).json(req.user)
}


// Generate JWT
const generateToken = (id: string) => {
    const secret = process.env.JWT_SECRET

    if(!secret) {
        throw new Error('JWT_SECRET missing from .env')
    }
    return jwt.sign({id}, secret, {
        expiresIn: '7d'
    })
}
