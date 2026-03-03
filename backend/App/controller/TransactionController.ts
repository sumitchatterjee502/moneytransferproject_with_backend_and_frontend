import { response } from "../../Helpers/response"
import { AirtimeProductReacherge, HotReachergeCheckCustomerActive } from "../service/HotReachergeService"
import ProductMapping from '../model/ProductMapping'
import UserLoginModel from '../model/UserLoginModel';
import UserRegistration from '../model/UserRegistration';
import TransactionHistoryModel from '../model/TransactionHistoryModel'
import { Op, Sequelize } from 'sequelize';
import Transaction from '../model/Transaction';
import Recipient from '../model/Recipient';
import { AesDecryption } from "../../Utils/util";
import { ZeepayLoginService } from "../service/ZeepayService";
import { ExchangeRateService } from "../service/ExchangeRateService";
import { TransactionFeeService } from "../service/TransactionFeeService";
import { TransactionIdService } from "../service/TransactionIdService";
import { sendOTPEmail } from "../../Helpers/sendEmail";
import axios from 'axios';
import FirstCardPayment from "../model/FirstCardPayment";
import { DeleteCardService } from "../service/DeleteCardService";
import { countryCodeToDetails, countryCodeToCountry, countryCodeToNationality } from "../../Helpers/countryCodeToNationality";
import { CustomerPaymentMethodsAdd } from "../service/CustomerPaymentMethodsAdd";
import RecipientModel from "../model/Recipient";

const CheckMeterValidateController = async (req: any, res: any) => {
    try {
        const { userId, meterNumber } = req.body
        //console.log("met", meterNumber);

        const user = await UserLoginModel.findOne({
            include: [{
                model: UserRegistration,
                as: 'user',
                where: {
                    userId: userId,
                    isemailverified: 1,
                    isuseractive: 1
                },
                attributes: ['id', 'username']
            }],
            where: { isloginactive: 1 },
            attributes: ['userId']
        });

        if (!user) {
            return response(req, res, [], 'User not active or blocked', 404)
        }

        const checkProductIsActivated = await ProductMapping.findOne({
            where: { productName: 'ZETDC', currency: 'USD', isActive: 1 },
            attributes: ['id', 'productId']
        })

        if (!checkProductIsActivated || checkProductIsActivated == null) {
            return response(req, res, [], 'Mno is not active || not registered', 404)
        }
        const productMnoId = checkProductIsActivated ? checkProductIsActivated?.get('productId') as number : 0
        const checkCustomerActive = await HotReachergeCheckCustomerActive(productMnoId, meterNumber);
        console.log("checkCustomerActive", meterNumber);

        if (checkCustomerActive?.error) {
            console.log('checkCustomerActive error: ', checkCustomerActive?.responseData?.errors[0]?.message);
            return response(req, res, [checkCustomerActive?.responseData], checkCustomerActive?.responseData?.errors[0]?.message, 400)
        }

        let checkActiveStatus: string | null = null;
        let checkActiveCustomer: string | null = null;
        let checkActiveCustomerData: [] = [];
        if (
            checkCustomerActive &&
            checkCustomerActive.responseData &&
            checkCustomerActive.responseData.details &&
            typeof checkCustomerActive.responseData.details.Status !== 'undefined'
        ) {
            checkActiveStatus = checkCustomerActive.responseData.details.Status;
            checkActiveCustomer = checkCustomerActive.responseData.details.AccountName;
        }

        if (
            typeof checkActiveStatus === 'string' &&
            checkActiveStatus.trim().toLowerCase() === 'active' &&
            typeof checkActiveCustomer === 'string' &&
            checkActiveCustomer.trim() !== ''
        ) {
            //if (typeof checkActiveCustomer === 'string' && checkActiveCustomer.includes('\n')) {
            // Use 'any[]' to avoid type error, or just use a local variable
            const checkActiveCustomerData: string[] = checkActiveCustomer
                .split('\n')
                .map(s => s.trim())
                .filter(s => s !== '');
            console.log(checkActiveCustomerData);

            //}
            return response(req, res,
                [
                    {
                        AccountName: checkActiveCustomerData[0],
                        Address: checkActiveCustomerData[1],

                    }
                ],
                'Account fetched successfully',
                200
            )
        } else {
            return response(req, res, [], 'Invalid meter number', 404)
        }

    } catch (error) {
        return response(req, res, [error], 'Internal server error', 500)
    }
}

