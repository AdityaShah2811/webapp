const Product = require('../models/Product');

const createProduct = async (req, res, next) => {
  try {
    const { name, description, sku, manufacturer, quantity } = req.body;

    const product = await Product.create({
      name,
      description,
      sku,
      manufacturer,
      quantity,
      owner_user_id: req.user.id
    });

    res.status(201).json(product.toJSON());
  } catch (error) {
    next(error);
  }
};

const getProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findByPk(id);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.status(200).json(product.toJSON());
  } catch (error) {
    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const product = await Product.findByPk(id);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Check if user owns the product
    if (parseInt(product.owner_user_id) !== parseInt(req.user.id)) {
      return res.status(403).json({ error: 'Forbidden: You can only update your own products' });
    }

    // Update product
    await product.update(updates);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findByPk(id);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Check if user owns the product
    if (parseInt(product.owner_user_id) !== parseInt(req.user.id)) {
      return res.status(403).json({ error: 'Forbidden: You can only delete your own products' });
    }

    await product.destroy();

    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProduct,
  getProduct,
  updateProduct,
  deleteProduct
};