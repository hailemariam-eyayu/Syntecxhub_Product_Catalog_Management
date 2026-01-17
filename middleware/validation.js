const Joi = require('joi');

// Product validation schemas
const productSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  description: Joi.string().min(10).max(2000).required(),
  shortDescription: Joi.string().max(200).optional(),
  price: Joi.number().min(0).required(),
  originalPrice: Joi.number().min(0).optional(),
  currency: Joi.string().valid('USD', 'EUR', 'GBP', 'ETB', 'CAD', 'AUD').optional(),
  category: Joi.string().required(),
  subcategory: Joi.string().optional(),
  brand: Joi.string().max(50).optional(),
  sku: Joi.string().required(),
  barcode: Joi.string().optional(),
  specifications: Joi.object().optional(),
  inventory: Joi.object({
    quantity: Joi.number().min(0).required(),
    lowStockThreshold: Joi.number().min(0).optional(),
    trackInventory: Joi.boolean().optional()
  }).optional(),
  pricing: Joi.object({
    costPrice: Joi.number().min(0).optional(),
    profitMargin: Joi.number().min(0).max(100).optional(),
    discountPercentage: Joi.number().min(0).max(100).optional()
  }).optional(),
  status: Joi.string().valid('active', 'inactive', 'discontinued', 'out-of-stock').optional(),
  featured: Joi.boolean().optional(),
  tags: Joi.array().items(Joi.string()).optional(),
  seo: Joi.object().optional()
});

const productUpdateSchema = productSchema.fork(['name', 'description', 'price', 'category', 'sku'], (schema) => schema.optional());

// Category validation schema
const categorySchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  description: Joi.string().max(500).optional(),
  parent: Joi.string().optional().allow(null),
  image: Joi.object({
    url: Joi.string().optional(),
    alt: Joi.string().optional()
  }).optional(),
  icon: Joi.string().optional(),
  color: Joi.string().pattern(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/).optional(),
  isActive: Joi.boolean().optional(),
  featured: Joi.boolean().optional(),
  sortOrder: Joi.number().optional(),
  seo: Joi.object().optional()
});

// Auth validation schemas
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid('admin', 'manager', 'user').optional()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

// Validation middleware functions
const validateProduct = (req, res, next) => {
  const { error } = productSchema.validate(req.body, { abortEarly: false });
  
  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message
    }));
    
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }
  
  next();
};

const validateProductUpdate = (req, res, next) => {
  const { error } = productUpdateSchema.validate(req.body, { abortEarly: false });
  
  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message
    }));
    
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }
  
  next();
};

const validateCategory = (req, res, next) => {
  const { error } = categorySchema.validate(req.body, { abortEarly: false });
  
  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message
    }));
    
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }
  
  next();
};

const validateRegister = (req, res, next) => {
  const { error } = registerSchema.validate(req.body, { abortEarly: false });
  
  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message
    }));
    
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }
  
  next();
};

const validateLogin = (req, res, next) => {
  const { error } = loginSchema.validate(req.body, { abortEarly: false });
  
  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message
    }));
    
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }
  
  next();
};

module.exports = {
  validateProduct,
  validateProductUpdate,
  validateCategory,
  validateRegister,
  validateLogin
};