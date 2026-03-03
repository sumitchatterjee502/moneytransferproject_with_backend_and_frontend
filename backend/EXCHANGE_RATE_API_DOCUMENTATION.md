# Exchange Rate Management API Documentation

## Overview
This API provides comprehensive exchange rate management functionality with history tracking, user attribution, and full CRUD operations.

## Features Implemented

### 1. Exchange Rate Management
- ✅ Create Exchange Rate Pair
- ✅ Support for GBP:USD and USD:ZWG pairs
- ✅ Capture rate with precision (6 decimal places)
- ✅ User who created tracking
- ✅ Start date/time tracking
- ✅ End date/time tracking (when deactivated)

### 2. Exchange Rate History
- ✅ List of all exchange rates
- ✅ Rate history with timestamps
- ✅ Start date/time tracking
- ✅ End date/time tracking
- ✅ User who created tracking
- ✅ Pagination support

## API Endpoints

### 1. Create Exchange Rate
**POST** `/api/admin/exchange-rates/create`

**Request Body:**
```json
{
  "sourceCurrency": "GBP",
  "targetCurrency": "USD",
  "rate": 1.2500,
  "startDate": "2025-01-15T10:00:00Z",
  "description": "British Pound to US Dollar exchange rate"
}
```

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "id": 1,
      "sourceCurrency": "GBP",
      "targetCurrency": "USD",
      "rate": "1.250000",
      "startDate": "2025-01-15T10:00:00.000Z",
      "endDate": null,
      "isActive": true,
      "createdBy": 1,
      "description": "British Pound to US Dollar exchange rate",
      "createdAt": "2025-01-15T10:00:00.000Z",
      "updatedAt": "2025-01-15T10:00:00.000Z"
    }
  ],
  "message": "Exchange rate GBP/USD created successfully"
}
```

### 2. List Exchange Rates
**POST** `/api/admin/exchange-rates/list`

**Request Body:**
```json
{
  "sourceCurrency": "GBP",
  "targetCurrency": "USD",
  "isActive": true,
  "page": 1,
  "limit": 50,
  "includeHistory": false
}
```

**Response:**
```json
{
  "status": "success",
  "data": {
    "data": [
      {
        "id": 1,
        "sourceCurrency": "GBP",
        "targetCurrency": "USD",
        "rate": "1.250000",
        "startDate": "2025-01-15T10:00:00.000Z",
        "endDate": null,
        "isActive": true,
        "createdBy": 1,
        "description": "British Pound to US Dollar exchange rate",
        "createdAt": "2025-01-15T10:00:00.000Z",
        "updatedAt": "2025-01-15T10:00:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 1,
      "totalItems": 1,
      "itemsPerPage": 50
    }
  },
  "message": "Exchange rates fetched successfully"
}
```

### 3. Get Exchange Rate by Currency Pair
**GET** `/api/admin/exchange-rates/pair/:source/:target`

**Example:** `/api/admin/exchange-rates/pair/GBP/USD`

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "id": 1,
      "sourceCurrency": "GBP",
      "targetCurrency": "USD",
      "rate": "1.250000",
      "startDate": "2025-01-15T10:00:00.000Z",
      "endDate": null,
      "isActive": true,
      "createdBy": 1,
      "description": "British Pound to US Dollar exchange rate",
      "createdAt": "2025-01-15T10:00:00.000Z",
      "updatedAt": "2025-01-15T10:00:00.000Z"
    }
  ],
  "message": "Exchange rate fetched successfully"
}
```

### 4. Get Exchange Rate History
**GET** `/api/admin/exchange-rates/history/:source/:target?page=1&limit=50`

**Example:** `/api/admin/exchange-rates/history/GBP/USD?page=1&limit=10`

**Response:**
```json
{
  "status": "success",
  "data": {
    "data": [
      {
        "id": 2,
        "sourceCurrency": "GBP",
        "targetCurrency": "USD",
        "rate": "1.260000",
        "startDate": "2025-01-16T10:00:00.000Z",
        "endDate": "2025-01-17T10:00:00.000Z",
        "isActive": false,
        "createdBy": 1,
        "description": "Updated GBP to USD rate",
        "createdAt": "2025-01-16T10:00:00.000Z",
        "updatedAt": "2025-01-17T10:00:00.000Z"
      },
      {
        "id": 1,
        "sourceCurrency": "GBP",
        "targetCurrency": "USD",
        "rate": "1.250000",
        "startDate": "2025-01-15T10:00:00.000Z",
        "endDate": "2025-01-16T10:00:00.000Z",
        "isActive": false,
        "createdBy": 1,
        "description": "British Pound to US Dollar exchange rate",
        "createdAt": "2025-01-15T10:00:00.000Z",
        "updatedAt": "2025-01-16T10:00:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 1,
      "totalItems": 2,
      "itemsPerPage": 10
    }
  },
  "message": "Exchange rate history for GBP/USD fetched successfully"
}
```

### 5. Update Exchange Rate
**PUT** `/api/admin/exchange-rates/update/:id`

**Request Body:**
```json
{
  "rate": 1.2600,
  "description": "Updated GBP to USD rate"
}
```

### 6. Deactivate Exchange Rate
**PUT** `/api/admin/exchange-rates/deactivate/:id`

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "id": 1,
      "sourceCurrency": "GBP",
      "targetCurrency": "USD",
      "rate": "1.250000",
      "startDate": "2025-01-15T10:00:00.000Z",
      "endDate": "2025-01-15T12:00:00.000Z",
      "isActive": false,
      "createdBy": 1,
      "description": "British Pound to US Dollar exchange rate",
      "createdAt": "2025-01-15T10:00:00.000Z",
      "updatedAt": "2025-01-15T12:00:00.000Z"
    }
  ],
  "message": "Exchange rate with ID 1 deactivated successfully"
}
```

### 7. Get Exchange Rate by ID
**GET** `/api/admin/exchange-rates/:id`

## Usage Examples

### Create Initial Exchange Rate Pairs

```bash
# Create GBP to USD exchange rate
curl -X POST http://localhost:3000/api/admin/exchange-rates/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "sourceCurrency": "GBP",
    "targetCurrency": "USD",
    "rate": 1.2500,
    "description": "British Pound to US Dollar exchange rate"
  }'