const TransactionController = async (req: any, res: any) => {
    try {
        const { userId, mno, currency, mobile, countryCode, amount, meterNumber } = req.body;

        // Validate User
        const user = await UserLoginModel.findOne({
            include: [{
                model: UserRegistration,
                as: 'user',
                where: {
                    userId: userId,
                    isemailverified: 1,
                    isuseractive: 1
                },
                attributes: ['id', 'username']
            }],
            where: { isloginactive: 1 },
            attributes: ['userId']
        });

        if (!user) {
            return response(req, res, [], 'User not active or blocked', 401);
        }

        // Check if MNO is registered and active
        const checkProductIsActivated = await ProductMapping.findOne({
            where: { productName: mno, currency: currency, isActive: 1 },
            attributes: ['id', 'productId', 'networkPrefix', 'productName']
        });

        if (!checkProductIsActivated || checkProductIsActivated == null) {
            return response(req, res, [], 'MNO is not active || not registered', 404);
        }

        const productMnoId = checkProductIsActivated ? checkProductIsActivated?.get('productId') as number : 0;
        const productName = checkProductIsActivated?.get('productName') as string | null;

        // Validate mobile number (not applicable for Electricity products)
        if (productName !== "ZETDC") {
            const networkPrefixRaw = checkProductIsActivated?.get('networkPrefix') as string | null;
            let networkPrefixes: string[] = [];

            if (networkPrefixRaw && networkPrefixRaw.trim() !== '') {
                networkPrefixes = networkPrefixRaw.replace(/[\[\]\s]/g, '').split(',').filter(Boolean);
            }

            let mobilePrefix = '';
            if (typeof mobile === 'string' && mobile.length >= 3 && mobile.startsWith('0')) {
                mobilePrefix = mobile.substring(1, 3); // Extract first 2 digits after '0'
            }

            if (networkPrefixes.length > 0 && !networkPrefixes.includes(mobilePrefix)) {
                return response(req, res, [], `Mobile prefix (${mobilePrefix}) does not match allowed network prefixes (${networkPrefixes.join(', ')})`, 400);
            }
        }

        // Fetch exchange rate for USD to GBP using the new ExchangeRateService
        const sourceCurrency = String(currency).toUpperCase(); // USD is the currency for purchase value
        const targetCurrency = 'GBP'; // GBP is the target currency after conversion

        // Get exchange rate using the new ExchangeRateService
        let exchangeRate = await ExchangeRateService.getCurrentRate(sourceCurrency, targetCurrency);

        // If USD -> GBP exchange rate is not found, try to get GBP -> USD and reverse it
        if (exchangeRate === null) {
            const reverseRate = await ExchangeRateService.getCurrentRate(targetCurrency, sourceCurrency);
            if (reverseRate !== null) {
                exchangeRate = 1 / reverseRate; // Reverse the GBP -> USD rate to get USD -> GBP
            }
        }

        // Handle case if exchange rate is still not found
        if (exchangeRate === null) {
            return res.status(400).json({ 
                error: true, 
                message: `Exchange rate not configured for ${sourceCurrency}->${targetCurrency}. Please set up this currency pair in admin exchange rate management.` 
            });
        }

        // Calculate the total value in GBP
        const amountInUSD = amount;
        const totalValueInGBP = amountInUSD * exchangeRate;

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
            } else {
                return res.status(400).json({
                    error: true,
                    message: `Transaction fee not configured for airtime transactions. Please set up airtime fees in admin transaction fee management.`
                });
            }
        } else if (transactionType === 2) {
            // Electricity transaction - use electricity fee calculation
            const feeCalculation = await TransactionFeeService.calculateElectricityFee(totalValueInGBP, targetCurrency);
            if (feeCalculation) {
                fee = feeCalculation.fee;
                feeDetails = feeCalculation.feeDetails;
            } else {
                return res.status(400).json({
                    error: true,
                    message: `Transaction fee not configured for electricity transactions. Please set up electricity fees in admin transaction fee management.`
                });
            }
        }

        const totalPayableGBP = totalValueInGBP + fee;

        // Generate sequential transaction reference ID with prefix from config
        const transactionTypeString = TransactionIdService.mapNumericTransactionType(transactionType);
        const shortId = await TransactionIdService.generateTransactionId(transactionTypeString, currency);

        // Insert transaction into DB via TransactionHistoryModel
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

        // Return the response with USD, GBP values, and fee information
        return response(req, res, [{ 
            transactionRef: shortId, 
            purchaseValueInUSD: amountInUSD, 
            totalValueInGBP: totalValueInGBP,
            exchangeRate: exchangeRate,
            fee: fee,
            feeDetails: feeDetails,
            totalPayableGBP: totalPayableGBP
        }], 'Transaction initiated', 200);

    } catch (error) {
        console.log(error);
        return response(req, res, [error], 'Internal server error', 500);
    }
};


