# Environment Variables Documentation

This document describes all environment variables used in the Senditto Frontend application and their purposes.

## Overview

Environment variables are configured in `.env.development` (for development) and should be configured in `.env.production` (for production). Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser/client-side code, while others are only available server-side.

---

## API Configuration Variables

### `NEXT_PUBLIC_API_URL`
- **Type**: String (URL)
- **Default**: `http://localhost:3002`
- **Purpose**: Base URL for the main API server used by client-side code
- **Usage**: 
  - Used in card management (`src/lib/api/card.ts`)
  - Used in airtime transactions (`src/lib/api/airtimeApi.ts`)
  - Used in electricity bill transactions (`src/lib/api/electricityApi.ts`)
  - Used in send money transactions (`src/app/(protected)/send-money/_section/ConfirmPayment.tsx`)
  - Used in partner API calls (`src/lib/api/admin/partner.ts`)
  - Used in refund operations (`src/lib/api/admin/refunded.ts`, `src/lib/api/admin/refundTopups.ts`)
  - Used in failed transaction APIs (`src/lib/api/admin/failedTopUps.ts`, `src/lib/api/admin/failedAirTime.ts`)
- **Note**: This is exposed to the browser, so ensure it's safe for client-side access

### `API_URL`
- **Type**: String (URL)
- **Default**: `http://localhost:3002`
- **Purpose**: Base URL for the main API server (server-side only)
- **Usage**: 
  - Referenced in `src/utils/config.tsx` but primarily used via `NEXT_PUBLIC_API_URL`
  - May be used for server-side API calls where client exposure is not needed
- **Note**: This variable is server-side only (no `NEXT_PUBLIC_` prefix)

### `ADMIN_API_URL`
- **Type**: String (URL)
- **Default**: `http://localhost:3002/api/`
- **Purpose**: Base URL for admin-specific API endpoints (server-side only)
- **Usage**: 
  - Used in NextAuth admin login (`src/lib/auth/auth-config.ts`)
  - Used in axios configuration (`src/utils/axios.ts`)
- **Note**: Server-side only, used for admin authentication endpoints

### `NEXT_PUBLIC_ADMIN_API_URL`
- **Type**: String (URL)
- **Default**: `http://localhost:3002/api/`
- **Purpose**: Base URL for admin API endpoints accessible from client-side code
- **Usage**: 
  - Used extensively in admin API calls:
    - User management (`src/lib/api/admin/users.ts`)
    - Transaction management (`src/lib/api/admin/transaction.ts`)
    - Card operations (`src/lib/api/card.ts`)
    - Dashboard APIs (`src/lib/api/admin/dashboad.ts`)
    - Transaction history (`src/app/(protected)/transaction-history/_section/UserTransaction.tsx`)
    - Replay functionality (`src/app/(admin)/admin/replay/_section/Replay.tsx`)
  - Exported in `src/utils/config.tsx`
- **Note**: This is exposed to the browser for admin panel functionality

---

## Authentication Variables

### `NEXTAUTH_URL`
- **Type**: String (URL)
- **Default**: `http://localhost:3000`
- **Purpose**: The canonical URL of your site, used by NextAuth.js for OAuth callbacks and email links
- **Usage**: 
  - Required by NextAuth.js for proper redirect handling
  - Used when generating callback URLs for OAuth providers
  - Used in email verification links
- **Note**: Should match your application's public URL (e.g., `https://yourdomain.com` in production)

### `NEXTAUTH_SECRET`
- **Type**: String (Secret Key)
- **Default**: `123456`
- **Purpose**: Secret key used to encrypt NextAuth.js JWT tokens and session cookies
- **Usage**: 
  - Used in NextAuth configuration (`src/lib/auth/auth-config.ts`)
  - Critical for session security
- **Security Note**: ⚠️ **IMPORTANT**: Change this to a strong, random secret in production. Use a tool like `openssl rand -base64 32` to generate a secure secret.

---

## Routing

### `ADMIN_ROUTES_ENABLED`
- **Type**: String (`"true"` | `"false"` | `"0"` | `"1"`)
- **Default**: Not set (admin routes are enabled)
- **Purpose**: When set to `"false"` or `"0"`, all `/admin` and `/admin/*` routes return 404 (admin section is disabled).
- **Usage**: 
  - Checked in `src/middleware.ts` for any request whose path starts with `/admin`.
