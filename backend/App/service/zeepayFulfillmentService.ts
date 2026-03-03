import TransactionHistoryModel from "../model/TransactionHistoryModel";
import Transaction from "../model/Transaction";
import FullfilmentLog from "../model/FullfilmentLog";
import { zeepayCashPickup } from "../../Helpers/zeepay";

import Recipient from "../model/Recipient";

/**
 * Fulfillment Service for Zeepay Cash Pickup
 * Called ONLY after card payment is successful.
 */
export const processZeepayFulfillment = async (
    transactionRef: string,
    transactionType: number,
    userData: any
): Promise<{ success: boolean; data?: any; error?: any }> => {
    try {
        let txnData: any = null;

        // Fetch transaction based on type
        if (transactionType === 3) {
            txnData = await Transaction.findOne({ where: { txnId: transactionRef } });
        } else {
            txnData = await TransactionHistoryModel.findOne({ where: { transactionRef } });
        }

        if (!txnData) {
            return { success: false, error: "Transaction not found" };
        }

        const amount = Number(txnData.sendAmount || 0);

        if (!amount) {
            return { success: false, error: "Invalid transaction amount" };
        }

        let receiverData: any = null;
        
        receiverData = await Recipient.findOne({ where: { id: txnData.recipientId } });

        // Build Zeepay Params
        const zeepayParams = {
            amount,
            send_amount: txnData.receivedAmount ?? 0,
            sender_country: "GBR",
            sending_currency: txnData.sendAmountCurrency || "GBP",
            sender_first_name: userData.firstname || "NA",
            sender_last_name: userData.lastname || "NA",
            receiver_first_name: receiverData.firstName || "NA",
            receiver_last_name: receiverData.lastName || "NA",
            receiver_msisdn: "+263"+receiverData.mobile || "0000000000",
            receiver_country: "ZWE",
            receiver_currency: txnData.receivedAmountCurrency || "USD",
            transaction_type: "CR",
            ext_id: transactionRef
        };

        console.log("📤 Zeepay Fulfillment Payload:", zeepayParams);
        
        // Call Zeepay
        const zeepayResponse = await zeepayCashPickup(zeepayParams);
        //log response
        await FullfilmentLog.create({
            txnno: transactionRef,
            txntype: transactionType,
            userid: String(userData.userId || ""),
            request_payload: JSON.stringify(zeepayParams),
            endpoint: "Zeepay Cash Pickup API",
            response_payload: JSON.stringify(zeepayResponse),
            status_code: zeepayResponse?.status || 200,
            fullfilment_partner_name: "Zeepay"
        });
        console.log("📥 Zeepay Fulfillment Response:", zeepayResponse);


        return { success: true, data: zeepayResponse };

    } catch (error: any) {
        console.error("❌ Zeepay Fulfillment Error:", error);

        // Log error
        await FullfilmentLog.create({
            txnno: transactionRef,
            txntype: transactionType,
            userid: String(userData.userId || ""),
            request_payload: JSON.stringify({ transactionRef, transactionType }),
            endpoint: "Zeepay Cash Pickup API",
            response_payload: JSON.stringify({ message: error.message || "Unknown error" }),
            status_code: error?.response?.status || 500,
            fullfilment_partner_name: "Zeepay"
        });

        return { success: false, error };
    }
};