const FetchTransactionHistory = async (req: any, res: any) => {
    try {
        const { transactionRef } = req.body

        const findTransactionData = await TransactionHistoryModel.findOne({ where: { transactionRef: transactionRef } })
        let transactionType: any = null;
        let findTransactionDataTransaction : any = null;
        console.log("findTransactionData", findTransactionData);
        if (!findTransactionData || findTransactionData == null) { 
            findTransactionDataTransaction = await Transaction.findOne({ 
                where: { txnId: transactionRef },
                include: [
                    {
                        model: Recipient,
                        as: 'recipient'
                    }
                ]
            });
                        
            if (!findTransactionDataTransaction || findTransactionDataTransaction == null) {
                return response(req, res, [], 'No transaction found', 400)
            }
            transactionType = 3;

            const recipient = findTransactionDataTransaction.get('recipient') as any;
            console.log("receip", recipient);
            
            if (!recipient) {
                return response(req, res, [], 'Recipient not found for this transaction', 400);
            }
        }

        let mobile: any = null;
        
        if(transactionType == 3) {
            console.log("heelo");
            
            const recipient = findTransactionDataTransaction.get('recipient') as any;
            mobile = recipient.get('mobile');
            let processedMobile = mobile;

            // Remove the first digit '0' from the mobile number, if it starts with '0'
            if (processedMobile && processedMobile.startsWith('0')) {
                processedMobile = processedMobile.substring(1);
            }

            // Build a plain JSON object that includes existing DB fields
            // plus the derived/mobile & transaction metadata
            const txJson = (findTransactionDataTransaction as any).toJSON
                ? (findTransactionDataTransaction as any).toJSON()
                : { ...(findTransactionDataTransaction as any) };

            txJson.mobile = processedMobile;
            txJson.countryCode = recipient.get('countryCode');
            txJson.transactionType = transactionType;
            txJson.transactionRef = findTransactionDataTransaction.get('txnId');
            txJson.currency = findTransactionDataTransaction.get('sendAmountCurrency')
            txJson.ReceivedCurrency = findTransactionDataTransaction.get('receivedAmountCurrency')
            txJson.amount = findTransactionDataTransaction.get('receivedAmount');

            return response(req, res, [txJson], 'Transaction fetch succussfully', 200)
        }else{
            const countryCode = findTransactionData ? String(findTransactionData.get('countryCode')) : '';
            const finalCountryCode = countryCodeToCountry[countryCode];
            if (!finalCountryCode) {
                return response(req, res, [], 'Country code not found', 400)
            }
            mobile = findTransactionData ? String(findTransactionData.get('mobile')) : '';
            let processedMobile = mobile;

            // Remove the first digit '0' from the mobile number, if it starts with '0'
            if (processedMobile && processedMobile.startsWith('0')) {
                processedMobile = processedMobile.substring(1);
            }
        
            (findTransactionData as any).mobile = processedMobile;
            (findTransactionData as any).countryCode = finalCountryCode as string;
            (findTransactionData as any).mobile = processedMobile;
            return response(req, res, [findTransactionData as any], 'Transaction fetch succussfully', 200)
        }
    } catch (error) {
        return response(req, res, [error], 'Internal server error', 500)
    }
}

// Add this interface at the top of your TransactionController.ts file (after imports)
// Add this interface at the top of your TransactionController.ts file (after imports)
interface UserRegistrationInstance {
  firstname: string;
  lastname: string;
  email: string;
  mobile: string;
  userId: string;
}

