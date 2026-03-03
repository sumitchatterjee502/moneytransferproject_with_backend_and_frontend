import { Op } from "sequelize";
import TransactionReplay from "../../model/transactionReplay";
import { response } from "../../../Helpers/response";

import { processZeepayFulfillment } from "../../service/zeepayFulfillmentService";
import { AirtimeProductReachergeController } from "../TransactionController";
import UserRegistration from "../../model/UserRegistration";
import Transaction from "../../model/Transaction";

export const createTransactionReplay = async (req: any, res: any): Promise<any> => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return response(req, res, [], "Request body is required", 400);
        }

        const {
            transaction_id,
            transaction_type
        } = req.body;

        if (!transaction_id) {
            return response(req, res, [], "transaction_id is required", 400);
        }
        if (transaction_type === undefined || transaction_type === null) {
            return response(req, res, [], "transaction_type is required", 400);
        }

        // -------------------------------
        // LIMIT CHECK → max 2 attempts
        // -------------------------------
        const existingReplay = await TransactionReplay.findOne({
            where: {
                transaction_id,
                transaction_type,
            },
            order: [["id", "DESC"]],
        });

        if (existingReplay && existingReplay.attempt_count >= 2) {
            return response(
                req,
                res,
                [],
                "Maximum 2 attempts allowed for this transaction",
                403
            );
        }

        const authUser = (req as any).authUser;
        const initiated_by_id = authUser?.id;

        let userData: any = await UserRegistration.findOne({
            where: { id: initiated_by_id, isuseractive: 1 }
        });

        let dbStatus = "PENDING";

        if (transaction_type === 3) {

            try {
                const fulfillment = await processZeepayFulfillment(
                    transaction_id,
                    transaction_type,
                    userData
                );

                if (!fulfillment.success) {
                    await Transaction.update({
                        payment_fullfillment_status: 2 //Failed
                    },
                        { where: { txnId: transaction_id } }
                    );
                    dbStatus = "FAILED";
                    console.error("Zeepay fulfillment failed:", fulfillment.error);
                } else {
                    await Transaction.update({
                        payment_fullfillment_status: 1 //Completed
                    },
                        { where: { txnId: transaction_id } }
                    );
                    dbStatus = "COMPLETED";
                }
            } catch (err) {
                console.error("Zeepay fulfillment exception:", err);
            }

        } else {
            AirtimeProductReachergeController({
                ...req,
                body: { transactionRef: transaction_id }
              },
                {
                  json: () => { },     // prevent sending response
                  status: () => ({ json: () => { } })
                }
              ).catch(err => {
                console.error("Background Airtime Recharge failed:", err);
              });
              dbStatus = "COMPLETED";
        }

        // -------------------------------
        // If exists → increment attempt_count
        // Else → create new record
        // -------------------------------
        let savedReplay;

        if (!existingReplay) {
            // First entry
            savedReplay = await TransactionReplay.create({
                transaction_id,
                transaction_type,
                initiated_by_id: initiated_by_id ?? null,
                attempt_count: 1,
                last_attempt_at: new Date(),
                status: dbStatus,
                payload: null,
                response: null,
            });
        } else {
            // Update attempt count (max 2)
            const updatedAttempt = existingReplay.attempt_count + 1;

            savedReplay = await existingReplay.update({
                attempt_count: updatedAttempt,
                last_attempt_at: new Date(),
                status: dbStatus,
                payload: null,
                response: null,
            });
        }

        return response(
            req,
            res,
            [savedReplay],
            "Transaction replay recorded successfully",
            201
        );

    } catch (err) {
        console.error("createTransactionReplay error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};


// --------------------------------------
// GET replay list (pagination)
// --------------------------------------
export const listTransactionReplays = async (req: any, res: any): Promise<any> => {
    try {
        const { page = 1, limit = 10, keyword } = req.body || {};

        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const offset = (pageNum - 1) * limitNum;

        const where: any = {};

        if (keyword) {
            where[Op.or] = [
                { transaction_id: { [Op.like]: `%${keyword}%` } },
                { status: { [Op.like]: `%${keyword}%` } },
            ];
        }

        const total = await TransactionReplay.count({ where });

        const replays = await TransactionReplay.findAll({
            where,
            limit: limitNum,
            offset,
            order: [["created_at", "DESC"]],
        });

        return response(
            req,
            res,
            {
                total,
                page: pageNum,
                perPage: limitNum,
                data: replays,
            },
            "Replays fetched successfully",
            200
        );

    } catch (err) {
        console.error("listTransactionReplays error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};


// --------------------------------------
// GET details by ID
// --------------------------------------
export const getTransactionReplay = async (req: any, res: any): Promise<any> => {
    try {
        const { id } = req.params;

        const replay = await TransactionReplay.findOne({ where: { id } });

        if (!replay) {
            return response(req, res, [], "Transaction replay not found", 404);
        }

        return response(req, res, [replay], "Replay details fetched", 200);

    } catch (err) {
        console.error("getTransactionReplay error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};
