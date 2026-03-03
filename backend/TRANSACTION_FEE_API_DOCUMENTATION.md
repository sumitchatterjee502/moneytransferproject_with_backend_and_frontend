# Transaction Fee Management API Documentation

## Overview
This API provides comprehensive transaction fee management functionality with history tracking, user attribution, and flexible fee calculation (flat fees and percentage fees).

## Features Implemented

### 1. Transaction Fee Management
- ✅ Create Transaction Fee Configuration
- ✅ Support for FLAT and PERCENTAGE fees
- ✅ Support for MONEY_TRANSFER, PURCHASE, and GENERAL transaction types
- ✅ Minimum and maximum fee limits
- ✅ Currency-specific fees
- ✅ User who created tracking
- ✅ Start date/time tracking
- ✅ End date/time tracking (when deactivated)

### 2. Transaction Fee History
- ✅ List of all transaction fees
- ✅ Fee history with timestamps
- ✅ Start date/time tracking
- ✅ End date/time tracking
- ✅ User who created tracking
- ✅ Pagination support

### 3. Fee Calculation
- ✅ Automatic fee calculation in send money controller
- ✅ Support for flat fees (money transfers)
- ✅ Support for percentage fees (purchases)
- ✅ Minimum and maximum fee enforcement
- ✅ Fallback to old system for backward compatibility

## API Endpoints

### 1. Create Transaction Fee
**POST** `/api/admin/transaction-fees/create`

**Request Body:**
```json
{
  "feeType": "FLAT",
  "transactionType": "MONEY_TRANSFER",
  "feeValue": 2.50,
  "currency": "GBP",
  "minimumFee": null,
  "maximumFee": null,
  "description": "Flat fee for money transfers - £2.50 per transaction"
}
```

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "id": 1,
      "feeType": "FLAT",
      "transactionType": "MONEY_TRANSFER",
      "feeValue": "2.500000",
      "currency": "GBP",
      "minimumFee": null,
      "maximumFee": null,
      "startDate": "2025-01-15T10:00:00.000Z",
      "endDate": null,
      "isActive": true,
      "createdBy": 1,
      "description": "Flat fee for money transfers - £2.50 per transaction",
      "createdAt": "2025-01-15T10:00:00.000Z",
      "updatedAt": "2025-01-15T10:00:00.000Z"
    }
  ],
  "message": "Transaction fee created successfully for MONEY_TRANSFER (FLAT)"
}
```

### 2. List Transaction Fees
**POST** `/api/admin/transaction-fees/list`

**Request Body:**
```json
{
  "transactionType": "MONEY_TRANSFER",
  "feeType": "FLAT",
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
        "feeType": "FLAT",
        "transactionType": "MONEY_TRANSFER",
        "feeValue": "2.500000",
        "currency": "GBP",
        "minimumFee": null,
        "maximumFee": null,
        "startDate": "2025-01-15T10:00:00.000Z",
        "endDate": null,
        "isActive": true,
        "createdBy": 1,
        "description": "Flat fee for money transfers - £2.50 per transaction",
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
  "message": "Transaction fees fetched successfully"
}
```

### 3. Get Transaction Fee by Type
**GET** `/api/admin/transaction-fees/type/:transactionType/:feeType`

**Example:** `/api/admin/transaction-fees/type/MONEY_TRANSFER/FLAT`

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "id": 1,
      "feeType": "FLAT",
      "transactionType": "MONEY_TRANSFER",
      "feeValue": "2.500000",
      "currency": "GBP",
      "minimumFee": null,
      "maximumFee": null,
      "startDate": "2025-01-15T10:00:00.000Z",
      "endDate": null,
      "isActive": true,
      "createdBy": 1,
      "description": "Flat fee for money transfers - £2.50 per transaction",
      "createdAt": "2025-01-15T10:00:00.000Z",
      "updatedAt": "2025-01-15T10:00:00.000Z"
    }
  ],
  "message": "Transaction fee fetched successfully"
}
```

### 4. Get Transaction Fee History
**GET** `/api/admin/transaction-fees/history/:transactionType/:feeType?page=1&limit=50`

**Example:** `/api/admin/transaction-fees/history/MONEY_TRANSFER/FLAT?page=1&limit=10`

**Response:**
```json
{
  "status": "success",
  "data": {
    "data": [
      {
        "id": 2,
        "feeType": "FLAT",
        "transactionType": "MONEY_TRANSFER",
        "feeValue": "3.000000",
        "currency": "GBP",
        "minimumFee": null,
        "maximumFee": null,
        "startDate": "2025-01-16T10:00:00.000Z",
        "endDate": "2025-01-17T10:00:00.000Z",
        "isActive": false,
        "createdBy": 1,
        "description": "Updated flat fee for money transfers",
        "createdAt": "2025-01-16T10:00:00.000Z",
        "updatedAt": "2025-01-17T10:00:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 1,
      "totalItems": 1,
      "itemsPerPage": 10
    }
  },
  "message": "Transaction fee history for MONEY_TRANSFER/FLAT fetched successfully"
}
```

