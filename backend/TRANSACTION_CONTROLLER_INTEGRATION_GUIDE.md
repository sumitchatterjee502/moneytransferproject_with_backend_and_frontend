# TransactionController Integration Guide

## Overview
This guide explains how the new ExchangeRate and TransactionFee systems have been integrated into the TransactionController.ts file, which handles both airtime and electricity transactions.

## Updated Transaction Flow

### 1. Airtime Transactions
- **Transaction Type**: `1` (determined by MNO/product configuration)
- **Fee Type**: `PERCENTAGE` (configurable in admin panel)
- **Currency Flow**: USD → GBP (with exchange rate conversion)

### 2. Electricity Transactions
- **Transaction Type**: `2` (determined by MNO/product configuration)
- **Fee Type**: `PERCENTAGE` (configurable in admin panel)
- **Currency Flow**: USD → GBP (with exchange rate conversion)

## Integration Changes Made

### 1. Updated Imports
```typescript
import { ExchangeRateService } from "../service/ExchangeRateService";
import { TransactionFeeService } from "../service/TransactionFeeService";
```

### 2. Exchange Rate Integration
**Before (BusinessParameter):**
```typescript
const usdToGbpKey = `exchange_rate_${sourceCurrency}_${targetCurrency}`;
const gbpToUsdKey = `exchange_rate_GBP_USD`;
let pairParam = await BusinessParameter.findOne({ where: { parameter: usdToGbpKey } });
// ... complex fallback logic
```

**After (ExchangeRateService):**
```typescript
// Get exchange rate using the new ExchangeRateService
let exchangeRate = await ExchangeRateService.getCurrentRate(sourceCurrency, targetCurrency);

// If USD -> GBP exchange rate is not found, try to get GBP -> USD and reverse it
if (exchangeRate === null) {
    const reverseRate = await ExchangeRateService.getCurrentRate(targetCurrency, sourceCurrency);
    if (reverseRate !== null) {
        exchangeRate = 1 / reverseRate; // Reverse the GBP -> USD rate to get USD -> GBP
    }
}

// Fallback to old system if new exchange rate system is not configured
if (exchangeRate === null) {
    // ... fallback logic to BusinessParameter
}
```

### 3. Transaction Fee Integration
**Before (BusinessParameter):**
```typescript
// No fee calculation in TransactionController
```

**After (TransactionFeeService):**
```typescript
// Calculate transaction fee based on transaction type
let fee = 0;
let feeDetails = null;
const transactionType = mno === "ZETDC" ? 2 : 1; // 1 = Airtime, 2 = Electricity

if (transactionType === 1) {
    // Airtime transaction - use airtime fee calculation
    const feeCalculation = await TransactionFeeService.calculateAirtimeFee(totalValueInGBP, targetCurrency);
    if (feeCalculation) {
        fee = feeCalculation.fee;
        feeDetails = feeCalculation.feeDetails;
    }
} else if (transactionType === 2) {
    // Electricity transaction - use electricity fee calculation
    const feeCalculation = await TransactionFeeService.calculateElectricityFee(totalValueInGBP, targetCurrency);
    if (feeCalculation) {
        fee = feeCalculation.fee;
        feeDetails = feeCalculation.feeDetails;
    }
}

// Fallback to old system if new fee system is not configured
if (fee === 0 && !feeDetails) {
    const transactionFeeParam = await BusinessParameter.findOne({
        where: { parameter: "transaction_fee_percentage" },
    }) as any;

    if (transactionFeeParam) {
        const feePercentage = parseFloat(transactionFeeParam.value);
        if (!Number.isNaN(feePercentage) && feePercentage >= 0) {
            fee = (totalValueInGBP * feePercentage) / 100;
        }
    }
}
```

### 4. Database Schema Updates

#### New Migration: `20250115000003-add-fee-fields-to-transaction-history.js`
```javascript
await queryInterface.addColumn('transaction_history', 'fee', {
  type: Sequelize.DECIMAL(15, 6),
  allowNull: true,
  defaultValue: 0.00,
  comment: 'Transaction fee amount'
});

await queryInterface.addColumn('transaction_history', 'totalPayable', {
  type: Sequelize.DECIMAL(15, 6),
  allowNull: true,
  comment: 'Total amount payable including fee'
});

await queryInterface.addColumn('transaction_history', 'exchangeRate', {
  type: Sequelize.DECIMAL(15, 6),
  allowNull: true,
  comment: 'Exchange rate used for currency conversion'
});

await queryInterface.addColumn('transaction_history', 'feeDetails', {
  type: Sequelize.JSON,
  allowNull: true,
  comment: 'Detailed fee information including fee type, percentage, etc.'
});
```

#### Updated TransactionHistoryModel
```typescript
fee: {
    type: DataTypes.DECIMAL(15, 6),
    allowNull: true,
    defaultValue: 0.00,
},
totalPayable: {
    type: DataTypes.DECIMAL(15, 6),
    allowNull: true,
},
exchangeRate: {
    type: DataTypes.DECIMAL(15, 6),
    allowNull: true,
},
feeDetails: {
    type: DataTypes.JSON,
    allowNull: true,
},
```

