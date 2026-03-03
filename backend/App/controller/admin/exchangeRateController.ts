import { Request, Response } from "express";
import ExchangeRate from "../../model/ExchangeRate";
import UserRegistration from "../../model/UserRegistration";
import { response } from "../../../Helpers/response";
import { Op } from "sequelize";

// Create new exchange rate pair
export const createExchangeRate = async (req: Request, res: Response): Promise<any> => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return response(req, res, [], 'Request body is required', 400);
        }

        const { sourceCurrency, targetCurrency, rate, startDate, description } = req.body;
        const authUser = (req as any).authUser;
        const createdBy = authUser?.id;
        const createdByEmail = authUser?.email;

        console.log("createdBy:", createdBy);
        console.log("createdByEmail:", createdByEmail);

        if (!sourceCurrency || !targetCurrency || rate === undefined || rate === null) {
            return response(req, res, [], "sourceCurrency, targetCurrency, and rate are required", 400);
        }

        if (!createdBy) {
            return response(req, res, [], "User authentication required", 401);
        }

        const src = String(sourceCurrency).toUpperCase();
        const dst = String(targetCurrency).toUpperCase();
        const numericRate = typeof rate === 'string' ? parseFloat(rate) : rate;

        if (!isFinite(numericRate) || numericRate <= 0) {
            return response(req, res, [], "Rate must be a positive number", 400);
        }

        // Step 1: Deactivate any active exchange rates for the same currency pair
        const existingActiveRate = await ExchangeRate.findOne({
            where: {
                sourceCurrency: src,
                targetCurrency: dst,
                isActive: true
            }
        });

        if (existingActiveRate) {
            await ExchangeRate.update(
                {
                    isActive: false,
                    endDate: new Date()
                },
                { where: { id: existingActiveRate.id } }
            );
        }

        // Step 2: Create the new exchange rate
        const effectiveStartDate = startDate ? new Date(startDate) : new Date();

        const newExchangeRate = await ExchangeRate.create({
            sourceCurrency: src,
            targetCurrency: dst,
            rate: numericRate,
            startDate: effectiveStartDate,
            isActive: true,
            createdBy,
            description: description || `Exchange rate ${src} -> ${dst}`
        });

        const responseData = {
            ...newExchangeRate.toJSON(),
            author: createdByEmail
        };

        return response(
            req,
            res,
            [responseData],
            `Exchange rate ${src}/${dst} created successfully`,
            201
        );
    } catch (err) {
        console.error("createExchangeRate error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};


// Update existing exchange rate
export const updateExchangeRate = async (req: Request, res: Response): Promise<any> => {
    try {
        const { id } = req.params;
        const { rate, description } = req.body;
        const authUser = (req as any).authUser;
        const updatedBy = authUser?.id;
        const updatedByEmail = authUser?.email;

        if (!id || isNaN(Number(id))) {
            return response(req, res, [], "Valid exchange rate ID is required", 400);
        }

        if (!updatedBy) {
            return response(req, res, [], "User authentication required", 401);
        }

        if (rate === undefined && !description) {
            return response(req, res, [], "At least one field (rate or description) must be provided", 400);
        }

        const numericRate = rate !== undefined ? (typeof rate === 'string' ? parseFloat(rate) : rate) : null;

        if (numericRate !== null && (!isFinite(numericRate) || numericRate <= 0)) {
            return response(req, res, [], "Rate must be a positive number", 400);
        }

        const updateData: any = {};
        if (numericRate !== null) updateData.rate = numericRate;
        if (description !== undefined) updateData.description = description;

        const [updatedRowsCount] = await ExchangeRate.update(updateData, {
            where: { id: Number(id) }
        });

        if (updatedRowsCount === 0) {
            return response(req, res, [], "Exchange rate not found", 404);
        }

        const updatedRate = await ExchangeRate.findByPk(Number(id), {
            include: [{
                model: UserRegistration,
                as: 'creator',
                attributes: ['email', 'username']
            }]
        });

        const responseData = updatedRate ? {
            ...updatedRate.toJSON(),
            updatedByEmail: updatedByEmail
        } : null;

        return response(
            req,
            res,
            responseData ? [responseData] : [],
            `Exchange rate with ID ${id} updated successfully`,
            200
        );
    } catch (err) {
        console.error("updateExchangeRate error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Deactivate exchange rate (soft delete)
export const deactivateExchangeRate = async (req: Request, res: Response): Promise<any> => {
    try {
        const { id } = req.params;
        const authUser = (req as any).authUser;
        const deactivatedBy = authUser?.id;
        const deactivatedByEmail = authUser?.email;

        if (!id || isNaN(Number(id))) {
            return response(req, res, [], "Valid exchange rate ID is required", 400);
        }

        if (!deactivatedBy) {
            return response(req, res, [], "User authentication required", 401);
        }

        const exchangeRate = await ExchangeRate.findByPk(Number(id));
        if (!exchangeRate) {
            return response(req, res, [], "Exchange rate not found", 404);
        }

        if (!exchangeRate.isActive) {
            return response(req, res, [], "Exchange rate is already inactive", 400);
        }

        await ExchangeRate.update(
            {
                isActive: false,
                endDate: new Date()
            },
            { where: { id: Number(id) } }
        );

        const updatedRate = await ExchangeRate.findByPk(Number(id), {
            include: [{
                model: UserRegistration,
                as: 'creator',
                attributes: ['email', 'username']
            }]
        });

        const responseData = updatedRate ? {
            ...updatedRate.toJSON(),
            deactivatedByEmail: deactivatedByEmail
        } : null;

        return response(
            req,
            res,
            responseData ? [responseData] : [],
            `Exchange rate with ID ${id} deactivated successfully`,
            200
        );
    } catch (err) {
        console.error("deactivateExchangeRate error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Get all exchange rates (with history)
export const listExchangeRates = async (req: Request, res: Response): Promise<any> => {
    try {
        const {
            sourceCurrency,
            targetCurrency,
            isActive,
            page = 1,
            limit = 50,
            includeHistory = false
        } = req.body || {};

        const offset = (Number(page) - 1) * Number(limit);

        const whereClause: any = {};

        if (sourceCurrency) {
            whereClause.sourceCurrency = String(sourceCurrency).toUpperCase();
        }

        if (targetCurrency) {
            whereClause.targetCurrency = String(targetCurrency).toUpperCase();
        }

        // If no isActive is passed, we default to true for only active exchange rates
        if (isActive !== undefined) {
            whereClause.isActive = Boolean(isActive);
        } else if (!includeHistory) {
            whereClause.isActive = true; // Default to only active exchange rates if includeHistory is false
        }

        const exchangeRates = await ExchangeRate.findAndCountAll({
            where: whereClause,
            attributes: [
                "id",
                "sourceCurrency",
                "targetCurrency",
                "rate",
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
                as: 'creator',
                attributes: ['email', 'username'],
                required: false
            }],
            order: [['createdAt', 'DESC']],
            limit: Number(limit),
            offset: offset
        });

        return response(
            req,
            res,
            {
                data: exchangeRates.rows,
                pagination: {
                    currentPage: Number(page),
                    totalPages: Math.ceil(exchangeRates.count / Number(limit)),
                    totalItems: exchangeRates.count,
                    itemsPerPage: Number(limit)
                }
            },
            "Exchange rates fetched successfully",
            200
        );
    } catch (err) {
        console.error("listExchangeRates error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};



// Get exchange rate by currency pair
export const getExchangeRateByPair = async (req: Request, res: Response): Promise<any> => {
    try {
        const { source, target } = req.params;

        if (!source || !target) {
            return response(req, res, [], "Source and target currencies are required", 400);
        }

        const src = String(source).toUpperCase();
        const dst = String(target).toUpperCase();

        const exchangeRate = await ExchangeRate.findOne({
            where: {
                sourceCurrency: src,
                targetCurrency: dst,
                isActive: true
            },
            attributes: [
                "id",
                "sourceCurrency",
                "targetCurrency",
                "rate",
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
                as: 'creator',
                attributes: ['email', 'username'],
                required: false
            }]
        });

        if (!exchangeRate) {
            return response(req, res, [], `No active exchange rate found for ${src}/${dst}`, 404);
        }

        return response(req, res, [exchangeRate], "Exchange rate fetched successfully", 200);
    } catch (err) {
        console.error("getExchangeRateByPair error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Get exchange rate history for a specific pair
export const getExchangeRateHistory = async (req: Request, res: Response): Promise<any> => {
    try {
        const { source, target, page = 1, limit = 50 } = req.body || {};

        const offset = (Number(page) - 1) * Number(limit);

        // Build dynamic where clause
        const whereClause: any = {};

        if (source?.trim()) {
            whereClause.sourceCurrency = String(source).trim().toUpperCase();
        }

        if (target?.trim()) {
            whereClause.targetCurrency = String(target).trim().toUpperCase();
        }

        const exchangeRates = await ExchangeRate.findAndCountAll({
            where: whereClause, // Use dynamic where clause
            attributes: [
                "id",
                "sourceCurrency",
                "targetCurrency",
                "rate",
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
                    as: "creator",
                    attributes: ["email", "username"],
                    required: false
                }
            ],
            order: [["createdAt", "DESC"]],
            limit: Number(limit),
            offset
        });

        const filterText = source && target
            ? `${String(source).toUpperCase()}/${String(target).toUpperCase()}`
            : "all currencies";

        return response(
            req,
            res,
            {
                data: exchangeRates.rows,
                pagination: {
                    currentPage: Number(page),
                    totalPages: Math.ceil(exchangeRates.count / Number(limit)),
                    totalItems: exchangeRates.count,
                    itemsPerPage: Number(limit)
                }
            },
            `Exchange rate history for ${filterText} fetched successfully`,
            200
        );
    } catch (err) {
        console.error("getExchangeRateHistory error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};
// Get exchange rate by ID
export const getExchangeRateById = async (req: Request, res: Response): Promise<any> => {
    try {
        const { id } = req.params;

        if (!id || isNaN(Number(id))) {
            return response(req, res, [], "Valid exchange rate ID is required", 400);
        }

        const exchangeRate = await ExchangeRate.findByPk(Number(id), {
            attributes: [
                "id",
                "sourceCurrency",
                "targetCurrency",
                "rate",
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
                as: 'creator',
                attributes: ['email', 'username'],
                required: false
            }]
        });

        if (!exchangeRate) {
            return response(req, res, [], "Exchange rate not found", 404);
        }

        return response(req, res, [exchangeRate], "Exchange rate fetched successfully", 200);
    } catch (err) {
        console.error("getExchangeRateById error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};