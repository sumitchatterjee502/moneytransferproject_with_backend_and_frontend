import { Request, Response } from "express";
import TransactionConfig from "../../model/TransactionConfig";
import UserRegistration from "../../model/UserRegistration";
import { response } from "../../../Helpers/response";
import { Op } from "sequelize";

// List Transaction Configs
export const listTransactionConfigs = async (req: Request, res: Response): Promise<any> => {
  try {
    const {
      transactionType,
      currency,
      status,
      page = 1,
      limit = 50
    } = req.body || {};

    const offset = (Number(page) - 1) * Number(limit);

    const whereClause: any = {};

    if (transactionType) {
      whereClause.transactionType = String(transactionType).toUpperCase();
    }

    if (currency) {
      whereClause.currency = String(currency).toUpperCase();
    }

    if (status !== undefined) {
      whereClause.status = Boolean(status);
    }

    const transactionConfigs = await TransactionConfig.findAndCountAll({
      where: whereClause,
      attributes: [
        "id",
        "transactionType",
        "transactionFee",
        "currency",
        "minimumValue",
        "maximumValue",
        "minimumDenomination",
        "approvedPaymentCardsLink",
        "transactionReferencePrefix",
        "priceList",
        "priceListZwg",
        "status",
        "createdBy",
        "createdAt",
        "updatedAt"
      ],
      include: [{
        model: UserRegistration,
        as: 'creator',
        attributes: ['id', 'email', 'username', 'firstname', 'lastname'],
        required: false
      }],
      order: [['createdAt', 'DESC']],
      limit: Number(limit),
      offset: offset
    });

    const responseData = transactionConfigs.rows.map((config: any) => {
      const plain = config.toJSON();
      const creator = plain.creator;
      const nameFromFirstLast = creator ? `${creator.firstname || ''} ${creator.lastname || ''}`.trim() : '';
      return {
        ...plain,
        createdByName: creator ? (nameFromFirstLast || creator.username || creator.email) : null
      };
    });

    return response(
      req,
      res,
      {
        data: responseData,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(transactionConfigs.count / Number(limit)),
          totalItems: transactionConfigs.count,
          itemsPerPage: Number(limit)
        }
      },
      "Transaction configs fetched successfully",
      200
    );
  } catch (err) {
    console.error("listTransactionConfigs error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

// Add Transaction Config
export const addTransactionConfig = async (req: Request, res: Response): Promise<any> => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }

    const {
      transactionType,
      transactionFee,
      currency,
      minimumValue,
      maximumValue,
      minimumDenomination,
      approvedPaymentCardsLink,
      transactionReferencePrefix,
      status
    } = req.body;

    const createdBy = (req as any).authUser?.id;
    const createdByEmail = (req as any).authUser?.email;

    if (!createdBy) {
      return response(req, res, [], "User authentication required", 401);
    }

    // Validate required fields
    if (!transactionType || !currency || !transactionReferencePrefix) {
      return response(req, res, [], "transactionType, currency, and transactionReferencePrefix are required", 400);
    }

    // Validate transaction type
    if (!['SEND_MONEY', 'AIRTIME', 'ELECTRICITY'].includes(String(transactionType).toUpperCase())) {
      return response(req, res, [], "transactionType must be 'SEND_MONEY', 'AIRTIME', or 'ELECTRICITY'", 400);
    }

    // Validate numeric fields
    const numericTransactionFee = transactionFee !== undefined && transactionFee !== null
      ? (typeof transactionFee === 'string' ? parseFloat(transactionFee) : transactionFee)
      : 0;
    const numericMinimumValue = minimumValue !== undefined && minimumValue !== null
      ? (typeof minimumValue === 'string' ? parseFloat(minimumValue) : minimumValue)
      : 0;
    const numericMaximumValue = maximumValue !== undefined && maximumValue !== null
      ? (typeof maximumValue === 'string' ? parseFloat(maximumValue) : maximumValue)
      : 0;
    const numericMinimumDenomination = minimumDenomination !== undefined && minimumDenomination !== null
      ? (typeof minimumDenomination === 'string' ? parseFloat(minimumDenomination) : minimumDenomination)
      : 0;

    // Validate that minimum value is less than maximum value
    if (numericMinimumValue >= numericMaximumValue && numericMaximumValue > 0) {
      return response(req, res, [], "minimumValue must be less than maximumValue", 400);
    }

    // Validate that all numeric values are non-negative
    if (numericTransactionFee < 0 || numericMinimumValue < 0 || numericMaximumValue < 0 || numericMinimumDenomination < 0) {
      return response(req, res, [], "All numeric values must be non-negative", 400);
    }

    // Note: We allow multiple configs for the same transaction type (with different currencies), but only one can be active
    // The logic below automatically deactivates other active configs when adding a new active one

    // Validate approvedPaymentCardsLink - should be provided for SEND_MONEY only
    if (String(transactionType).toUpperCase() === 'SEND_MONEY' && !approvedPaymentCardsLink) {
      // Warning but not blocking - could be added later
    }

    const finalStatus = status !== undefined ? Boolean(status) : true;

    // If adding a new config with status active, deactivate all other active configs of the same transaction type
    if (finalStatus === true) {
      await TransactionConfig.update(
        { status: false },
        {
          where: {
            transactionType: String(transactionType).toUpperCase(),
            status: true
          }
        }
      );
    }

    const newTransactionConfig = await TransactionConfig.create({
      transactionType: String(transactionType).toUpperCase() as 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY',
      transactionFee: numericTransactionFee,
      currency: String(currency).toUpperCase(),
      minimumValue: numericMinimumValue,
      maximumValue: numericMaximumValue,
      minimumDenomination: numericMinimumDenomination,
      approvedPaymentCardsLink: approvedPaymentCardsLink || null,
      transactionReferencePrefix: String(transactionReferencePrefix).trim(),
      status: finalStatus,
      createdBy
    });

    const responseData = {
      ...newTransactionConfig.toJSON(),
      createdByEmail
    };

    return response(
      req,
      res,
      [responseData],
      "Transaction config created successfully",
      201
    );
  } catch (err) {
    console.error("addTransactionConfig error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

// Edit Transaction Config
export const editTransactionConfig = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.body;
    const {
      transactionType,
      transactionFee,
      currency,
      minimumValue,
      maximumValue,
      minimumDenomination,
      approvedPaymentCardsLink,
      transactionReferencePrefix,
      priceList,
      priceListZwg,
      status
    } = req.body;

    if (!id || isNaN(Number(id))) {
      return response(req, res, [], "Valid transaction config ID is required", 400);
    }

    const transactionConfig = await TransactionConfig.findByPk(Number(id));
    if (!transactionConfig) {
      return response(req, res, [], "Transaction config not found", 404);
    }

    // Build update data
    const updateData: any = {};

    if (transactionType !== undefined) {
      if (!['SEND_MONEY', 'AIRTIME', 'ELECTRICITY'].includes(String(transactionType).toUpperCase())) {
        return response(req, res, [], "transactionType must be 'SEND_MONEY', 'AIRTIME', or 'ELECTRICITY'", 400);
      }
      updateData.transactionType = String(transactionType).toUpperCase() as 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY';
    }

    if (transactionFee !== undefined) {
      const numericTransactionFee = typeof transactionFee === 'string' ? parseFloat(transactionFee) : transactionFee;
      if (!isFinite(numericTransactionFee) || numericTransactionFee < 0) {
        return response(req, res, [], "transactionFee must be a non-negative number", 400);
      }
      updateData.transactionFee = numericTransactionFee;
    }

    if (currency !== undefined) {
      updateData.currency = String(currency).toUpperCase();
    }

    if (minimumValue !== undefined) {
      const numericMinimumValue = typeof minimumValue === 'string' ? parseFloat(minimumValue) : minimumValue;
      if (!isFinite(numericMinimumValue) || numericMinimumValue < 0) {
        return response(req, res, [], "minimumValue must be a non-negative number", 400);
      }
      updateData.minimumValue = numericMinimumValue;
    }

    if (maximumValue !== undefined) {
      const numericMaximumValue = typeof maximumValue === 'string' ? parseFloat(maximumValue) : maximumValue;
      if (!isFinite(numericMaximumValue) || numericMaximumValue < 0) {
        return response(req, res, [], "maximumValue must be a non-negative number", 400);
      }
      updateData.maximumValue = numericMaximumValue;
    }

    if (minimumDenomination !== undefined) {
      const numericMinimumDenomination = typeof minimumDenomination === 'string' ? parseFloat(minimumDenomination) : minimumDenomination;
      if (!isFinite(numericMinimumDenomination) || numericMinimumDenomination < 0) {
        return response(req, res, [], "minimumDenomination must be a non-negative number", 400);
      }
      updateData.minimumDenomination = numericMinimumDenomination;
    }

    if (approvedPaymentCardsLink !== undefined) {
      updateData.approvedPaymentCardsLink = approvedPaymentCardsLink || null;
    }

    if (transactionReferencePrefix !== undefined) {
      updateData.transactionReferencePrefix = String(transactionReferencePrefix).trim();
    }

    if (priceList !== undefined) {
      updateData.priceList = priceList || [];
    }

    if (priceListZwg !== undefined) {
      updateData.priceListZwg = priceListZwg || [];
    }

    if (status !== undefined) {
      const newStatus = Boolean(status);
      updateData.status = newStatus;

      // If setting status to active, deactivate all other active configs of the same transaction type
      if (newStatus === true) {
        const currentTransactionType = updateData.transactionType || transactionConfig.transactionType;
        await TransactionConfig.update(
          { status: false },
          {
            where: {
              transactionType: currentTransactionType,
              status: true,
              id: { [Op.ne]: Number(id) }
            }
          }
        );
      }
    }

    // Validate minimum and maximum value relationship if both are being updated or exist
    const finalMinimumValue = updateData.minimumValue !== undefined ? updateData.minimumValue : transactionConfig.minimumValue;
    const finalMaximumValue = updateData.maximumValue !== undefined ? updateData.maximumValue : transactionConfig.maximumValue;
    if (finalMinimumValue >= finalMaximumValue && finalMaximumValue > 0) {
      return response(req, res, [], "minimumValue must be less than maximumValue", 400);
    }

    // Note: We allow multiple configs for the same transaction type, but only one can be active at a time
    // The business logic above already handles deactivating other active configs of the same type

    await transactionConfig.update(updateData);

    const updatedConfig = await TransactionConfig.findByPk(Number(id), {
      include: [{
        model: UserRegistration,
        as: 'creator',
        attributes: ['id', 'email', 'username', 'firstname', 'lastname'],
        required: false
      }]
    });

    const plain = (updatedConfig as any).toJSON();
    const creator = plain.creator;
    const nameFromFirstLast = creator ? `${creator.firstname || ''} ${creator.lastname || ''}`.trim() : '';
    const responseData = {
      ...plain,
      createdByName: creator ? (nameFromFirstLast || creator.username || creator.email) : null
    };

    return response(
      req,
      res,
      [responseData],
      "Transaction config updated successfully",
      200
    );
  } catch (err) {
    console.error("editTransactionConfig error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

// Status Change Transaction Config
export const changeTransactionConfigStatus = async (req: Request, res: Response): Promise<any> => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }

    const { id, status } = req.body;

    if (!id || isNaN(Number(id))) {
      return response(req, res, [], "Valid transaction config ID is required", 400);
    }

    if (status === undefined || typeof status !== 'boolean') {
      return response(req, res, [], "status (boolean) is required", 400);
    }

    const transactionConfig = await TransactionConfig.findByPk(Number(id));
    if (!transactionConfig) {
      return response(req, res, [], "Transaction config not found", 404);
    }

    const newStatus = Boolean(status);

    // If setting status to active, deactivate all other active configs of the same transaction type
    if (newStatus === true) {
      await TransactionConfig.update(
        { status: false },
        {
          where: {
            transactionType: transactionConfig.transactionType,
            status: true,
            id: { [Op.ne]: Number(id) }
          }
        }
      );
    }

    transactionConfig.status = newStatus;
    await transactionConfig.save();

    const updatedConfig = await TransactionConfig.findByPk(Number(id), {
      include: [{
        model: UserRegistration,
        as: 'creator',
        attributes: ['id', 'email', 'username', 'firstname', 'lastname'],
        required: false
      }]
    });

    const plain = (updatedConfig as any).toJSON();
    const creator = plain.creator;
    const nameFromFirstLast = creator ? `${creator.firstname || ''} ${creator.lastname || ''}`.trim() : '';
    const responseData = {
      ...plain,
      createdByName: creator ? (nameFromFirstLast || creator.username || creator.email) : null
    };

    const statusText = status ? 'activated' : 'deactivated';
    return response(
      req,
      res,
      [responseData],
      `Transaction config ${statusText} successfully`,
      200
    );
  } catch (err) {
    console.error("changeTransactionConfigStatus error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

// Get Transaction Config by ID
export const getTransactionConfigById = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.body;

    if (!id || isNaN(Number(id))) {
      return response(req, res, [], "Valid transaction config ID is required", 400);
    }

    const transactionConfig = await TransactionConfig.findByPk(Number(id), {
      include: [{
        model: UserRegistration,
        as: 'creator',
        attributes: ['id', 'email', 'username', 'firstname', 'lastname'],
        required: false
      }]
    });

    if (!transactionConfig) {
      return response(req, res, [], "Transaction config not found", 404);
    }

    const plain = (transactionConfig as any).toJSON();
    const creator = plain.creator;
    const nameFromFirstLast = creator ? `${creator.firstname || ''} ${creator.lastname || ''}`.trim() : '';
    const responseData = {
      ...plain,
      createdByName: creator ? (nameFromFirstLast || creator.username || creator.email) : null
    };

    return response(req, res, [responseData], "Transaction config fetched successfully", 200);
  } catch (err) {
    console.error("getTransactionConfigById error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

// Get Transaction Config by Type (User API)
export const getTransactionConfigByType = async (req: Request, res: Response): Promise<any> => {
  try {
    const { transactionType, currency } = req.body;

    if (!transactionType) {
      return response(req, res, [], "transactionType is required", 400);
    }

    // Validate transaction type
    if (!['SEND_MONEY', 'AIRTIME', 'ELECTRICITY'].includes(String(transactionType).toUpperCase())) {
      return response(req, res, [], "transactionType must be 'SEND_MONEY', 'AIRTIME', or 'ELECTRICITY'", 400);
    }

    const whereClause: any = {
      transactionType: String(transactionType).toUpperCase(),
      status: true // Only return active configs
    };

    // Optional currency filter
    if (currency) {
      whereClause.currency = String(currency).toUpperCase();
    }

    const transactionConfig = await TransactionConfig.findOne({
      where: whereClause,
      attributes: [
        "id",
        "transactionType",
        "transactionFee",
        "currency",
        "minimumValue",
        "maximumValue",
        "minimumDenomination",
        "approvedPaymentCardsLink",
        "transactionReferencePrefix",
        "priceList",
        "priceListZwg",
        "status",
        "createdAt",
        "updatedAt"
      ],
      order: [['createdAt', 'DESC']] // Get the most recent one if multiple exist (shouldn't happen due to business logic)
    });

    if (!transactionConfig) {
      return response(
        req,
        res,
        [],
        `No active transaction config found for type: ${String(transactionType).toUpperCase()}${currency ? ` and currency: ${String(currency).toUpperCase()}` : ''}`,
        404
      );
    }

    return response(req, res, [transactionConfig], "Transaction config fetched successfully", 200);
  } catch (err) {
    console.error("getTransactionConfigByType error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

