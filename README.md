# Syntecxhub Product Catalog Management

A comprehensive RESTful API for product catalog management with advanced search, pagination, and MongoDB aggregation features.

## 🚀 Features

- **Complete Product Management**: CRUD operations for products and categories
- **Advanced Search**: Search by name, description, tags, and brand
- **Smart Filtering**: Filter by category, price range, brand, stock status
- **Pagination**: Efficient data loading with customizable page sizes
- **MongoDB Aggregation**: Complex queries and statistics
- **Image Upload**: Multiple image support with Multer
- **Category Hierarchy**: Nested categories with tree structure
- **Inventory Tracking**: Stock management and low stock alerts
- **JWT Authentication**: Secure API endpoints
- **Input Validation**: Comprehensive validation using Joi

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- npm or yarn package manager

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/hailemariam-eyayu/Syntecxhub_Product_Catalog_Management.git
   cd Syntecxhub_Product_Catalog_Management
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   ```
   Update the `.env` file with your configuration.

4. **Start the server**
   ```bash
   npm run dev
   ```

## 📚 API Documentation

### Base URL
```
http://localhost:3001/api
```

### Product Endpoints

#### Get All Products
```http
GET /api/products?page=1&limit=12&search=laptop&category=electronics&minPrice=100&maxPrice=1000&brand=apple&featured=true&inStock=true&sortBy=price&sortOrder=asc
```

#### Search Products
```http
GET /api/products/search/laptop?limit=20&category=electronics
```

#### Get Products by Category
```http
GET /api/products/category/:categoryId?page=1&limit=12
```

#### Get Product Statistics
```http
GET /api/products/stats/overview
```

#### Create Product (Auth Required)
```http
POST /api/products
Authorization: Bearer <token>
Content-Type: multipart/form-data

{
  "name": "MacBook Pro",
  "description": "Latest MacBook Pro with M2 chip",
  "price": 1999,
  "category": "categoryId",
  "sku": "MBP-M2-001",
  "inventory": {
    "quantity": 50,
    "lowStockThreshold": 10
  }
}
```

### Category Endpoints

#### Get All Categories
```http
GET /api/categories?tree=true&featured=true
```

#### Create Category (Auth Required)
```http
POST /api/categories
Authorization: Bearer <token>

{
  "name": "Electronics",
  "description": "Electronic devices and gadgets",
  "parent": null,
  "featured": true
}
```

### Authentication Endpoints

#### Register
```http
POST /api/auth/register

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "user"
}
```

#### Login
```http
POST /api/auth/login

{
  "email": "john@example.com",
  "password": "password123"
}
```

## 🔍 Advanced Search Features

### Search Parameters
- `search`: Search in name, description, tags, brand
- `category`: Filter by category ID
- `minPrice` / `maxPrice`: Price range filtering
- `brand`: Filter by brand name
- `featured`: Show only featured products
- `inStock`: Filter by stock availability
- `status`: Filter by product status
- `sortBy`: Sort field (price, createdAt, ratings.average)
- `sortOrder`: Sort direction (asc, desc)

### MongoDB Aggregation Examples

The API uses MongoDB aggregation for:
- Product statistics and analytics
- Category-wise product counts
- Brand performance metrics
- Inventory value calculations
- Low stock alerts

## 📊 Response Format

### Success Response
```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": {
    "products": [...],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalProducts": 50,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

## 🏗️ Project Structure

```
Syntecxhub_Product_Catalog_Management/
├── models/
│   ├── Product.js           # Product model with advanced features
│   ├── Category.js          # Category model with hierarchy
│   └── User.js              # User model for authentication
├── routes/
│   ├── productRoutes.js     # Product CRUD and search routes
│   ├── categoryRoutes.js    # Category management routes
│   └── authRoutes.js        # Authentication routes
├── middleware/
│   ├── auth.js              # JWT authentication middleware
│   ├── validation.js        # Input validation middleware
│   └── upload.js            # File upload middleware
├── uploads/                 # Uploaded images directory
├── server.js                # Main server file
└── README.md                # Project documentation
```

## 🧪 Testing with Postman

1. **Register/Login** to get JWT token
2. **Create Categories** first
3. **Create Products** with category references
4. **Test Search** with various parameters
5. **Upload Images** using multipart/form-data

## 🔒 Security Features

- JWT Authentication
- Input validation with Joi
- File upload restrictions
- Rate limiting
- CORS protection
- Helmet security headers

## 👨‍💻 Author

**Hailemariam Eyayu**
- GitHub: [@hailemariam-eyayu](https://github.com/hailemariam-eyayu)
- LinkedIn: [Hailemariam Eyayu](https://linkedin.com/in/hailemariam-eyayu)