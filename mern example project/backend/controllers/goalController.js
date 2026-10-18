import Goal from "../models/goalModel.js"

// @desc    Get goals
// @route GET /api/goals
// @access Private
export const getGoals =async (req, res) => {
    const goals = await Goal.find()
    res.status(200).json(goals)
}

// @desc    Set goals
// @route POST /api/goals
// @access Private
export const setGoal = async (req, res) => {
    const goal = await Goal.create({
        text: req.body.text
    })
    res.status(200).json(goal)
}

// @desc    Update goals
// @route PUT /api/goals
// @access Private
export const updateGoal = async (req, res) => {
    const goal = await Goal.findById(req.params.id)

    if(!goal) {
        res.status(400)
        throw new Error('Goal not found')
    }

    const updatedGoal = await Goal.findByIdAndUpdate(req.params.id, req.body, {returnDocument: 'after'})
    res.status(200).json(updatedGoal)
}

// @desc    Delete goal
// @route GET /api/goals
// @access Private
export const deleteGoal = async (req, res) => {
    const goal = await Goal.findByIdAndDelete(req.params.id)

    if(!goal) {
        res.status(404)
        throw new Error('Goal not found')
    }
    res.status(200).json({id: req.params.id})
}