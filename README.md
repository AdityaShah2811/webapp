# Cloud-Native Web Application

A RESTful API web application built with Node.js and Express, featuring user management and product management capabilities with secure authentication.

## Prerequisites

Before building and deploying this application locally, ensure you have the following installed:

- **Node.js** (version 18.x or higher)
- **npm** (version 9.x or higher) 
- **PostgreSQL** (version 12.0 or higher)
- **Git** (for version control)

### System Requirements
- Operating System: Windows, macOS, or Linux
- RAM: Minimum 4GB recommended
- Storage: At least 1GB free space

## Build and Deploy Instructions

### Installation

1. **Clone the repository**
   ```bash
   git clone git@github.com:AdityaShah2811/webapp.git
   cd webapp
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env file with your database configuration
   ```

4. **Start the application**
   ```bash
   npm start
   ```

### Testing

**Run all tests:**
```bash
# If npm test fails due to path issues (Windows with spaces in path):
.\node_modules\.bin\jest

# Or with coverage:
.\node_modules\.bin\jest --coverage
```

**Test Categories:**
- Integration tests for all API endpoints
- Positive test cases (creation, retrieval, updates)
- Negative test cases (invalid inputs, auth errors)
- Edge cases (boundary values, data integrity)

### Development

```bash
# Start in development mode with auto-reload
npm run dev

# Run tests in watch mode
.\node_modules\.bin\jest --watch
```

### 1. Clone the Repository
```bash
git clone git@github.com:your-organization/webapp.git
cd webapp
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Configuration
Create a `.env` file in the root directory with the following variables:
```env
# Database Configuration
DB_DIALECT=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=webapp_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password

# Application Configuration
PORT=3000
NODE_ENV=development

# Security Configuration
BCRYPT_SALT_ROUNDS=12
```

### 4. Database Setup
1. Make sure PostgreSQL is running on your system
2. Update the `.env` file with your PostgreSQL credentials
3. Run the database setup script:
```bash
npm run setup-db
```

4. The application will automatically create the required tables on startup.

### 5. Running the Application

#### Development Mode
```bash
npm run dev
```

#### Production Mode
```bash
npm start
```

The application will be available at `http://localhost:3000`

### 6. Testing
Run the test suite:
```bash
npm test
```

For continuous testing during development:
```bash
npm run test:watch
```

## API Documentation

The application provides RESTful APIs for user and product management. All API requests and responses use JSON format.

### Authentication
- Uses Basic Authentication with token-based approach
- No session-based authentication
- Passwords are securely hashed using BCrypt with salt

### Available Endpoints
- `POST /v1/user` - Create a new user
- `GET /v1/user/self` - Get current user information  
- `PUT /v1/user/self` - Update user information
- `POST /v1/product` - Add a new product
- `GET /v1/product/{id}` - Get product by ID
- `PUT /v1/product/{id}` - Update product
- `PATCH /v1/product/{id}` - Partially update product
- `DELETE /v1/product/{id}` - Delete product

## Project Structure
```
webapp/
├── config/           # Database and application configuration
├── controllers/      # Request handlers
├── middleware/       # Authentication and validation middleware
├── models/          # Database models
├── routes/          # API route definitions
├── tests/           # Unit and integration tests
├── utils/           # Utility functions
├── server.js        # Application entry point
└── package.json     # Dependencies and scripts
```

## Security Features
- Password encryption using BCrypt with salt
- Input validation and sanitization
- Proper HTTP status codes
- No password fields in API responses
- Protected audit fields (account_created, account_updated)

## Development Guidelines
- Follow RESTful API conventions
- Maintain high code quality with comprehensive tests
- Use environment variables for configuration
- Implement proper error handling
- Follow security best practices

## Testing with REST Clients

You can test the APIs using tools like Postman, Insomnia, or curl:

### API Testing Examples

**Create User:**
```bash
curl -X POST http://localhost:3000/v1/user \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "Aditya",
    "last_name": "Shah",
    "email": "shah.aditya@northeastern.edu",
    "password": "SecurePass123!"
  }'
```

**Authenticate and Get User:**
```bash
curl -X GET http://localhost:3000/v1/user/self \
  -H "Authorization: Basic $(echo -n 'shah.aditya@northeastern.edu:SecurePass123!' | base64)"
```

**Create Product:**
```bash
curl -X POST http://localhost:3000/v1/product \
  -H "Content-Type: application/json" \
  -H "Authorization: Basic $(echo -n 'shah.aditya@northeastern.edu:SecurePass123!' | base64)" \
  -d '{
    "name": "Cloud Computing Textbook",
    "description": "Comprehensive guide to cloud-native applications",
    "sku": "CCT-2024-001",
    "manufacturer": "Academic Press",
    "quantity": 25
  }'
```

## Assignment Compliance

This application meets all the specified requirements:

✅ **RESTful API Endpoints**: All required endpoints implemented  
✅ **JSON Payloads**: All requests/responses use JSON format  
✅ **No UI**: Pure API application with no HTML/UI components  
✅ **Proper HTTP Status Codes**: Appropriate status codes for all scenarios  
✅ **Token-Based Authentication**: Basic Auth implementation (no sessions)  
✅ **BCrypt Password Hashing**: Secure password storage with salt  
✅ **User Management**: Create, read, update user accounts  
✅ **Product Management**: CRUD operations with ownership validation  
✅ **Input Validation**: Comprehensive validation with proper error responses  
✅ **Database Integration**: PostgreSQL with Sequelize ORM  
✅ **Unit/Integration Tests**: Jest test suite included  
✅ **Environment Configuration**: All values configurable via environment variables