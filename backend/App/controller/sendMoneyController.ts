import { Request, Response } from 'express';
import BusinessParameter from "../../App/model/businessParameter";
import Transaction from "../../App/model/Transaction";
import Recipient from "../../App/model/Recipient";
import UserRegistration from "../../App/model/UserRegistration";
import City from "../../App/model/City";
import Purpose from "../../App/model/Purpose";
import { Model, Op } from 'sequelize';
import { response } from "../../Helpers/response";
import axios from 'axios';
import { AesDecryption } from "../../Utils/util";
import { sanitizeAlphaNumeric, isOnlyNumeric, validateAmount, sanitizeAndValidateName } from "../../Helpers/inputValidatior";
import { zeepayCashPickup } from "../../Helpers/zeepay";
import { sendOTPEmail } from "../../Helpers/sendEmail";
import { ExchangeRateService } from "../service/ExchangeRateService";
import { TransactionFeeService } from "../service/TransactionFeeService";
import { TransactionIdService } from "../service/TransactionIdService";

// Type for BusinessParameter Instance
type BusinessParameterInstance = Model & {
  parameter: string;
  value: string;
  description: string | null;
};

// Define UserRegistration interface
interface UserRegistrationInstance {
  firstname: string;
  lastname: string;
  email: string;
  mobile: string;
  userId: string;
}

// Type for Recipient Instance
interface RecipientInstance extends Model {
  id: number;
  txnId: string;
  firstName: string;
  lastName: string;
  mobile: string;
  city: string;
  purposeOfTransfer: string;
}

// Type for Transaction Instance
interface TransactionInstance extends Model {
  txnId: string;
  senderId: string;
  recipientId: number;
  sendAmount: number;
  receivedAmount: number;
  sendAmountCurrency: string;
  receivedAmountCurrency: string;
  fee: number;
  exchangeRate: number;
  totalPayable: number;
  status: string;
  purposeOfTransfer: string;
  createdAt: Date;
  updatedAt: Date;
}


export const fetchRecentlyPaid = async (req: Request, res: Response): Promise<any> => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "User ID is required." });
    }

    let userIdData: string;
    try {
      userIdData = AesDecryption(userId);
    } catch (error) {
      return res.status(400).json({ error: "Invalid user ID." });
    }

    // Fetch the last 5 recipients the user sent money to
    const recentTransactions = await Transaction.findAll({
      where: {
        senderId: userIdData,
        status: 'PAYMENT_CONFIRMED'
      },
      include: [
        {
          model: Recipient,
          as: 'recipient',
          attributes: ['firstName', 'lastName', 'mobile', 'city']
        }
      ],
      order: [['updatedAt', 'DESC']],
      limit: 5
    });

    if (!recentTransactions || recentTransactions.length === 0) {
      return response(req, res, [], "No recently paid recipients found.", 200);
    }

    // Map transactions to frontend-friendly format
    const recentlyPaid = recentTransactions.map(txn => {
      const recipient: RecipientInstance = txn.get('recipient') as RecipientInstance;
      return {
        firstName: recipient.firstName,
        lastName: recipient.lastName,
        mobile: recipient.mobile,
        city: recipient.city,
        txnId: txn.get('txnId')
      };
    });

    return response(req, res, recentlyPaid, "Recently paid recipients fetched successfully", 200);

  } catch (error) {
    console.error("Error fetching recently paid:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: "There was an issue fetching recently paid recipients."
    });
  }
};

