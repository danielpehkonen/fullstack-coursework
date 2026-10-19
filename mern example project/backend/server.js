import express from 'express'
import dotenv from 'dotenv'
import path from 'path'
import colors from 'colors'
import connectDB from './config/db.js'
import goalRouter from './routes/goalRoutes.js'
import userRouter from './routes/userRoutes.js'
import errorHandler from './middleware/errorMiddleware.js'

dotenv.config()

const port = process.env.PORT || 5000

connectDB()

const app = express()

app.use(express.json())
app.use(express.urlencoded({extended: false}))

app.use('/api/goals', goalRouter)
app.use('/api/users', userRouter)

// Serve frontend
if(process.env.NODE_ENV === 'production') {
    const frontendPath = path.join(import.meta.dirname, '../frontend/build')

    app.use(express.static(frontendPath))

    app.get('/{*splat}', (req, res) => {res.sendFile(path.join(frontendPath, 'index.html'))})
} else {
    app.get('/', (req, res) => res.send('Please set to production'))
}

app.use(errorHandler);

app.listen(port, () => console.log(`Server started on port ${port}`));


