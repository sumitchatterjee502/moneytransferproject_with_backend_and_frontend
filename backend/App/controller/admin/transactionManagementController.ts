import { Op, Sequelize } from "sequelize";
import TransactionHistoryModel from "../../model/TransactionHistoryModel";
import Transaction from "../../model/Transaction";
import Recipient from "../../model/Recipient";
import UserRegistration from "../../model/UserRegistration";
import { response } from "../../../Helpers/response";
import ApiLog from "../../model/ApiLogModel";
import { sendOTPEmail } from "../../../Helpers/sendEmail";
import AuditTrail from "../../model/AuditTrail";
import TransactionNote from "../../model/TransactionNote";
import PaymentGatewayLog from "../../model/PaymentGatewayLog";
import FullfilmentLog from "../../model/FullfilmentLog";

// Safely parse API log response values which may be stringified JSON
const parsePossibleJson = (value: any): any => {
    if (value == null) return value;
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return value;
    try {
        const first = JSON.parse(trimmed);
        // Some logs store JSON twice-encoded; try a second parse if it is a string again
        if (typeof first === 'string') {
            const secondTrim = first.trim();
            if (secondTrim.startsWith('{') || secondTrim.startsWith('[')) {
                try { return JSON.parse(secondTrim); } catch { return first; }
            }
        }
        return first;
    } catch {
        return value;
    }
}

// Determine whether a log entry represents an error
const isErrorPayload = (payload: any): boolean => {
    if (payload == null) return false;
    if (typeof payload === 'string') {
        const lc = payload.toLowerCase();
        return lc.includes('error') || lc.includes('failed') || lc.includes('exception');
    }
    if (Array.isArray(payload)) {
        return payload.some(item => isErrorPayload(item));
    }
    if (typeof payload === 'object') {
        if (payload.error === true) return true;
        if (typeof payload.name === 'string' && payload.name.toLowerCase().includes('error')) return true;
        if (typeof payload.message === 'string') return true;
        if (payload.parent && (payload.parent.sqlMessage || payload.parent.code)) return true;
        if (payload.statusCode && Number(payload.statusCode) >= 400) return true;
    }
    return false;
}

