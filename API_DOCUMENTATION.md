# API Documentation

## Base URL
```
http://localhost:3000
```

## Authentication
All authenticated endpoints require Basic Authentication with email and password.

**Header Format:**
```
Authorization: Basic <base64-encoded-email:password>
```

## User Management APIs

### Create User
**POST** `/v1/user`

Creates a new user account.

**Request Body:**
```json
{
  "first_name": "Aditya",
  "last_name": "Shah", 
  "email": "shah.aditya@northeastern.edu",
  "password": "SecurePass123!"
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "first_name": "Aditya",
  "last_name": "Shah",
  "email": "shah.aditya@northeastern.edu",
  "account_created": "2024-10-01T12:00:00.000Z",
  "account_updated": "2024-10-01T12:00:00.000Z"
}
```

**Error Responses:**
- `400 Bad Request` - Validation failed or username already exists

### Get Current User
**GET** `/v1/user/self`

Retrieves the authenticated user's information.

**Authentication:** Required

**Response (200 OK):**
```json
{
  "id": 1,
  "first_name": "Aditya",
  "last_name": "Shah",
  "email": "shah.aditya@northeastern.edu",
  "account_created": "2024-10-01T12:00:00.000Z",
  "account_updated": "2024-10-01T12:00:00.000Z"
}
```

**Error Responses:**
- `401 Unauthorized` - Invalid or missing authentication

### Update Current User
**PUT** `/v1/user/self`

Updates the authenticated user's information.

**Authentication:** Required

**Request Body (partial updates allowed):**
```json
{
  "first_name": "AdityaUpdated",
  "last_name": "ShahUpdated",
  "password": "NewSecurePass123!"
}
```

**Response:** `204 No Content`

**Error Responses:**
- `400 Bad Request` - Validation failed or forbidden field update
- `401 Unauthorized` - Invalid or missing authentication

## Product Management APIs

### Create Product
**POST** `/v1/product`

Creates a new product.

**Authentication:** Required

**Request Body:**
```json
{
  "name": "Cloud Computing Textbook",
  "description": "Comprehensive guide to cloud-native application development and deployment strategies",
  "sku": "CCT-2024-001",
  "manufacturer": "Academic Press International",
  "quantity": 25
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "name": "string",
  "description": "string",
  "sku": "string",
  "manufacturer": "string",
  "quantity": 1,
  "date_added": "2016-08-29T09:12:33.001Z",
  "date_last_updated": "2016-09-29T09:12:33.001Z",
  "owner_user_id": 10
}
```

**Error Responses:**
- `400 Bad Request` - Validation failed
- `401 Unauthorized` - Invalid or missing authentication
- `500 Internal Server Error` - Server error

### Get Product
**GET** `/v1/product/{id}`

Retrieves a product by ID.

**Authentication:** Not required

**Response (200 OK):**
```json
{
  "id": 1,
  "name": "string",
  "description": "string",
  "sku": "string",
  "manufacturer": "string",
  "quantity": 1,
  "date_added": "2016-08-29T09:12:33.001Z",
  "date_last_updated": "2016-09-29T09:12:33.001Z",
  "owner_user_id": 10
}
```

**Error Responses:**
- `404 Not Found` - Product not found
- `500 Internal Server Error` - Server error

### Update Product
**PUT** `/v1/product/{id}` or **PATCH** `/v1/product/{id}`

Updates a product. Only the product owner can update.

**Authentication:** Required

**Request Body (partial updates allowed):**
```json
{
  "name": "Advanced Cloud Computing Textbook",
  "quantity": 30
}
```

**Response:** `204 No Content`

**Error Responses:**
- `400 Bad Request` - Validation failed
- `401 Unauthorized` - Invalid or missing authentication
- `403 Forbidden` - Not the product owner
- `404 Not Found` - Product not found
- `500 Internal Server Error` - Server error

### Delete Product
**DELETE** `/v1/product/{id}`

Deletes a product. Only the product owner can delete.

**Authentication:** Required

**Response:** `204 No Content`

**Error Responses:**
- `401 Unauthorized` - Invalid or missing authentication
- `403 Forbidden` - Not the product owner
- `404 Not Found` - Product not found
- `500 Internal Server Error` - Server error

## Health Check

### Health Check
**GET** `/healthz`

Returns the application health status.

**Response (200 OK):**
```json
{
  "status": "OK"
}
```

## Error Response Format

All error responses follow this format:

```json
{
  "error": "Error message",
  "details": [
    {
      "field": "field_name",
      "message": "Specific error message"
    }
  ]
}
```

## Field Validation Rules

### User Fields
- `first_name`: Required, 1-100 characters
- `last_name`: Required, 1-100 characters  
- `email`: Required, valid email format, unique
- `password`: Required, minimum 8 characters
- `account_created`: Read-only, set by system
- `account_updated`: Read-only, set by system

### Product Fields
- `name`: Required, 1-255 characters
- `description`: Required, minimum 1 character
- `sku`: Required, 1-100 characters, unique
- `manufacturer`: Required, 1-255 characters
- `quantity`: Required, integer >= 0
- `date_added`: Read-only, set by system
- `date_last_updated`: Read-only, set by system
- `owner_user_id`: Read-only, set by system