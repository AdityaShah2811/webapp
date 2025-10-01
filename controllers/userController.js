const User = require('../models/User');

const createUser = async (req, res, next) => {
  try {
    const { first_name, last_name, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const user = await User.create({
      first_name,
      last_name,
      email,
      password
    });

    res.status(201).json(user.toSafeJSON());
  } catch (error) {
    next(error);
  }
};

const getCurrentUser = async (req, res, next) => {
  try {
    res.status(200).json(req.user.toSafeJSON());
  } catch (error) {
    next(error);
  }
};

const updateCurrentUser = async (req, res, next) => {
  try {
    const { first_name, last_name, password } = req.body;
    const user = req.user;

    // Update only provided fields (email cannot be updated per assignment)
    if (first_name !== undefined) user.first_name = first_name;
    if (last_name !== undefined) user.last_name = last_name;
    if (password !== undefined) user.password = password;

    await user.save();

    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createUser,
  getCurrentUser,
  updateCurrentUser
};