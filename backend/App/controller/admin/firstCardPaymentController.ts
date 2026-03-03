import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { response } from '../../../Helpers/response';
import FirstCardPayment from '../../model/FirstCardPayment';
import UserRegistration from '../../model/UserRegistration';
import { AesDecryption } from '../../../Utils/util';
import { sendOTPEmail } from '../../../Helpers/sendEmail';
import Transaction from '../../model/Transaction';
import TransactionHistoryModel from '../../model/TransactionHistoryModel';
import { processZeepayFulfillment } from '../../service/zeepayFulfillmentService';
import { AirtimeProductReachergeController } from '../TransactionController';

export const listFirstCardPayments = async (req: Request, res: Response): Promise<any> => {
	try {
		const { status = 'PENDING', keyword, page = 1, limit = 20 } = req.body as any;
		const limitNum = Math.min(Number(limit) || 20, 100);
		const pageNum = Math.max(Number(page) || 1, 1);
		const offset = (pageNum - 1) * limitNum;

		const where: any = {};
		if (status) where.status = status;
		if (keyword) {
			const lower = String(keyword).toLowerCase();
			where[Op.or] = [
				{ userId: { [Op.like]: `%${keyword}%` } },
				{ cardBrand: { [Op.like]: `%${keyword}%` } },
				{ card_number: { [Op.like]: `%${keyword}%` } }
			];
		}

		const { count, rows } = await FirstCardPayment.findAndCountAll({
			where,
			include: [{
				model: UserRegistration,
				as: 'user',
				attributes: ['userId', 'username', 'email', 'mobile']
			}],
			order: [["createdAt", "DESC"]],
			limit: limitNum,
			offset
		});

		return response(req as any, res as any, { total: count, list: rows, page: pageNum, limit: limitNum });
	} catch (error) {
		return response(req as any, res as any, [error as any], 'Internal server error: ' + (error as any).message, 500);
	}
};

export const approveFirstCardPayment = async (req: Request, res: Response): Promise<any> => {
	try {
		const { id, checkerUserId, decisionReason, txnType, txnId } = req.body as any;
		if (!id) return response(req as any, res as any, [], 'id is required', 400);
		if (!txnType) return response(req as any, res as any, [], 'txnType is required', 400);
		if (!txnId) return response(req as any, res as any, [], 'txnId is required', 400);

		const record = await FirstCardPayment.findByPk(id);
		if (!record) return response(req as any, res as any, [], 'Record not found', 404);
		if (record.get('status') !== 'PENDING') return response(req as any, res as any, [], 'Record is not pending', 400);
		let userIdData;
		try {
			// Decrypt userId
			userIdData = AesDecryption(checkerUserId);
		} catch (error) {
			return response(req as any, res as any, [], 'Invalid user ID.', 400);
		}

		const userData = await UserRegistration.findOne({ where: { userId: record.get('userId') } });
		if (!userData) {
			return response(req as any, res as any, [], 'User not found.', 404);
		}

		await record.update({
			status: 'APPROVED',
			checkerUserId: userIdData ?? null,
			decisionReason: decisionReason ?? null,
			is_first_transaction_completed: 2, //Completed
			decidedAt: new Date()
		});
		if (txnType == 3) {
			await Transaction.update({
				payment_fullfillment_status: 10 //Pending Collection
			},
				{ where: { txnId: txnId } }
			);
			(async () => {
				try {
					const fulfillment = await processZeepayFulfillment(
						txnId,
						txnType,
						userData
					);

					if (!fulfillment.success) {
						await Transaction.update({
							payment_fullfillment_status: 2 //Failed
						},
							{ where: { txnId: txnId } }
						);
						console.error("Zeepay fulfillment failed:", fulfillment.error);
						return response(req as any, res as any, [fulfillment.error as any], 'Zeepay fulfillment failed: ' + (fulfillment.error as any).message, 500);
					} else {
						await Transaction.update({
							payment_fullfillment_status: 1 //Completed
						},
							{ where: { txnId: txnId } }
						);
					}
				} catch (err) {
					console.error("Zeepay fulfillment exception:", err);
					return response(req as any, res as any, [err as any], 'Zeepay fulfillment exception: ' + (err as any).message, 500);
				}
			})();
		} else {
			await TransactionHistoryModel.update({
				payment_fullfillment_status: 10 //Pending Collection
			},
				{ where: { transactionRef: txnId } }
			);
			AirtimeProductReachergeController({
				...req,
				body: { transactionRef: txnId }
			},
				{
					json: () => { },     // prevent sending response
					status: () => ({ json: () => { } })
				}
			).catch(err => {
				console.error("Background Airtime Recharge failed:", err);
				return response(req as any, res as any, [err as any], 'Background Airtime Recharge failed: ' + (err as any).message, 500);
			});
		}

		return response(req as any, res as any, record, 'First card payment approved');
	} catch (error) {
		return response(req as any, res as any, [error as any], 'Internal server error: ' + (error as any).message, 500);
	}
};

