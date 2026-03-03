import { sanitizeAlphaNumeric, isOnlyNumeric, validateAmount } from "../../../../Helpers/inputValidatior";
import { response } from "../../../../Helpers/response";
import FirstCardPayment from "../../../model/FirstCardPayment";
import { AesDecryption } from "../../../../Utils/util";
import TransactionHistoryModel from "../../../model/TransactionHistoryModel";
import { Request, Response } from 'express';
import { customAlphabet } from 'nanoid';
import axios from 'axios';
import https from 'https';
import { insertPaymentGatewayLog } from '../../../../Helpers/paymentGatewayLogHelper';
import UserRegistration from '../../../model/UserRegistration';
import Transaction from "../../../model/Transaction";
import { zeepayCashPickup } from '../../../../Helpers/zeepay';
import { processZeepayFulfillment } from "../../../service/zeepayFulfillmentService";
import { AirtimeProductReachergeController } from "../../../controller/TransactionController";
import TransactionFee from "../../../model/TransactionFee";
import { TransactionFeeService } from "../../../service/TransactionFeeService";
import { ExchangeRateService } from "../../../service/ExchangeRateService";

const initiatePredefinedPayment = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.body) {
      response(req, res, [], 'Request body is required', 400);
      return;
    }

    const { userId, amount, currency = 'GBP', card, transactionRef, transactionType } = req.body;
    if (!userId) {
      response(req, res, [], 'User Id is required', 400);
      return;
    }

    if (!transactionRef) {
      response(req, res, [], 'Transaction reference is required', 400);
      return;
    }

    if (!validateAmount(amount)) {
      response(req, res, [], 'Enter a valid amount', 400);
      return;
    }

    if (!card) {
      response(req, res, [], 'Card is required', 400);
      return;
    }

    if (!transactionType) {
      response(req, res, [], 'Transaction type is required', 400);
      return;
    }
    
    // Fetch exchange rate for USD to GBP using the new ExchangeRateService
    const sourceCurrency = 'USD'; // USD is the currency for purchase value
    const targetCurrency = 'GBP'; // GBP is the target currency after conversion

    let exchangeRate:any = await ExchangeRateService.getCurrentRate(sourceCurrency, targetCurrency);

    // If USD -> GBP exchange rate is not found, try to get GBP -> USD and reverse it
    if (exchangeRate === null) {
        const reverseRate = await ExchangeRateService.getCurrentRate(targetCurrency, sourceCurrency);
        if (reverseRate !== null) {
            exchangeRate = 1 / reverseRate; // Reverse the GBP -> USD rate to get USD -> GBP
        }
    }

    // Handle case if exchange rate is still not found
    if (exchangeRate === null) {
      response(req, res, [], `Exchange rate not configured for ${sourceCurrency}->${targetCurrency}. Please set up this currency pair in admin exchange rate management.`, 402);
    }

    const transactionTypeNum = Number(transactionType);
    let sendAmountCurrency = null;
    let receivedAmountCurrency = null;
    let feeCalculation: any = null;

    // Calculate the total value in GBP
    const amountInUSD = amount;
    const totalValueInGBP = Number((amountInUSD * exchangeRate).toFixed(2));
    console.log("exchangeRate", exchangeRate);
    console.log("amount", amount);
    console.log("totalValueInGBP", totalValueInGBP);
    

    if (transactionTypeNum === 3) {
      const transactionExist = await Transaction.findOne({ where: { txnId: transactionRef, status: 'PENDING_PAYMENT' } });
      //sendAmountCurrency = (transactionExist as any)?.sendAmountCurrency ?? null;
      const finsTransactionsFeesCurrency = await TransactionFee.findOne({ where: { transactionType: 'SEND_MONEY', isActive: 1 } });
      if (finsTransactionsFeesCurrency) {
        feeCalculation = await TransactionFeeService.calculateAirtimeFee(totalValueInGBP, targetCurrency);
        sendAmountCurrency = finsTransactionsFeesCurrency.currency ?? null;
      }
      receivedAmountCurrency = (transactionExist as any)?.receivedAmountCurrency ?? null;
      if (!transactionExist) {
        response(req, res, [], 'Contact Customer support for assistance', 400);
        return;
      }
    }else{
      const transactionHistoryExist = await TransactionHistoryModel.findOne({ where: { transactionRef: transactionRef, transactionStatus: 0 } });
      //sendAmountCurrency = (transactionHistoryExist as any)?.currency ?? null;
      let transactionType: any = null;
     
      transactionTypeNum == 1 ? transactionType = 'AIRTIME' : transactionType = 'ELECTRICITY';
      const finsTransactionsFeesCurrency = await TransactionFee.findOne({ where: { transactionType: transactionType, isActive: 1 } });
      if (finsTransactionsFeesCurrency) {
        feeCalculation = await TransactionFeeService.calculateAirtimeFee(totalValueInGBP, targetCurrency);
           
        sendAmountCurrency = finsTransactionsFeesCurrency.currency ?? null;
      }
      receivedAmountCurrency = (transactionHistoryExist as any)?.currency ?? null;
      if (!transactionHistoryExist) {
        response(req, res, [], 'Contact Customer support for assistance.', 400);
        return;
      }
    }
    
    console.log('feecalculation',feeCalculation);
    
    const userIdData = AesDecryption(userId) as string;
    const userIdValidate = userIdData;
    if (!userIdValidate) {
      response(req, res, [], 'Contact Customer support for assistance.', 400);
      return;
    }
    
    const userData = await UserRegistration.findOne({ where: { userId: userIdValidate, isuseractive: 1 } });
    if (!userData) {
      response(req, res, [], 'Contact Customer support for assistance.', 400);
      return;
    }

    const userIdNumber = (userData as any)?.id ?? null;
    if (!userIdNumber) {
      response(req, res, [], 'Contact Customer support for assistance.', 400);
      return;
    }
    
    const customerId = (userData as any)?.user_payment_id ?? null;
    if (!customerId) {
      response(req, res, [], 'Contact Customer support for assistance.', 400);
      return;
    }

    const merchantTransactionId = transactionRef;
    const transactionDateTime = new Date().toISOString();
    const userName = (userData as any)?.username ?? null;
    if (!userName) {
      response(req, res, [], 'Contact Customer support for assistance.', 400);  
      return;
    }

    const paymentMethodId = (card as any)?.paymentMethodId ?? null;
    if (!paymentMethodId) {
      response(req, res, [], 'Contact Customer support for assistance.', 400);
      return;
    }

    let finalTransactionsValue = totalValueInGBP + feeCalculation.fee;
    //Veneka API payload for predefined payment
    const payload = {
      "merchant": {
        "id": process.env.INDIGO_API_MERCHANT_ID ?? '118990',
        "name": process.env.INDIGO_API_MERCHANT_NAME ?? 'Sendittoo',
        "customFields": [
          {
            "name": "",
            "value": ""
          }
        ]
      },
      "usageContext": "ONLINE_PURCHASE",
      "merchantTransactionId": merchantTransactionId,
      "customerId": String(customerId),
      "channelCode": process.env.INDIGO_API_PAYMENT_CHANNEL_CODE ?? 'SND_MAPP_001',
      "transactionDateTime": transactionDateTime,
      "transactionCurrency": sendAmountCurrency,
      "merchantCurrency": sendAmountCurrency,
      "transactionAmount": Number(finalTransactionsValue),
      "transactionShippingAmount": 0,
      "transactionTotalAmount": Number(finalTransactionsValue),
      "narration": "Payment for " + merchantTransactionId,
      "productsCart": null,
      "cartContents": {
        "cartItems": [
          {
            "sku": "SKU-"+merchantTransactionId,
            "description": "Payment for " + merchantTransactionId,
            "currency": receivedAmountCurrency,
            "unitPrice":  String(amountInUSD ?? 0),
            "quantity":1,
          }
        ]
      },
      "customFields": [
        {
          "name": "cvv",
          "value": String(card?.cvv ?? '')
        }
      ],
      "paymentMethodId": String(paymentMethodId)
    }
    
    const venekaUrl = (process.env.INDIGO_API_URL || 'https://indsnb.veneka.africa:7001').replace(/\/$/, '') + '/payments/initiate/predefined';
    const headers = {
      accept: 'text/plain',
      institutionNumber: process.env.INDIGO_INSTITUTION_NUMBER ?? '54144',
      AuthToken: process.env.INDIGO_API_AUTH_TOKEN ?? '',
      applicationId: process.env.INDIGO_API_APPLICATION_ID ?? '',
      'Content-Type': 'application/json'
    };

    console.log('request payload', JSON.stringify(payload));
    let gatewayResponse: any = null;
    try {
      const axiosConfig = {
        method: 'post' as const,
        url: venekaUrl,
        headers,
        httpsAgent: new https.Agent({ rejectUnauthorized: false }),
        data: JSON.stringify(payload),
        timeout: 60000,
        validateStatus: () => true
      };

      const resp = await axios.request(axiosConfig);
      gatewayResponse = resp.data;

      console.log('gatewayResponse', gatewayResponse);
      // insert response log (best-effort)
      try {
        await insertPaymentGatewayLog({
          userId: userIdNumber,
          transactionRef: merchantTransactionId,
          transactionStatus: gatewayResponse?.resource?.status ?? null,
          endpoint: venekaUrl,
          requestPayload: { headers, payload },
          responsePayload: gatewayResponse,
          statusCode: resp.status ?? 0,
        });
      } catch (logErr) {
        console.error('payment log response error:', logErr);
      }
    } catch (err: any) {
      console.error('Payment gateway network error:', err?.message ?? err);
      try {
        await insertPaymentGatewayLog({
          userId: userIdNumber,
          transactionRef: merchantTransactionId,
          transactionStatus: 'NETWORK_ERROR',
          endpoint: venekaUrl,
          requestPayload: { headers, payload },
          responsePayload: { error: err?.message ?? err },
          statusCode: err?.response?.status ?? 0,
        });
      } catch (logErr) {
        console.error('payment log network-error write failed:', logErr);
      }
      response(req, res, [], 'Contact Customer support for assistance.', 502);
      return;
    }

    // handle response and update transaction history
    try {
      const resource = gatewayResponse?.resource;
      const accepted = gatewayResponse?.accepted === true || false;
      const status = resource?.status ?? (accepted ? 'ACCEPTED' : 'FAILED');
      const transactionId = resource?.transactionId ?? gatewayResponse?.resourceId ?? null;

      const firstCardPaymentUpdate = await FirstCardPayment.findOne({
        where: {
          userId: userIdValidate,
          is_first_transaction_completed: 1,
          paymentMethodId: String(card?.paymentMethodId ?? ''),
          status: 'PENDING'
        }
      });

      if (accepted) {
        if (firstCardPaymentUpdate) {
          await FirstCardPayment.update({
            is_first_transaction_completed: 0
          },{ where: { id: (firstCardPaymentUpdate as any)?.id ?? null } });
        }
      } 
      
      if (transactionId && String(status).toUpperCase() === 'SUCCESS' || String(status).toUpperCase() === 'APPROVED') {
        if (transactionTypeNum === 3) {
          await Transaction.update({
            paymentRef: transactionId,
            status: 'PAYMENT_CONFIRMED',
            payment_gateway_status: 1, //Completed
            payment_fullfillment_status: 3 //Pending
          },
            { where: { txnId: merchantTransactionId } }
          );
          if (!firstCardPaymentUpdate) {
            (async () => {
              try {
                const fulfillment = await processZeepayFulfillment(
                  merchantTransactionId,
                  transactionTypeNum,
                  userData
                );

                if (!fulfillment.success) {
                  await Transaction.update({
                    payment_gateway_status: 1, //Completed
                    payment_fullfillment_status: 2 //Failed
                  },
                    { where: { txnId: merchantTransactionId } }
                  );
                  console.error("Zeepay fulfillment failed:", fulfillment.error);
                } else {
                  await Transaction.update({
                    payment_fullfillment_status: 1 //Completed
                  },
                    { where: { txnId: merchantTransactionId } }
                  );
                }
              } catch (err) {
                console.error("Zeepay fulfillment exception:", err);
              }
            })();
          }

        } else {

          await TransactionHistoryModel.update({
            paymentRef: transactionId,
            transactionStatus: 3,
            transactionDescription: 'Transaction Success',
            payment_gateway_status: 1, //Completed
            payment_fullfillment_status: 3 //Pending
          },
            { where: { transactionRef: merchantTransactionId } }
          );

          if (!firstCardPaymentUpdate) {
            // Run in background without blocking
            AirtimeProductReachergeController({
              ...req,
              body: { transactionRef: merchantTransactionId }
            },
              {
                json: () => { },     // prevent sending response
                status: () => ({ json: () => { } })
              }
            ).catch(err => {
              console.error("Background Airtime Recharge failed:", err);
            });
          }
        }
        // return success + gateway response
        response(req, res, gatewayResponse, 'Payment initiated successfully', 200);
        return;
      }else {
        // failed path: update DB accordingly
        if (transactionTypeNum === 3) {
          await Transaction.update({
            paymentRef: transactionId,
            status: 'FAILED_PAYMENT',
            payment_gateway_status: 2, //Failed
            payment_fullfillment_status: 2 //Failed
          },
            { where: { txnId: merchantTransactionId } }
          );
        } else {
          await TransactionHistoryModel.update({
            paymentRef: transactionId,
            transactionStatus: 2,
            transactionDescription: 'Transaction Failed',
            payment_gateway_status: 2, //Failed
            payment_fullfillment_status: 2 //Failed
          },
            { where: { transactionRef: merchantTransactionId } }
          );
        }

        // return gateway response to caller with failure code
        response(req, res, gatewayResponse, 'Payment gateway response', accepted ? 200 : 502);
        return;
      }

      // response(req, res, gatewayResponse, accepted ? 'Payment initiated successfully' : 'Payment failed', accepted ? 200 : 502);
      // return;
    } catch (error) {
      console.error('Error processing gateway response:', error);
      response(req, res, [], 'Internal Server Error', 500);
        return;
      }
  } catch (outerErr) {
    console.error('Unexpected error in initiatePredefinedPayment:', outerErr);
    response(req, res, [], 'Internal Server Error', 500);
  }
};


export {
  //initiatePayments,
  initiatePredefinedPayment
};
