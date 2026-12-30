import type { ErrorRequestHandler } from "express";
import mongoose from "mongoose";

// Handle errors from routes and middlewares
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
    // If header is already sent, let Express handle the remaining error
    if (res.headersSent) {
        next(error)
        return
    }

    // Duplicate emails rejected with MongoDB error 11000
    if ( error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
        res.status(409).json({message: 'Email already in use'})
        return
    }

    const statusCode = res.statusCode >= 400 ? res.statusCode : 500

    // Log server errors for debugging
    if (statusCode >= 500) {
        console.log(error)
    }

    res.status(statusCode).json({message: statusCode < 500 && error instanceof Error ? error.message : 'Server error'})
}