// Calculate exchange 
export const calculateExchange = async (req: Request, res: Response): Promise<any> => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }

    const { sendAmount, senderCountry, recipientCountry, receiveMethod, userId, sendAmountCurrency, receivedAmountCurrency } = req.body;

    // Check if userId is provided and decrypt it
    if (!userId) {
      return res.status(400).json({ error: "User ID is required." });
    }

    let userIdData;
    try {
      // Decrypt userId
      userIdData = AesDecryption(userId);
    } catch (error) {
      return res.status(400).json({ error: "Invalid user ID." });
    }

    if (!sendAmount || sendAmount <= 0) {
      return res.status(400).json({
        error: "Invalid send amount. Please enter a valid amount.",
      });
    }

    if (!senderCountry || !recipientCountry || !receiveMethod) {
      return res.status(400).json({
        error: "Sender and recipient country or receive method is missing.",
      });
    }

    // Derive currencies based on the direction: GBP->USD or USD->GBP
    const sourceCurrency = (sendAmountCurrency || 'GBP').toUpperCase();
    const targetCurrency = (receivedAmountCurrency || 'USD').toUpperCase();

    // Fetch exchange rates for GBP -> USD and USD -> GBP
    let exchangeRate = null;

    if (sourceCurrency === 'GBP' && targetCurrency === 'USD') {
      // GBP to USD
      exchangeRate = await ExchangeRateService.getCurrentRate(sourceCurrency, targetCurrency);
    } else if (sourceCurrency === 'USD' && targetCurrency === 'GBP') {
      // USD to GBP (reverse conversion)
      exchangeRate = await ExchangeRateService.getCurrentRate(sourceCurrency, targetCurrency);

      // If USD -> GBP rate is not available, use the reverse of GBP -> USD rate
      if (exchangeRate === null) {
        const gbpToUsdRate = await ExchangeRateService.getCurrentRate('GBP', 'USD');
        if (gbpToUsdRate !== null) {
          // Reverse the rate: 1 / GBP->USD rate to get USD->GBP
          exchangeRate = 1 / gbpToUsdRate;
        }
      }
    }

    // Check if the exchange rate exists
    if (exchangeRate === null) {
      return res.status(400).json({
        error: `Exchange rate not configured for ${sourceCurrency}->${targetCurrency}. Please set up this currency pair in admin exchange rate management.`
      });
    }

    const receiveAmount = sendAmount * exchangeRate;

    // Calculate transaction fee using the new TransactionFeeService (if needed)
    // Assuming fee calculation is part of the transaction fee service:
    const feeCalculation = await TransactionFeeService.calculateSendMoneyFee(sendAmount, sourceCurrency);

    let fee = 0;
    let feeDetails = null;

    if (feeCalculation) {
      fee = feeCalculation.fee;
      feeDetails = feeCalculation.feeDetails;
    }

    const totalPayable = sendAmount + fee;

    return res.status(200).json({
      exchangeRate,
      receiveAmount,
      fee,
      totalPayable,
      feeDetails,
      message: "Exchange calculation successful.",
    });
  } catch (error) {
    console.error("Error calculating exchange:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: "There was an issue processing the exchange calculation.",
    });
  }
};