### 5. Update Transaction Fee
**PUT** `/api/admin/transaction-fees/update/:id`

**Request Body:**
```json
{
  "feeValue": 3.00,
  "description": "Updated flat fee for money transfers"
}
```

### 6. Deactivate Transaction Fee
**PUT** `/api/admin/transaction-fees/deactivate/:id`

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "id": 1,
      "feeType": "FLAT",
      "transactionType": "MONEY_TRANSFER",
      "feeValue": "2.500000",
      "currency": "GBP",
      "minimumFee": null,
      "maximumFee": null,
      "startDate": "2025-01-15T10:00:00.000Z",
      "endDate": "2025-01-15T12:00:00.000Z",
      "isActive": false,
      "createdBy": 1,
      "description": "Flat fee for money transfers - £2.50 per transaction",
      "createdAt": "2025-01-15T10:00:00.000Z",
      "updatedAt": "2025-01-15T12:00:00.000Z"
    }
  ],
  "message": "Transaction fee with ID 1 deactivated successfully"
}
```

### 7. Get Transaction Fee by ID
**GET** `/api/admin/transaction-fees/:id`

## Usage Examples

### Create Initial Fee Configurations

```bash
# Create flat fee for send money
curl -X POST http://localhost:3000/api/admin/transaction-fees/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "feeType": "FLAT",
    "transactionType": "SEND_MONEY",
    "feeValue": 2.50,
    "currency": "GBP",
    "description": "Flat fee for send money transactions - £2.50 per transaction"
  }'

# Create percentage fee for airtime
curl -X POST http://localhost:3000/api/admin/transaction-fees/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "feeType": "PERCENTAGE",
    "transactionType": "AIRTIME",
    "feeValue": 3.5,
    "currency": "GBP",
    "minimumFee": 0.50,
    "maximumFee": 10.00,
    "description": "Percentage fee for airtime purchases - 3.5% commission with min £0.50 and max £10.00"
  }'

# Create percentage fee for electricity
curl -X POST http://localhost:3000/api/admin/transaction-fees/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "feeType": "PERCENTAGE",
    "transactionType": "ELECTRICITY",
    "feeValue": 2.0,
    "currency": "GBP",
    "minimumFee": 1.00,
    "maximumFee": 25.00,
    "description": "Percentage fee for electricity purchases - 2.0% commission with min £1.00 and max £25.00"
  }'
```

### List All Transaction Fees

```bash
curl -X POST http://localhost:3000/api/admin/transaction-fees/list \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "page": 1,
    "limit": 50,
    "includeHistory": true
  }'
```

### Get Fee History

```bash
curl -X GET "http://localhost:3000/api/admin/transaction-fees/history/SEND_MONEY/FLAT?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Update Transaction Fee

```bash
curl -X PUT http://localhost:3000/api/admin/transaction-fees/update/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "feeValue": 3.00,
    "description": "Updated flat fee for money transfers"
  }'
```

## Database Schema

### transaction_fees Table
```sql
CREATE TABLE transaction_fees (
  id INT PRIMARY KEY AUTO_INCREMENT,
  fee_type ENUM('FLAT', 'PERCENTAGE') NOT NULL,
  transaction_type ENUM('SEND_MONEY', 'AIRTIME', 'ELECTRICITY') NOT NULL,
  fee_value DECIMAL(15,6) NOT NULL,
  currency VARCHAR(3) NULL,
  minimum_fee DECIMAL(15,6) NULL,
  maximum_fee DECIMAL(15,6) NULL,
  start_date TIMESTAMP NOT NULL,
  end_date TIMESTAMP NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by INT NOT NULL,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_transaction_fee_active (transaction_type, fee_type, is_active),
  INDEX idx_date_range (start_date, end_date),
  INDEX idx_currency (currency)
);
```

## Fee Types and Transaction Types

### Fee Types
- **FLAT**: Fixed amount fee (e.g., £2.50 per transaction)
- **PERCENTAGE**: Percentage-based fee (e.g., 3.5% of transaction amount)

### Transaction Types
- **SEND_MONEY**: For send money transactions (typically flat fee)
- **AIRTIME**: For airtime purchase transactions (typically percentage fee)
- **ELECTRICITY**: For electricity purchase transactions (typically percentage fee)

## Go-Live Configuration

### Send Money (Flat Fee)
```json
{
  "feeType": "FLAT",
  "transactionType": "SEND_MONEY",
  "feeValue": 2.50,
  "currency": "GBP",
  "description": "Flat fee for send money transactions - £2.50 per transaction"
}
```

