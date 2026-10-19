import Goal from "../models/goalModel.js"
import User from '../models/userModel.js'

// @desc    Get goals
// @route   GET /api/goals
// @access  Private
export const getGoals = async (req, res) => {
    const goals = await Goal.find({user: req.user.id})
    res.status(200).json(goals)
}

// @desc    Set goals
// @route   POST /api/goals
// @access  Private
export const setGoal = async (req, res) => {
    const goal = await Goal.create({
        text: req.body.text,
        user: req.user.id
    })
    res.status(200).json(goal)
}

// @desc    Update goals
// @route   PUT /api/goals
// @access  Private
export const updateGoal = async (req, res) => {
    const goal = await Goal.findById(req.params.id)

    if (!goal) {
        res.status(400)
        throw new Error('Goal not found')
    }

    const user = await User.findById(req.user.id)

     // Check for user
    if(!user) {
        res.status(401)
        throw new Error('User not found')
    }

    // Make sure the logged in user matches the goal user
    if(goal.user.toString() != user.id) {
        res.status(401)
        throw new Error('User not authorized')
    }

    const updatedGoal = await Goal.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' })
    res.status(200).json(updatedGoal)
}

// @desc    Delete goal
// @route   GET /api/goals
// @access  Private
export const deleteGoal = async (req, res) => {
    const goal = await Goal.findById(req.params.id)

    if (!goal) {
        res.status(404)
        throw new Error('Goal not found')
    }

    const user = await User.findById(req.user.id)

     // Check for user
    if(!user) {
        res.status(401)
        throw new Error('User not found')
    }

    // Make sure the logged in user matches the goal user
    if(goal.user.toString() != user.id) {
        res.status(401)
        throw new Error('User not authorized')
    }

    await goal.deleteOne()
 
    res.status(200).json({ id: req.params.id })
}