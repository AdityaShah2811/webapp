const express = require('express');
const { createUser, getCurrentUser, updateCurrentUser } = require('../controllers/userController');
const { basicAuth } = require('../middleware/auth');
const { validateRequest, userCreateSchema, userUpdateSchema } = require('../utils/validation');

const router = express.Router();

// Create user (no authentication required)
router.post('/', validateRequest(userCreateSchema), createUser);

// Get current user (authentication required)
router.get('/self', basicAuth, getCurrentUser);

// Update current user (authentication required)
router.put('/self', basicAuth, validateRequest(userUpdateSchema), updateCurrentUser);

module.exports = router;