// Extract a short SMS-style reason from an API response payload
const extractReason = (payload: any, fallback?: string): string => {
    const tryString = (s?: any) => (typeof s === 'string' && s.trim().length > 0) ? s.trim() : '';

    if (payload == null) return fallback || '';
    if (typeof payload === 'string') return payload.slice(0, 220);

    // If array, look into first meaningful item
    if (Array.isArray(payload)) {
        for (const item of payload) {
            const r = extractReason(item);
            if (r) return r;
        }
        return fallback || '';
    }

    // Object: prefer common fields
    const preferredKeys = [
        'message', 'error', 'reason', 'statusMessage', 'statusDescription',
        'description', 'detail', 'details', 'note'
    ];
    for (const key of preferredKeys) {
        const v = (payload as any)[key];
        const s = tryString(v);
        if (s) return s.slice(0, 220);
    }

    // Nested errors
    if (payload.errors && Array.isArray(payload.errors) && payload.errors.length) {
        const first = payload.errors[0];
        const s = extractReason(first);
        if (s) return s.slice(0, 220);
    }

    // Sequelize/DB error shapes
    if (payload.parent && payload.parent.sqlMessage) {
        const s = tryString(payload.parent.sqlMessage);
        if (s) return s.slice(0, 220);
    }
    if (payload.sqlMessage) {
        const s = tryString(payload.sqlMessage);
        if (s) return s.slice(0, 220);
    }

    // Generic fallback using status/message combos
    const combo = [payload.status, payload.code, payload.title, payload.type, payload.name, payload.error]?.filter(Boolean).join(' - ');
    if (combo) return String(combo).slice(0, 220);

    return fallback || '';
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
            status
        } = req.body || {};

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        const where: any = {};

        if (type) {
            where.transactionType = type;
        }

        if (status !== undefined && status !== "") {
            where.payment_gateway_status = status;
        }

        if (startDate && endDate) {
            where.createdAt = {
                [Op.between]: [new Date(startDate + ' 00:00:00'), new Date(endDate + ' 23:59:59')]
            };
        } else if (startDate) {
            where.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00') };
        } else if (endDate) {
            where.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59') };
        }

        // Keyword search on TransactionHistoryModel fields
        if (keyword) {
            where[Op.or] = [
                { transactionRef: { [Op.like]: `%${keyword}%` } },
                { paymentRef: { [Op.like]: `%${keyword}%` } }
            ];
        }

        // Keyword search on UserRegistration fields
        const userWhere: any = {};
        if (keyword) {
            userWhere[Op.or] = [
                { email: { [Op.like]: `%${keyword}%` } },
                { userId: { [Op.like]: `%${keyword}%` } },
                { username: { [Op.like]: `%${keyword}%` } }
            ];
        }

        const { count, rows } = await TransactionHistoryModel.findAndCountAll({
            where,
            include: [
                {
                    model: UserRegistration,
                    as: "user",
                    attributes: ["userId", "username", "email", "mobile"],
                    where: Object.keys(userWhere).length > 0 ? userWhere : undefined,
                    required: false // Use LEFT JOIN to include transactions even without user match
                },
                {
                    model: PaymentGatewayLog,
                    as: "paymentGatewayLogs",
                    attributes: [
                        "id",
                        "transactionRef",
                        "transactionStatus",
                        "endpoint",
                        "requestPayload",
                        "responsePayload",
                        "statusCode",
                        "createdAt"
                    ],
                    required: false, // Use LEFT JOIN to include transactions even without payment gateway logs
                    separate: true, // Fetch payment gateway logs separately to avoid duplicate transaction rows
                    order: [["createdAt", "DESC"]] // Order logs by creation date descending
                },
                {
                    model: FullfilmentLog,
                    as: "FullfilmentLog",
                    attributes: [
                        'request_payload',
                        'endpoint',
                        'response_payload',
                        'fullfilment_partner_name',
                        'status_code',
                        'userid',
                        'txntype',
                        'txnno'
                    ],
                    required: false, // Use LEFT JOIN to include transactions even without payment gateway logs
                    separate: true, // Fetch payment gateway logs separately to avoid duplicate transaction rows
                    order: [["createdAt", "DESC"]] // Order logs by creation date descending
                }
            ],
            order: [["createdAt", "DESC"]],
            limit: limitNum,
            offset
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


// List FAILED Airtime top-ups (transactionType = 1, transactionStatus = 2)
const listFailedAirtimeTopups = async (req: any, res: any): Promise<any> => {
    try {
        const { page = 1, limit = 10, startDate, endDate, keyword } = req.body || {};

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        const where: any = { transactionType: 1, transactionStatus: 2 };

        if (startDate && endDate) {
            where.createdAt = {
                [Op.between]: [new Date(startDate + ' 00:00:00' as string), new Date(endDate + ' 23:59:59' as string)]
            };
        } else if (startDate) {
            where.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00' as string) };
        } else if (endDate) {
            where.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59' as string) };
        }

        if (keyword) {
            const lowerKeyword = keyword.toLowerCase();
            where[Op.or] = [
                { transactionRef: { [Op.like]: `%${keyword}%` } },
                { userId: { [Op.like]: `%${keyword}%` } },
                { transactionType: { [Op.like]: `%${keyword}%` } },
                { mno: { [Op.like]: `%${keyword}%` } },
                { currency: { [Op.like]: `%${keyword}%` } },
                { mobile: { [Op.like]: `%${keyword}%` } },
                { meterNumber: { [Op.like]: `%${keyword}%` } },
                { countryCode: { [Op.like]: `%${keyword}%` } },
                { amount: { [Op.like]: `%${keyword}%` } },
                { transactionDescription: { [Op.like]: `%${keyword}%` } },
                { transactionStatus: { [Op.like]: `%${keyword}%` } },
                { discount: { [Op.like]: `%${keyword}%` } },
                { message: { [Op.like]: `%${keyword}%` } },
                { rechargeData: { [Op.like]: `%${keyword}%` } },
                { notes: { [Op.like]: `%${keyword}%` } },
                { fee: { [Op.like]: `%${keyword}%` } },
                { totalPayable: { [Op.like]: `%${keyword}%` } },
                { exchangeRate: { [Op.like]: `%${keyword}%` } },
                { feeDetails: { [Op.like]: `%${keyword}%` } },
                Sequelize.where(
                    Sequelize.fn('LOWER', Sequelize.col('`user`.`username`')),
                    { [Op.like]: `%${lowerKeyword}%` }
                ),
                Sequelize.where(
                    Sequelize.fn('LOWER', Sequelize.col('`user`.`email`')),
                    { [Op.like]: `%${lowerKeyword}%` }
                ),
                Sequelize.where(
                    Sequelize.fn('LOWER', Sequelize.col('`user`.`userId`')),
                    { [Op.like]: `%${lowerKeyword}%` }
                )
            ];
        }

        const { count, rows } = await TransactionHistoryModel.findAndCountAll({
            where,
            include: [{
                model: UserRegistration,
                as: 'user',
                attributes: ['userId', 'username', 'email', 'mobile'],
                required: false
            }],
            order: [["createdAt", "DESC"]],
            limit: limitNum,
            offset
        });

        return response(req, res, { total: count, page: pageNum, perPage: limitNum, transactions: rows }, 'Failed airtime transactions fetched successfully', 200);
    } catch (err) {
        console.error('Failed airtime list error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// List FAILED Electricity top-ups (transactionType = 2, transactionStatus = 2)
const listFailedElectricityTopups = async (req: any, res: any): Promise<any> => {
    try {
        const { page = 1, limit = 10, startDate, endDate, keyword } = req.body || {};

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        const where: any = { transactionType: 2, transactionStatus: 2 };

        if (startDate && endDate) {
            where.createdAt = {
                [Op.between]: [new Date(startDate + ' 00:00:00' as string), new Date(endDate + ' 23:59:59' as string)]
            };
        } else if (startDate) {
            where.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00' as string) };
        } else if (endDate) {
            where.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59' as string) };
        }

        if (keyword) {
            const lowerKeyword = keyword.toLowerCase();
            where[Op.or] = [
                { transactionRef: { [Op.like]: `%${keyword}%` } },
                { userId: { [Op.like]: `%${keyword}%` } },
                { transactionType: { [Op.like]: `%${keyword}%` } },
                { mno: { [Op.like]: `%${keyword}%` } },
                { currency: { [Op.like]: `%${keyword}%` } },
                { mobile: { [Op.like]: `%${keyword}%` } },
                { meterNumber: { [Op.like]: `%${keyword}%` } },
                { countryCode: { [Op.like]: `%${keyword}%` } },
                { amount: { [Op.like]: `%${keyword}%` } },
                { transactionDescription: { [Op.like]: `%${keyword}%` } },
                { transactionStatus: { [Op.like]: `%${keyword}%` } },
                { discount: { [Op.like]: `%${keyword}%` } },
                { message: { [Op.like]: `%${keyword}%` } },
                { rechargeData: { [Op.like]: `%${keyword}%` } },
                { notes: { [Op.like]: `%${keyword}%` } },
                { fee: { [Op.like]: `%${keyword}%` } },
                { totalPayable: { [Op.like]: `%${keyword}%` } },
                { exchangeRate: { [Op.like]: `%${keyword}%` } },
                { feeDetails: { [Op.like]: `%${keyword}%` } },
                Sequelize.where(
                    Sequelize.fn('LOWER', Sequelize.col('`user`.`username`')),
                    { [Op.like]: `%${lowerKeyword}%` }
                ),
                Sequelize.where(
                    Sequelize.fn('LOWER', Sequelize.col('`user`.`email`')),
                    { [Op.like]: `%${lowerKeyword}%` }
                ),
                Sequelize.where(
                    Sequelize.fn('LOWER', Sequelize.col('`user`.`userId`')),
                    { [Op.like]: `%${lowerKeyword}%` }
                )
            ];
        }

        const { count, rows } = await TransactionHistoryModel.findAndCountAll({
            where,
            include: [{
                model: UserRegistration,
                as: 'user',
                attributes: ['userId', 'username', 'email', 'mobile'],
                required: false
            }],
            order: [["createdAt", "DESC"]],
            limit: limitNum,
            offset
        });

        return response(req, res, { total: count, page: pageNum, perPage: limitNum, transactions: rows }, 'Failed electricity transactions fetched successfully', 200);
    } catch (err) {
        console.error('Failed electricity list error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

const updateAirtimeElectricityStatus = async (req: any, res: any): Promise<any> => {
    try {
        const { transactionId, newStatus, note } = req.body || {};
        if (!transactionId || !newStatus) {
            return response(req, res, [], 'transactionId and newStatus are required', 400);
        }

        // Map allowed human statuses to numeric codes
        const allowedMap: Record<string, number> = {
            PENDING: 0,
            SUCCESS: 3,
            FAILED: 2,
            REFUND: 4,
            COMPLETED: 3,
            CANCELLED: 6 // distinct code for Cancelled
        };
        const upper = String(newStatus).toUpperCase();
        if (!allowedMap.hasOwnProperty(upper)) {
            return response(req, res, [], `newStatus must be one of ${Object.keys(allowedMap).join(', ')}`, 400);
        }

        const txn = await TransactionHistoryModel.findOne({
            where: { id: transactionId },
            include: [{
                model: UserRegistration,
                as: 'user',
                attributes: ['username', 'email', 'userId']
            }]
        });

        if (!txn) {
            return response(req, res, [], 'Transaction not found', 404);
        }

        const previousStatus = (txn as any).transactionStatus;
        (txn as any).transactionStatus = allowedMap[upper];
        
        if(allowedMap[upper] == 4 || allowedMap[upper] == 6){
            (txn as any).payment_fullfillment_status = 7;
            (txn as any).payment_gateway_status = 7;
        }

        if(allowedMap[upper] == 3){
            (txn as any).payment_fullfillment_status = 1;
            (txn as any).payment_gateway_status = 5;
        }

        if (note && String(note).trim()) {
            (txn as any).notes = String(note).trim();
        }
        await (txn as any).save();

        // Audit trail
        const actor = (req as any)?.authUser;
        await AuditTrail.create({
            entityType: 'AIRTIME_ELECTRICITY',
            entityId: String(transactionId),
            action: 'STATUS_UPDATE',
            previousStatus: String(previousStatus),
            newStatus: upper,
            reason: note || null,
            performedByUserId: actor?.get ? actor.get('userId') : null,
            performedByUsername: actor?.get ? actor.get('username') : null,
            metadata: { transactionRef: (txn as any).get('transactionRef') }
        });

        // Prepare email
        const user: any = (txn as any).get('user');
        const recipientEmail = user ? user.get('email') : undefined;
        const txnRef = (txn as any).get('transactionRef');
        const amount = (txn as any).get('amount');
        const currency = (txn as any).get('currency');
        const statusLabel = upper === 'SUCCESS' ? 'SUCCESS' : upper;

        if (recipientEmail) {
            const mailSubject = statusLabel === 'SUCCESS' ? 'Top-up Successful' : (statusLabel === 'CANCELLED' ? 'Top-up Cancelled' : `Top-up ${statusLabel}`);
            const mailBody = `
                <p>Dear ${user.get('username') || 'Customer'},</p>
                <p>Your top-up with reference <strong>${txnRef}</strong> has been updated to <strong>${statusLabel}</strong>.</p>
                <p>Amount: <strong>${amount} ${currency || ''}</strong></p>
                ${note ? `<p>Note: ${String(note)}</p>` : ''}
                <p>Thank you,<br/>Senditoo Team</p>
            `;
            try { await sendOTPEmail(recipientEmail, { mailSubject, mailBody }); } catch (e) { console.error('Email send failed:', e); }
        }

        return response(req, res, [{ transactionId, previousStatus, newStatus: upper, note: note || null }], 'Transaction status updated', 200);
    } catch (err) {
        console.error('updateAirtimeElectricityStatus error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// Helpers for simple refund processing stub
const processGatewayRefund = async (amount: any, currency: any, paymentRef: any): Promise<{ success: boolean; reference?: string; message?: string }> => {
    try {
        // TODO: Integrate real gateway; for now, simulate immediate success
        return { success: true, reference: `R-${Date.now()}` };
    } catch (e: any) {
        return { success: false, message: e?.message || 'Refund processing failed' };
    }
}

// Cancel a failed top-up (mark as cancelled via audit in notes)
const cancelAirtimeElectricityTopup = async (req: any, res: any): Promise<any> => {
    try {
        const { transactionId, reason } = req.body || {};
        if (!transactionId) {
            return response(req, res, [], 'transactionId is required', 400);
        }

        const txn = await TransactionHistoryModel.findOne({ where: { id: transactionId }, include: [{ model: UserRegistration, as: 'user', attributes: ['username', 'email'] }] });
        if (!txn) return response(req, res, [], 'Transaction not found', 404);

        // Only allow cancel when failed (2)
        if (Number((txn as any).transactionStatus) !== 2) {
            return response(req, res, [], 'Only FAILED transactions can be cancelled', 400);
        }

        const actor = (req as any)?.authUser;
        const actorId = actor?.get ? actor.get('userId') : undefined;
        const actorName = actor?.get ? actor.get('username') : 'Admin';
        const prevNotes = String((txn as any).notes || '').trim();
        const stamp = new Date().toISOString();
        const append = `[CANCELLED at ${stamp} by ${actorName}${actorId ? ` (${actorId})` : ''}${reason ? ` | Reason: ${reason}` : ''}]`;
        (txn as any).notes = prevNotes ? `${prevNotes}\n${append}` : append;
        // Set cancelled status (6)
        (txn as any).transactionStatus = 6;
        await (txn as any).save();

        // Audit trail
        await AuditTrail.create({
            entityType: 'AIRTIME_ELECTRICITY',
            entityId: String(transactionId),
            action: 'CANCEL',
            previousStatus: 'FAILED',
            newStatus: 'CANCELLED',
            reason: reason || null,
            performedByUserId: actorId || null,
            performedByUsername: actorName || null,
            metadata: { transactionRef: (txn as any).get('transactionRef') }
        });

        // Notify customer
        const user: any = (txn as any).get('user');
        const email = user?.get ? user.get('email') : undefined;
        if (email) {
            const mailSubject = 'Top-up Cancelled';
            const mailBody = `<p>Dear ${user.get('username') || 'Customer'},</p><p>Your top-up ${String((txn as any).get('transactionRef') || '')} has been marked as <strong>CANCELLED</strong>. ${reason ? `Reason: ${reason}` : ''}</p>`;
            try { await sendOTPEmail(email, { mailSubject, mailBody }); } catch { }
        }

        return response(req, res, [{ transactionId, status: 'CANCELLED' }], 'Transaction cancelled (audit recorded)', 200);
    } catch (err) {
        console.error('cancelAirtimeElectricityTopup error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// Request refund for airtime/electricity (must be CANCELLED (6)) -> sets status to 5 (RefundRequested)
const requestRefundAirtimeElectricity = async (req: any, res: any): Promise<any> => {
    try {
        const { transactionId, transactionType, reason } = req.body || {};
        if (!transactionId) return response(req, res, [], 'transactionId is required', 400);

        const actor = (req as any)?.authUser;
        const actorId = actor?.get ? actor.get('userId') : undefined;
        const actorName = actor?.get ? actor.get('username') : 'Admin';
        const stamp = new Date().toISOString();

        // If transactionType === 3 -> treat as send-money (Transaction.txnId)
        if (String(transactionType) === '3') {
            const txn = await Transaction.findOne({ where: { txnId: String(transactionId) } });
            if (!txn) return response(req, res, [], 'Send money transaction not found', 404);

            const prevStatus = String((txn as any).status || '');
            const prevNotes = String((txn as any).notes || '').trim();
            const append = `[REFUND_INITIATED at ${stamp} by ${actorName}${actorId ? ` (${actorId})` : ''}${reason ? ` | Reason: ${reason}` : ''}]`;
            (txn as any).notes = prevNotes ? `${prevNotes}\n${append}` : append;
            (txn as any).status = 'REFUND_INITIATED';
            (txn as any).payment_gateway_status = 7; //Refund Requested
            (txn as any).payment_fullfillment_status = 7; //Refunded Requested
            await (txn as any).save();

            await AuditTrail.create({
                entityType: 'SEND_MONEY',
                entityId: String(transactionId),
                action: 'STATUS_UPDATE',
                previousStatus: prevStatus || null,
                newStatus: 'REFUND_INITIATED',
                reason: reason || null,
                performedByUserId: actorId || null,
                performedByUsername: actorName || null,
                metadata: {}
            });

            const partnerEmail = process.env.PARTNER_REFUND_EMAIL;
            if (partnerEmail) {
                const mailSubject = 'Refund Requested - Send Money';
                const mailBody = `<p>Refund requested for send money txn ${String(transactionId)}.</p>`;
                try { await sendOTPEmail(partnerEmail, { mailSubject, mailBody }); } catch { }
            }

            return response(req, res, [{ txnId: transactionId }], 'Send money refund requested (awaiting approval)', 200);
        }

        // Otherwise treat as top-up id (TransactionHistoryModel.id)
        const txn = await TransactionHistoryModel.findOne({ where: { id: transactionId } });
        if (!txn) return response(req, res, [], 'Transaction not found', 404);

        const statusNum = Number((txn as any).transactionStatus);
        if (statusNum !== 6) { // Only cancelled can request refund per latest flow
            return response(req, res, [], 'Only CANCELLED transactions can be requested for refund', 400);
        }

        const prevNotes = String((txn as any).notes || '').trim();
        const append = `[REFUND_INITIATED at ${stamp} by ${actorName}${actorId ? ` (${actorId})` : ''}${reason ? ` | Reason: ${reason}` : ''}]`;
        (txn as any).notes = prevNotes ? `${prevNotes}\n${append}` : append;
        // Set refund requested status (5)
        (txn as any).transactionStatus = 5;
        (txn as any).payment_gateway_status = 7; //Refund Requested
        (txn as any).payment_fullfillment_status = 7; // Refunded Requested
        await (txn as any).save();

        // Audit trail
        await AuditTrail.create({
            entityType: 'AIRTIME_ELECTRICITY',
            entityId: String(transactionId),
            action: 'STATUS_UPDATE',
            previousStatus: 'CANCELLED',
            newStatus: 'REFUND_INITIATED',
            reason: reason || null,
            performedByUserId: actorId || null,
            performedByUsername: actorName || null,
            metadata: { transactionRef: (txn as any).get('transactionRef') }
        });

        // Optional notify fulfilment partner
        const partnerEmail = process.env.PARTNER_REFUND_EMAIL;
        if (partnerEmail) {
            const mailSubject = 'Refund Requested - Top-up';
            const mailBody = `<p>Refund requested for transaction ${String((txn as any).get('transactionRef') || transactionId)}.</p>`;
            try { await sendOTPEmail(partnerEmail, { mailSubject, mailBody }); } catch { }
        }

        return response(req, res, [{ transactionId }], 'Refund requested (awaiting approval)', 200);
    } catch (err) {
        console.error('requestRefundAirtimeElectricity error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// List Refund Request top-ups (transactionStatus = 5)
// ...existing code...
// List Refund Request top-ups (transactionStatus = 5) - extended to include send-money (transactionType = 3)
const listRefundRequestTopups = async (req: any, res: any): Promise<any> => {
    try {
        const { page = 1, limit = 10, startDate, endDate, keyword, type } = req.body || {};

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        // type filter handling (accepts 1,2,3 or "TOPUP"/"SEND")
        const rawType = type !== undefined && type !== null ? String(type).trim().toUpperCase() : undefined;
        const numericType = rawType && /^[1-3]$/.test(rawType) ? Number(rawType) : undefined;
        const wantSend = rawType === undefined || rawType === '' || rawType === 'SEND' || rawType === 'SEND_MONEY' || numericType === 3;
        const wantTopup = rawType === undefined || rawType === '' || rawType === 'TOPUP' || rawType === 'TOPUPS' || numericType === 1 || numericType === 2;

        // Build where for top-ups (TransactionHistoryModel) where refund requested = 5
        const whereTopup: any = { payment_gateway_status: 7 };
        if (startDate && endDate) {
            whereTopup.createdAt = { [Op.between]: [new Date(startDate + ' 00:00:00'), new Date(endDate + ' 23:59:59')] };
        } else if (startDate) {
            whereTopup.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00') };
        } else if (endDate) {
            whereTopup.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59') };
        }
        if (numericType === 1 || numericType === 2) {
            whereTopup.transactionType = numericType;
        }
        if (keyword) {
            whereTopup[Op.or] = [
                { transactionRef: { [Op.like]: `%${keyword}%` } },
                { paymentRef: { [Op.like]: `%${keyword}%` } },
                { mno: { [Op.like]: `%${keyword}%` } },
                { transactionDescription: { [Op.like]: `%${keyword}%` } },
                { notes: { [Op.like]: `%${keyword}%` } },
                { amount: { [Op.like]: `%${keyword}%` } },
                { mobile: { [Op.like]: `%${keyword}%` } },
                { meterNumber: { [Op.like]: `%${keyword}%` } },
                { countryCode: { [Op.like]: `%${keyword}%` } },
                { currency: { [Op.like]: `%${keyword}%` } },
                { transactionType: { [Op.like]: `%${keyword}%` } },
                { transactionStatus: { [Op.like]: `%${keyword}%` } },
                { discount: { [Op.like]: `%${keyword}%` } },
                { message: { [Op.like]: `%${keyword}%` } },
                { rechargeData: { [Op.like]: `%${keyword}%` } },
                { fee: { [Op.like]: `%${keyword}%` } },
                { totalPayable: { [Op.like]: `%${keyword}%` } },
                { exchangeRate: { [Op.like]: `%${keyword}%` } },
                { feeDetails: { [Op.like]: `%${keyword}%` } },
            ];
        }

        // Build where for send-money (Transaction) where status = REFUND_REQUESTED
        const whereSend: any = { payment_gateway_status: 7 };
        if (startDate && endDate) {
            whereSend.createdAt = { [Op.between]: [new Date(startDate + ' 00:00:00'), new Date(endDate + ' 23:59:59')] };
        } else if (startDate) {
            whereSend.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00') };
        } else if (endDate) {
            whereSend.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59') };
        }
        if (keyword) {
            whereSend[Op.or] = [
                { txnId: { [Op.like]: `%${keyword}%` } },
                { notes: { [Op.like]: `%${keyword}%` } },
                { sendAmountCurrency: { [Op.like]: `%${keyword}%` } },
                { receivedAmountCurrency: { [Op.like]: `%${keyword}%` } }
            ];
        }

        // Fetch both sets conditionally
        const fetches: Promise<any>[] = [];
        if (wantTopup) {
            fetches.push(
                TransactionHistoryModel.findAll({
                    where: whereTopup,
                    include: [{
                        model: UserRegistration,
                        as: 'user',
                        attributes: ['userId', 'username', 'email', 'mobile']
                    }],
                    order: [["createdAt", "DESC"]]
                })
            );
        } else {
            fetches.push(Promise.resolve([]));
        }

        if (wantSend) {
            fetches.push(
                Transaction.findAll({
                    where: whereSend,
                    include: [
                        {
                            model: UserRegistration,
                            as: 'sender',
                            attributes: ['userId', 'username', 'firstname', 'lastname', 'email', 'mobile', 'usertype'],
                            required: false
                        },
                        {
                            model: Recipient,
                            as: 'recipient',
                            attributes: ['id', 'firstName', 'lastName', 'mobile', 'city'],
                            required: false
                        }
                    ],
                    order: [["createdAt", "DESC"]]
                })
            );
        } else {
            fetches.push(Promise.resolve([]));
        }

        const [topupRows, sendRows] = await Promise.all(fetches);

        // Fetch audit trail initiators for both sets
        const topupIds = (topupRows || []).map((t: any) => String(t.get ? t.get('id') : t.id));
        const sendTxIds = (sendRows || []).map((s: any) => String(s.get ? s.get('txnId') : s.txnId));

        const [topupInitiateTrails, sendInitiateTrails] = await Promise.all([
            (AuditTrail as any).findAll({ where: { entityType: 'AIRTIME_ELECTRICITY', action: 'REFUND_REQUEST', entityId: { [Op.in]: topupIds.length ? topupIds : ['__none__'] } }, order: [["createdAt", "DESC"]] }),
            (AuditTrail as any).findAll({ where: { entityType: 'SEND_MONEY', action: 'REFUND_REQUEST', entityId: { [Op.in]: sendTxIds.length ? sendTxIds : ['__none__'] } }, order: [["createdAt", "DESC"]] })
        ]);

        const latestByEntity = (rows: any[]) => {
            const map: Record<string, any> = {};
            for (const r of rows) {
                const id = r.get ? r.get('entityId') : r.entityId;
                if (!map[id]) map[id] = r;
            }
            return map;
        };
        const topupInitById = latestByEntity(topupInitiateTrails || []);
        const sendInitByTxn = latestByEntity(sendInitiateTrails || []);

        const performerIds = Array.from(new Set([
            ...Object.values(topupInitById).map((t: any) => (t.get ? t.get('performedByUserId') : t.performedByUserId)).filter(Boolean),
            ...Object.values(sendInitByTxn).map((t: any) => (t.get ? t.get('performedByUserId') : t.performedByUserId)).filter(Boolean)
        ] as string[]));
        const performers: Record<string, { usertype: string | null, firstname: string | null, lastname: string | null, username: string | null }> = {};
        if (performerIds.length) {
            const rows = await UserRegistration.findAll({ where: { userId: { [Op.in]: performerIds } }, attributes: ['userId', 'usertype', 'firstname', 'lastname', 'username'] });
            for (const p of rows) {
                const uid = (p as any).get ? (p as any).get('userId') : (p as any).userId;
                performers[uid] = {
                    usertype: (p as any).get ? (p as any).get('usertype') : (p as any).usertype,
                    firstname: (p as any).get ? (p as any).get('firstname') : (p as any).firstname,
                    lastname: (p as any).get ? (p as any).get('lastname') : (p as any).lastname,
                    username: (p as any).get ? (p as any).get('username') : (p as any).username,
                };
            }
        }

        // Map into unified shape with initiator info
        const mappedTopup = (topupRows || []).map((t: any) => {
            const idStr = t.get ? String(t.get('id')) : String(t.id);
            const init = topupInitById[idStr];
            const user = t.get ? t.get('user') : t.user;
            const initiatedByUserId = init ? (init.get ? init.get('performedByUserId') : init.performedByUserId) : (user ? user.userId : null);
            const initiatedByUsername = init ? (init.get ? init.get('performedByUsername') : init.performedByUsername) : (user ? user.username : null);
            const perf = initiatedByUserId ? performers[initiatedByUserId] : undefined;
            const initiatedByFirstName = perf ? perf.firstname : (user ? user.firstname : null);
            const initiatedByLastName = perf ? perf.lastname : (user ? user.lastname : null);
            const initiatedByRole = perf ? perf.usertype : (user ? user.usertype : null);
            const initiatedByName = [initiatedByFirstName, initiatedByLastName].filter(Boolean).join(' ').trim() || initiatedByUsername || null;
            return ({
                id: idStr,
                source: 'TOPUP',
                transactionType: Number(t.get ? t.get('transactionType') : t.transactionType) || null,
                txnId: t.get ? (t.get('txnId') || t.get('transactionRef')) : (t.txnId || t.transactionRef),
                mno: t.get ? t.get('mno') : t.mno,
                meterNumber: t.get ? t.get('meterNumber') : t.meterNumber,
                status: t.get ? String(t.get('transactionStatus')) : String(t.transactionStatus),
                amount: t.get ? t.get('amount') : t.amount,
                currency: t.get ? t.get('currency') : t.currency,
                user: t.get ? t.get('user') : t.user,
                notes: t.get ? t.get('notes') : t.notes,
                recipient: null,
                sender: null,
                mobile: t.get ? t.get('mobile') : t.mobile,
                createdAt: t.get ? t.get('createdAt') : t.createdAt,
                initiatedByUserId,
                initiatedByUsername,
                initiatedByFirstName,
                initiatedByLastName,
                initiatedByRole,
                initiatedByName
            });
        });

        const mappedSend = (sendRows || []).map((s: any) => {
            const txnId = s.get ? s.get('txnId') : s.txnId;
            const init = sendInitByTxn[txnId];
            const sender = s.get ? s.get('sender') : s.sender;
            const initiatedByUserId = init ? (init.get ? init.get('performedByUserId') : init.performedByUserId) : (sender ? sender.userId : null);
            const initiatedByUsername = init ? (init.get ? init.get('performedByUsername') : init.performedByUsername) : (sender ? sender.username : null);
            const perf = initiatedByUserId ? performers[initiatedByUserId] : undefined;
            const initiatedByFirstName = perf ? perf.firstname : (sender ? sender.firstname : null);
            const initiatedByLastName = perf ? perf.lastname : (sender ? sender.lastname : null);
            const initiatedByRole = perf ? perf.usertype : (sender ? sender.usertype : null);
            const initiatedByName = [initiatedByFirstName, initiatedByLastName].filter(Boolean).join(' ').trim() || initiatedByUsername || null;
            return ({
                id: txnId,
                source: 'SEND_MONEY',
                transactionType: 3,
                txnId,
                mno: null,
                meterNumber: null,
                status: s.get ? s.get('status') : s.status,
                amount: s.get ? s.get('sendAmount') : s.sendAmount,
                currency: s.get ? s.get('sendAmountCurrency') : s.sendAmountCurrency,
                sender,
                recipient: s.get ? s.get('recipient') : s.recipient,
                notes: s.get ? s.get('notes') : s.notes,
                mobile: s.get ? (s.get('sender') && s.get('sender').mobile) : (s.sender ? s.sender.mobile : null),
                createdAt: s.get ? s.get('createdAt') : s.createdAt,
                initiatedByUserId,
                initiatedByUsername,
                initiatedByFirstName,
                initiatedByLastName,
                initiatedByRole,
                initiatedByName
            });
        });

        // Combine, sort by createdAt desc
        const combined = [...mappedTopup, ...mappedSend].sort((a, b) => {
            const da = new Date(a.createdAt).getTime();
            const db = new Date(b.createdAt).getTime();
            return db - da;
        });

        const total = combined.length;
        const pageItems = combined.slice(offset, offset + limitNum);

        return response(req, res, { total, page: pageNum, perPage: limitNum, transactions: pageItems }, 'Refund request transactions fetched successfully', 200);
    } catch (err) {
        console.error('listRefundRequestTopups error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// Approve refund for airtime/electricity (must be different approver)
const approveRefundAirtimeElectricity = async (req: any, res: any): Promise<any> => {
    try {
        const { transactionId, transactionType } = req.body || {};
        if (!transactionId) return response(req, res, [], 'transactionId is required', 400);

        // Approve send-money refund (transactionType === 3)
        if (String(transactionType) === '3') {
            const txn = await Transaction.findOne({ where: { txnId: String(transactionId) } });
            if (!txn) return response(req, res, [], 'Send money transaction not found', 404);

            const notes: string = String((txn as any).notes || '');
            const requestedByMatch = notes.match(/\[REFUND_INITIATED[^\]]*by\s([^\(\]]+)(?:\s\(([^\)]+)\))?/i);
            const requestedById = requestedByMatch && requestedByMatch[2] ? requestedByMatch[2] : undefined;
            const approver = (req as any)?.authUser;
            const approverId = approver?.get ? approver.get('userId') : undefined;
            const approverName = approver?.get ? approver.get('username') : 'Approver';
            if (requestedById && approverId && requestedById === approverId) {
                return response(req, res, [], 'Approver must be different from requester', 400);
            }

            // Update status to REFUND_APPROVED
            (txn as any).status = 'REFUND_APPROVED';
            const prevNotes = String((txn as any).notes || '').trim();
            const stamp = new Date().toISOString();
            const append = `[REFUND_APPROVED at ${stamp} by ${approverName}${approverId ? ` (${approverId})` : ''}]`;
            (txn as any).notes = prevNotes ? `${prevNotes}\n${append}` : append;
            (txn as any).payment_gateway_status = 6; //Refunded
            (txn as any).payment_fullfillment_status = 6; //Refunded
            await (txn as any).save();

            // Audit trail
            await AuditTrail.create({
                entityType: 'SEND_MONEY',
                entityId: String(transactionId),
                action: 'REFUND_APPROVE',
                previousStatus: 'REFUND_INITIATED',
                newStatus: 'REFUND_APPROVED',
                performedByUserId: approverId || null,
                performedByUsername: approverName || null,
                metadata: {}
            });

            return response(req, res, [{ txnId: transactionId, newStatus: 'REFUND_APPROVED' }], 'Send money refund approved', 200);
        }

        // Otherwise approve top-up refund (existing behaviour)
        const txn = await TransactionHistoryModel.findOne({ where: { id: transactionId }, include: [{ model: UserRegistration, as: 'user', attributes: ['username', 'email'] }] });
        if (!txn) return response(req, res, [], 'Transaction not found', 404);

        const notes: string = String((txn as any).notes || '');
        const requestedByMatch = notes.match(/\[REFUND_REQUESTED[^\]]*by\s([^\(\]]+)(?:\s\(([^\)]+)\))?/i);
        const requestedById = requestedByMatch && requestedByMatch[2] ? requestedByMatch[2] : undefined;
        const approver = (req as any)?.authUser;
        const approverId = approver?.get ? approver.get('userId') : undefined;
        const approverName = approver?.get ? approver.get('username') : 'Approver';
        if (requestedById && approverId && requestedById === approverId) {
            return response(req, res, [], 'Approver must be different from requester', 400);
        }

        // Process refund via gateway stub
        const amount = (txn as any).get('amount');
        const currency = (txn as any).get('currency');
        const paymentRef = (txn as any).get('paymentRef');
        const result = await processGatewayRefund(amount, currency, paymentRef);
        if (!result.success) {
            return response(req, res, [], result.message || 'Refund processing failed', 502);
        }

        // Mark as refunded
        (txn as any).transactionStatus = 4; // REFUND
        const prevNotes = String((txn as any).notes || '').trim();
        const stamp = new Date().toISOString();
        const append = `[REFUND_APPROVED at ${stamp} by ${approverName}${approverId ? ` (${approverId})` : ''}${result.reference ? ` | Ref: ${result.reference}` : ''}]`;
        (txn as any).notes = prevNotes ? `${prevNotes}\n${append}` : append;
        (txn as any).payment_gateway_status = 6; //Refunded
        (txn as any).payment_fullfillment_status = 6; //Refundeded
        await (txn as any).save();

        // Audit trail
        await AuditTrail.create({
            entityType: 'AIRTIME_ELECTRICITY',
            entityId: String(transactionId),
            action: 'REFUND_APPROVE',
            previousStatus: 'REFUND_REQUESTED',
            newStatus: 'REFUND',
            performedByUserId: approverId || null,
            performedByUsername: approverName || null,
            metadata: { refundReference: result.reference, paymentRef }
        });

        // Notify customer
        const user: any = (txn as any).get('user');
        const email = user?.get ? user.get('email') : undefined;
        if (email) {
            const mailSubject = 'Top-up Refunded';
            const mailBody = `<p>Dear ${user.get('username') || 'Customer'},</p><p>Your top-up ${String((txn as any).get('transactionRef') || '')} has been refunded.</p>`;
            try { await sendOTPEmail(email, { mailSubject, mailBody }); } catch {}
        }

        return response(req, res, [{ transactionId, refundReference: result.reference }], 'Refund approved and processed', 200);
    } catch (err) {
        console.error('approveRefundAirtimeElectricity error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};


// Approve refund for airtime/electricity (must be different approver)
const rejectRefundTransaction = async (req: any, res: any): Promise<any> => {
    try {
        const { transactionId, transactionType } = req.body || {};
        if (!transactionId) return response(req, res, [], 'transactionId is required', 400);

        // Approve send-money refund (transactionType === 3)
        if (String(transactionType) === '3') {
            const txn = await Transaction.findOne({ where: { txnId: String(transactionId) } });
            if (!txn) return response(req, res, [], 'Send money transaction not found', 404);

            const notes: string = String((txn as any).notes || '');
            const requestedByMatch = notes.match(/\[REFUND_INITIATED[^\]]*by\s([^\(\]]+)(?:\s\(([^\)]+)\))?/i);
            const requestedById = requestedByMatch && requestedByMatch[2] ? requestedByMatch[2] : undefined;
            const approver = (req as any)?.authUser;
            const approverId = approver?.get ? approver.get('userId') : undefined;
            const approverName = approver?.get ? approver.get('username') : 'Approver';
            if (requestedById && approverId && requestedById === approverId) {
                return response(req, res, [], 'Approver must be different from requester', 400);
            }

            // Update status to REFUND_REJECTED
            (txn as any).status = 'REFUND_REJECTED';
            const prevNotes = String((txn as any).notes || '').trim();
            const stamp = new Date().toISOString();
            const append = `[REFUND_REJECTED at ${stamp} by ${approverName}${approverId ? ` (${approverId})` : ''}]`;
            (txn as any).notes = prevNotes ? `${prevNotes}\n${append}` : append;
            (txn as any).payment_gateway_status = 12; //Refund Rejected
            (txn as any).payment_fullfillment_status = 12; //Refund Rejected
            await (txn as any).save();

            // Audit trail
            await AuditTrail.create({
                entityType: 'SEND_MONEY',
                entityId: String(transactionId),
                action: 'CANCEL',
                previousStatus: 'REFUND_INITIATED',
                newStatus: 'REFUND_REJECTED',
                performedByUserId: approverId || null,
                performedByUsername: approverName || null,
                metadata: {}
            });

            return response(req, res, [{ txnId: transactionId, newStatus: 'REFUND_APPROVED' }], 'Send money refund approved', 200);
        }

        // Otherwise approve top-up refund (existing behaviour)
        const txn = await TransactionHistoryModel.findOne({ where: { id: transactionId }, include: [{ model: UserRegistration, as: 'user', attributes: ['username', 'email'] }] });
        if (!txn) return response(req, res, [], 'Transaction not found', 404);

        const notes: string = String((txn as any).notes || '');
        const requestedByMatch = notes.match(/\[REFUND_REQUESTED[^\]]*by\s([^\(\]]+)(?:\s\(([^\)]+)\))?/i);
        const requestedById = requestedByMatch && requestedByMatch[2] ? requestedByMatch[2] : undefined;
        const approver = (req as any)?.authUser;
        const approverId = approver?.get ? approver.get('userId') : undefined;
        const approverName = approver?.get ? approver.get('username') : 'Approver';
        if (requestedById && approverId && requestedById === approverId) {
            return response(req, res, [], 'Approver must be different from requester', 400);
        }

        // Process refund via gateway stub
        const amount = (txn as any).get('amount');
        const currency = (txn as any).get('currency');
        const paymentRef = (txn as any).get('paymentRef');
        const result = await processGatewayRefund(amount, currency, paymentRef);
        if (!result.success) {
            return response(req, res, [], result.message || 'Refund processing failed', 502);
        }

        // Mark as refunded
        (txn as any).transactionStatus = 4; // REFUND
        const prevNotes = String((txn as any).notes || '').trim();
        const stamp = new Date().toISOString();
        const append = `[REFUND_REJECTED at ${stamp} by ${approverName}${approverId ? ` (${approverId})` : ''}${result.reference ? ` | Ref: ${result.reference}` : ''}]`;
        (txn as any).notes = prevNotes ? `${prevNotes}\n${append}` : append;
        (txn as any).payment_gateway_status = 12; //Refund Rejected
        (txn as any).payment_fullfillment_status = 12; //Refund Rejected
        await (txn as any).save();

        // Audit trail
        await AuditTrail.create({
            entityType: 'AIRTIME_ELECTRICITY',
            entityId: String(transactionId),
            action: 'CANCEL',
            previousStatus: 'REFUND_REQUESTED',
            newStatus: 'REFUND',
            performedByUserId: approverId || null,
            performedByUsername: approverName || null,
            metadata: { refundReference: result.reference, paymentRef }
        });

        // Notify customer
        const user: any = (txn as any).get('user');
        const email = user?.get ? user.get('email') : undefined;
        if (email) {
            const mailSubject = 'Top-up Refun Rejected';
            const mailBody = `<p>Dear ${user.get('username') || 'Customer'},</p><p>Your top-up ${String((txn as any).get('transactionRef') || '')} has been refund rejected.</p>`;
            try { await sendOTPEmail(email, { mailSubject, mailBody }); } catch {}
        }

        return response(req, res, [{ transactionId, refundReference: result.reference }], 'Refund approved and processed', 200);
    } catch (err) {
        console.error('approveRefundAirtimeElectricity error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// Request refund for Send Money
const requestRefundSendMoney = async (req: any, res: any): Promise<any> => {
    try {
        const { txnId, reason } = req.body || {};
        if (!txnId) return response(req, res, [], 'txnId is required', 400);
        const txn = await Transaction.findOne({ where: { txnId } });
        if (!txn) return response(req, res, [], 'Send money transaction not found', 404);

        const status = String((txn as any).status || '');
        if (!['PENDING_PAYMENT', 'PAYMENT_CONFIRMED', 'FAILED_PAYMENT'].includes(status)) {
            // proceed; any state can be refunded after review depending on business rules
        }

        const actor = (req as any)?.authUser;
        const actorId = actor?.get ? actor.get('userId') : undefined;
        const actorName = actor?.get ? actor.get('username') : 'Admin';
        const prevNotes = String((txn as any).notes || '').trim();
        const stamp = new Date().toISOString();
        const append = `[REFUND_REQUESTED at ${stamp} by ${actorName}${actorId ? ` (${actorId})` : ''}${reason ? ` | Reason: ${reason}` : ''}]`;
        (txn as any).notes = prevNotes ? `${prevNotes}\n${append}` : append;
        // Set status to REFUND_REQUESTED
        (txn as any).status = 'REFUND_REQUESTED';
        
        await (txn as any).save();

        // Audit trail
        await AuditTrail.create({
            entityType: 'SEND_MONEY',
            entityId: String(txnId),
            action: 'REFUND_REQUEST',
            previousStatus: String(status),
            newStatus: 'REFUND_REQUESTED',
            reason: reason || null,
            performedByUserId: actorId || null,
            performedByUsername: actorName || null,
            metadata: {}
        });

        const partnerEmail = process.env.PARTNER_REFUND_EMAIL;
        if (partnerEmail) {
            const mailSubject = 'Refund Requested - Send Money';
            const mailBody = `<p>Refund requested for send money txn ${txnId}.</p>`;
            try { await sendOTPEmail(partnerEmail, { mailSubject, mailBody }); } catch { }
        }

        return response(req, res, [{ txnId }], 'Refund requested (awaiting approval)', 200);
    } catch (err) {
        console.error('requestRefundSendMoney error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// Initiate refund for Send Money (move from REFUND_REQUESTED -> REFUND_INITIATED)
const initiateRefundSendMoney = async (req: any, res: any): Promise<any> => {
    try {
        const { txnId, reason } = req.body || {};
        if (!txnId) return response(req, res, [], 'txnId is required', 400);
        const txn = await Transaction.findOne({ where: { txnId } });
        if (!txn) return response(req, res, [], 'Send money transaction not found', 404);

        const currentStatus = String((txn as any).status || '');
        if (currentStatus !== 'REFUND_REQUESTED') {
            return response(req, res, [], 'Only REFUND_REQUESTED transactions can be initiated', 400);
        }

        const actor = (req as any)?.authUser;
        const actorId = actor?.get ? actor.get('userId') : undefined;
        const actorName = actor?.get ? actor.get('username') : 'Operator';
        const prevNotes = String((txn as any).notes || '').trim();
        const stamp = new Date().toISOString();
        const append = `[REFUND_INITIATED at ${stamp} by ${actorName}${actorId ? ` (${actorId})` : ''}${reason ? ` | Reason: ${reason}` : ''}]`;
        (txn as any).notes = prevNotes ? `${prevNotes}\n${append}` : append;
        (txn as any).status = 'REFUND_INITIATED';
        (txn as any).payment_gateway_status = 7; //Refund Requested
        (txn as any).payment_fullfillment_status = 11; //N/A
        await (txn as any).save();

        await AuditTrail.create({
            entityType: 'SEND_MONEY',
            entityId: String(txnId),
            action: 'STATUS_UPDATE',
            previousStatus: 'REFUND_REQUESTED',
            newStatus: 'REFUND_INITIATED',
            reason: reason || null,
            performedByUserId: actorId || null,
            performedByUsername: actorName || null,
            metadata: {}
        });

        return response(req, res, [{ txnId, newStatus: 'REFUND_INITIATED' }], 'Refund initiation recorded', 200);
    } catch (err) {
        console.error('initiateRefundSendMoney error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// Approve refund for Send Money (different approver), set status to REFUND_APPROVED
const approveRefundSendMoney = async (req: any, res: any): Promise<any> => {
    try {
        const { txnId } = req.body || {};
        if (!txnId) return response(req, res, [], 'txnId is required', 400);
        const txn = await Transaction.findOne({ where: { txnId } });
        if (!txn) return response(req, res, [], 'Send money transaction not found', 404);

        const notes: string = String((txn as any).notes || '');
        const initiatedByMatch = notes.match(/\[REFUND_INITIATED[^\]]*by\s([^\(\]]+)(?:\s\(([^\)]+)\))?/i);
        const initiatedById = initiatedByMatch && initiatedByMatch[2] ? initiatedByMatch[2] : undefined;
        const approver = (req as any)?.authUser;
        const approverId = approver?.get ? approver.get('userId') : undefined;
        const approverName = approver?.get ? approver.get('username') : 'Approver';
        if (initiatedById && approverId && initiatedById === approverId) {
            return response(req, res, [], 'Approver must be different from requester', 400);
        }

        // Update status to REFUND_APPROVED (no gateway call here per current scope)
        (txn as any).status = 'REFUND_APPROVED';
        const prevNotes = String((txn as any).notes || '').trim();
        const stamp = new Date().toISOString();
        const append = `[REFUND_APPROVED at ${stamp} by ${approverName}${approverId ? ` (${approverId})` : ''}]`;
        (txn as any).notes = prevNotes ? `${prevNotes}\n${append}` : append;
        await (txn as any).save();

        // Audit trail
        await AuditTrail.create({
            entityType: 'SEND_MONEY',
            entityId: String(txnId),
            action: 'REFUND_APPROVE',
            previousStatus: 'REFUND_INITIATED',
            newStatus: 'REFUND_APPROVED',
            performedByUserId: approverId || null,
            performedByUsername: approverName || null,
            metadata: {}
        });

        return response(req, res, [{ txnId, newStatus: 'REFUND_APPROVED' }], 'Send money refund approved', 200);
    } catch (err) {
        console.error('approveRefundSendMoney error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};



// List Send Money transactions in REFUND_INITIATED
const listSendMoneyRefundInitiated = async (req: any, res: any): Promise<any> => {
    try {
        const { page = 1, limit = 10, keyword, startDate, endDate } = req.body || {};
        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        const where: any = { status: 'REFUND_INITIATED' };
        if (startDate && endDate) {
            where.createdAt = { [Op.between]: [new Date(startDate + ' 00:00:00'), new Date(endDate + ' 23:59:59')] };
        } else if (startDate) {
            where.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00') };
        } else if (endDate) {
            where.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59') };
        }

        const senderWhere: any = {};
        if (keyword) {
            where[Op.or] = [
                { txnId: { [Op.like]: `%${keyword}%` } }
            ];
            senderWhere[Op.or] = [
                { username: { [Op.like]: `%${keyword}%` } },
                { email: { [Op.like]: `%${keyword}%` } },
                { userId: { [Op.like]: `%${keyword}%` } }
            ];
        }

        const { count, rows } = await Transaction.findAndCountAll({
            where,
            include: [
                {
                    model: UserRegistration,
                    as: 'sender',
                    attributes: ['userId', 'username', 'email', 'mobile'],
                    where: Object.keys(senderWhere).length ? senderWhere : undefined,
                    required: false
                },
                {
                    model: Recipient,
                    as: 'recipient',
                    attributes: ['id', 'firstName', 'lastName', 'mobile', 'city']
                }
            ],
            order: [["createdAt", "DESC"]],
            limit: limitNum,
            offset
        });

        return response(req, res, {
            total: count,
            page: pageNum,
            perPage: limitNum,
            transactions: rows
        }, 'Send money refund initiated fetched successfully', 200);
    } catch (err) {
        console.error('listSendMoneyRefundInitiated error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// List approved refunds (top-up transactionStatus=4, send-money status='REFUND_APPROVED') with approver info
const listRefundApprovedTransactions = async (req: any, res: any): Promise<any> => {
    try {
        const { page = 1, limit = 10, startDate, endDate, keyword, type } = req.body || {};
        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        const rawType = type !== undefined && type !== null ? String(type).trim().toUpperCase() : undefined;
        const numericType = rawType && /^[1-3]$/.test(rawType) ? Number(rawType) : undefined;
        const wantSend = rawType === undefined || rawType === '' || rawType === 'SEND' || rawType === 'SEND_MONEY' || numericType === 3;
        const wantTopup = rawType === undefined || rawType === '' || rawType === 'TOPUP' || rawType === 'TOPUPS' || numericType === 1 || numericType === 2;

        const whereTopup: any = { transactionStatus: 4 };
        if (startDate && endDate) whereTopup.createdAt = { [Op.between]: [new Date(startDate + ' 00:00:00'), new Date(endDate + ' 23:59:59')] };
        else if (startDate) whereTopup.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00') };
        else if (endDate) whereTopup.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59') };
        if (numericType === 1 || numericType === 2) whereTopup.transactionType = numericType;
        if (keyword) {
            whereTopup[Op.or] = [
                { transactionRef: { [Op.like]: `%${keyword}%` } },
                { paymentRef: { [Op.like]: `%${keyword}%` } },
                { mno: { [Op.like]: `%${keyword}%` } },
                { notes: { [Op.like]: `%${keyword}%` } }
            ];
        }

        const whereSend: any = { status: 'REFUND_APPROVED' };
        if (startDate && endDate) whereSend.createdAt = { [Op.between]: [new Date(startDate + ' 00:00:00'), new Date(endDate + ' 23:59:59')] };
        else if (startDate) whereSend.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00') };
        else if (endDate) whereSend.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59') };
        if (keyword) {
            whereSend[Op.or] = [
                { txnId: { [Op.like]: `%${keyword}%` } },
                { notes: { [Op.like]: `%${keyword}%` } }
            ];
        }

        const fetches: Promise<any>[] = [];
        if (wantTopup) {
            fetches.push(
                TransactionHistoryModel.findAll({
                    where: whereTopup,
                    include: [{ model: UserRegistration, as: 'user', attributes: ['userId', 'username', 'firstname', 'lastname', 'email', 'mobile', 'usertype'] }],
                    order: [["createdAt", "DESC"]]
                })
            );
        } else fetches.push(Promise.resolve([]));

        if (wantSend) {
            fetches.push(
                Transaction.findAll({
                    where: whereSend,
                    include: [
                        { model: UserRegistration, as: 'sender', attributes: ['userId', 'username', 'firstname', 'lastname', 'email', 'mobile', 'usertype'], required: false },
                        { model: Recipient, as: 'recipient', attributes: ['id', 'firstName', 'lastName', 'mobile', 'city'], required: false }
                    ],
                    order: [["createdAt", "DESC"]]
                })
            );
        } else fetches.push(Promise.resolve([]));

        const [topupRows, sendRows] = await Promise.all(fetches);

        const topupIds = (topupRows || []).map((t: any) => String(t.get ? t.get('id') : t.id));
        const sendTxIds = (sendRows || []).map((s: any) => String(s.get ? s.get('txnId') : s.txnId));
        const [topupApproveTrails, sendApproveTrails] = await Promise.all([
            (AuditTrail as any).findAll({ where: { entityType: 'AIRTIME_ELECTRICITY', action: 'REFUND_APPROVE', entityId: { [Op.in]: topupIds.length ? topupIds : ['__none__'] } }, order: [["createdAt", "DESC"]] }),
            (AuditTrail as any).findAll({ where: { entityType: 'SEND_MONEY', action: 'REFUND_APPROVE', entityId: { [Op.in]: sendTxIds.length ? sendTxIds : ['__none__'] } }, order: [["createdAt", "DESC"]] })
        ]);
        const latestByEntity = (rows: any[]) => { const m: Record<string, any> = {}; for (const r of rows) { const id = r.get ? r.get('entityId') : r.entityId; if (!m[id]) m[id] = r; } return m; };
        const topupApproveById = latestByEntity(topupApproveTrails || []);
        const sendApproveByTxn = latestByEntity(sendApproveTrails || []);

        const performerIds = Array.from(new Set([
            ...Object.values(topupApproveById).map((t: any) => (t.get ? t.get('performedByUserId') : t.performedByUserId)).filter(Boolean),
            ...Object.values(sendApproveByTxn).map((t: any) => (t.get ? t.get('performedByUserId') : t.performedByUserId)).filter(Boolean)
        ] as string[]));
        const performers: Record<string, { usertype: string | null, firstname: string | null, lastname: string | null, username: string | null }> = {};
        if (performerIds.length) {
            const rows = await UserRegistration.findAll({ where: { userId: { [Op.in]: performerIds } }, attributes: ['userId', 'usertype', 'firstname', 'lastname', 'username'] });
            for (const p of rows) {
                const uid = (p as any).get ? (p as any).get('userId') : (p as any).userId;
                performers[uid] = {
                    usertype: (p as any).get ? (p as any).get('usertype') : (p as any).usertype,
                    firstname: (p as any).get ? (p as any).get('firstname') : (p as any).firstname,
                    lastname: (p as any).get ? (p as any).get('lastname') : (p as any).lastname,
                    username: (p as any).get ? (p as any).get('username') : (p as any).username,
                };
            }
        }

        const mappedTopup = (topupRows || []).map((t: any) => {
            const idStr = t.get ? String(t.get('id')) : String(t.id);
            const appr = topupApproveById[idStr];
            const user = t.get ? t.get('user') : t.user;
            const approvedByUserId = appr ? (appr.get ? appr.get('performedByUserId') : appr.performedByUserId) : null;
            const approvedByUsername = appr ? (appr.get ? appr.get('performedByUsername') : appr.performedByUsername) : null;
            const perf = approvedByUserId ? performers[approvedByUserId] : undefined;
            const approvedByFirstName = perf ? perf.firstname : null;
            const approvedByLastName = perf ? perf.lastname : null;
            const approvedByRole = perf ? perf.usertype : null;
            const approvedByName = [approvedByFirstName, approvedByLastName].filter(Boolean).join(' ').trim() || approvedByUsername || null;
            return ({
                id: idStr,
                source: 'TOPUP',
                transactionType: Number(t.get ? t.get('transactionType') : t.transactionType) || null,
                txnId: t.get ? (t.get('txnId') || t.get('transactionRef')) : (t.txnId || t.transactionRef),
                mno: t.get ? t.get('mno') : t.mno,
                meterNumber: t.get ? t.get('meterNumber') : t.meterNumber,
                status: t.get ? String(t.get('transactionStatus')) : String(t.transactionStatus),
                amount: t.get ? t.get('amount') : t.amount,
                currency: t.get ? t.get('currency') : t.currency,
                user: t.get ? t.get('user') : t.user,
                notes: t.get ? t.get('notes') : t.notes,
                recipient: null,
                sender: null,
                mobile: t.get ? t.get('mobile') : t.mobile,
                createdAt: t.get ? t.get('createdAt') : t.createdAt,
                approvedByUserId,
                approvedByUsername,
                approvedByFirstName,
                approvedByLastName,
                approvedByRole,
                approvedByName
            });
        });

        const mappedSend = (sendRows || []).map((s: any) => {
            const txnId = s.get ? s.get('txnId') : s.txnId;
            const appr = sendApproveByTxn[txnId];
            const approvedByUserId = appr ? (appr.get ? appr.get('performedByUserId') : appr.performedByUserId) : null;
            const approvedByUsername = appr ? (appr.get ? appr.get('performedByUsername') : appr.performedByUsername) : null;
            const perf = approvedByUserId ? performers[approvedByUserId] : undefined;
            const approvedByFirstName = perf ? perf.firstname : null;
            const approvedByLastName = perf ? perf.lastname : null;
            const approvedByRole = perf ? perf.usertype : null;
            const approvedByName = [approvedByFirstName, approvedByLastName].filter(Boolean).join(' ').trim() || approvedByUsername || null;
            return ({
                id: txnId,
                source: 'SEND_MONEY',
                transactionType: 3,
                txnId,
                mno: null,
                meterNumber: null,
                status: s.get ? s.get('status') : s.status,
                amount: s.get ? s.get('sendAmount') : s.sendAmount,
                currency: s.get ? s.get('sendAmountCurrency') : s.sendAmountCurrency,
                sender: s.get ? s.get('sender') : s.sender,
                recipient: s.get ? s.get('recipient') : s.recipient,
                notes: s.get ? s.get('notes') : s.notes,
                mobile: s.get ? (s.get('sender') && s.get('sender').mobile) : (s.sender ? s.sender.mobile : null),
                createdAt: s.get ? s.get('createdAt') : s.createdAt,
                approvedByUserId,
                approvedByUsername,
                approvedByFirstName,
                approvedByLastName,
                approvedByRole,
                approvedByName
            });
        });

        const combined = [...mappedTopup, ...mappedSend].sort((a, b) => { const da = new Date(a.createdAt).getTime(); const db = new Date(b.createdAt).getTime(); return db - da; });
        const total = combined.length;
        const pageItems = combined.slice(offset, offset + limitNum);
        return response(req, res, { total, page: pageNum, perPage: limitNum, transactions: pageItems }, 'Refund approved transactions fetched successfully', 200);
    } catch (err) {
        console.error('listRefundApprovedTransactions error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// update notes for electicity  and airtime 
const addOrUpdateElectricityAndAirtime = async (req: any, res: any): Promise<any> => {
    try {
        const { transactionId, notes } = req.body;

        // Validation
        if (!transactionId) {
            return response(req, res, [], 'Transaction ID is required', 400);
        }

        if (!notes || notes.trim() === '') {
            return response(req, res, [], 'Notes cannot be empty', 400);
        }

        // Find the transaction
        const transaction = await TransactionHistoryModel.findOne({
            where: { id: transactionId }
        });

        if (!transaction) {
            return response(req, res, [], 'Transaction not found', 404);
        }

        // Get authenticated user info
        const actor = (req as any)?.authUser;
        const actorId = actor?.get ? actor.get('userId') : (actor?.userId || null);
        const actorName = actor?.get ? actor.get('username') : (actor?.username || 'Admin');

        if (!actorId) {
            return response(req, res, [], 'User authentication required', 401);
        }

        // Create note entry in transaction_notes table
        await TransactionNote.create({
            transactionId: String(transactionId),
            transactionType: 'AIRTIME_ELECTRICITY',
            note: notes.trim(),
            addedByUserId: actorId,
            addedByUsername: actorName
        });

        // Also update notes in main table for backward compatibility
        await transaction.update({
            notes: notes.trim()
        });

        // Fetch updated transaction with related data
        const updatedTransaction = await TransactionHistoryModel.findOne({
            where: { id: transactionId },
            include: [
                {
                    model: UserRegistration,
                    as: 'user',
                    attributes: ['userId', 'username', 'email', 'mobile']
                }
            ]
        });

        return response(
            req,
            res,
            { transaction: updatedTransaction },
            'Transaction notes updated successfully',
            200
        );
    } catch (err) {
        console.error('Add/Update transaction history notes error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// Admin: List send-money transactions (from transaction_sendmoney table)
const listSendMoneyTransactions = async (req: any, res: any): Promise<any> => {
    try {
        const {
            page = 1,
            limit = 10,
            keyword,
            startDate,
            endDate,
            status // PENDING_PAYMENT, PAYMENT_CONFIRMED, FAILED_PAYMENT
        } = req.body || {};

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        const where: any = {};

        if (status) {
            where.status = status;
        }

        if (startDate && endDate) {
            where.createdAt = {
                [Op.between]: [new Date(startDate + ' 00:00:00' as string), new Date(endDate + ' 23:59:59' as string)]
            };
        } else if (startDate) {
            where.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00' as string) };
        } else if (endDate) {
            where.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59' as string) };
        }

        // Keyword can match on txnId or sender fields
        const senderWhere: any = {};
        if (keyword) {
            where[Op.or] = [
                { txnId: { [Op.like]: `%${keyword}%` } }
            ];
            senderWhere[Op.or] = [
                { username: { [Op.like]: `%${keyword}%` } },
                { email: { [Op.like]: `%${keyword}%` } },
                { userId: { [Op.like]: `%${keyword}%` } }
            ];
        }

        const { count, rows } = await Transaction.findAndCountAll({
            where,
            include: [
                {
                    model: UserRegistration,
                    as: 'sender',
                    attributes: ['userId', 'username', 'email', 'mobile'],
                    where: Object.keys(senderWhere).length ? senderWhere : undefined,
                    required: false
                },
                {
                    model: Recipient,
                    as: 'recipient',
                    attributes: ['id', 'firstName', 'lastName', 'mobile', 'city']
                }
            ],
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
        console.error('Admin send-money transaction list error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

const addOrUpdateTransactionNotes = async (req: any, res: any): Promise<any> => {
    try {
        const { txnId, notes } = req.body;

        // Validation
        if (!txnId) {
            return response(req, res, [], 'Transaction ID is required', 400);
        }

        if (!notes || notes.trim() === '') {
            return response(req, res, [], 'Notes cannot be empty', 400);
        }

        // Find the transaction
        const transaction = await Transaction.findOne({
            where: { txnId }
        });

        if (!transaction) {
            return response(req, res, [], 'Transaction not found', 404);
        }

        // Get authenticated user info
        const actor = (req as any)?.authUser;
        const actorId = actor?.get ? actor.get('userId') : (actor?.userId || null);
        const actorName = actor?.get ? actor.get('username') : (actor?.username || 'Admin');

        if (!actorId) {
            return response(req, res, [], 'User authentication required', 401);
        }

        // Create note entry in transaction_notes table
        await TransactionNote.create({
            transactionId: String(txnId),
            transactionType: 'SEND_MONEY',
            note: notes.trim(),
            addedByUserId: actorId,
            addedByUsername: actorName
        });

        // Also update notes in main table for backward compatibility
        await transaction.update({
            notes: notes.trim()
        });

        // Fetch updated transaction with related data
        const updatedTransaction = await Transaction.findOne({
            where: { txnId },
            include: [
                {
                    model: UserRegistration,
                    as: 'sender',
                    attributes: ['userId', 'username', 'email', 'mobile']
                },
                {
                    model: Recipient,
                    as: 'recipient',
                    attributes: ['id', 'firstName', 'lastName', 'mobile', 'city']
                }
            ]
        });

        return response(
            req,
            res,
            { transaction: updatedTransaction },
            'Transaction notes updated successfully',
            200
        );
    } catch (err) {
        console.error('Add/Update transaction notes error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// List notes by transaction ID
const listNotesByTransactionId = async (req: any, res: any): Promise<any> => {
    try {
        const { transactionId, transactionType } = req.body || {};

        // Validation
        if (!transactionId) {
            return response(req, res, [], 'Transaction ID is required', 400);
        }

        if (!transactionType || !['AIRTIME_ELECTRICITY', 'SEND_MONEY'].includes(transactionType)) {
            return response(req, res, [], 'Transaction type must be AIRTIME_ELECTRICITY or SEND_MONEY', 400);
        }

        // Fetch all notes for this transaction, ordered by createdAt (newest first)
        const notes = await TransactionNote.findAll({
            where: {
                transactionId: String(transactionId),
                transactionType: transactionType
            },
            order: [['createdAt', 'DESC']],
            attributes: ['id', 'note', 'addedByUserId', 'addedByUsername', 'createdAt', 'updatedAt']
        });

        return response(
            req,
            res,
            { notes },
            'Notes fetched successfully',
            200
        );
    } catch (err) {
        console.error('List notes by transaction ID error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};


/**
 * Get monthly transaction counts by status
 * GET /admin/transactions/monthly-count
 * Query params: year (optional, default: current year)
 */
const getMonthlyTransactionCounts = async (req: any, res: any): Promise<void> => {
    try {
        const year = parseInt(req.query.year) || new Date().getFullYear();

        // Map status codes to labels
        const statusMap: { [key: number]: string } = {
            0: "Pending",
            3: "Completed",
            2: "Failed",
            4: "Refund"
        };

        // Prepare result structure: for each month, for each status, count = 0
        const months = Array.from({ length: 12 }, (_, i) => i + 1); // 1 to 12
        const result: any[] = months.map(month => ({
            month,
            year,
            counts: {
                Pending: 0,
                Completed: 0,
                Failed: 0,
                Refund: 0
            }
        }));

        // Query: group by MONTH(createdAt), transactionStatus
        const { fn, col } = require("sequelize");
        const stats = await TransactionHistoryModel.findAll({
            attributes: [
                [fn('MONTH', col('createdAt')), 'month'],
                'transactionStatus',
                [fn('COUNT', col('id')), 'count']
            ],
            where: {
                [Op.and]: [
                    fn('YEAR', col('createdAt')), year
                ]
            },
            group: [
                fn('MONTH', col('createdAt')),
                'transactionStatus'
            ],
            raw: true
        });

        // Fill result
        stats.forEach((row: any) => {
            const month = parseInt(row.month);
            const status = statusMap[row.transactionStatus];
            const count = parseInt(row.count);
            const monthObj = result.find(r => r.month === month);
            if (monthObj && status) {
                monthObj.counts[status] = count;
            }
        });

        response(req, res, result, "Monthly transaction counts fetched successfully", 200);
    } catch (err) {
        console.error("Admin monthly transaction count error:", err);
        response(req, res, [err], "Internal server error", 500);
    }
};

// Admin: Update transaction status manually (e.g., Pending -> Completed/Refunded)
const updateTransactionStatusAdmin = async (req: any, res: any): Promise<any> => {
    try {
        const { transactionId, newStatus, note } = req.body || {};
        if (!transactionId || !newStatus) {
            return response(req, res, [], 'transactionId and newStatus are required', 400);
        }

        // TransactionHistoryModel uses numeric statuses; define admin mapping here
        // 0: Pending, 3: Completed, 2: Failed, 4: Refund
        const allowedMap: Record<string, number> = {
            PENDING: 0,
            COMPLETED: 3,
            FAILED: 2,
            REFUNDED: 4
        };
        const allowed = Object.keys(allowedMap);
        if (!allowed.includes(newStatus)) {
            return response(req, res, [], `newStatus must be one of ${allowed.join(', ')}`, 400);
        }

        const txn = await TransactionHistoryModel.findOne({ where: { id: transactionId } });
        if (!txn) {
            return response(req, res, [], 'Transaction not found', 404);
        }

        const previousStatus = (txn as any).transactionStatus;
        (txn as any).transactionStatus = allowedMap[newStatus];
        await (txn as any).save();

        // Optionally record to transaction history model if needed
        // await TransactionHistoryModel.create({ ... })

        return response(req, res, [{ transactionId, previousStatus, newStatus, note: note || null }], 'Transaction status updated', 200);
    } catch (err) {
        console.error('Admin update transaction status error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// Admin: Review details for TransactionHistory transactions
const getTransactionReviewDetails = async (req: any, res: any): Promise<any> => {
    try {
        const { transactionId } = req.body || {};
        if (!transactionId) {
            return response(req, res, [], 'transactionId is required', 400);
        }

        // Try to find by id or by transactionRef/paymentRef
        const txn = await TransactionHistoryModel.findOne({
            where: {
                [Op.or]: [
                    { id: String(transactionId) },
                    { transactionRef: String(transactionId) },
                    { paymentRef: String(transactionId) }
                ]
            }
        });

        if (!txn) {
            return response(req, res, [], 'Transaction not found', 404);
        }

        const userIdVal = (txn as any).get('userId');
        const numericStatus = Number((txn as any).get('transactionStatus'));
        const statusMap: { [k: number]: string } = { 0: 'PENDING', 3: 'COMPLETED', 2: 'FAILED', 4: 'REFUND' };
        const statusLabel = statusMap.hasOwnProperty(numericStatus) ? statusMap[numericStatus] : String(numericStatus);
        const transactionRef = (txn as any).get('transactionRef');
        const paymentRef = (txn as any).get('paymentRef');

        // Find recent API logs that mention this transaction or belong to user
        const identifiers = [String(transactionId), String(transactionRef || ''), String(paymentRef || '')].filter(v => v && v !== '');
        const likeClauses = identifiers.flatMap(id => ([
            { url: { [Op.like]: `%${id}%` } },
            Sequelize.where(Sequelize.cast(Sequelize.col('response'), 'CHAR'), { [Op.like]: `%${id}%` }),
            Sequelize.where(Sequelize.cast(Sequelize.col('body'), 'CHAR'), { [Op.like]: `%${id}%` })
        ]));
        const logs = await ApiLog.findAll({
            where: {
                statusCode: { [Op.gte]: 400 },
                [Op.or]: likeClauses.length ? likeClauses : [{ id: -1 }]
            },
            order: [["createdAt", "DESC"]],
            limit: 50
        });

        const parsedLogs = Array.isArray(logs) ? logs.map((log: any) => {
            const resp = parsePossibleJson(log.get('response'));
            return {
                id: log.get('id'),
                method: log.get('method'),
                url: log.get('url'),
                statusCode: log.get('statusCode'),
                createdAt: log.get('createdAt'),
                message: extractReason(resp) || '',
                response: resp
            };
        }) : [];
        const reasons = parsedLogs.map(l => l.message).filter((s: string) => s && s.length > 0);
        const uniqueReasons = Array.from(new Set(reasons));
        const payload = { status: statusLabel, reasons: uniqueReasons, logs: parsedLogs };
        return response(req, res, payload, 'Transaction review reasons fetched', 200);
    } catch (err) {
        console.error('getTransactionReviewDetails error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// Admin: Review details for Send Money transactions
const getSendMoneyTransactionReviewDetails = async (req: any, res: any): Promise<any> => {
    try {
        const { transactionId } = req.body || {};
        if (!transactionId) {
            return response(req, res, [], 'transactionId is required', 400);
        }

        const txn = await Transaction.findOne({ where: { txnId: String(transactionId) } });
        if (!txn) {
            return response(req, res, [], 'Send money transaction not found', 404);
        }

        const senderId = (txn as any).get('senderId');
        const txnId = (txn as any).get('txnId');
        const statusLabel = String((txn as any).get('status'));

        const logs = await ApiLog.findAll({
            where: {
                statusCode: { [Op.gte]: 400 },
                [Op.or]: [
                    { url: { [Op.like]: `%${txnId}%` } },
                    Sequelize.where(Sequelize.cast(Sequelize.col('response'), 'CHAR'), { [Op.like]: `%${txnId}%` }),
                    Sequelize.where(Sequelize.cast(Sequelize.col('body'), 'CHAR'), { [Op.like]: `%${txnId}%` })
                ]
            },
            order: [["createdAt", "DESC"]],
            limit: 50
        });

        const parsedLogs = Array.isArray(logs) ? logs.map((log: any) => {
            const resp = parsePossibleJson(log.get('response'));
            return {
                id: log.get('id'),
                method: log.get('method'),
                url: log.get('url'),
                statusCode: log.get('statusCode'),
                createdAt: log.get('createdAt'),
                message: extractReason(resp) || '',
                response: resp
            };
        }) : [];
        const reasons = parsedLogs.map(l => l.message).filter((s: string) => s && s.length > 0);
        const uniqueReasons = Array.from(new Set(reasons));
        const payload = { status: statusLabel, reasons: uniqueReasons, logs: parsedLogs };
        return response(req, res, payload, 'Send money transaction review reasons fetched', 200);
    } catch (err) {
        console.error('getSendMoneyTransactionReviewDetails error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

const getYearlyMonthlyUserCounts = async (req: any, res: any): Promise<void> => {
    try {
        const { year = new Date().getFullYear() } = req.body || {};
        const yearNum = parseInt(year as string, 10);

        // Prepare result structure: for each month, count = 0
        const months = Array.from({ length: 12 }, (_, i) => i + 1); // 1 to 12
        const result: any[] = months.map(month => ({
            month,
            year: yearNum,
            count: 0
        }));

        // Query: group by MONTH(createdAt)
        const { fn, col } = require("sequelize");
        const stats = await UserRegistration.findAll({
            attributes: [
                [fn('MONTH', col('createdAt')), 'month'],
                [fn('COUNT', col('userId')), 'count']
            ],
            where: {
                [Op.and]: [
                    fn('YEAR', col('createdAt')), yearNum
                ]
            },
            group: [
                fn('MONTH', col('createdAt'))
            ],
            raw: true
        });

        // Fill result with actual counts
        stats.forEach((row: any) => {
            const month = parseInt(row.month);
            const count = parseInt(row.count);
            const monthObj = result.find(r => r.month === month);
            if (monthObj) {
                monthObj.count = count;
            }
        });

        response(req, res, result, "Monthly user counts fetched successfully", 200);
    } catch (err) {
        console.error("Admin monthly user count error:", err);
        response(req, res, [err], "Internal server error", 500);
    }
};

// List Audit Trail entries
const listAuditTrail = async (req: any, res: any): Promise<any> => {
    try {
        const { page = 1, limit = 10, entityType, entityId, action, startDate, endDate } = req.body || {};

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        const where: any = {};
        if (entityType) where.entityType = entityType;
        if (entityId) where.entityId = String(entityId);
        if (action) where.action = action;
        if (startDate && endDate) {
            where.createdAt = { [Op.between]: [new Date(startDate + ' 00:00:00'), new Date(endDate + ' 23:59:59')] };
        } else if (startDate) {
            where.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00') };
        } else if (endDate) {
            where.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59') };
        }

        const { count, rows } = await (AuditTrail as any).findAndCountAll({
            where,
            order: [["createdAt", "DESC"]],
            limit: limitNum,
            offset
        });

        return response(req, res, { total: count, page: pageNum, perPage: limitNum, records: rows }, 'Audit trail fetched successfully', 200);
    } catch (err) {
        console.error('listAuditTrail error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};




const listCancelledTopups = async (req: any, res: any): Promise<any> => {
    try {
        const { page = 1, limit = 10, keyword, startDate, endDate, type } = req.body || {};
        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        // type filter:
        // accepted values:
        // 1 or "1"         => top-up type 1 (Airtime)
        // 2 or "2"         => top-up type 2 (Electricity)
        // 3 or "3"         => send-money only
        // "TOPUP" / "TOPUPS" => top-ups only (both types)
        // "SEND" / "SEND_MONEY" => send-money only
        // undefined/null   => both send-money and top-ups
        const rawType = type !== undefined && type !== null ? String(type).trim().toUpperCase() : undefined;
        const numericType = rawType && /^[12-3]$/.test(rawType) ? Number(rawType) : undefined;
        const wantSend = rawType === undefined || rawType === '' || rawType === 'SEND' || rawType === 'SEND_MONEY' || numericType === 3;
        const wantTopup = rawType === undefined || rawType === '' || rawType === 'TOPUP' || rawType === 'TOPUPS' || numericType === 1 || numericType === 2;

        // Build where for send-money (Transaction) table
        const whereSend: any = { status: 'REFUND_REQUESTED' };
        if (startDate && endDate) {
            whereSend.createdAt = { [Op.between]: [new Date(startDate + ' 00:00:00'), new Date(endDate + ' 23:59:59')] };
        } else if (startDate) {
            whereSend.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00') };
        } else if (endDate) {
            whereSend.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59') };
        }
        if (keyword) {
            whereSend[Op.or] = [
                { txnId: { [Op.like]: `%${keyword}%` } },
                { sendAmountCurrency: { [Op.like]: `%${keyword}%` } },
                { receivedAmountCurrency: { [Op.like]: `%${keyword}%` } }
            ];
        }

        // Build where for top-ups (TransactionHistoryModel) where refund requested
        const whereTopup: any = { transactionStatus: 6 }; // keep existing business mapping
        if (startDate && endDate) {
            whereTopup.createdAt = { [Op.between]: [new Date(startDate + ' 00:00:00'), new Date(endDate + ' 23:59:59')] };
        } else if (startDate) {
            whereTopup.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00') };
        } else if (endDate) {
            whereTopup.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59') };
        }
        if (numericType === 1 || numericType === 2) {
            // specific top-up type requested
            whereTopup.transactionType = numericType;
        }
        if (keyword) {
            whereTopup[Op.or] = [
                { transactionRef: { [Op.like]: `%${keyword}%` } },
                { paymentRef: { [Op.like]: `%${keyword}%` } },
                { mobile: { [Op.like]: `%${keyword}%` } },
                { meterNumber: { [Op.like]: `%${keyword}%` } },
                { notes: { [Op.like]: `%${keyword}%` } }
            ];
        }

        // Fetch both sets conditionally (no pagination here; we'll merge & paginate after)
        const fetches: Promise<any>[] = [];
        if (wantSend) {
            fetches.push(
                Transaction.findAll({
                    where: whereSend,
                    include: [
                        {
                            model: UserRegistration,
                            as: 'sender',
                            attributes: ['userId', 'username', 'email', 'mobile', 'usertype'],
                            required: false
                        },
                        {
                            model: Recipient,
                            as: 'recipient',
                            attributes: ['id', 'firstName', 'lastName', 'mobile', 'city'],
                            required: false
                        }
                    ],
                    order: [["createdAt", "DESC"]]
                })
            );
        } else {
            fetches.push(Promise.resolve([]));
        }

        if (wantTopup) {
            fetches.push(
                TransactionHistoryModel.findAll({
                    where: whereTopup,
                    include: [{
                        model: UserRegistration,
                        as: 'user',
                        attributes: ['userId', 'username', 'firstname', 'lastname', 'email', 'mobile', 'usertype'],
                        required: false
                    }],
                    order: [["createdAt", "DESC"]]
                })
            );
        } else {
            fetches.push(Promise.resolve([]));
        }

        const [sendRows, topupRows] = await Promise.all(fetches);

        // Enrich with audit trail CANCEL info
        const sendEntityIds = (sendRows || []).map((s: any) => (s.get ? s.get('txnId') : s.txnId));
        const topupEntityIds = (topupRows || []).map((t: any) => String(t.get ? t.get('id') : t.id));

        const [sendTrails, topupTrails] = await Promise.all([
            (AuditTrail as any).findAll({
                where: {
                    entityType: 'SEND_MONEY',
                    entityId: { [Op.in]: sendEntityIds.length ? sendEntityIds : ['__none__'] },
                    [Op.or]: [
                        { action: 'CANCEL' },
                        { action: 'STATUS_UPDATE', newStatus: 'CANCELLED' }
                    ]
                },
                order: [["createdAt", "DESC"]]
            }),
            (AuditTrail as any).findAll({
                where: {
                    entityType: 'AIRTIME_ELECTRICITY',
                    entityId: { [Op.in]: topupEntityIds.length ? topupEntityIds : ['__none__'] },
                    [Op.or]: [
                        { action: 'CANCEL' },
                        { action: 'STATUS_UPDATE', newStatus: 'CANCELLED' }
                    ]
                },
                order: [["createdAt", "DESC"]]
            })
        ]);

        const latestByEntity = (rows: any[]) => {
            const map: Record<string, any> = {};
            for (const r of rows) {
                const id = r.get ? r.get('entityId') : r.entityId;
                if (!map[id]) map[id] = r;
            }
            return map;
        };

        const sendTrailByTxnId = latestByEntity(sendTrails || []);
        const topupTrailById = latestByEntity(topupTrails || []);

        // Resolve performer details (role, names)
        const performerIds = Array.from(new Set([
            ...Object.values(sendTrailByTxnId).map((t: any) => (t.get ? t.get('performedByUserId') : t.performedByUserId)).filter(Boolean),
            ...Object.values(topupTrailById).map((t: any) => (t.get ? t.get('performedByUserId') : t.performedByUserId)).filter(Boolean)
        ] as string[]));

        const performerDetailsMap: Record<string, { usertype: string | null, firstname: string | null, lastname: string | null, username: string | null }> = {};
        if (performerIds.length) {
            const performers = await UserRegistration.findAll({ where: { userId: { [Op.in]: performerIds } }, attributes: ['userId', 'usertype', 'firstname', 'lastname', 'username'] });
            for (const p of performers) {
                const uid = (p as any).get ? (p as any).get('userId') : (p as any).userId;
                performerDetailsMap[uid] = {
                    usertype: (p as any).get ? (p as any).get('usertype') : (p as any).usertype,
                    firstname: (p as any).get ? (p as any).get('firstname') : (p as any).firstname,
                    lastname: (p as any).get ? (p as any).get('lastname') : (p as any).lastname,
                    username: (p as any).get ? (p as any).get('username') : (p as any).username,
                };
            }
        }

        // Map into unified shape
        const mappedSend = (sendRows || []).map((s: any) => {
            const txnId = s.get ? s.get('txnId') : s.txnId;
            const trail = sendTrailByTxnId[txnId];
            const sender = s.get ? s.get('sender') : s.sender;
            const cancelledByUserId = trail ? (trail.get ? trail.get('performedByUserId') : trail.performedByUserId) : (sender ? sender.userId : null);
            const cancelledByUsername = trail ? (trail.get ? trail.get('performedByUsername') : trail.performedByUsername) : (sender ? sender.username : null);
            const performer = cancelledByUserId ? performerDetailsMap[cancelledByUserId] : undefined;
            const cancelledByRole = performer ? performer.usertype : (sender ? sender.usertype : null);
            const cancelledByFirstName = trail ? (trail.get ? trail.get('performedByFirstName') : trail.performedByFirstName) : (performer ? performer.firstname : (sender ? sender.firstname : null));
            const cancelledByLastName = trail ? (trail.get ? trail.get('performedByLastName') : trail.performedByLastName) : (performer ? performer.lastname : (sender ? sender.lastname : null));
            const cancelledByName = [cancelledByFirstName, cancelledByLastName].filter(Boolean).join(' ').trim() || cancelledByUsername || null;
            return ({
                id: txnId,
                source: 'SEND_MONEY',
                transactionType: 3,
                txnId,
                mno: null,
                meterNumber: null,
                status: s.get ? s.get('status') : s.status,
                amount: s.get ? s.get('sendAmount') : s.sendAmount,
                currency: s.get ? s.get('sendAmountCurrency') : s.sendAmountCurrency,
                sender,
                recipient: s.get ? s.get('recipient') : s.recipient,
                notes: s.get ? s.get('notes') : s.notes,
                mobile: s.get ? s.get('sender').mobile : s.sender ? s.get('sender').mobile : null,
                createdAt: s.get ? s.get('createdAt') : s.createdAt,
                cancelledByUserId,
                cancelledByUsername,
                cancelledByFirstName,
                cancelledByLastName,
                cancelledByRole,
                cancelledByName
            });
        });

        const mappedTopup = (topupRows || []).map((t: any) => {
            const idStr = t.get ? String(t.get('id')) : String(t.id);
            const trail = topupTrailById[idStr];
            const user = t.get ? t.get('user') : t.user;
            const cancelledByUserId = trail ? (trail.get ? trail.get('performedByUserId') : trail.performedByUserId) : (user ? user.userId : null);
            const cancelledByUsername = trail ? (trail.get ? trail.get('performedByUsername') : trail.performedByUsername) : (user ? user.username : null);
            const performer = cancelledByUserId ? performerDetailsMap[cancelledByUserId] : undefined;
            const cancelledByRole = performer ? performer.usertype : (user ? user.usertype : null);
            const cancelledByFirstName = trail ? (trail.get ? trail.get('performedByFirstName') : trail.performedByFirstName) : (performer ? performer.firstname : (user ? user.firstname : null));
            const cancelledByLastName = trail ? (trail.get ? trail.get('performedByLastName') : trail.performedByLastName) : (performer ? performer.lastname : (user ? user.lastname : null));
            const cancelledByName = [cancelledByFirstName, cancelledByLastName].filter(Boolean).join(' ').trim() || cancelledByUsername || null;
            return ({
                id: idStr,
                source: 'TOPUP',
                transactionType: Number(t.get ? t.get('transactionType') : t.transactionType) || null, // 1 or 2
                txnId: t.get ? (t.get('txnId') || t.get('transactionRef')) : (t.txnId || t.transactionRef),
                mno: t.get ? t.get('mno') : t.mno,
                meterNumber: t.get ? t.get('meterNumber') : t.meterNumber,
                status: t.get ? String(t.get('transactionStatus')) : String(t.transactionStatus),
                amount: t.get ? t.get('amount') : t.amount,
                currency: t.get ? t.get('currency') : t.currency,
                user,
                notes: t.get ? t.get('notes') : t.notes,
                recipient: null,
                sender: null,
                mobile: t.get ? t.get('mobile') : t.mobile,
                createdAt: t.get ? t.get('createdAt') : t.createdAt,
                cancelledByUserId,
                cancelledByUsername,
                cancelledByFirstName,
                cancelledByLastName,
                cancelledByRole,
                cancelledByName
            });
        });

        // Combine, sort by createdAt desc
        const combined = [...mappedSend, ...mappedTopup].sort((a, b) => {
            const da = new Date(a.createdAt).getTime();
            const db = new Date(b.createdAt).getTime();
            return db - da;
        });

        const total = combined.length;
        const pageItems = combined.slice(offset, offset + limitNum);

        return response(req, res, {
            total,
            page: pageNum,
            perPage: limitNum,
            transactions: pageItems
        }, 'Send money + top-up refund requests fetched successfully', 200);
    } catch (err) {
        console.error('listSendMoneyRefundRequested error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

// Get transactions with payment gateway status = 1 and payment fulfillment status in (2, 3, 4)
const getFilteredTransactions = async (req: any, res: any): Promise<any> => {
    try {
        const {
            page = 1,
            limit = 10,
            transactionType,
            startDate,
            endDate,
            keyword
        } = req.body || {};

        const pageNum = parseInt(page as string, 10) || 1;
        const limitNum = parseInt(limit as string, 10) || 10;
        const offset = (pageNum - 1) * limitNum;

        // Base where conditions: payment_gateway_status = 1 and payment_fullfillment_status IN (2, 3, 4)
        const baseWhere: any = {
            payment_gateway_status: 1,
            payment_fullfillment_status: { [Op.in]: [2, 3, 4] }
        };

        // Date range filters
        if (startDate && endDate) {
            baseWhere.createdAt = {
                [Op.between]: [new Date(startDate + ' 00:00:00'), new Date(endDate + ' 23:59:59')]
            };
        } else if (startDate) {
            baseWhere.createdAt = { [Op.gte]: new Date(startDate + ' 00:00:00') };
        } else if (endDate) {
            baseWhere.createdAt = { [Op.lte]: new Date(endDate + ' 23:59:59') };
        }

        // If transactionType === 3, fetch from transaction_sendmoney table
        if (transactionType === 3 || String(transactionType) === '3') {
            const where: any = { ...baseWhere };

            // Keyword search for send money transactions
            if (keyword) {
                where[Op.or] = [
                    { txnId: { [Op.like]: `%${keyword}%` } },
                    { paymentRef: { [Op.like]: `%${keyword}%` } }
                ];
            }

            // User search for send money transactions
            const senderWhere: any = {};
            if (keyword) {
                senderWhere[Op.or] = [
                    { username: { [Op.like]: `%${keyword}%` } },
                    { email: { [Op.like]: `%${keyword}%` } },
                    { userId: { [Op.like]: `%${keyword}%` } }
                ];
            }

            const { count, rows } = await Transaction.findAndCountAll({
                where,
                include: [
                    {
                        model: UserRegistration,
                        as: 'sender',
                        attributes: ['userId', 'username', 'email', 'mobile'],
                        where: Object.keys(senderWhere).length > 0 ? senderWhere : undefined,
                        required: false
                    },
                    {
                        model: Recipient,
                        as: 'recipient',
                        attributes: ['id', 'firstName', 'lastName', 'mobile', 'city']
                    }
                ],
                order: [['createdAt', 'DESC']],
                limit: limitNum,
                offset,
                distinct: true
            });

            return response(req, res, {
                total: count,
                page: pageNum,
                perPage: limitNum,
                totalPages: Math.ceil(count / limitNum),
                transactions: rows
            }, 'Send money transactions fetched successfully', 200);
        } else {
            // Otherwise, fetch from transaction_history table
            const where: any = { ...baseWhere };

            // Add transactionType filter if provided (and not 3)
            if (transactionType && transactionType !== 3) {
                where.transactionType = transactionType;
            }

            // Keyword search for transaction history
            if (keyword) {
                where[Op.or] = [
                    { transactionRef: { [Op.like]: `%${keyword}%` } },
                    { paymentRef: { [Op.like]: `%${keyword}%` } },
                    { mno: { [Op.like]: `%${keyword}%` } }
                ];
            }

            // User search for transaction history
            const userWhere: any = {};
            if (keyword) {
                userWhere[Op.or] = [
                    { username: { [Op.like]: `%${keyword}%` } },
                    { email: { [Op.like]: `%${keyword}%` } },
                    { userId: { [Op.like]: `%${keyword}%` } }
                ];
            }

            const { count, rows } = await TransactionHistoryModel.findAndCountAll({
                where,
                include: [
                    {
                        model: UserRegistration,
                        as: 'user',
                        attributes: ['userId', 'username', 'email', 'mobile'],
                        where: Object.keys(userWhere).length > 0 ? userWhere : undefined,
                        required: false
                    }
                ],
                order: [['createdAt', 'DESC']],
                limit: limitNum,
                offset,
                distinct: true
            });

            return response(req, res, {
                total: count,
                page: pageNum,
                perPage: limitNum,
                totalPages: Math.ceil(count / limitNum),
                transactions: rows
            }, 'Transaction history fetched successfully', 200);
        }
    } catch (err) {
        console.error('getFilteredTransactions error:', err);
        return response(req, res, [err], 'Internal server error', 500);
    }
};

export {
    getMonthlyTransactionCounts,
    listTransactions,
    updateTransactionStatusAdmin,
    listSendMoneyTransactions,
    getTransactionReviewDetails,
    getSendMoneyTransactionReviewDetails,
    addOrUpdateTransactionNotes,
    addOrUpdateElectricityAndAirtime,
    listNotesByTransactionId,
    getYearlyMonthlyUserCounts,
    listFailedAirtimeTopups,
    listFailedElectricityTopups,
    updateAirtimeElectricityStatus,
    cancelAirtimeElectricityTopup,
    requestRefundAirtimeElectricity,
    approveRefundAirtimeElectricity,
    requestRefundSendMoney,
    approveRefundSendMoney,
    listAuditTrail,
    listCancelledTopups,
    listRefundRequestTopups,
    initiateRefundSendMoney,
    listSendMoneyRefundInitiated,
    listRefundApprovedTransactions,
    rejectRefundTransaction,
    getFilteredTransactions
}
//