### Airtime (Percentage Fee)
```json
{
  "feeType": "PERCENTAGE",
  "transactionType": "AIRTIME",
  "feeValue": 3.5,
  "currency": "GBP",
  "minimumFee": 0.50,
  "maximumFee": 10.00,
  "description": "Percentage fee for airtime purchases - 3.5% commission with min £0.50 and max £10.00"
}
```

### Electricity (Percentage Fee)
```json
{
  "feeType": "PERCENTAGE",
  "transactionType": "ELECTRICITY",
  "feeValue": 2.0,
  "currency": "GBP",
  "minimumFee": 1.00,
  "maximumFee": 25.00,
  "description": "Percentage fee for electricity purchases - 2.0% commission with min £1.00 and max £25.00"
}
```

## Integration with Send Money Controller

### Automatic Fee Calculation
The send money controller now automatically calculates fees using the new system:

```typescript
// Calculate transaction fee using the new TransactionFeeService
const feeCalculation = await TransactionFeeService.calculateMoneyTransferFee(sendAmount, sourceCurrency);

let fee = 0;
let feeDetails = null;

if (feeCalculation) {
  fee = feeCalculation.fee;
  feeDetails = feeCalculation.feeDetails;
} else {
  // Fallback to old system if new fee system is not configured
  // ... fallback logic
}
```

### Response Format
The send money API now includes fee details:

```json
{
  "exchangeRate": 1.25,
  "receiveAmount": 125.00,
  "fee": 2.50,
  "totalPayable": 102.50,
  "feeDetails": {
    "id": 1,
    "feeType": "FLAT",
    "transactionType": "MONEY_TRANSFER",
    "feeValue": 2.50,
    "currency": "GBP",
    "description": "Flat fee for money transfers - £2.50 per transaction"
  },
  "message": "Exchange calculation successful."
}
```

## Service Methods

### TransactionFeeService Methods

```typescript
import { TransactionFeeService } from "../service/TransactionFeeService";

// Calculate fee for send money
const feeCalculation = await TransactionFeeService.calculateSendMoneyFee(100, 'GBP');

// Calculate fee for airtime
const airtimeFee = await TransactionFeeService.calculateAirtimeFee(100, 'GBP');

// Calculate fee for electricity
const electricityFee = await TransactionFeeService.calculateElectricityFee(100, 'GBP');

// Get current fee configuration
const feeConfig = await TransactionFeeService.getCurrentFeeConfig('SEND_MONEY', 'FLAT', 'GBP');

// Get fee history
const history = await TransactionFeeService.getFeeHistory('SEND_MONEY', 'FLAT', 10);

// Check if fee exists
const exists = await TransactionFeeService.feeExists('SEND_MONEY', 'FLAT', 'GBP');

// Get all available fee configurations
const configs = await TransactionFeeService.getAvailableFeeConfigs();
```

## Key Features

1. **History Tracking**: Every fee change is preserved with timestamps
2. **User Attribution**: Tracks who created/modified each fee
3. **Soft Delete**: Fees are deactivated rather than deleted
4. **Flexible Configuration**: Support for flat and percentage fees
5. **Validation**: Comprehensive input validation and error handling
6. **Pagination**: Support for large datasets with pagination
7. **Filtering**: Filter by transaction type, fee type, and status
8. **Associations**: Linked to user management system for creator tracking
9. **Backward Compatibility**: Fallback to old system if new fees not configured

## Access Control

- **ADMIN**: Full access to create, update, deactivate, and view all transaction fees
- **OPERATOR**: Read-only access to view transaction fees and history

## Error Handling

The API includes comprehensive error handling for:
- Invalid fee types or transaction types
- Invalid fee values
- Missing required fields
- Duplicate active fees
- Non-existent records
- Authentication failures
- Minimum/maximum fee validation

## Migration Steps

1. **Run Database Migration:**
```bash
npx sequelize-cli db:migrate --to 20250115000002-create-transaction-fees.js
```

2. **Run Seeder:**
```bash
npx sequelize-cli db:seed --seed 20250115000001-initial-transaction-fees.js
```

3. **Test the Integration:**
```bash
# Test fee calculation in send money
curl -X POST http://localhost:3000/api/send-money/calculate-exchange \
  -H "Content-Type: application/json" \
  -d '{
    "sendAmount": 100,
    "sendAmountCurrency": "GBP",
    "receivedAmountCurrency": "USD",
    "userId": "YOUR_USER_ID",
    "senderCountry": "UK",
    "recipientCountry": "US",
    "receiveMethod": "bank"
  }'
```

The transaction fee system is now fully integrated and ready for production use! 🚀
