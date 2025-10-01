const express = require('express');
const { createProduct, getProduct, updateProduct, deleteProduct } = require('../controllers/productController');
const { basicAuth } = require('../middleware/auth');
const { validateRequest, productCreateSchema, productUpdateSchema } = require('../utils/validation');

const router = express.Router();

// Create product (authentication required)
router.post('/', basicAuth, validateRequest(productCreateSchema), createProduct);

// Get product by ID (no authentication required)
router.get('/:id', getProduct);

// Update product (authentication required) - supports both PUT and PATCH
router.put('/:id', basicAuth, validateRequest(productUpdateSchema), updateProduct);
router.patch('/:id', basicAuth, validateRequest(productUpdateSchema), updateProduct);

// Delete product (authentication required)
router.delete('/:id', basicAuth, deleteProduct);

module.exports = router;