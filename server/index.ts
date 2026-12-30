import express from 'express'
import mongoose from 'mongoose';
import dotenv from 'dotenv'
import connectDB from './src/config/db.js';
import User from './src/models/User.js';
import { errorHandler } from './src/middleware/errorMiddleware.js';
import userRouter from './src/routes/userRoutes.js';
import bookingSystemRouter from './src/routes/bookingSystemRoutes.js';
import Booking from './src/models/Booking.js';
import bookingRouter from './src/routes/bookingRoute.js';

dotenv.config()

const port = process.env.PORT || 3000

const app = express();

app.use(express.json())

// Log incoming requests for debugging
app.use((req, res, next) => {
    console.log(req.method, req.originalUrl)
    next()
})

// Routes
app.use('/api/users', userRouter)
app.use('/api/booking-systems', bookingSystemRouter)
app.use('/api/booking-systems', bookingRouter)

// Handle errors forwarded by controllers and middleware
app.use(errorHandler)

const startServer = async () => {
    try {
        await connectDB()
        await User.init()
        await Booking.init()

        app.listen(port, () => {
            console.log(`Server running on port ${port}`);
        })
    } catch (error) {
        console.error('Server startup failed:', error)
        process.exitCode = 1
        await mongoose.disconnect()
    }
}


startServer()