export const declineFirstCardPayment = async (req: Request, res: Response): Promise<any> => {
	try {
		const { id, checkerUserId, decisionReason } = req.body as any;
		if (!id) return response(req as any, res as any, [], 'id is required', 400);
		if (!decisionReason) return response(req as any, res as any, [], 'decisionReason is required', 400);

		const record = await FirstCardPayment.findByPk(id);
		if (!record) return response(req as any, res as any, [], 'Record not found', 404);
		if (record.get('status') !== 'PENDING') return response(req as any, res as any, [], 'Record is not pending', 400);
		const txnType = record?.get('txnType');
		const txnId = record?.get('txnId');

		await record.update({
			status: 'DECLINED',
			checkerUserId: checkerUserId ?? null,
			decisionReason,
			is_first_transaction_completed: 0, //Completed
			decidedAt: new Date()
		});

		if (txnType == 3) {
			await Transaction.update({
				payment_gateway_status: 12, //Rejected
				payment_fullfillment_status: 11 //Rejected
			},
				{ where: { txnId: txnId } }
			);
		} else {
			await TransactionHistoryModel.update({
				payment_gateway_status: 12, //Rejected
				payment_fullfillment_status: 11 //Rejected

			},
				{ where: { transactionRef: txnId } }
			);
		}

		try {
			const user = await UserRegistration.findOne({
				where: { userId: record.get('userId') },
				attributes: ['firstname', 'username', 'email']
			});

			const email = user?.get('email') as string | undefined;
			if (email) {
				const displayName = (user?.get('firstname') || user?.get('username') || 'there') as string;
				const mailSubject = 'Bank details rejected - action required';
				const mailBody = `
					<div style="font-family:Arial,Helvetica,sans-serif;line-height:1.6;">
						<p>Hi ${displayName},</p>
						<p>Your recent card payment verification request was declined and the bank account details you provided were rejected.</p>
						<p><strong>Reason:</strong> ${decisionReason}</p>
						<p>Please add a new bank account (or update the incorrect details) in your SendItToo profile to continue using card payments.</p>
						<p>If you have any questions, reach out to our support team and we’ll be happy to help.</p>
						<p>Thanks,<br/>SendItToo Support</p>
					</div>
					`;

				const emailSent = await sendOTPEmail(email, { mailSubject, mailBody });
				if (!emailSent) {
					console.error(`Failed to send decline email to ${email}`);
					return response(req as any, res as any, [], 'Failed to send decline email to ' + email, 500);
				}
			}
		} catch (err) {
			console.error('Error notifying user about declined first card payment', err);
			return response(req as any, res as any, [], 'Error notifying user about declined first card payment', 500);
		}

		return response(req as any, res as any, record, 'First card payment declined');
	} catch (error) {
		return response(req as any, res as any, [error as any], 'Internal server error: ' + (error as any).message, 500);
	}
};
