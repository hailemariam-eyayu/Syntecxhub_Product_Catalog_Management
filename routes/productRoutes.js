const express = require('express');
const Product = require('../models/Product');
const Category = require('../models/Category');
const auth = require('../middleware/auth');
const { validateProduct, validateProductUpdate } = require('../middleware/validation');
const upload = require('../middleware/upload');
const router = express.Router();

// @route   GET /api/products
// @desc    Get all products with advanced filtering, search, and pagination
// @access  Public
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      search,
      category,
      minPrice,
      maxPrice,
      brand,
      status = 'active',
      featured,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      inStock
    } = req.query;

    // Build query object
    const query = {};
    
    // Status filter
    if (status) query.status = status;
    
    // Search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
        { brand: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Category filter
    if (category) query.category = category;
    
    // Price range filter
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }
    
    // Brand filter
    if (brand) query.brand = { $regex: brand, $options: 'i' };
    
    // Featured filter
    if (featured !== undefined) query.featured = featured === 'true';
    
    // Stock filter
    if (inStock === 'true') {
      query['inventory.quantity'] = { $gt: 0 };
    } else if (inStock === 'false') {
      query['inventory.quantity'] = 0;
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Execute query with aggregation for better performance
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const totalProducts = await Product.countDocuments(query);
    const totalPages = Math.ceil(totalProducts / parseInt(limit));

    // Add computed fields
    const productsWithComputedFields = products.map(product => ({
      ...product,
      discountPrice: product.pricing?.discountPercentage > 0 
        ? product.price * (1 - product.pricing.discountPercentage / 100)
        : product.price,
      stockStatus: !product.inventory.trackInventory ? 'unlimited' :
        product.inventory.quantity === 0 ? 'out-of-stock' :
        product.inventory.quantity <= product.inventory.lowStockThreshold ? 'low-stock' : 'in-stock'
    }));

    res.status(200).json({
      success: true,
      message: 'Products retrieved successfully',
      data: {
        products: productsWithComputedFields,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalProducts,
          hasNextPage: parseInt(page) < totalPages,
          hasPrevPage: parseInt(page) > 1,
          limit: parseInt(limit)
        },
        filters: {
          search,
          category,
          minPrice,
          maxPrice,
          brand,
          status,
          featured,
          inStock
        }
      }
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve products',
      error: error.message
    });
  }
});

// @route   GET /api/products/search/:query
// @desc    Search products by name, description, or tags
// @access  Public
router.get('/search/:query', async (req, res) => {
  try {
    const { query } = req.params;
    const { limit = 20, category, minPrice, maxPrice } = req.query;

    const searchQuery = {
      $and: [
        {
          $or: [
            { name: { $regex: query, $options: 'i' } },
            { description: { $regex: query, $options: 'i' } },
            { tags: { $in: [new RegExp(query, 'i')] } },
            { brand: { $regex: query, $options: 'i' } }
          ]
        },
        { status: 'active' }
      ]
    };

    // Add additional filters
    if (category) searchQuery.$and.push({ category });
    if (minPrice || maxPrice) {
      const priceFilter = {};
      if (minPrice) priceFilter.$gte = parseFloat(minPrice);
      if (maxPrice) priceFilter.$lte = parseFloat(maxPrice);
      searchQuery.$and.push({ price: priceFilter });
    }

    const products = await Product.find(searchQuery)
      .populate('category', 'name slug')
      .sort({ 'ratings.average': -1, createdAt: -1 })
      .limit(parseInt(limit))
      .lean();

    res.status(200).json({
      success: true,
      message: `Found ${products.length} products for "${query}"`,
      data: {
        products,
        searchQuery: query,
        totalResults: products.length
      }
    });
  } catch (error) {
    console.error('Search products error:', error);
    res.status(500).json({
      success: false,
      message: 'Search failed',
      error: error.message
    });
  }
});

// @route   GET /api/products/category/:categoryId
// @desc    Get products by category with pagination
// @access  Public
router.get('/category/:categoryId', async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { page = 1, limit = 12, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    // Verify category exists
    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const products = await Product.find({ 
      category: categoryId, 
      status: 'active' 
    })
      .populate('category', 'name slug')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const totalProducts = await Product.countDocuments({ 
      category: categoryId, 
      status: 'active' 
    });

    res.status(200).json({
      success: true,
      message: `Products in category "${category.name}" retrieved successfully`,
      data: {
        products,
        category: {
          _id: category._id,
          name: category.name,
          slug: category.slug
        },
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalProducts / parseInt(limit)),
          totalProducts,
          hasNextPage: parseInt(page) < Math.ceil(totalProducts / parseInt(limit)),
          hasPrevPage: parseInt(page) > 1
        }
      }
    });
  } catch (error) {
    console.error('Get products by category error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID format'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve products by category',
      error: error.message
    });
  }
});

