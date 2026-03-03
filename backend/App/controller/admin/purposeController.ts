import { Request, Response } from 'express';
import Purpose from '../../model/Purpose';
import { response } from '../../../Helpers/response';
import { Op } from "sequelize";

export const createPurpose = async (req: Request, res: Response): Promise<any> => {
  try {
    const { name, description, isActive } = req.body || {};
    if (!name) return response(req, res, [], 'name is required', 400);

    // Check if a Purpose with the same name already exists
    const existingPurpose = await Purpose.findOne({
      where: { name }
    });

    if (existingPurpose) {
      return response(req, res, [], 'Purpose with the same name already exists', 400);
    }

    const p = await Purpose.create({ 
      name, 
      description: description ?? null, 
      isActive: isActive !== false 
    });

    return response(req, res, [p], 'Purpose created successfully', 201);
  } catch (err) {
    console.error('createPurpose error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};


export const listPurposes = async (req: Request, res: Response): Promise<any> => {
  try {
    const { activeOnly } = req.body || {};
    const where: any = {};
    if (activeOnly) where.isActive = true;
    const items = await Purpose.findAll({ where, order: [['name', 'ASC']] });
    return response(req, res, items, 'Purposes fetched successfully', 200);
  } catch (err) {
    console.error('listPurposes error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};

export const updatePurpose = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    const { name, description, isActive } = req.body || {};
    const p = await Purpose.findByPk(Number(id));
    if (!p) return response(req, res, [], 'Purpose not found', 404);

    // Check if the updated name already exists for another Purpose (excluding the current one)
    const existingPurpose = await Purpose.findOne({
      where: {
        name,
        id: { [Op.ne]: p.id } // Exclude the current purpose by ID
      }
    });

    if (existingPurpose) {
      return response(req, res, [], 'Purpose with the same name already exists', 400);
    }

    // Update the purpose fields
    if (name !== undefined) p.name = name;
    if (description !== undefined) p.description = description;
    if (isActive !== undefined) p.isActive = Boolean(isActive);

    await p.save();
    return response(req, res, [p], 'Purpose updated successfully', 200);
  } catch (err) {
    console.error('updatePurpose error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};

export const deletePurpose = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    const p = await Purpose.findByPk(Number(id));
    if (!p) return response(req, res, [], 'Purpose not found', 404);
    await p.destroy();
    return response(req, res, [], 'Purpose deleted successfully', 200);
  } catch (err) {
    console.error('deletePurpose error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};


