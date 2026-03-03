import { Request, Response } from "express";
import BusinessParameter from "../../model/businessParameter";
import { response } from "../../../Helpers/response";
import { Op } from "sequelize";

// Add a new parameter
export const addParameter = async (req: Request, res: Response): Promise<any> => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return response(req, res, [], 'Request body is required', 400);
        }

        const { parameter, value, description } = req.body;

        if (!parameter || !value) {
            return response(req, res, [], "Parameter and value are required", 400);
        }

        // Check if the parameter already exists
        const existing = await BusinessParameter.findOne({ where: { parameter } });
        if (existing) {
            return response(req, res, [], 'Parameter already exists', 400);
        }

        const newParameter = await BusinessParameter.create({ parameter, value, description });

        return response(
            req,
            res,
            [newParameter],
            `${parameter} added successfully`,
            201
        );
    } catch (err) {
        console.error("addParameter error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};


// // Update parameter
export const updateParameter = async (req: Request, res: Response): Promise<any> => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return response(req, res, [], 'Request body is required', 400);
        }

        const { parameter, value, description } = req.body;

        if (!parameter || !value) {
            return response(req, res, [], "Parameter and value are required", 400);
        }

        const [param, created] = await BusinessParameter.upsert(
            { parameter, value, description },
            { returning: true }
        );

        return response(
            req,
            res,
            [param],
            `${parameter} updated successfully`,
            200
        );
    } catch (err) {
        console.error("updateParameter error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

export const updateParameterById = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    const { parameter, value, description } = req.body;

    if (!parameter && !value && description === undefined) {
      return response(req, res, [], "At least one field must be provided", 400);
    }

    const updateData: any = {};
    if (parameter) updateData.parameter = parameter;
    if (value) updateData.value = value;
    if (description !== undefined) updateData.description = description;

    const [updatedRowsCount] = await BusinessParameter.update(updateData, {
      where: { id: Number(id) }
    });

    if (updatedRowsCount === 0) {
      return response(req, res, [], "Parameter not found", 404);
    }

    const updatedParam = await BusinessParameter.findByPk(Number(id));

    return response(
      req,
      res,
      updatedParam ? [updatedParam] : [],
      `Parameter with ID ${id} updated successfully`,
      200
    );

  } catch (err) {
    console.error("updateParameterById error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

// Get all parameters
export const listParameters = async (req: Request, res: Response): Promise<any> => {
    try {
        const params = await BusinessParameter.findAll({
            attributes: ["id", "parameter", "value", "description", "updatedAt"]
        });
        return response(req, res, params, "Business parameters fetched", 200);
    } catch (err) {
        console.error("listParameters error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Get parameter by key
export const getParameter = async (req: Request, res: Response): Promise<any> => {
    try {
        const { key } = req.params;
        const param = await BusinessParameter.findOne({
            where: { parameter: key },
            attributes: ["id", "parameter", "value", "description", "updatedAt"]
        });

        if (!param) {
            return response(req, res, [], "Parameter not found", 404);
        }

        return response(req, res, [param], "Business parameter fetched", 200);
    } catch (err) {
        console.error("getParameter error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Set or update an exchange rate for a currency pair
export const setExchangeRate = async (req: Request, res: Response): Promise<any> => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return response(req, res, [], 'Request body is required', 400);
        }

        const { sourceCurrency, targetCurrency, rate, description } = req.body as { sourceCurrency: string; targetCurrency: string; rate: string | number; description?: string };

        if (!sourceCurrency || !targetCurrency || (rate === undefined || rate === null)) {
            return response(req, res, [], "sourceCurrency, targetCurrency and rate are required", 400);
        }

        const src = String(sourceCurrency).toUpperCase();
        const dst = String(targetCurrency).toUpperCase();
        const numericRate = typeof rate === 'string' ? parseFloat(rate) : rate;

        if (!isFinite(numericRate) || numericRate <= 0) {
            return response(req, res, [], "rate must be a positive number", 400);
        }

        const parameter = `exchange_rate_${src}_${dst}`;

        const [param, created] = await BusinessParameter.upsert(
            { parameter, value: String(numericRate), description: description ?? `Exchange rate ${src} -> ${dst}` },
            { returning: true }
        );

        return response(
            req,
            res,
            [param],
            `${parameter} ${created ? 'created' : 'updated'} successfully`,
            200
        );
    } catch (err) {
        console.error("setExchangeRate error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Get exchange rate for a currency pair
export const getExchangeRateByPair = async (req: Request, res: Response): Promise<any> => {
    try {
        const { source, target } = req.params as { source: string; target: string };
        if (!source || !target) {
            return response(req, res, [], "source and target are required", 400);
        }
        const src = String(source).toUpperCase();
        const dst = String(target).toUpperCase();
        const parameter = `exchange_rate_${src}_${dst}`;

        const param = await BusinessParameter.findOne({ where: { parameter }, attributes: ["id", "parameter", "value", "description", "updatedAt"] });
        if (!param) {
            return response(req, res, [], "Parameter not found", 404);
        }
        return response(req, res, [param], "Exchange rate fetched", 200);
    } catch (err) {
        console.error("getExchangeRateByPair error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Delete parameter by ID
export const deleteParameter = async (req: Request, res: Response): Promise<any> => {
    try {
        const { id } = req.params;
        
        if (!id || isNaN(Number(id))) {
            return response(req, res, [], "Valid parameter ID is required", 400);
        }

        const deletedRowsCount = await BusinessParameter.destroy({
            where: { id: Number(id) }
        });

        if (deletedRowsCount === 0) {
            return response(req, res, [], "Parameter not found", 404);
        }

        return response(
            req,
            res,
            [],
            `Parameter with ID ${id} deleted successfully`,
            200
        );
    } catch (err) {
        console.error("deleteParameter error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Get parameters by category/prefix
export const getParametersByCategory = async (req: Request, res: Response): Promise<any> => {
    try {
        const { category } = req.params;
        
        if (!category) {
            return response(req, res, [], "Category is required", 400);
        }

        const params = await BusinessParameter.findAll({
            where: {
                parameter: {
                    [Op.like]: `${category}_%`
                }
            },
            attributes: ["id", "parameter", "value", "description", "updatedAt"],
            order: [['parameter', 'ASC']]
        });

        return response(req, res, params, `Parameters for category '${category}' fetched`, 200);
    } catch (err) {
        console.error("getParametersByCategory error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};

// Bulk update parameters
export const bulkUpdateParameters = async (req: Request, res: Response): Promise<any> => {
    try {
        if (!req.body || !Array.isArray(req.body)) {
            return response(req, res, [], 'Array of parameters is required', 400);
        }

        const parameters = req.body;
        const results = [];

        for (const param of parameters) {
            const { parameter, value, description } = param;
            
            if (!parameter || value === undefined) {
                results.push({ parameter: parameter || 'unknown', error: 'Parameter and value are required' });
                continue;
            }

            try {
                const [updatedParam, created] = await BusinessParameter.upsert(
                    { parameter, value: String(value), description },
                    { returning: true }
                );
                results.push({ 
                    parameter, 
                    success: true, 
                    action: created ? 'created' : 'updated',
                    data: updatedParam 
                });
            } catch (error) {
                results.push({ parameter, error: error instanceof Error ? error.message : 'Unknown error' });
            }
        }

        return response(
            req,
            res,
            results,
            'Bulk update completed',
            200
        );
    } catch (err) {
        console.error("bulkUpdateParameters error:", err);
        return response(req, res, [err], "Internal server error", 500);
    }
};