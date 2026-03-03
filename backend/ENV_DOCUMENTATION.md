# Environment Variables Documentation

This document describes all environment variables used in the Senditoo Backend application (lines 11-48 of `.env` file), their purposes, and where they are used in the codebase.

---

## Table of Contents
1. [Application Configuration](#application-configuration)
2. [Database Configuration](#database-configuration)
3. [Email Configuration](#email-configuration)
4. [Authentication & Security](#authentication--security)
5. [Hot Recharge API Configuration](#hot-recharge-api-configuration)
6. [Indigo API Configuration](#indigo-api-configuration)
7. [Zeepay API Configuration](#zeepay-api-configuration)

---

## Application Configuration

### `BASE_URL`
- **Purpose**: Base URL for the application API endpoints
- **Default**: `http://localhost:3002`
- **Used In**: 
  - `Helpers/axios.ts` - Creates axios instance (`axiosBase1`) for internal API calls
- **Description**: Used as the base URL for HTTP requests within the application

### `PORT`
- **Purpose**: Port number on which the Express server listens
- **Default**: `3002`
- **Used In**: 
  - `App.ts` - Server initialization (`App.listen(process.env.PORT)`)
- **Description**: Defines the port where the backend server runs

### `NODE_ENV`
- **Purpose**: Environment mode (development/production)
- **Default**: `'development'`
- **Used In**: 
  - `Helpers/paymentGatewayHelper.ts` - Conditional logic for environment-specific behavior
- **Description**: Determines the application environment, affecting logging, error handling, and feature flags

---

## Database Configuration

### `DBNAME`
- **Purpose**: MySQL database name
- **Default**: `senditoo2`
- **Used In**: 
  - `config/DBConfig.ts` - Sequelize ORM initialization
- **Description**: Name of the MySQL database to connect to

### `DBUSER`
- **Purpose**: MySQL database username
- **Default**: `root`
- **Used In**: 
  - `config/DBConfig.ts` - Sequelize ORM initialization
- **Description**: Username for MySQL database authentication

### `DBPWD`
- **Purpose**: MySQL database password
- **Default**: `''` (empty string)
- **Used In**: 
  - `config/DBConfig.ts` - Sequelize ORM initialization
- **Description**: Password for MySQL database authentication

### `DBHOST`
- **Purpose**: MySQL database host address
- **Default**: `localhost`
- **Used In**: 
  - `config/DBConfig.ts` - Sequelize ORM initialization
- **Description**: Host address where the MySQL database server is running

### `DB_DIALECT`
- **Purpose**: Database dialect/type (currently MySQL)
- **Default**: `'mysql'`
- **Used In**: 
  - `config/DBConfig.ts` - Sequelize ORM configuration
- **Description**: Specifies the database type for Sequelize ORM (mysql, postgres, sqlite, etc.)

---

## Email Configuration

### `EMAIL_USERNAME`
- **Purpose**: Email address used for sending emails
- **Default**: 
- **Used In**: 
  - `Helpers/sendEmail.ts` - Nodemailer transporter configuration (auth.user and from field)
- **Description**: Gmail address used as the sender for all email communications (OTP emails, notifications, etc.)

### `EMAIL_PASSWORD`
- **Purpose**: Gmail app password or SMTP password
- **Default**: 
- **Used In**: 
  - `Helpers/sendEmail.ts` - Nodemailer transporter authentication (auth.pass)
- **Description**: Gmail app-specific password (not the regular Gmail password) used for SMTP authentication

### `EMAIL_HOST`
- **Purpose**: SMTP server hostname
- **Default**: `smtp.gmail.com`
- **Used In**: 
  - `Helpers/sendEmail.ts` - Nodemailer transporter configuration
- **Description**: SMTP server hostname for Gmail email service

### `EMAIL_PORT`
- **Purpose**: SMTP server port number
- **Default**: `587`
- **Used In**: 
  - `Helpers/sendEmail.ts` - Nodemailer transporter configuration (parsed as integer)
- **Description**: Port number for SMTP connection (587 for TLS, 465 for SSL)

### `EMAIL_SECURE`
- **Purpose**: Whether to use secure connection (SSL/TLS)
- **Default**: `false`
- **Used In**: 
  - `Helpers/sendEmail.ts` - Nodemailer transporter configuration (converted to boolean)
- **Description**: Set to `true` for SSL (port 465) or `false` for TLS (port 587)

---

## Authentication & Security

### `JWT_SECRET_KEY`
- **Purpose**: Secret key for signing and verifying JWT tokens
- **Default**: `Test@123`
- **Used In**: 
  - `Middleware/authenticateUser.ts` - JWT token verification
  - `Middleware/authenticateAdmin.ts` - Admin JWT token verification
  - `App/controller/LoginController.ts` - User login token generation
  - `App/controller/admin/loginController.ts` - Admin login token generation
- **Description**: Secret key used to sign JWT tokens for user and admin authentication. **Should be changed in production!**

### `JWT_EXPIRE`
- **Purpose**: JWT token expiration time
- **Default**: `30M` (30 minutes)
- **Used In**: 
  - `App/controller/LoginController.ts` - Token expiration configuration
  - `App/controller/admin/loginController.ts` - Admin token expiration configuration
- **Description**: Duration after which JWT tokens expire (format: number + unit, e.g., "30M", "1h", "7d")

### `AES_KEY`
- **Purpose**: AES encryption key for data encryption/decryption
- **Default**: `"test"` (line 25) or `Sendit@1234` (line 35 - takes precedence)
- **Used In**: 
  - `Middleware/authenticateUser.ts` - Data encryption/decryption
  - `Helpers/response.ts` - Response data encryption
  - `Utils/util.ts` - Utility encryption functions
- **Description**: Key used for AES encryption/decryption of sensitive data. **Note**: There are two `AES_KEY` entries in the .env file (lines 25 and 35). The second one (`Sendit@1234`) will override the first.

---

## Hot Recharge API Configuration

### `HOT_REACHERGE_ACCESS_CODE`
- **Purpose**: Access code/username for Hot Recharge API authentication
- **Default**: `'ben@senditoo.com'`
- **Used In**: 
  - `App/service/HotReachergeService.ts` - Hot Recharge login service
- **Description**: Username/access code for authenticating with Hot Recharge API (used for airtime and mobile recharge services)

### `HOT_REACHERGE_PASSWORD`
- **Purpose**: Password for Hot Recharge API authentication
- **Default**: `'qF2PpgQdv83hm@U'`
- **Used In**: 
  - `App/service/HotReachergeService.ts` - Hot Recharge login service (currently hardcoded, but env var exists)
- **Description**: Password for Hot Recharge API authentication. **Note**: Currently hardcoded in the service file but should use this env variable.

### `HOT_REACHERGE_API_URL`
- **Purpose**: Base URL for Hot Recharge API endpoints
- **Default**: `'https://ssl.hot.co.zw/api/v3/'`
- **Used In**: 
  - `Helpers/axios.ts` - Creates axios instance (`axiosBase2`) for Hot Recharge API calls
  - `App/service/HotReachergeService.ts` - API endpoint calls
- **Description**: Base URL for all Hot Recharge API requests (airtime recharge, customer queries, etc.)

---

## Indigo API Configuration

### `INDIGO_API_URL`
- **Purpose**: Base URL for Indigo/Veneka payment API
- **Default**: `'https://indsnb.veneka.africa:7001/api'`
- **Used In**: 
  - `Helpers/paymentGatewayHelper.ts` - Payment profile creation
  - `App/api/v1/users/initiatePayment.ts` - Payment initiation
  - `App/api/v1/users/staticCards.ts` - Payment method management
  - `App/service/CustomerPaymentMethodsAdd.ts` - Adding payment methods
  - `App/service/DeleteCardService.ts` - Deleting payment methods
- **Description**: Base URL for Indigo payment gateway API (used for payment processing, card management)

### `INDIGO_API_AUTH_TOKEN`
- **Purpose**: JWT authentication token for Indigo API
- **Default**: Long JWT token string
- **Used In**: 
  - `Helpers/paymentGatewayHelper.ts` - API authentication headers
  - `App/api/v1/users/initiatePayment.ts` - Payment request authentication
  - `App/api/v1/users/staticCards.ts` - API authentication
  - `App/service/CustomerPaymentMethodsAdd.ts` - Authentication headers
  - `App/service/DeleteCardService.ts` - Authentication headers
- **Description**: JWT token for authenticating requests to Indigo payment API. **Note**: This token has an expiration date (check token payload).

### `INDIGO_INSTITUTION_NUMBER`
- **Purpose**: Institution number identifier for Indigo API
- **Default**: `'54144'`
- **Used In**: 
  - `Helpers/paymentGatewayHelper.ts` - API request headers
  - `App/api/v1/users/initiatePayment.ts` - Payment request headers
  - `App/api/v1/users/staticCards.ts` - API request headers
  - `App/service/CustomerPaymentMethodsAdd.ts` - Request headers
  - `App/service/DeleteCardService.ts` - Request headers
- **Description**: Institution identifier required for Indigo API requests

### `INDIGO_API_APPLICATION_ID`
- **Purpose**: Application ID for Indigo API
- **Default**: `'550e8400-e29b-41d4-a716-446655440000'`
- **Used In**: 
  - `Helpers/paymentGatewayHelper.ts` - API request headers
  - `App/api/v1/users/initiatePayment.ts` - Payment request headers
  - `App/api/v1/users/staticCards.ts` - API request headers
  - `App/service/CustomerPaymentMethodsAdd.ts` - Request headers
  - `App/service/DeleteCardService.ts` - Request headers
- **Description**: Application identifier required for Indigo API requests

### `INDIGO_API_MERCHANT_ID`
- **Purpose**: Merchant ID for Indigo payment processing
- **Default**: `'118990'`
- **Used In**: 
  - `App/api/v1/users/initiatePayment.ts` - Payment request payload
  - `App/api/v1/users/staticCards.ts` - Merchant identification
  - `App/service/CustomerPaymentMethodsAdd.ts` - Payment method requests
- **Description**: Merchant identifier used in payment transactions

### `INDIGO_API_MERCHANT_NAME`
- **Purpose**: Merchant name displayed in payment transactions
- **Default**: `'Senditto'`
- **Used In**: 
  - `App/api/v1/users/initiatePayment.ts` - Payment request payload
- **Description**: Business name shown to customers during payment processing

### `INDIGO_API_PAYMENT_CHANNEL_CODE`
- **Purpose**: Payment channel code for Indigo API
- **Default**: `'SND_MAPP_001'`
- **Used In**: 
  - `App/api/v1/users/initiatePayment.ts` - Payment request payload
- **Description**: Channel identifier for payment processing route

---

## Zeepay API Configuration

### `ZEEPAY_API_URL`
- **Purpose**: Base URL for Zeepay API endpoints
- **Default**: `'https://test.digitaltermination.com/'`
- **Used In**: 
  - `Helpers/axios.ts` - Creates axios instance (`axiosBase3`) for Zeepay API calls
  - `Helpers/zeepay.ts` - Zeepay authentication and cash pickup services
  - `App/service/ZeepayService.ts` - Zeepay login service
- **Description**: Base URL for Zeepay payment gateway API (used for cash pickup and money transfer services)

### `ZEEPAY_GRANT_TYPE`
- **Purpose**: OAuth grant type for Zeepay authentication
- **Default**: `'password'`
- **Used In**: 
  - `App/service/ZeepayService.ts` - OAuth token request payload
  - `Helpers/zeepay.ts` - Authentication payload
- **Description**: OAuth 2.0 grant type used for Zeepay API authentication

### `ZEEPAY_CLIENT_SECRET`
- **Purpose**: OAuth client secret for Zeepay API
- **Default**: `'HJCbGJPfPpXM1aBQ4p4QuDGqiLzVcUQZOzIG6Fgr'`
- **Used In**: 
  - `App/service/ZeepayService.ts` - OAuth token request payload
  - `Helpers/zeepay.ts` - Authentication payload
- **Description**: Client secret for OAuth authentication with Zeepay API

### `ZEEPAY_CLIENT_ID`
- **Purpose**: OAuth client ID for Zeepay API
- **Default**: `'320'`
- **Used In**: 
  - `App/service/ZeepayService.ts` - OAuth token request payload
  - `Helpers/zeepay.ts` - Authentication payload
- **Description**: Client ID for OAuth authentication with Zeepay API

### `ZEEPAY_USERNAME`
- **Purpose**: Username for Zeepay API authentication
- **Default**: `'admin@senditoo.com'`
- **Used In**: 
  - `App/service/ZeepayService.ts` - OAuth token request payload
  - `Helpers/zeepay.ts` - Authentication payload
- **Description**: Username used for Zeepay API OAuth password grant authentication

### `ZEEPAY_PASSWORD`
- **Purpose**: Password for Zeepay API authentication
- **Default**: `'Admin@123'`
- **Used In**: 
  - `App/service/ZeepayService.ts` - OAuth token request payload
  - `Helpers/zeepay.ts` - Authentication payload
- **Description**: Password used for Zeepay API OAuth password grant authentication

---

## Important Notes

1. **Security**: 
   - `JWT_SECRET_KEY` and `AES_KEY` should be strong, random values in production
   - Never commit actual production credentials to version control
   - Use different values for development and production environments

2. **Duplicate Variables**: 
   - `AES_KEY` appears twice in the .env file (lines 25 and 35). The second value (`Sendit@1234`) will override the first.

3. **Token Expiration**: 
   - `INDIGO_API_AUTH_TOKEN` is a JWT token with an expiration date. Monitor and refresh before expiration.

4. **Hardcoded Values**: 
   - `HOT_REACHERGE_PASSWORD` is currently hardcoded in `HotReachergeService.ts` but should use the environment variable.

5. **Environment-Specific Values**: 
   - Some variables have different values for development vs production (see commented lines 1-10 in .env)

---

## Usage Summary by File

| File | Environment Variables Used |
|------|---------------------------|
| `App.ts` | `PORT` |
| `config/DBConfig.ts` | `DBNAME`, `DBUSER`, `DBPWD`, `DBHOST` |
| `Helpers/sendEmail.ts` | `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_SECURE`, `EMAIL_USERNAME`, `EMAIL_PASSWORD` |
| `Helpers/axios.ts` | `BASE_URL`, `HOT_REACHERGE_API_URL`, `ZEEPAY_API_URL` |
| `Middleware/authenticateUser.ts` | `JWT_SECRET_KEY`, `AES_KEY` |
| `Middleware/authenticateAdmin.ts` | `JWT_SECRET_KEY` |
| `App/controller/LoginController.ts` | `JWT_SECRET_KEY`, `JWT_EXPIRE` |
| `App/controller/admin/loginController.ts` | `JWT_SECRET_KEY` |
| `Helpers/paymentGatewayHelper.ts` | `INDIGO_API_URL`, `INDIGO_INSTITUTION_NUMBER`, `INDIGO_API_AUTH_TOKEN`, `INDIGO_API_APPLICATION_ID`, `NODE_ENV` |
| `App/api/v1/users/initiatePayment.ts` | `INDIGO_API_URL`, `INDIGO_INSTITUTION_NUMBER`, `INDIGO_API_AUTH_TOKEN`, `INDIGO_API_APPLICATION_ID`, `INDIGO_API_MERCHANT_ID`, `INDIGO_API_MERCHANT_NAME`, `INDIGO_API_PAYMENT_CHANNEL_CODE` |
| `App/api/v1/users/staticCards.ts` | `INDIGO_API_URL`, `INDIGO_INSTITUTION_NUMBER`, `INDIGO_API_AUTH_TOKEN`, `INDIGO_API_APPLICATION_ID`, `INDIGO_API_MERCHANT_ID` |
| `App/service/CustomerPaymentMethodsAdd.ts` | `INDIGO_API_URL`, `INDIGO_INSTITUTION_NUMBER`, `INDIGO_API_AUTH_TOKEN`, `INDIGO_API_APPLICATION_ID`, `INDIGO_API_MERCHANT_ID` |
| `App/service/DeleteCardService.ts` | `INDIGO_API_URL`, `INDIGO_INSTITUTION_NUMBER`, `INDIGO_API_AUTH_TOKEN`, `INDIGO_API_APPLICATION_ID` |
| `App/service/HotReachergeService.ts` | `HOT_REACHERGE_ACCESS_CODE`, `HOT_REACHERGE_PASSWORD` |
| `App/service/ZeepayService.ts` | `ZEEPAY_GRANT_TYPE`, `ZEEPAY_CLIENT_SECRET`, `ZEEPAY_CLIENT_ID`, `ZEEPAY_PASSWORD`, `ZEEPAY_USERNAME` |
| `Helpers/zeepay.ts` | `ZEEPAY_CLIENT_SECRET`, `ZEEPAY_CLIENT_ID`, `ZEEPAY_PASSWORD`, `ZEEPAY_USERNAME` |
| `Helpers/response.ts` | `AES_KEY` |
| `Utils/util.ts` | `AES_KEY` |

---

**Last Updated**: February 17, 2026  
**Documentation Version**: 1.0
