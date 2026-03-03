# Exchange Rate Migration Guide

## Overview
This guide explains how to migrate from the old BusinessParameter-based exchange rate system to the new dedicated ExchangeRate management system.

## What Changed

### Before (BusinessParameter System)
- Exchange rates stored as parameters in `business_parameters` table
- Parameter naming: `exchange_rate_GBP_USD`
- No history tracking
- No user attribution
- Limited metadata

### After (ExchangeRate System)
- Dedicated `exchange_rates` table
- Full history tracking with start/end dates
- User attribution (who created/modified rates)
- Rich metadata and descriptions
- Better performance with proper indexing

## Migration Steps

### 1. Run Database Migrations
```bash
# Create the new exchange_rates table
npx sequelize-cli db:migrate --to 20250115000000-create-exchange-rates.js

# Migrate existing exchange rates from business_parameters
npx sequelize-cli db:migrate --to 20250115000001-migrate-exchange-rates-from-business-params.js
```

### 2. Run Initial Seeders
```bash
# Create initial GBP:USD and USD:ZWG pairs
npx sequelize-cli db:seed --seed 20250115000000-initial-exchange-rates.js
```

### 3. Update Your Application
The send money controller has been updated to use the new system automatically. No frontend changes are required.

## API Changes

### Send Money Controller Updates

#### Before:
```typescript
// Old way - using BusinessParameter
const pairKey = `exchange_rate_${sourceCurrency}_${targetCurrency}`;
const pairParam = await BusinessParameter.findOne({ 
  where: { parameter: pairKey } 
});
const exchangeRate = parseFloat(pairParam.value);
```

#### After:
```typescript
// New way - using ExchangeRateService
const exchangeRate = await ExchangeRateService.getCurrentRate(sourceCurrency, targetCurrency);
```

### New Service Methods Available

```typescript
import { ExchangeRateService } from "../service/ExchangeRateService";

// Get current active rate
const rate = await ExchangeRateService.getCurrentRate('GBP', 'USD');

// Get rate with full details
const details = await ExchangeRateService.getRateDetails('GBP', 'USD');

// Get rate history
const history = await ExchangeRateService.getRateHistory('GBP', 'USD', 10);

// Check if rate exists
const exists = await ExchangeRateService.rateExists('GBP', 'USD');

// Get all available pairs
const pairs = await ExchangeRateService.getAvailablePairs();
```

## Backward Compatibility

### What Still Works
- All existing API endpoints continue to work
- Frontend code requires no changes
- Transaction calculations remain the same

### What's New
- Admin can now manage exchange rates through dedicated endpoints
- Full history tracking of rate changes
- Better error messages when rates are not configured
- Improved performance for rate lookups

## Error Handling Updates

### Before:
```
Exchange rate not configured for GBP->USD. Please set parameter exchange_rate_GBP_USD in admin.
```

### After:
```
Exchange rate not configured for GBP->USD. Please set up this currency pair in admin exchange rate management.
```

## Admin Interface Updates

### New Exchange Rate Management Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/admin/exchange-rates/create` | Create new exchange rate |
| PUT | `/api/admin/exchange-rates/update/:id` | Update exchange rate |
| PUT | `/api/admin/exchange-rates/deactivate/:id` | Deactivate rate |
| POST | `/api/admin/exchange-rates/list` | List all rates |
| GET | `/api/admin/exchange-rates/pair/:source/:target` | Get current rate |
| GET | `/api/admin/exchange-rates/history/:source/:target` | Get rate history |

### Example: Creating Exchange Rates

```bash
# Create GBP to USD rate
curl -X POST http://localhost:3000/api/admin/exchange-rates/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "sourceCurrency": "GBP",
    "targetCurrency": "USD",
    "rate": 1.2500,
    "description": "British Pound to US Dollar exchange rate"
  }'

# Create USD to ZWG rate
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

## Testing the Migration

### 1. Test Exchange Rate Lookup
```bash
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

### 2. Test Exchange Rate Details
```bash
curl -X POST http://localhost:3000/api/send-money/exchange-rate-details \
  -H "Content-Type: application/json" \
  -d '{
    "sourceCurrency": "GBP",
    "targetCurrency": "USD"
  }'
```

### 3. Test Admin Exchange Rate Management
```bash
# List all exchange rates
curl -X POST http://localhost:3000/api/admin/exchange-rates/list \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "page": 1,
    "limit": 50,
    "includeHistory": true
  }'
```

## Rollback Plan

If you need to rollback to the old system:

### 1. Revert Code Changes
```bash
git revert <commit-hash>
```

### 2. Rollback Database Migrations
```bash
npx sequelize-cli db:migrate:undo --to 20250115000000-create-exchange-rates.js
```

### 3. Restore BusinessParameter Exchange Rates
The old exchange rate parameters in `business_parameters` table are preserved during migration, so they can be restored if needed.

## Performance Improvements

### Before:
- Single table scan on `business_parameters` with LIKE query
- No indexing on parameter names
- String-based parameter matching

### After:
- Dedicated table with proper indexes
- Direct currency pair lookup
- Optimized queries with proper foreign keys

## Monitoring and Maintenance

### Key Metrics to Monitor:
1. Exchange rate lookup performance
2. Number of active currency pairs
3. Rate change frequency
4. User attribution accuracy

### Regular Maintenance:
1. Review and clean up old inactive rates
2. Monitor rate change history
3. Ensure proper user attribution
4. Backup exchange rate data regularly

## Support

If you encounter any issues during migration:

1. Check the migration logs for errors
2. Verify that all required exchange rates are created
3. Test the send money functionality thoroughly
4. Contact the development team if issues persist

## Conclusion

The new ExchangeRate system provides:
- ✅ Better performance
- ✅ Full history tracking
- ✅ User attribution
- ✅ Rich metadata
- ✅ Backward compatibility
- ✅ Improved admin interface

The migration is designed to be seamless with no downtime and no frontend changes required.