// @route   GET /api/products/stats/overview
// @desc    Get product statistics using MongoDB aggregation
// @access  Public
router.get('/stats/overview', async (req, res) => {
  try {
    const stats = await Product.aggregate([
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          activeProducts: {
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
          },
          averagePrice: { $avg: '$price' },
          totalInventoryValue: {
            $sum: { $multiply: ['$price', '$inventory.quantity'] }
          },
          lowStockProducts: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$inventory.trackInventory', true] },
                    { $lte: ['$inventory.quantity', '$inventory.lowStockThreshold'] }
                  ]
                },
                1,
                0
              ]
            }
          },
          outOfStockProducts: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$inventory.trackInventory', true] },
                    { $eq: ['$inventory.quantity', 0] }
                  ]
                },
                1,
                0
              ]
            }
          }
        }
      }
    ]);

    // Category statistics
    const categoryStats = await Product.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: '$category',
          productCount: { $sum: 1 },
          averagePrice: { $avg: '$price' },
          totalValue: { $sum: { $multiply: ['$price', '$inventory.quantity'] } }
        }
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'categoryInfo'
        }
      },
      {
        $unwind: '$categoryInfo'
      },
      {
        $project: {
          categoryName: '$categoryInfo.name',
          productCount: 1,
          averagePrice: { $round: ['$averagePrice', 2] },
          totalValue: { $round: ['$totalValue', 2] }
        }
      },
      { $sort: { productCount: -1 } },
      { $limit: 10 }
    ]);

    // Brand statistics
    const brandStats = await Product.aggregate([
      { $match: { status: 'active', brand: { $exists: true, $ne: '' } } },
      {
        $group: {
          _id: '$brand',
          productCount: { $sum: 1 },
          averagePrice: { $avg: '$price' },
          averageRating: { $avg: '$ratings.average' }
        }
      },
      {
        $project: {
          brand: '$_id',
          productCount: 1,
          averagePrice: { $round: ['$averagePrice', 2] },
          averageRating: { $round: ['$averageRating', 2] }
        }
      },
      { $sort: { productCount: -1 } },
      { $limit: 10 }
    ]);

    res.status(200).json({
      success: true,
      message: 'Product statistics retrieved successfully',
      data: {
        overview: stats[0] || {
          totalProducts: 0,
          activeProducts: 0,
          averagePrice: 0,
          totalInventoryValue: 0,
          lowStockProducts: 0,
          outOfStockProducts: 0
        },
        categoryStats,
        brandStats
      }
    });
  } catch (error) {
    console.error('Get product stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve product statistics',
      error: error.message
    });
  }
});

// @route   GET /api/products/:id
// @desc    Get product by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name slug description')
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Product retrieved successfully',
      data: { product }
    });
  } catch (error) {
    console.error('Get product error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve product',
      error: error.message
    });
  }
});

// @route   POST /api/products
// @desc    Create new product
// @access  Private
router.post('/', auth, upload.array('images', 5), validateProduct, async (req, res) => {
  try {
    const productData = { ...req.body };
    
    // Handle uploaded images
    if (req.files && req.files.length > 0) {
      productData.images = req.files.map((file, index) => ({
        url: `/uploads/${file.filename}`,
        alt: `${productData.name} image ${index + 1}`,
        isPrimary: index === 0
      }));
    }

    // Set created by
    productData.createdBy = req.user.userId;

    const product = new Product(productData);
    await product.save();

    const populatedProduct = await Product.findById(product._id)
      .populate('category', 'name slug')
      .populate('createdBy', 'name email');

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: { product: populatedProduct }
    });
  } catch (error) {
    console.error('Create product error:', error);
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `Product with this ${field} already exists`
      });
    }
    res.status(500).json({
      success: false,
      message: 'Failed to create product',
      error: error.message
    });
  }
});

// @route   PUT /api/products/:id
// @desc    Update product
// @access  Private
router.put('/:id', auth, upload.array('images', 5), validateProductUpdate, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const updateData = { ...req.body };
    
    // Handle uploaded images
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map((file, index) => ({
        url: `/uploads/${file.filename}`,
        alt: `${updateData.name || product.name} image ${index + 1}`,
        isPrimary: index === 0 && (!product.images || product.images.length === 0)
      }));
      
      // Append to existing images or replace
      if (req.body.replaceImages === 'true') {
        updateData.images = newImages;
      } else {
        updateData.images = [...(product.images || []), ...newImages];
      }
    }

    // Set updated by
    updateData.updatedBy = req.user.userId;

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate('category', 'name slug')
      .populate('updatedBy', 'name email');

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: { product: updatedProduct }
    });
  } catch (error) {
    console.error('Update product error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format'
      });
    }
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `Product with this ${field} already exists`
      });
    }
    res.status(500).json({
      success: false,
      message: 'Failed to update product',
      error: error.message
    });
  }
});

// @route   DELETE /api/products/:id
// @desc    Delete product
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const { permanent } = req.query;
    
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    if (permanent === 'true') {
      await Product.findByIdAndDelete(req.params.id);
      res.status(200).json({
        success: true,
        message: 'Product permanently deleted'
      });
    } else {
      const updatedProduct = await Product.findByIdAndUpdate(
        req.params.id,
        { status: 'inactive', updatedBy: req.user.userId },
        { new: true }
      );

      res.status(200).json({
        success: true,
        message: 'Product deactivated successfully',
        data: { product: updatedProduct }
      });
    }
  } catch (error) {
    console.error('Delete product error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Failed to delete product',
      error: error.message
    });
  }
});

module.exports = router;