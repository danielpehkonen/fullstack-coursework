import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import User from "../models/User.js";

export interface CustomRequest extends Request {
    user?: {
        id: string,
        email: string
    }
}

export const protect = async(req: CustomRequest, res: Response, next: NextFunction) => {
    // Get token from Authorization header
    const authorization = req.headers.authorization
    const token = authorization?.split(' ')[1]

    if (!authorization?.startsWith('Bearer ') || !token) {
        res.status(401)
        next(new Error('Not authorized, no token'))
        return
    }

    try {
        const secret = process.env.JWT_SECRET

        if(!secret) {
            throw new Error('JWT_SECRET missing form .env')
        }

        // Verify token
        const decoded = jwt.verify(token, secret)

        // Reject string payloads and payloads without a string user ID
        if (typeof decoded === 'string' || typeof decoded.id !== 'string') {
            res.status(401)
            throw new Error('Not authorized, invalid token')
        }

        // Find the user and exclude the hashed password
        const user = await User.findById(decoded.id).select('-password')

        if(!user) {
            res.status(401)
            throw new Error('Not authorized, user not found')
        }

        // Make authenticated user's details available to controller
        req.user = {
            id: user._id.toString(),
            email: user.email
        }

        next()
    } catch(error) {
        // Invalid and expired JWTs are authentication errors
        if (error instanceof jwt.JsonWebTokenError) {
            res.status(401)
            next(new Error('Not authorized, invalid or expired token'))
            return
        }
        next(error)
    }
}