const AirtimeProductReachergeController = async (req: any, res: any) => {
    try {
        const { transactionRef } = req.body

        const findTransactionData = await TransactionHistoryModel.findOne({ 
            where: { transactionRef: transactionRef } 
        })

        if (!findTransactionData || findTransactionData == null) {
            return response(req, res, [], 'No transaction found', 400)
        }

        const productIdData = findTransactionData ? Number(findTransactionData.get('productId')) : 0;
        let requestPayload: object = {};
        
        if (productIdData === 41 || productIdData == 24) {
            const meterNumber = findTransactionData ? Number(findTransactionData.get('meterNumber')) : 0;
            requestPayload = {
                agentReference: findTransactionData ? String(findTransactionData.get('transactionRef')) : '',
                productId: findTransactionData ? Number(findTransactionData.get('productId')) : 0,
                target: String(meterNumber),
                amount: findTransactionData ? Number(findTransactionData.get('amount')) : 0,
                //amount: 5,
                RechargeOptions: [
                    {
                        Name: "NotifyNumber",
                        ParameterType: "string",
                        Value: findTransactionData ? String(findTransactionData.get('mobile')) : ''
                    }
                ]
            }
        } else {
            requestPayload = {
                agentReference: findTransactionData ? String(findTransactionData.get('transactionRef')) : '',
                productId: findTransactionData ? Number(findTransactionData.get('productId')) : 0,
                target: findTransactionData ? String(findTransactionData.get('mobile')) : '',
                amount: findTransactionData ? Number(findTransactionData.get('amount')) : 0,
                //amount: 5,
            }
        }
        
        req.body.userId = findTransactionData ? String(findTransactionData.get('userId')) : ''
        const transactionUserId = findTransactionData ? String(findTransactionData.get('userId')) : ''
        const transactionType = findTransactionData ? Number(findTransactionData.get('transactionType')) : 0;
        req.body.payload = requestPayload

        const airtimeProductReachergeRespone = await AirtimeProductReacherge(requestPayload, transactionUserId,transactionType);
        console.log("findTransactionData", airtimeProductReachergeRespone);
        
        if (airtimeProductReachergeRespone?.error) {
            await TransactionHistoryModel.update({
                    transactionStatus: 2, 
                    transactionDescription: 'Transaction Failed', 
                    payment_fullfillment_status: 2, 
                    payment_gateway_status: 4 
                },
                { where: { transactionRef: transactionRef } }
            );
            return response(req, res, [airtimeProductReachergeRespone?.responseData], airtimeProductReachergeRespone?.message, 400)
        } else {
            const responseData = airtimeProductReachergeRespone?.responseData
            const rechargeId = responseData?.rechargeId
            const message = responseData?.message
            let rechargeData = responseData?.rechargeData
            let isSuccess = responseData?.successful === true || false;
            if (isSuccess) {
                await TransactionHistoryModel.update({
                        transactionStatus: 3,
                        transactionDescription: 'Transaction Success',
                        payment_fullfillment_status: 1,
                        payment_gateway_status: 1
                    },
                    { where: { transactionRef: transactionRef } }
                );
            } else {
                await TransactionHistoryModel.update({
                        transactionStatus: 2,
                        transactionDescription: 'Transaction Failed',
                        payment_fullfillment_status: 4,
                        payment_gateway_status: 3
                    },
                    { where: { transactionRef: transactionRef } }
                );
            }
            // Ensure rechargeData is a string, not an array or object
            if (typeof rechargeData === 'object') {
                rechargeData = JSON.stringify(rechargeData);
            }

            // ✅ NEW: Fetch updated transaction data and send confirmation email
            const updatedTransaction = await TransactionHistoryModel.findOne({ 
                where: { transactionRef: transactionRef } 
            });

            if (updatedTransaction) {
                const userId = updatedTransaction.get('userId') as string;
                const senderRecord = await UserRegistration.findOne({ 
                    where: { userId: userId } 
                }) as unknown as UserRegistrationInstance | null;

                if (senderRecord) {
                    const toEmail = senderRecord.email || process.env.TEST_FALLBACK_EMAIL || "";
                    if (toEmail) {
                        // Determine transaction type
                        const transactionType = updatedTransaction.get('transactionType') === 1 ? 'Airtime' : 'Electricity';
                        const mno = updatedTransaction.get('mno') as string;
                        const currency = updatedTransaction.get('currency') as string;
                        const mobile = updatedTransaction.get('mobile') as string;
                        const countryCode = updatedTransaction.get('countryCode') as string;
                        const amount = parseFloat(updatedTransaction.get('amount') as string) || 0;
                        const fee = parseFloat(updatedTransaction.get('fee') as string) || 0;
                        const totalPayable = parseFloat(updatedTransaction.get('totalPayable') as string) || 0;
                        const exchangeRate = parseFloat(updatedTransaction.get('exchangeRate') as string) || 0;
                        const meterNumber = updatedTransaction.get('meterNumber') as string;
                        const createdAt = updatedTransaction.get('createdAt') as Date;

                        // Parse feeDetails if available
                        let feeDetailsText = '';
                        const feeDetailsRaw = updatedTransaction.get('feeDetails') as string;
                        if (feeDetailsRaw) {
                            try {
                                const feeDetailsObj = JSON.parse(feeDetailsRaw);
                                feeDetailsText = `
                                    <p><strong>Fee Type:</strong> ${feeDetailsObj.feeType || 'Standard Fee'}</p>
                                    <p><strong>Fee Rate:</strong> ${feeDetailsObj.feeRate || 'N/A'}</p>
                                    ${feeDetailsObj.minFee ? `<p><strong>Minimum Fee:</strong> ${feeDetailsObj.minFee} GBP</p>` : ''}
                                    ${feeDetailsObj.maxFee ? `<p><strong>Maximum Fee:</strong> ${feeDetailsObj.maxFee} GBP</p>` : ''}
                                `;
                            } catch (e) {
                                feeDetailsText = '';
                            }
                        }

                        // Calculate value in GBP (excluding fee)
                        const valueInGBP = totalPayable - fee;

                        // Get product ID for the email
                        const productId = updatedTransaction.get('productId') as number;
                        
                        // Status badge - always success for airtime
                        const statusBadge = '<span style="background-color: #28a745; color: white; padding: 5px 15px; border-radius: 20px; font-weight: bold;">Paid</span>';
                        
                        // Prepare comprehensive email body following send money pattern
                        const emailBody = `
                          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
                            <div style="background-color: white; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                              
                              <!-- Header with Amount -->
                              <div style="text-align: center; margin-bottom: 30px;">
                                <div style="font-size: 48px; font-weight: bold; margin-bottom: 10px;">
                                  Amount Paid<br>
                                  ${currency} ${amount.toFixed(2)}
                                </div>
                                <div style="font-size: 18px; color: #666; margin-top: 10px;">
                                  ${statusBadge}
                                </div>
                              </div>

                              <!-- Transaction Details -->
                              <div style="border-top: 2px solid #f0f0f0; padding-top: 20px;">
                                <table style="width: 100%; border-collapse: collapse;">
                                  <tr style="border-bottom: 1px solid #f0f0f0;">
                                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Transaction Ref</td>
                                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${transactionRef}</td>
                                  </tr>
                                  <tr style="border-bottom: 1px solid #f0f0f0;">
                                    <td style="padding: 12px 0; color: #666; font-weight: 500;">User ID</td>
                                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${userId}</td>
                                  </tr>
                                  <tr style="border-bottom: 1px solid #f0f0f0;">
                                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Mobile Number</td>
                                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${countryCode}${mobile}</td>
                                  </tr>
                                  <tr style="border-bottom: 1px solid #f0f0f0;">
                                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Network Provider</td>
                                    <td style="padding: 12px 0; text-align: right;"><span style="background-color: #667eea; color: white; padding: 5px 15px; border-radius: 20px; font-weight: bold;">${mno}</span></td>
                                  </tr>
                                  <tr style="border-bottom: 1px solid #f0f0f0;">
                                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Product ID</td>
                                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${productId}</td>
                                  </tr>
                                  <tr style="border-bottom: 1px solid #f0f0f0;">
                                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Transaction Status</td>
                                    <td style="padding: 12px 0; text-align: right;">${statusBadge}</td>
                                  </tr>
                                  <tr style="border-bottom: 1px solid #f0f0f0;">
                                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Fee</td>
                                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">GBP ${fee.toFixed(2)}</td>
                                  </tr>
                                  <tr style="border-bottom: 1px solid #f0f0f0;">
                                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Purchase</td>
                                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${currency} ${amount.toFixed(2)}</td>
                                  </tr>
                                  <tr style="border-bottom: 2px solid #f0f0f0;">
                                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Total</td>
                                    <td style="padding: 12px 0; text-align: right; font-weight: bold; font-size: 18px;">GBP ${totalPayable.toFixed(2)}</td>
                                  </tr>
                                </table>
                              </div>

                              <!-- Footer -->
                              <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #f0f0f0;">
                                <p style="color: #666; font-size: 14px; margin: 5px 0;">Created At: ${new Date(createdAt).toLocaleString()}</p>
                                <p style="color: #333; font-weight: bold; margin: 20px 0 0 0;">Thank you for using Sendittoo</p>
                              </div>

                            </div>
                          </div>
                        `;

                        // Send confirmation email asynchronously (non-blocking)
                        // Don't await - let it run in background to avoid timeout
                        sendOTPEmail(toEmail, {
                            mailSubject: `Payment confirmed - ${transactionRef}`,
                            mailBody: emailBody,
                        }).catch((emailError) => {
                            console.error('Error sending confirmation email:', emailError);
                            // Email failure won't affect the transaction response
                        });
                    }
                }
            }

            return response(req, res, [airtimeProductReachergeRespone], 'Product recharge successful', 200)
        }

    } catch (error) {
        console.error('AirtimeProductReachergeController error:', error);
        return response(req, res, [error], 'Internal server error', 500)
    }
}
// Anupam code (merged transaction history - airtime/electricity + send money)