// Save recipient details and create transaction
// Save recipient details and create transaction
export const saveRecipientDetails = async (req: Request, res: Response): Promise<any> => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }
    const { userId, firstName, lastName, mobile, city, purposeOfTransfer, sendAmount, sendAmountCurrency, receivedAmountCurrency } = req.body;

    // Check if userId is provided and decrypt it
    if (!userId) {
      return res.status(400).json({ error: "User ID is required." });
    }

    let userIdData;
    try {
      // Decrypt userId
      userIdData = AesDecryption(userId);
    } catch (error) {
      return res.status(400).json({ error: "Invalid user ID." });
    }

    // // ✅ NEW: Check KYC/Profile completion status
    // const userRecord = await UserRegistration.findOne({
    //   where: { userId: userIdData }
    // }) as unknown as UserRegistrationInstance & { profile_complete_status: number } | null;

    // if (!userRecord) {
    //   return res.status(404).json({
    //     error: "User not found."
    //   });
    // }

    // // Check if profile is complete (profile_complete_status should be 1)
    // if (userRecord.profile_complete_status !== 1) {
    //   return res.status(403).json({
    //     error: true,
    //     statusCode: 403,
    //     message: "Please fulfill the KYC details to send money.",
    //     errorType: "KYC_INCOMPLETE"
    //   });
    // }
    // Validate required fields
    if (!firstName || !lastName || !mobile || !city || !purposeOfTransfer) {
      return res.status(400).json({
        error: "All fields (firstName, lastName, mobile, city, purposeOfTransfer) are required.",
      });
    }

    // Parse sendAmount to number
    const sendAmountNumber = parseFloat(sendAmount);

    // Validate sendAmount
    if (!sendAmountNumber || isNaN(sendAmountNumber) || sendAmountNumber <= 0) {
      return res.status(400).json({ error: "Invalid send amount. Please enter a valid amount." });
    }

    // Determine currencies (optional in request, default to GBP -> USD)
    const sourceCurrency = (sendAmountCurrency || 'GBP').toUpperCase();
    const targetCurrency = (receivedAmountCurrency || 'USD').toUpperCase();

    // Get exchange rate from the new ExchangeRate model
    const exchangeRate = await ExchangeRateService.getCurrentRate(sourceCurrency, targetCurrency);

    // Check if exchange rate exists
    if (exchangeRate === null) {
      return res.status(400).json({
        error: `Exchange rate not configured for ${sourceCurrency}->${targetCurrency}. Please set up this currency pair in admin exchange rate management.`
      });
    }

    // Calculate transaction fee using the new TransactionFeeService
    const feeCalculation = await TransactionFeeService.calculateSendMoneyFee(sendAmountNumber, sourceCurrency);

    // If no fee configuration exists, return error
    if (!feeCalculation) {
      return res.status(400).json({
        error: `Transaction fee not configured for ${sourceCurrency}. Please set up the fee configuration in admin settings.`
      });
    }

    const fee = feeCalculation.fee;
    const feeDetails = feeCalculation.feeDetails;

    const receiveAmount = sendAmountNumber * exchangeRate;
    const totalPayable = sendAmountNumber + fee;

    // Generate sequential transaction ID with prefix from config
    const txnId = await TransactionIdService.generateTransactionId('SEND_MONEY', sourceCurrency);

    // Save recipient details
    const newRecipient = await Recipient.create({
      txnId,
      firstName,
      lastName,
      mobile,
      city,
      purposeOfTransfer,
    }) as RecipientInstance;

    // Create a new transaction
    const newTransaction = await Transaction.create({
      txnId,
      senderId: userIdData,
      recipientId: newRecipient.id,
      sendAmount: sendAmountNumber,
      receivedAmount: receiveAmount,
      sendAmountCurrency: sourceCurrency,
      receivedAmountCurrency: targetCurrency,
      fee: fee,
      exchangeRate: exchangeRate,
      totalPayable: totalPayable,
      status: 'PENDING_PAYMENT',
      purposeOfTransfer: purposeOfTransfer,
    });

    return response(req, res, [newRecipient, newTransaction], "Recipient and transaction details saved successfully.", 201);
  } catch (error) {
    console.error("Error saving recipient details:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: "There was an issue saving the recipient details and transaction.",
    });
  }
};