- **Example**: Add `ADMIN_ROUTES_ENABLED=false` to `.env.development` or `.env.production` to turn off admin routes.

---

## Security & Encryption Variables

### `NEXT_PUBLIC_SECRET_API_KEY`
- **Type**: String
- **Default**: `123456`
- **Purpose**: API key used for client-side API authentication or validation
- **Usage**: 
  - May be used for API request signing or validation
  - Exposed to browser (due to `NEXT_PUBLIC_` prefix)
- **Security Note**: ⚠️ Since this is exposed to the browser, it should not be used for sensitive operations. Consider using it only for non-critical validations.

### `NEXT_PUBLIC_AES_KEY`
- **Type**: String
- **Default**: `Sendit@1234`
- **Purpose**: AES encryption key used for encrypting sensitive data before sending to the API
- **Usage**: 
  - Used in airtime transactions (`src/app/(protected)/send-airtime/_components/StepOneFrom.tsx`, `StepFromThree.tsx`)
  - Used in electricity bill transactions (`src/app/(protected)/electricity-bill/_components/StepFromOne.tsx`, `StepFromThree.tsx`)
  - Used in send money transactions (`src/app/(protected)/send-money/_section/ConfirmPayment.tsx`, `RecipientDetails.tsx`)
- **Security Note**: ⚠️ This key is exposed to the browser. Ensure the encryption is used appropriately and consider additional server-side validation.

---

## Environment File Structure

### Development (`.env.development`)
```env
NEXT_PUBLIC_API_URL=http://localhost:3002
API_URL=http://localhost:3002
NEXTAUTH_URL=http://localhost:3000
NEXT_PUBLIC_SECRET_API_KEY=123456
ADMIN_API_URL=http://localhost:3002/api/
NEXT_PUBLIC_ADMIN_API_URL=http://localhost:3002/api/
NEXT_PUBLIC_AES_KEY=Sendit@1234
NEXTAUTH_SECRET=123456
```

### Production (`.env.production`)
Create a `.env.production` file with production values:
- Use production API URLs
- Use strong, randomly generated secrets
- Ensure `NEXTAUTH_URL` matches your production domain

---

## Usage Guidelines

### Client-Side vs Server-Side
- **`NEXT_PUBLIC_*` variables**: Exposed to browser, accessible via `process.env.NEXT_PUBLIC_*`
- **Non-prefixed variables**: Server-side only, accessible via `process.env.*`

### Security Best Practices
1. **Never commit `.env.production`** to version control
2. **Use strong secrets** for production (especially `NEXTAUTH_SECRET`)
3. **Rotate keys regularly** in production environments
4. **Use different values** for development and production
5. **Limit `NEXT_PUBLIC_*` variables** to non-sensitive configuration

### Variable Access Pattern
```typescript
// Client-side (browser)
const apiUrl = process.env.NEXT_PUBLIC_API_URL;

// Server-side only
const secret = process.env.NEXTAUTH_SECRET;
```

---

## Related Files

- `src/utils/config.tsx` - Centralized configuration exports
- `src/utils/axios.ts` - Axios instance configuration using these variables
- `src/lib/auth/auth-config.ts` - NextAuth configuration using auth variables
- `src/lib/api/**` - Various API modules using API URL variables

---

## Troubleshooting

### Common Issues

1. **API calls failing**: Check that `NEXT_PUBLIC_API_URL` or `NEXT_PUBLIC_ADMIN_API_URL` is correctly set
2. **Authentication errors**: Verify `NEXTAUTH_SECRET` is set and matches between instances
3. **CORS issues**: Ensure `NEXTAUTH_URL` matches your application's actual URL
4. **Encryption errors**: Verify `NEXT_PUBLIC_AES_KEY` is set correctly

### Validation
After setting environment variables, restart your Next.js development server:
```bash
npm run dev
```

---

## Notes

- Some variables have trailing slashes in URLs (e.g., `ADMIN_API_URL`), while others don't. The code handles this with `.replace(/\/$/, "")` in some places.
- The `API_URL` variable appears to be less frequently used than `NEXT_PUBLIC_API_URL` in the current codebase.
- Consider consolidating API URL variables if possible to reduce confusion.
