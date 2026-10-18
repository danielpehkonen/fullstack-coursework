// @desc    Get goals
// @route GET /api/goals
// @access Private
export const getGoals = (req, res) => {
    if(!req.body.text) {
        res.status(400)
        throw new Error('Please add a text field')
    }
    res.status(200).json({message: 'Get goals'})
}

// @desc    Set goals
// @route POST /api/goals
// @access Private
export const setGoal = (req, res) => {
    console.log(req.body)
    res.status(200).json({message: 'Set goal'})
}

// @desc    Update goals
// @route PUT /api/goals
// @access Private
export const updateGoal = (req, res) => {
    res.status(200).json({message: `Update goal ${req.params.id}`})
}

// @desc    Delete goal
// @route GET /api/goals
// @access Private
export const deleteGoal = (req, res) => {
    res.status(200).json({message: `Delete goal ${req.params.id}`})
}