### 5. Enhanced Transaction Creation
```typescript
await TransactionHistoryModel.create({
    productId: productMnoId,
    transactionRef: shortId,
    paymentRef: null, 
    transactionType: transactionType,
    userId: userId,
    mno: mno,
    currency: currency,
    mobile: mobile,
    countryCode: countryCode,
    amount: amount,
    transactionDescription: 'Transaction initiated',
    transactionStatus: 0, 
    webHookStatus: 0, 
    meterNumber: mno === "ZETDC" ? meterNumber : null,
    // Store fee information in the transaction record
    fee: fee,
    totalPayable: totalPayableGBP,
    exchangeRate: exchangeRate,
    feeDetails: feeDetails ? JSON.stringify(feeDetails) : null
});
```

### 6. Enhanced Response Format
```typescript
return response(req, res, [{ 
    transactionRef: shortId, 
    purchaseValueInUSD: amountInUSD, 
    totalValueInGBP: totalValueInGBP,
    exchangeRate: exchangeRate,
    fee: fee,
    feeDetails: feeDetails,
    totalPayableGBP: totalPayableGBP
}], 'Transaction initiated', 200);
```

## Transaction Type Detection

The system automatically determines transaction type based on MNO:

1. **Airtime Transactions**: `mno !== "ZETDC"` → `transactionType: 1` → Uses `AIRTIME` fee configuration
2. **Electricity Transactions**: `mno === "ZETDC"` → `transactionType: 2` → Uses `ELECTRICITY` fee configuration

## API Request/Response

### Request Format (unchanged)
```json
{
  "userId": "user123",
  "mno": "MTN",
  "currency": "USD",
  "mobile": "0123456789",
  "countryCode": "233",
  "amount": "10.00"
}
```

### Response Format (enhanced)
```json
{
  "error": false,
  "message": "Transaction initiated",
  "responseData": [
    {
      "transactionRef": "air123456",
      "purchaseValueInUSD": 10.00,
      "totalValueInGBP": 8.00,
      "exchangeRate": 0.80,
      "fee": 0.28,
      "feeDetails": {
        "id": 2,
        "feeType": "PERCENTAGE",
        "transactionType": "AIRTIME",
        "feeValue": 3.5,
        "currency": "GBP",
        "minimumFee": 0.50,
        "maximumFee": 10.00,
        "description": "Percentage fee for airtime purchases"
      },
      "totalPayableGBP": 8.28
    }
  ]
}
```

## Backward Compatibility

The integration maintains full backward compatibility:

1. **Exchange Rate Fallback**: If new exchange rate system is not configured, falls back to BusinessParameter
2. **Fee Fallback**: If new fee system is not configured, falls back to BusinessParameter
3. **API Compatibility**: All existing API endpoints continue to work without changes
4. **Database Compatibility**: New fields are nullable, so existing records remain unaffected

## Migration Steps

### 1. Run Database Migration
```bash
npx sequelize-cli db:migrate --to 20250115000003-add-fee-fields-to-transaction-history.js
```

### 2. Test Transactions
```bash
# Test airtime transaction
curl -X POST http://localhost:3000/api/v1/users/transactions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_USER_TOKEN" \
  -d '{
    "userId": "user123",
    "mno": "MTN",
    "currency": "USD",
    "mobile": "0123456789",
    "countryCode": "233",
    "amount": "10.00"
  }'

# Test electricity transaction
curl -X POST http://localhost:3000/api/v1/users/transactions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_USER_TOKEN" \
  -d '{
    "userId": "user123",
    "mno": "ZETDC",
    "currency": "USD",
    "mobile": "0123456789",
    "countryCode": "233",
    "amount": "25.00",
    "meterNumber": "1234567890"
  }'
```

## Admin Configuration

### 1. Set Up Exchange Rates
```bash
# Create USD to GBP exchange rate
curl -X POST http://localhost:3000/api/admin/exchange-rates/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "sourceCurrency": "USD",
    "targetCurrency": "GBP",
    "rate": 0.80,
    "description": "USD to GBP exchange rate for airtime/electricity transactions"
  }'
```

### 2. Set Up Transaction Fees
```bash
# Create airtime fee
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
    "description": "Percentage fee for airtime purchases"
  }'

# Create electricity fee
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
    "description": "Percentage fee for electricity purchases"
  }'
```

## Key Benefits

1. **Unified Fee Management**: Both airtime and electricity fees managed through admin panel
2. **Exchange Rate History**: Full tracking of exchange rate changes
3. **Flexible Fee Structure**: Support for percentage fees with min/max limits
4. **Enhanced Transaction Records**: Store detailed fee and exchange rate information
5. **Backward Compatibility**: Existing functionality preserved
6. **Better Error Messages**: More descriptive error messages for configuration issues
7. **Fee Details**: Detailed fee information in transaction responses and database records

## Monitoring

### Key Metrics to Monitor:
1. Exchange rate lookup performance
2. Fee calculation accuracy
3. Transaction success rates
4. Fallback system usage
5. Database performance with new fields

### Logs to Watch:
- Exchange rate lookup failures
- Fee calculation errors
- Fallback system activations
- Transaction processing errors
- Database migration issues

The TransactionController is now fully integrated with the new ExchangeRate and TransactionFee management systems! 🚀