const FetchAllTransactionController = async (req: any, res: any) => {
    try {
        const { userId, page = 1, pageSize = 10 } = req.body;
        const limit = parseInt(pageSize as string, 10) || 10;
        const offset = ((parseInt(page as string, 10) || 1) - 1) * limit;

        // Decrypt userId if needed
        let decryptedUserId: string;
        try {
            decryptedUserId = AesDecryption(userId) as string;
        } catch (e) {
            decryptedUserId = userId; // Fallback if already decrypted
        }

        // Fetch airtime/electricity transactions from TransactionHistoryModel
        const airtimeElectricityPromise = TransactionHistoryModel.findAll({
            where: { userId: decryptedUserId },
            order: [['createdAt', 'DESC']],
            raw: true
        });

        // Fetch send money transactions with recipients
        const sendMoneyPromise = Transaction.findAll({
            where: { senderId: decryptedUserId },
            include: [
                {
                    model: Recipient,
                    as: 'recipient',
                    attributes: ['id', 'firstName', 'lastName', 'mobile', 'city', 'purposeOfTransfer']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        // Wait for both queries to complete
        const [airtimeElectricityTxns, sendMoneyTxns] = await Promise.all([
            airtimeElectricityPromise,
            sendMoneyPromise
        ]);

        // Format airtime/electricity transactions
        const formattedAirtimeTxns = airtimeElectricityTxns.map((txn: any) => ({
            ...txn,
            transactionCategory: txn.transactionType === 1 ? 'AIRTIME' : 'ELECTRICITY',
            type: 'AIRTIME_ELECTRICITY',
            recipientInfo: null, // No recipient for airtime/electricity
            // Standardize field names for consistency
            txnId: txn.transactionRef,
            amount: txn.amount,
            currency: txn.currency,
            status: txn.transactionStatus === 0 ? 'PENDING' : 
                    txn.transactionStatus === 3 ? 'SUCCESS' : 'FAILED',
            statusCode: txn.transactionStatus, // Keep original numeric status
            createdAt: txn.createdAt,
            updatedAt: txn.updatedAt
        }));

        // Helper function to map send money status to numeric code
        const mapStatusToCode = (status: string): number => {
            const statusUpper = String(status).toUpperCase();
            switch (statusUpper) {
                case 'PENDING_PAYMENT':
                    return 0;
                case 'PAYMENT_CONFIRMED':
                    return 3;
                case 'FAILED_PAYMENT':
                    return 2;
                default:
                    return 0; // Default to pending if unknown
            }
        };

        // Helper function to format mobile with country code
        const formatMobileWithCountryCode = (mobile: string, city?: string): { mobile: string, countryCode: string } => {
            // If mobile already has country code, extract it
            if (mobile.startsWith('+')) {
                const parts = mobile.match(/^\+(\d{1,3})/);
                return {
                    mobile: mobile,
                    countryCode: parts ? `+${parts[1]}` : '+233' // Default to Ghana
                };
            }
            
            // Based on city or default to Ghana (+233)
            // You can expand this logic based on your City model or add a countryCode field
            const countryCode = '+233'; // Default Ghana country code
            
            // Remove leading zero if present
            const cleanMobile = mobile.startsWith('0') ? mobile.substring(1) : mobile;
            
            return {
                mobile: `${countryCode}${cleanMobile}`,
                countryCode: countryCode
            };
        };

        // Format send money transactions
        const formattedSendMoneyTxns = sendMoneyTxns.map((txn: any) => {
            const txnData = txn.toJSON ? txn.toJSON() : txn;
            const recipient = txnData.recipient;
            const transactionType = 3;
            
            // Format recipient mobile with country code
            let recipientInfo = null;
            if (recipient) {
                const { mobile, countryCode } = formatMobileWithCountryCode(
                    recipient.mobile, 
                    recipient.city
                );
                
                recipientInfo = {
                    id: recipient.id,
                    firstName: recipient.firstName,
                    lastName: recipient.lastName,
                    fullName: `${recipient.firstName} ${recipient.lastName}`,
                    mobile: mobile,
                    countryCode: countryCode,
                    city: recipient.city,
                    purposeOfTransfer: recipient.purposeOfTransfer
                };
            }
            
            // Map status to numeric code
            const statusCode = mapStatusToCode(txnData.status);
            const statusText = statusCode === 0 ? 'PENDING' : 
                              statusCode === 3 ? 'SUCCESS' : 'FAILED';
            
            return {
                ...txnData,
                transactionCategory: 'SEND_MONEY',
                type: 'SEND_MONEY',
                recipientInfo: recipientInfo,
                // Standardize field names
                txnId: txnData.txnId,
                amount: txnData.sendAmount,
                currency: txnData.sendAmountCurrency,
                status: statusText,
                statusCode: statusCode, // Numeric status code (0, 2, 3)
                originalStatus: txnData.status, // Keep original status string
                createdAt: txnData.createdAt,
                updatedAt: txnData.updatedAt,
                // Additional send money specific fields
                receivedAmount: txnData.receivedAmount,
                receivedAmountCurrency: txnData.receivedAmountCurrency,
                fee: txnData.fee,
                exchangeRate: txnData.exchangeRate,
                totalPayable: txnData.totalPayable,
                transactionType: transactionType,
                transactionRef:txnData.txnId
            };
        });

        // Merge both transaction arrays
        const allTransactions = [...formattedAirtimeTxns, ...formattedSendMoneyTxns];

        // Sort by createdAt descending
        allTransactions.sort((a, b) => {
            const dateA = new Date(a.createdAt).getTime();
            const dateB = new Date(b.createdAt).getTime();
            return dateB - dateA; // Descending order
        });

        // Get total count
        const totalCount = allTransactions.length;

        // Apply pagination to the merged array
        const paginatedTransactions = allTransactions.slice(offset, offset + limit);

        return response(req, res, {
            transactions: paginatedTransactions,
            total: totalCount,
            page: parseInt(page as string, 10) || 1,
            pageSize: limit,
            totalPages: Math.ceil(totalCount / limit),
            summary: {
                totalAirtimeElectricityTransactions: formattedAirtimeTxns.length,
                totalSendMoneyTransactions: formattedSendMoneyTxns.length,
                totalAllTransactions: totalCount
            }
        }, 'Transactions fetched successfully', 200);
    } catch (error) {
        console.error('FetchAllTransactionController error:', error);
        return response(req, res, [error], 'Internal server error', 500);
    }
};

const FetchTotalTransactionController = async (req: any, res: any) => {
    try {
        const { userId } = req.body;

        // Get the current month and year
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

        // Common where clause base
        const baseWhere = {
            userId,
            paymentRef: { [Op.not]: null },
            transactionStatus: 3,
            //webHookStatus: 1,
            createdAt: {
                [Op.gte]: startOfMonth,
                [Op.lte]: endOfMonth
            }
        };

        // Run all queries in parallel for better performance
        const [
            totalAmountResult,
            totalAirtimeAmountResult,
            totalElectricityAmountResult
        ] = await Promise.all([
            TransactionHistoryModel.findOne({
                attributes: [
                    [Sequelize.fn('SUM', Sequelize.col('amount')), 'totalAmount']
                ],
                where: baseWhere,
                raw: true
            }),
            TransactionHistoryModel.findOne({
                attributes: [
                    [Sequelize.fn('SUM', Sequelize.col('amount')), 'totalAirtimeAmount']
                ],
                where: { ...baseWhere, transactionType: 1 },
                raw: true
            }),
            TransactionHistoryModel.findOne({
                attributes: [
                    [Sequelize.fn('SUM', Sequelize.col('amount')), 'totalElectricityAmount']
                ],
                where: { ...baseWhere, transactionType: 2 },
                raw: true
            })
        ]);

        const parseAmount = (result: any, key: string) =>
            result && result[key] ? parseFloat(result[key]) : 0;

        const totalAmount = parseAmount(totalAmountResult, 'totalAmount');
        const totalAirtimeAmount = parseAmount(totalAirtimeAmountResult, 'totalAirtimeAmount');
        const totalElectricityAmount = parseAmount(totalElectricityAmountResult, 'totalElectricityAmount');

        return response(req, res,
            {
                totalAmount: totalAmount,
                totalAirtimeTransactionAmount: totalAirtimeAmount,
                totalElectricityTransactionAmount: totalElectricityAmount
            },
            'Total transaction amount fetched successfully',
            200
        );
    } catch (error) {
        return response(req, res, [error], 'Internal server error', 500);
    }
}

const listTransactions = async (req: any, res: any): Promise<any> => {
    try {
        const {
            page = 1,
            limit = 10,
            keyword,
            startDate,
            endDate,
            type,
            status //transactionStatus (0,1,2)
        } = req.body || {};

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        const where: any = {};

        if (type) {
            where.transactionType = type;
        }

        if (keyword) {

            const userIdData = AesDecryption(keyword) as string;
            where.userId = { [Op.like]: `%${userIdData}%` }
        }

        if (status !== undefined && status !== "") {
            where.payment_fullfillment_status = status;
        }

        if (startDate && endDate) {
            where.createdAt = {
                [Op.between]: [new Date(startDate as string), new Date(endDate as string)]
            };
        } else if (startDate) {
            where.createdAt = { [Op.gte]: new Date(startDate as string) };
        } else if (endDate) {
            where.createdAt = { [Op.lte]: new Date(endDate as string) };
        }

        const userInclude: any = {
            model: UserRegistration,
            as: "user",
            attributes: ["userId", "username", "email", "mobile"],
            required: false // Always use LEFT JOIN to include all transactions
        };

        if (keyword) {
            userInclude.where = {
                [Op.or]: [
                    { username: { [Op.like]: `%${keyword}%` } },
                    { email: { [Op.like]: `%${keyword}%` } },
                    { userId: { [Op.like]: `%${keyword}%` } }
                ]
            };
            userInclude.required = true; // Use INNER JOIN when filtering by user data
        }

        // Always include the UserRegistration model data, regardless of keyword
        const { count, rows } = await TransactionHistoryModel.findAndCountAll({

            //include: [userInclude],
            where,
            order: [["createdAt", "DESC"]],
            limit: limitNum,
            offset,
            distinct: true
        });

        return response(req, res, {
            total: count,
            page: pageNum,
            perPage: limitNum,
            transactions: rows
        }, "Transactions fetched successfully", 200);

    } catch (err) {
        console.error("Admin transaction history error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// User: List send-money transactions (transaction_sendmoney) for a user
const sendMoneyTransactions = async (req: any, res: any): Promise<any> => {
    try {
        const {
            userId,
            page = 1,
            limit = 10,
            keyword,
            startDate,
            endDate,
            status // PENDING_PAYMENT, PAYMENT_CONFIRMED, FAILED_PAYMENT
        } = req.body || {};

        if (!userId) {
            return response(req, res, ['userId is required'], 'Contact Customer support for assistance.', 400);
        }

        // Decrypt encrypted userId (Base64-wrapped AES payload)
        let decryptedUserId: string | null = null;
        try {
            decryptedUserId = AesDecryption(userId) as string;
        } catch (e) {
            // If decryption fails, fall back to raw (in case already plain)
            decryptedUserId = typeof userId === 'string' ? userId : null;
        }
        if (!decryptedUserId) {
            return response(req, res, [], 'Invalid userId', 400);
        }

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        const where: any = { senderId: decryptedUserId };

        if (status !== undefined && status !== "") {            
            where.payment_fullfillment_status = status;
        }

        if (startDate && endDate) {
            where.createdAt = {
                [Op.between]: [new Date(startDate as string), new Date(endDate as string)]
            };
        } else if (startDate) {
            where.createdAt = { [Op.gte]: new Date(startDate as string) };
        } else if (endDate) {
            where.createdAt = { [Op.lte]: new Date(endDate as string) };
        }

        if (keyword) {
            where[Op.or] = [
                { txnId: { [Op.like]: `%${keyword}%` } }
            ];
        }

        const { count, rows } = await Transaction.findAndCountAll({
            where,
            include: [{
                model: Recipient,
                as: 'recipient',
                attributes: ['id', 'firstName', 'lastName', 'mobile', 'city']
            }],
            order: [["createdAt", "DESC"]],
            limit: limitNum,
            offset
        });

        return response(req, res, {
            total: count,
            page: pageNum,
            perPage: limitNum,
            transactions: rows
        }, 'Send money transactions fetched successfully', 200);

    } catch (err) {
        console.error('sendMoneyTransactions error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

const ZeepayLoginController = async (req: any, res: any): Promise<any> => {
    try {
        const zeepayLoginService = await ZeepayLoginService()
        return response(req, res, zeepayLoginService, 'Zeepay login successfully', 200)
    } catch (error) {
        return response(req, res, [error], 'Internal server error', 500)
    }
}

const saveCardDetails = async (req: any, res: any): Promise<any> => {
    try {
        const { brand, cardHolder, cardNumber, cvv, expiry, expiryMonth, expiryYear, transactionRef, transactionType } = req.body;
        const userId = (req as any)?.user?.id;

        const getUser = await UserRegistration.findOne({ where: { id: userId } });
        
        if (!getUser) {
            return response(req, res, ['User not found'], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }
        const userIdDetails = (getUser as any)?.userId;
        if (!userIdDetails) {
            return response(req, res, ['User id not found'], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }
        const userPaymentId = (getUser as any)?.user_payment_id;
        if (!userPaymentId) {
            return response(req, res, ['User payment id not found'], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }
        const customerId = String(userPaymentId);
        const email = (getUser as any)?.email;
        if (!email) {
            return response(req, res, ['Email not found'], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }
        const city = (getUser as any)?.city;
        if (!city) {
            return response(req, res, ['City not found'], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }
        const countryCode = (getUser as any)?.countryCode;
        if (!countryCode) {
            return response(req, res, ['Country code not found'], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }
        
        // Get country details using alpha2 code
        const countryCodeUpper = countryCode?.toUpperCase();
        const countryDetails = countryCodeToDetails[countryCodeUpper] || null;
        const alpha2Code = countryDetails?.alpha2 || countryCodeUpper || countryCode;
        const country = alpha2Code;
        const postalcode = (getUser as any)?.postalcode;
        if (!postalcode) {
            return response(req, res, ['Postal code not found'], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }

        const addressone = (getUser as any)?.addressone;
        if (!addressone) {
            return response(req, res, ['Address one not found'], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }

        const addedByUser = (getUser as any)?.username;
        if (!addedByUser) {
            return response(req, res, ['Added by user not found'], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }

        const transactionTypeNum = Number(transactionType);
        if (transactionTypeNum === 3) {
            const transactionExist = await Transaction.findOne({ where: { txnId: transactionRef, status: 'PENDING_PAYMENT' } });
            if (!transactionExist) {
                return response(req, res, ['transactionExist does not exist'], 'Transaction could not be completed at this time, please contact Customer Support', 400);
            }
        }else{
            const transactionExist = await TransactionHistoryModel.findOne({ where: { transactionRef: transactionRef, transactionStatus: 0 } });
            if (!transactionExist) {
                return response(req, res, ['transactionExist does not exist'], 'Transaction could not be completed at this time, please contact Customer Support', 400);
            }
        }

        const payloadData = {
            "customerId": customerId,
            "addressone": addressone,
            "cardNumber": cardNumber,
            "city": city,
            "country": country,
            "cvv": cvv,
            "expiryMonth": expiryMonth,
            "expiryYear": expiryYear,
            "postalcode": postalcode,
            "cardHolder": cardHolder,
            "email": email,
            "addedByUser": addedByUser
        }

        const customerPaymentMethodsAdd = await CustomerPaymentMethodsAdd(payloadData, userIdDetails, req, res);
        if (customerPaymentMethodsAdd.status !== 200) {
            return response(req, res, [(customerPaymentMethodsAdd.data as any)?.message], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }

        //Payment method added successfully into table for first transaction
        const isSuccess = (customerPaymentMethodsAdd.data as any)?.isSuccess;
        const message = (customerPaymentMethodsAdd.data as any)?.message;
        const id = (customerPaymentMethodsAdd.data as any)?.id;
        if (isSuccess) {
            await FirstCardPayment.create({
                userId: userIdDetails,
                txnId: transactionRef,
                txnType: transactionTypeNum,
                card_number: cardNumber,
                cardBrand: brand ?? null,
                name_on_card: cardHolder ?? null,
                cardExpiryMonth: expiryMonth ?? expiryMonth ?? null,
                cardExpiryYear: expiryYear ?? expiryYear ?? null,
                status: 'PENDING',
                makerUserId: userIdDetails,
                is_first_transaction_completed: true,
                paymentMethodId: id,
            });

            if(transactionTypeNum === 3){
                await Transaction.update({ paymentMethodId: id }, { where: { txnId: transactionRef } });
            }else{
                await TransactionHistoryModel.update({ paymentMethodId: id }, { where: { transactionRef: transactionRef, transactionStatus: 0 } });
            }

            return response(req, res, [{ paymentMethodId: id }], 'Card details saved successfully', 200)
        } else {
            return response(req, res, [message], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }
          
    } catch (error: any) {
        // Extract axios error message
        let errorMessage = 'Transaction could not be completed at this time, please contact Customer Support';
        
        // Check if it's an axios error by checking for response or request properties
        if (error.response || error.request) {
            // If server responded with error
            if (error.response) {
                errorMessage = error.response.data?.message || 
                              error.response.data?.error || 
                              (typeof error.response.data === 'string' ? error.response.data : JSON.stringify(error.response.data)) || 
                              `Server error: ${error.response.status}`;
                console.error('saveCardDetails axios error (response):', {
                    status: error.response.status,
                    statusText: error.response.statusText,
                    data: error.response.data,
                    url: error.config?.url
                });
            } 
            // If request was made but no response received
            else if (error.request) {
                errorMessage = error.message || 'Contact Customer support for assistance.';
                console.error('saveCardDetails axios error (no response):', {
                    message: error.message,
                    code: error.code,
                    url: error.config?.url
                });
            }
        } else {
            // Non-axios error
            errorMessage = error?.message || 'Unknown error occurred';
            console.error('saveCardDetails error:', error);
        }
        return response(req, res, [errorMessage], 'Transaction could not be completed at this time, please contact Customer Support', 500)
    }
}   


const deleteCard = async (req: any, res: any): Promise<any> => {
    try {
        
        const {cardId} = req.body;
        if (!cardId) {
            return response(req, res, [], 'Transaction could not be completed at this time, please try again', 400);
        }
        
        const userId = (req as any)?.user?.id;

        const getUser = await UserRegistration.findOne({ where: { id: userId } });
        
        if (!getUser) {
            return response(req, res, [], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }

        const userIdDetails = (getUser as any)?.userId;
        const userPaymentId = (getUser as any)?.user_payment_id;
        const card = await FirstCardPayment.findOne({ where: { paymentMethodId: cardId, userId: userIdDetails } });

        const deleteCardService = await DeleteCardService(cardId, userPaymentId) as any;
        const isSuccess = (deleteCardService as any)?.isSuccess;
        if (!isSuccess) {
            return response(req, res, [(deleteCardService as any)?.message], 'Transaction could not be completed at this time, please contact Customer Support', 400);
        }

        if (card) {
            await FirstCardPayment.destroy({ where: { paymentMethodId: cardId, userId: userIdDetails } });
            // await Transaction.update({ paymentMethodId: null }, { where: { txnId: card.txnId } });
            // await TransactionHistoryModel.update({ paymentMethodId: null }, { where: { transactionRef: card.txnId } });
        }

        return response(req, res, [deleteCardService], 'Card deleted successfully', 200);
    } catch (error) {
        
    }
}

export {
    TransactionController,
    FetchTransactionHistory,
    AirtimeProductReachergeController,
    FetchAllTransactionController,
    FetchTotalTransactionController,
    CheckMeterValidateController,
    listTransactions,
    ZeepayLoginController,
    sendMoneyTransactions,
    saveCardDetails,
    deleteCard
}