# Create USD to ZWG exchange rate
curl -X POST http://localhost:3000/api/admin/exchange-rates/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "sourceCurrency": "USD",
    "targetCurrency": "ZWG",
    "rate": 0.0001,
    "description": "US Dollar to Zimbabwean Dollar exchange rate"
  }'
```

### List All Exchange Rates

```bash
curl -X POST http://localhost:3000/api/admin/exchange-rates/list \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "page": 1,
    "limit": 50,
    "includeHistory": true
  }'
```

### Get Exchange Rate History

```bash
curl -X GET "http://localhost:3000/api/admin/exchange-rates/history/GBP/USD?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Update Exchange Rate

```bash
curl -X PUT http://localhost:3000/api/admin/exchange-rates/update/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "rate": 1.2600,
    "description": "Updated GBP to USD rate"
  }'
```

## Database Schema

### exchange_rates Table
```sql
CREATE TABLE exchange_rates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  source_currency VARCHAR(3) NOT NULL,
  target_currency VARCHAR(3) NOT NULL,
  rate DECIMAL(15,6) NOT NULL,
  start_date TIMESTAMP NOT NULL,
  end_date TIMESTAMP NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by INT NOT NULL,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_currency_pair_active (source_currency, target_currency, is_active),
  INDEX idx_date_range (start_date, end_date)
);
```

## Key Features

1. **History Tracking**: All exchange rate changes are preserved with timestamps
2. **User Attribution**: Every exchange rate creation/update is tracked with user ID
3. **Soft Delete**: Exchange rates are deactivated rather than deleted
4. **Precision**: Rates stored with 6 decimal places for accuracy
5. **Validation**: Comprehensive input validation and error handling
6. **Pagination**: Support for large datasets with pagination
7. **Filtering**: Filter by currency pairs, active status, and date ranges
8. **Associations**: Linked to user management system for creator tracking

## Access Control

- **ADMIN**: Full access to create, update, deactivate, and view all exchange rates
- **OPERATOR**: Read-only access to view exchange rates and history

## Error Handling

The API includes comprehensive error handling for:
- Invalid currency codes
- Invalid rate values
- Missing required fields
- Duplicate active rates
- Non-existent records
- Authentication failures