export const updateTransactionStatus = async (req: Request, res: Response): Promise<any> => {
  try {
    // Check if request body is provided
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }

    const { txnId, status, userId } = req.body;

    // Validate txnId and status
    if (!txnId || !status || !userId) {
      return res.status(400).json({ error: "txnId, status and userId are required." });
    }

    // Decrypt and validate userId
    let userIdData: string;
    try {
      userIdData = AesDecryption(userId);
    } catch (error) {
      return res.status(400).json({ error: "Invalid user ID." });
    }

    // Check if the status is 'success' or 'failed'
    if (status !== 'success' && status !== 'failed') {
      return res.status(400).json({ error: "Invalid status. Status should be 'success' or 'failed'." });
    }

    // Find the transaction by txnId
    const transaction = await Transaction.findOne({ where: { txnId } }) as TransactionInstance | null;

    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found." });
    }

    // Ensure the transaction belongs to the user making the request
    if (transaction.senderId !== userIdData) {
      return res.status(403).json({ error: "You are not authorized to update this transaction." });
    }

    // Update the transaction status to 'PAYMENT_CONFIRMED' or 'FAILED'
    transaction.status = status === 'success' ? 'PAYMENT_CONFIRMED' : 'PAYMENT_FAILED';
    await transaction.save();

    // Get recipient and sender details
    const recipientRecord = await Recipient.findOne({ where: { id: transaction.recipientId } }) as RecipientInstance | null;
    const senderRecord = await UserRegistration.findOne({ where: { userId: transaction.senderId } }) as unknown as UserRegistrationInstance | null;

    if (senderRecord) {
      const toEmail = senderRecord.email || process.env.TEST_FALLBACK_EMAIL || "";
      if (toEmail) {
        // Prepare the email body with structured receipt format
        const recipientLine = recipientRecord ? `${recipientRecord.firstName} ${recipientRecord.lastName}` : 'Recipient';
        const statusMessage = status === 'success' ? 'confirmed' : 'failed';
        const statusBadge = status === 'success' ? 
          '<span style="background-color: #28a745; color: white; padding: 5px 15px; border-radius: 20px; font-weight: bold;">Paid</span>' :
          '<span style="background-color: #dc3545; color: white; padding: 5px 15px; border-radius: 20px; font-weight: bold;">Failed</span>';
        
        const emailBody = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
            <div style="background-color: white; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              
              <!-- Header with Amount -->
              <div style="text-align: center; margin-bottom: 30px;">
                <div style="font-size: 48px; font-weight: bold; margin-bottom: 10px;">
                  You Paid<br>
                  ${transaction.sendAmountCurrency} ${transaction.sendAmount}
                </div>
                <div style="font-size: 18px; color: #666; margin-top: 10px;">
                  ${statusBadge}
                </div>
              </div>

              <!-- Transaction Details -->
              <div style="border-top: 2px solid #f0f0f0; padding-top: 20px;">
                <table style="width: 100%; border-collapse: collapse;">
                  <tr style="border-bottom: 1px solid #f0f0f0;">
                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Transaction ID</td>
                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${transaction.txnId}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f0f0f0;">
                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Sender Name</td>
                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${senderRecord.firstname} ${senderRecord.lastname}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f0f0f0;">
                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Recipient Name</td>
                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${recipientLine}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f0f0f0;">
                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Recipient Mobile</td>
                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${recipientRecord?.mobile || 'N/A'}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f0f0f0;">
                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Recipient City</td>
                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${recipientRecord?.city || 'N/A'}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f0f0f0;">
                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Purpose of Transfer</td>
                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${recipientRecord?.purposeOfTransfer || 'N/A'}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f0f0f0;">
                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Transaction Status</td>
                    <td style="padding: 12px 0; text-align: right;">${statusBadge}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f0f0f0;">
                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Received Amount</td>
                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${transaction.receivedAmountCurrency} ${transaction.receivedAmount}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f0f0f0;">
                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Fee</td>
                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${transaction.sendAmountCurrency} ${transaction.fee}</td>
                  </tr>
                  <tr style="border-bottom: 1px solid #f0f0f0;">
                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Purchase</td>
                    <td style="padding: 12px 0; text-align: right; font-weight: bold;">${transaction.sendAmountCurrency} ${transaction.sendAmount}</td>
                  </tr>
                  <tr style="border-bottom: 2px solid #f0f0f0;">
                    <td style="padding: 12px 0; color: #666; font-weight: 500;">Total</td>
                    <td style="padding: 12px 0; text-align: right; font-weight: bold; font-size: 18px;">${transaction.sendAmountCurrency} ${transaction.sendAmount + transaction.fee}</td>
                  </tr>
                </table>
              </div>

              <!-- Footer -->
              <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #f0f0f0;">
                <p style="color: #666; font-size: 14px; margin: 5px 0;">Created At: ${new Date(transaction.createdAt).toLocaleString()}</p>
                <p style="color: #333; font-weight: bold; margin: 20px 0 0 0;">Thank you for using Sendittoo</p>
              </div>

            </div>
          </div>
        `;

        // Send the confirmation email
        await sendOTPEmail(toEmail, {
          mailSubject: `Payment ${statusMessage} - ${transaction.txnId}`,
          mailBody: emailBody,
        });
      }
    }

    return res.status(200).json({
      message: `Transaction status updated to ${status === 'success' ? 'PAYMENT_CONFIRMED' : 'PAYMENT_FAILED'}.`,
      transaction
    });

  } catch (error) {
    console.error("Error updating transaction status:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: "There was an issue updating the transaction status.",
    });
  }
};

export const fetchTransactionDetails = async (req: Request, res: Response): Promise<any> => {
  try {
    // Check if request body is provided
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }

    const { txnId } = req.body;

    // Validate txnId
    if (!txnId) {
      return res.status(400).json({ error: "txnId is required." });
    }

    // Fetch transaction details by txnId
    const transaction = await Transaction.findOne({
      where: { txnId },
      include: [
        {
          model: Recipient,
          as: 'recipient',
          attributes: ['firstName', 'lastName', 'mobile', 'city', 'purposeOfTransfer']
        }
      ]
    }) as TransactionInstance | null;

    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found." });
    }

    // Get recipient from the transaction and cast it as RecipientInstance
    const recipient = transaction.get('recipient') as RecipientInstance;

    // Parse the mobile number to extract the country code
    const mobile = recipient?.mobile || '';
    let countryCode = '';
    if (mobile.startsWith('+')) {
      countryCode = mobile.substring(1, 4);
    }

    // Format the response data
    const responseData = {
      txnId: transaction.txnId,
      senderId: transaction.senderId,
      recipient: {
        firstName: recipient.firstName,
        lastName: recipient.lastName,
        mobile: recipient.mobile,
        city: recipient.city,
        purposeOfTransfer: recipient.purposeOfTransfer,
        countryCode, // Add the country code for mobile
      },
      sendAmount: transaction.sendAmount,
      sendAmountCurrency: transaction.sendAmountCurrency, // Currency code for send amount
      receivedAmount: transaction.receivedAmount,
      receivedAmountCurrency: transaction.receivedAmountCurrency, // Currency code for received amount
      fee: transaction.fee,
      totalAmount: transaction.sendAmount + transaction.fee, // Total = sendAmount + fee
      status: transaction.status, // Transaction status
      purchaseValueGBP: transaction.sendAmount, // Purchase value in GBP (sendAmount)
      feeGBP: transaction.fee, // Fee in GBP
      totalGBP: transaction.sendAmount + transaction.fee, // Total GBP (sendAmount + fee)
      createdAt: transaction.createdAt,
      updatedAt: transaction.updatedAt
    };

    return response(req, res, responseData, "Transaction details fetched successfully.", 200);

  } catch (error) {
    console.error("Error fetching transaction details:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: "There was an issue fetching the transaction details.",
    });
  }
};



// Public endpoint for users to list cities (optionally by country and active filter)
export const listAvailableCities = async (req: Request, res: Response): Promise<any> => {
  try {
    const { countryCode, activeOnly } = req.body || {};
    const where: any = {};
    if (countryCode) where.countryCode = String(countryCode).toUpperCase();
    if (activeOnly !== undefined) where.isActive = Boolean(activeOnly);

    const cities = await City.findAll({ where, order: [['name', 'ASC']] });
    return response(req, res, cities, 'Cities fetched successfully', 200);
  } catch (error) {
    console.error('Error listing cities:', error);
    return res.status(500).json({ error: true, message: 'Internal server error' });
  }
};

// Public endpoint for users to list purposes of transfer
export const listPurposesForTransfer = async (req: Request, res: Response): Promise<any> => {
  try {
    const { activeOnly } = req.body || {};
    const where: any = {};
    if (activeOnly !== undefined) where.isActive = Boolean(activeOnly);
    const items = await Purpose.findAll({ where, order: [['name', 'ASC']] });
    return response(req, res, items, 'Purposes fetched successfully', 200);
  } catch (error) {
    console.error('Error listing purposes:', error);
    return res.status(500).json({ error: true, message: 'Internal server error' });
  }
};

// Get current exchange rate (from new ExchangeRate model) and simple graph from recent transactions
export const getExchangeRateDetails = async (req: Request, res: Response): Promise<any> => {
  try {
    const sourceCurrency = ((req.body?.sourceCurrency as string) || 'GBP').toUpperCase();
    const targetCurrency = ((req.body?.targetCurrency as string) || 'USD').toUpperCase();

    // Get exchange rate details from the new ExchangeRate model
    const rateDetails = await ExchangeRateService.getRateDetails(sourceCurrency, targetCurrency);
    const currentRate = rateDetails ? rateDetails.rate : null;

    // Build a simple graph from recent transactions for the pair
    const recentTxns = await Transaction.findAll({
      where: {
        sendAmountCurrency: sourceCurrency,
        receivedAmountCurrency: targetCurrency
      },
      attributes: ['exchangeRate', 'createdAt'],
      order: [['createdAt', 'ASC']],
      limit: 50
    }) as unknown as Array<{ exchangeRate: number; createdAt: Date }>;

    // Build graph data for frontend: labels (time) and values (rate)
    const formatTime = (d: Date) => {
      const date = new Date(d);
      const hours = date.getHours();
      const minutes = date.getMinutes();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const h12 = hours % 12 === 0 ? 12 : hours % 12;
      const mm = String(minutes).padStart(2, '0');
      return `${h12}:${mm} ${ampm}`;
    };

    const labels: string[] = [];
    const values: number[] = [];
    for (const t of recentTxns || []) {
      labels.push(formatTime(t.createdAt));
      values.push(Number(t.exchangeRate));
    }

    const displayText = currentRate != null ? `1 ${sourceCurrency} = ${currentRate} ${targetCurrency}` : undefined;
    const lastUpdated = rateDetails ? rateDetails.updatedAt : undefined;

    return res.status(200).json({
      error: false,
      message: rateDetails ? `Exchange rate ${sourceCurrency}/${targetCurrency} fetched successfully` : `Exchange rate ${sourceCurrency}/${targetCurrency} not configured`,
      responseData: [rateDetails || {}],
      data: {
        pair: `${sourceCurrency}/${targetCurrency}`,
        currentRate,
        fallbackUsed: false,
        displayText,
        timestamp: lastUpdated,
        graph: {
          labels,
          values
        }
      }
    });
  } catch (error) {
    console.error('Error fetching exchange rate details:', error);
    return res.status(500).json({ error: true, message: 'Internal server error' });
  }
};


export const updateRefundRequestedStatus = async (req: Request, res: Response): Promise<any> => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }

    const { txnId, userId } = req.body;

    if (!txnId || !userId) {
      return res.status(400).json({ error: "txnId and userId are required." });
    }

    let userIdData: string;
    try {
      userIdData = AesDecryption(userId);
    } catch (error) {
      return res.status(400).json({ error: "Invalid user ID." });
    }

    const transaction = await Transaction.findOne({ where: { txnId } }) as TransactionInstance | null;

    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found." });
    }

    if (transaction.senderId !== userIdData) {
      return res.status(403).json({ error: "You are not authorized to update this transaction." });
    }

    if (transaction.status !== 'PAYMENT_FAILED') {
      return res.status(400).json({ error: "Transaction status must be 'PAYMENT_FAILED' to request a refund." });
    }

    transaction.status = 'REFUND_REQUESTED';
    await transaction.save();

    const recipientRecord = await Recipient.findOne({ where: { id: transaction.recipientId } }) as RecipientInstance | null;
    const senderRecord = await UserRegistration.findOne({ where: { userId: transaction.senderId } }) as unknown as UserRegistrationInstance | null;

    if (senderRecord) {
      const toEmail = senderRecord.email || process.env.TEST_FALLBACK_EMAIL || "";
      if (toEmail) {

        const recipientLine = recipientRecord ? `${recipientRecord.firstName} ${recipientRecord.lastName} (${recipientRecord.mobile})` : 'Recipient';
        const emailBody = `
          <p>Hi ${senderRecord.firstname} ${senderRecord.lastname},</p>
          <p>Your payment has been <strong>failed</strong>, and a refund has been requested.</p>
          <p><strong>Transaction ID:</strong> ${transaction.txnId}</p>
          <p><strong>Sender ID:</strong> ${transaction.senderId}</p>
          <p><strong>Recipient:</strong> ${recipientLine}</p>
          <p><strong>Purpose of Transfer:</strong> ${recipientRecord?.purposeOfTransfer}</p>
          <p><strong>Send Amount:</strong> ${transaction.sendAmount} ${transaction.sendAmountCurrency}</p>
          <p><strong>Received Amount:</strong> ${transaction.receivedAmount} ${transaction.receivedAmountCurrency}</p>
          <p><strong>Exchange Rate:</strong> ${transaction.exchangeRate}</p>
          <p><strong>Fee:</strong> ${transaction.fee}</p>
          <p><strong>Total Amount:</strong> ${transaction.sendAmount + transaction.fee} GBP</p>
          <p><strong>Status:</strong> REFUND_REQUESTED</p>
          <p><strong>Created At:</strong> ${transaction.createdAt}</p>
          <p>Thank you for using Sendittoo.</p>
        `;

        // Send the refund request email
        await sendOTPEmail(toEmail, {
          mailSubject: `Refund Requested - ${transaction.txnId}`,
          mailBody: emailBody,
        });
      }
    }

    return res.status(200).json({
      message: "Transaction status updated to REFUND_REQUESTED.",
      transaction
    });

  } catch (error) {
    console.error("Error updating transaction status to REFUND_REQUESTED:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: "There was an issue updating the transaction status to REFUND_REQUESTED.",
    });
  }
};

