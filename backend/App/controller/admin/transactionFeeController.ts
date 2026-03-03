import { Request, Response } from "express";
import TransactionFee from "../../model/TransactionFee";
import UserRegistration from "../../model/UserRegistration";
import { response } from "../../../Helpers/response";
import { Op } from "sequelize";

// Create new transaction fee
export const createTransactionFee = async (req: Request, res: Response): Promise<any> => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return response(req, res, [], 'Request body is required', 400);
        }

        const {
            feeType,
            transactionType,
            feeValue,
            currency,
            minimumFee,
            maximumFee,
            startDate,
            description
        } = req.body;
        const createdBy = (req as any).authUser?.id;
        const createdByEmail = (req as any).authUser?.email;

        if (!feeType || !transactionType || feeValue === undefined || feeValue === null) {
            return response(req, res, [], "feeType, transactionType, and feeValue are required", 400);
        }

        if (!createdBy) {
            return response(req, res, [], "User authentication required", 401);
        }

        // Validate fee type
        if (!['FLAT', 'PERCENTAGE'].includes(feeType)) {
            return response(req, res, [], "feeType must be either 'FLAT' or 'PERCENTAGE'", 400);
        }

        // Validate transaction type
        if (!['SEND_MONEY', 'AIRTIME', 'ELECTRICITY'].includes(transactionType)) {
            return response(req, res, [], "transactionType must be 'SEND_MONEY', 'AIRTIME', or 'ELECTRICITY'", 400);
        }

        const numericFeeValue = typeof feeValue === 'string' ? parseFloat(feeValue) : feeValue;
        if (!isFinite(numericFeeValue) || numericFeeValue < 0) {
            return response(req, res, [], "feeValue must be a non-negative number", 400);
        }

        // For percentage fees, validate range
        if (feeType === 'PERCENTAGE' && numericFeeValue > 100) {
            return response(req, res, [], "Percentage fee cannot exceed 100%", 400);
        }

        // Step 1: Deactivate any active fee for the same transaction type and fee type
        const existingActiveFee = await TransactionFee.findOne({
            where: {
                transactionType,
                feeType,
                isActive: true
            }
        });

        if (existingActiveFee) {
            await TransactionFee.update(
                {
                    isActive: false,
                    endDate: new Date()
                },
                { where: { id: existingActiveFee.id } }
            );
        }

        // Step 2: Create the new transaction fee
        const effectiveStartDate = startDate ? new Date(startDate) : new Date();

        let numericMinimumFee = null;
        let numericMaximumFee = null;

        if (minimumFee !== undefined && minimumFee !== null) {
            numericMinimumFee = typeof minimumFee === 'string' ? parseFloat(minimumFee) : minimumFee;
        }

        if (maximumFee !== undefined && maximumFee !== null) {
            numericMaximumFee = typeof maximumFee === 'string' ? parseFloat(maximumFee) : maximumFee;
        }

        const newTransactionFee = await TransactionFee.create({
            feeType,
            transactionType,
            feeValue: numericFeeValue,
            currency: currency ? String(currency).toUpperCase() : null,
            minimumFee: numericMinimumFee,
            maximumFee: numericMaximumFee,
            startDate: effectiveStartDate,
            isActive: true,
            createdBy,
            description: description || `${feeType} fee for ${transactionType}`,
        });

        // Include creator info in the response
        const responseData = {
            ...newTransactionFee.toJSON(),
            createdByEmail
        };

        return response(
            req,
            res,
            [responseData],
            `Transaction fee created successfully for ${transactionType} (${feeType})`,
            201
        );
    } catch (err) {
        console.error("createTransactionFee error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Update existing transaction fee
export const updateTransactionFee = async (req: Request, res: Response): Promise<any> => {
    try {
        const { id } = req.params;
        const {
            feeValue,
            currency,
            minimumFee,
            maximumFee,
            description
        } = req.body;
        const updatedBy = (req as any).user?.id;

        if (!id || isNaN(Number(id))) {
            return response(req, res, [], "Valid transaction fee ID is required", 400);
        }

        if (!updatedBy) {
            return response(req, res, [], "User authentication required", 401);
        }

        if (feeValue === undefined && !currency && minimumFee === undefined && maximumFee === undefined && description === undefined) {
            return response(req, res, [], "At least one field must be provided for update", 400);
        }

        const updateData: any = {};

        if (feeValue !== undefined) {
            const numericFeeValue = typeof feeValue === 'string' ? parseFloat(feeValue) : feeValue;
            if (!isFinite(numericFeeValue) || numericFeeValue < 0) {
                return response(req, res, [], "feeValue must be a non-negative number", 400);
            }
            updateData.feeValue = numericFeeValue;
        }

        if (currency !== undefined) {
            updateData.currency = currency ? String(currency).toUpperCase() : null;
        }

        if (minimumFee !== undefined) {
            if (minimumFee === null) {
                updateData.minimumFee = null;
            } else {
                const numericMinimumFee = typeof minimumFee === 'string' ? parseFloat(minimumFee) : minimumFee;
                if (!isFinite(numericMinimumFee) || numericMinimumFee < 0) {
                    return response(req, res, [], "minimumFee must be a non-negative number", 400);
                }
                updateData.minimumFee = numericMinimumFee;
            }
        }

        if (maximumFee !== undefined) {
            if (maximumFee === null) {
                updateData.maximumFee = null;
            } else {
                const numericMaximumFee = typeof maximumFee === 'string' ? parseFloat(maximumFee) : maximumFee;
                if (!isFinite(numericMaximumFee) || numericMaximumFee < 0) {
                    return response(req, res, [], "maximumFee must be a non-negative number", 400);
                }
                updateData.maximumFee = numericMaximumFee;
            }
        }

        if (description !== undefined) {
            updateData.description = description;
        }

        // Validate minimum and maximum fee relationship if both are being updated
        if (updateData.minimumFee !== undefined && updateData.maximumFee !== undefined) {
            if (updateData.minimumFee !== null && updateData.maximumFee !== null && updateData.minimumFee > updateData.maximumFee) {
                return response(req, res, [], "minimumFee cannot be greater than maximumFee", 400);
            }
        }

        const [updatedRowsCount] = await TransactionFee.update(updateData, {
            where: { id: Number(id) }
        });

        if (updatedRowsCount === 0) {
            return response(req, res, [], "Transaction fee not found", 404);
        }

        const updatedFee = await TransactionFee.findByPk(Number(id));

        return response(
            req,
            res,
            updatedFee ? [updatedFee] : [],
            `Transaction fee with ID ${id} updated successfully`,
            200
        );
    } catch (err) {
        console.error("updateTransactionFee error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Deactivate transaction fee
export const deactivateTransactionFee = async (req: Request, res: Response): Promise<any> => {
    try {
        const { id } = req.params;
        const deactivatedBy = (req as any).user?.id;

        if (!id || isNaN(Number(id))) {
            return response(req, res, [], "Valid transaction fee ID is required", 400);
        }

        if (!deactivatedBy) {
            return response(req, res, [], "User authentication required", 401);
        }

        const transactionFee = await TransactionFee.findByPk(Number(id));
        if (!transactionFee) {
            return response(req, res, [], "Transaction fee not found", 404);
        }

        if (!transactionFee.isActive) {
            return response(req, res, [], "Transaction fee is already inactive", 400);
        }

        // Set end date to current time and deactivate
        await TransactionFee.update(
            {
                isActive: false,
                endDate: new Date()
            },
            { where: { id: Number(id) } }
        );

        const updatedFee = await TransactionFee.findByPk(Number(id));

        return response(
            req,
            res,
            updatedFee ? [updatedFee] : [],
            `Transaction fee with ID ${id} deactivated successfully`,
            200
        );
    } catch (err) {
        console.error("deactivateTransactionFee error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Get all transaction fees (with history)
export const listTransactionFees = async (req: Request, res: Response): Promise<any> => {
    try {
        const {
            transactionType,
            feeType,
            isActive,
            page = 1,
            limit = 50,
            includeHistory = false
        } = req.body || {};

        const offset = (Number(page) - 1) * Number(limit);

        const whereClause: any = {};

        // Handle optional filtering by transactionType and feeType
        if (transactionType) {
            whereClause.transactionType = String(transactionType).toUpperCase();
        }

        if (feeType) {
            whereClause.feeType = String(feeType).toUpperCase();
        }

        // Handle the isActive filter: If no value provided, default to only active fees (unless includeHistory is true)
        if (isActive !== undefined) {
            whereClause.isActive = Boolean(isActive);
        } else if (!includeHistory) {
            whereClause.isActive = true;  // Default to active fees if includeHistory is false
        }

        // Query the database for transaction fees, with pagination and filtering
        const transactionFees = await TransactionFee.findAndCountAll({
            where: whereClause,
            attributes: [
                "id",
                "feeType",
                "transactionType",
                "feeValue",
                "currency",
                "minimumFee",
                "maximumFee",
                "startDate",
                "endDate",
                "isActive",
                "createdBy",
                "description",
                "createdAt",
                "updatedAt"
            ],
            include: [{
                model: UserRegistration,
                as: 'creator', // This matches the alias set in the model
                attributes: ['email', 'username'],
                required: false
            }],
            order: [['createdAt', 'DESC']],
            limit: Number(limit),
            offset: offset
        });

        // Add creator info to the response
        const responseData = transactionFees.rows.map((fee: any) => ({
            ...fee.toJSON(),
            creator: fee.creator ? fee.creator : null // Include creator details
        }));

        // Return response with pagination information
        return response(
            req,
            res,
            {
                data: responseData,
                pagination: {
                    currentPage: Number(page),
                    totalPages: Math.ceil(transactionFees.count / Number(limit)),
                    totalItems: transactionFees.count,
                    itemsPerPage: Number(limit)
                }
            },
            "Transaction fees fetched successfully",
            200
        );
    } catch (err) {
        console.error("listTransactionFees error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Get transaction fee by transaction type and fee type
export const getTransactionFeeByType = async (req: Request, res: Response): Promise<any> => {
    try {
        const { transactionType, feeType } = req.params;

        if (!transactionType || !feeType) {
            return response(req, res, [], "Transaction type and fee type are required", 400);
        }

        const txType = String(transactionType).toUpperCase();
        const fType = String(feeType).toUpperCase();

        const transactionFee = await TransactionFee.findOne({
            where: {
                transactionType: txType,
                feeType: fType,
                isActive: true
            },
            attributes: [
                "id",
                "feeType",
                "transactionType",
                "feeValue",
                "currency",
                "minimumFee",
                "maximumFee",
                "startDate",
                "endDate",
                "isActive",
                "createdBy",
                "description",
                "createdAt",
                "updatedAt"
            ]
        });

        if (!transactionFee) {
            return response(req, res, [], `No active ${fType.toLowerCase()} fee found for ${txType.toLowerCase()}`, 404);
        }

        return response(req, res, [transactionFee], "Transaction fee fetched successfully", 200);
    } catch (err) {
        console.error("getTransactionFeeByType error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Get transaction fee history for a specific type
export const getTransactionFeeHistory = async (req: Request, res: Response): Promise<any> => {
    try {
        const { transactionType, feeType, page = 1, limit = 50 } = req.body || {};  // Extracting from req.body

        const offset = (Number(page) - 1) * Number(limit);

        // Build dynamic where clause based on input
        const whereClause: any = {};

        // Only add transactionType and feeType to whereClause if they are provided
        if (transactionType) {
            whereClause.transactionType = String(transactionType).toUpperCase();
        }

        if (feeType) {
            whereClause.feeType = String(feeType).toUpperCase();
        }

        // Fetch transaction fee history from the database with the filtering and pagination applied
        const transactionFees = await TransactionFee.findAndCountAll({
            where: whereClause,  // Using the dynamic where clause
            attributes: [
                "id",
                "feeType",
                "transactionType",
                "feeValue",
                "currency",
                "minimumFee",
                "maximumFee",
                "startDate",
                "endDate",
                "isActive",
                "createdBy",
                "description",
                "createdAt",
                "updatedAt"
            ],
            include: [
                {
                    model: UserRegistration,
                    as: "creator",  // Alias to include the creator's information
                    attributes: ["email", "username"],
                    required: false  // The join is optional
                }
            ],
            order: [["createdAt", "DESC"]],
            limit: Number(limit),
            offset: offset
        });

        // Construct a filter text to reflect the applied filters
        const filterText = (transactionType && feeType)
            ? `${String(transactionType).toUpperCase()}/${String(feeType).toUpperCase()}`
            : "all transaction types and fee types";  // If no filters, show all

        return response(
            req,
            res,
            {
                data: transactionFees.rows,
                pagination: {
                    currentPage: Number(page),
                    totalPages: Math.ceil(transactionFees.count / Number(limit)),
                    totalItems: transactionFees.count,
                    itemsPerPage: Number(limit)
                }
            },
            `Transaction fee history for ${filterText} fetched successfully`,
            200
        );
    } catch (err) {
        console.error("getTransactionFeeHistory error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};



// Get transaction fee by ID
export const getTransactionFeeById = async (req: Request, res: Response): Promise<any> => {
    try {
        const { id } = req.params;

        if (!id || isNaN(Number(id))) {
            return response(req, res, [], "Valid transaction fee ID is required", 400);
        }

        const transactionFee = await TransactionFee.findByPk(Number(id), {
            attributes: [
                "id",
                "feeType",
                "transactionType",
                "feeValue",
                "currency",
                "minimumFee",
                "maximumFee",
                "startDate",
                "endDate",
                "isActive",
                "createdBy",
                "description",
                "createdAt",
                "updatedAt"
            ]
        });

        if (!transactionFee) {
            return response(req, res, [], "Transaction fee not found", 404);
        }

        return response(req, res, [transactionFee], "Transaction fee fetched successfully", 200);
    } catch (err) {
        console.error("getTransactionFeeById error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};
