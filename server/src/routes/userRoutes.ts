import express from 'express'
import {body} from 'express-validator'
import { registerUser, loginUser, getMe } from '../controllers/userController.js'
import { protect } from '../middleware/authMiddleware.js'
import { loginValidators, registerValidators } from '../validators/userValidators.js'

const userRouter = express.Router()

userRouter.post('/register', registerValidators, registerUser)

userRouter.post('/login', loginValidators ,loginUser)

userRouter.get('/me', protect, getMe)

export default userRouter