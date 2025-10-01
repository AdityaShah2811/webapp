const Joi = require('joi');

const userCreateSchema = Joi.object({
  first_name: Joi.string().min(1).max(100).required(),
  last_name: Joi.string().min(1).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(255).required(),
  // These fields should be ignored if provided
  account_created: Joi.any().strip(),
  account_updated: Joi.any().strip(),
  id: Joi.any().strip()
});

const userUpdateSchema = Joi.object({
  first_name: Joi.string().min(1).max(100),
  last_name: Joi.string().min(1).max(100),
  password: Joi.string().min(8).max(255),
  // These fields should cause validation error if provided
  email: Joi.any().forbidden(),
  account_created: Joi.any().forbidden(),
  account_updated: Joi.any().forbidden(),
  id: Joi.any().forbidden()
}).min(1); // At least one field must be provided

const productCreateSchema = Joi.object({
  name: Joi.string().min(1).max(255).required(),
  description: Joi.string().min(1).required(),
  sku: Joi.string().min(1).max(100).required(),
  manufacturer: Joi.string().min(1).max(255).required(),
  quantity: Joi.number().integer().min(0).required(),
  // These fields should be ignored if provided
  id: Joi.any().strip(),
  date_added: Joi.any().strip(),
  date_last_updated: Joi.any().strip(),
  owner_user_id: Joi.any().strip()
});

const productUpdateSchema = Joi.object({
  name: Joi.string().min(1).max(255),
  description: Joi.string().min(1),
  sku: Joi.string().min(1).max(100),
  manufacturer: Joi.string().min(1).max(255),
  quantity: Joi.number().integer().min(0),
  // These fields should cause validation error if provided
  id: Joi.any().forbidden(),
  date_added: Joi.any().forbidden(),
  date_last_updated: Joi.any().forbidden(),
  owner_user_id: Joi.any().forbidden()
}).min(1); // At least one field must be provided

const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { 
      abortEarly: false,
      stripUnknown: true 
    });
    
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }
    
    req.body = value;
    next();
  };
};

module.exports = {
  userCreateSchema,
  userUpdateSchema,
  productCreateSchema,
  productUpdateSchema,
  validateRequest
};