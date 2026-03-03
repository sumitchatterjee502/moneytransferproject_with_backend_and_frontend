import { Request, Response } from 'express';
import ApprovedBin from '../../model/ApprovedBin';
import { response } from '../../../Helpers/response';
import { Op } from 'sequelize';

/**
 * Admin CRUD for Approved BINs
 * - POST   /admin/approved-bins      create
 * - GET    /admin/approved-bins      list (with optional ?status=1)
 * - GET    /admin/approved-bins/:id  get by id
 * - PUT    /admin/approved-bins/:id  update
 * - DELETE /admin/approved-bins/:id  remove (hard delete)
 *
 * Caller must enforce admin authentication/authorization.
 */

const validateBinNumber = (value: any): boolean => {
  if (typeof value !== 'string' && typeof value !== 'number') return false;
  const s = String(value).trim();
  return /^\d{16}$/.test(s);
};

export const createApprovedBin = async (req: Request, res: Response): Promise<any> => {
  try {
    const { bin_number, bin_brand, status = 1 } = req.body;
    const authUser = (req as any).authUser;
    const created_by = authUser?.id;

    if (!validateBinNumber(bin_number)) {
      //res.status(400).json({ error: true, message: 'bin_number must be 16 digits' });
      return response(req, res, [], 'bin_number must be 16 digits', 400);
    }

    const existing = await ApprovedBin.findOne({ where: { bin_number: String(bin_number).trim() } });
    if (existing) {
      //res.status(409).json({ error: true, message: 'BIN already exists' });
      return response(req, res, [], 'BIN already exists', 409);
    }

    const rec = await ApprovedBin.create({
      bin_number: String(bin_number).trim(),
      bin_brand: bin_brand ?? null,
      status: Number(status) ? 1 : 0,
      created_by,
    });

    //res.status(201).json({ error: false, data: rec });
    return response(req, res, [rec], 'BIN created successfully', 201);
  } catch (err: any) {
    console.error('createApprovedBin error:', err);
    //res.status(500).json({ error: true, message: 'Internal server error' });
    return response(req, res, [], 'Internal server error', 500);
  }
};

export const listApprovedBins = async (req: Request, res: Response): Promise<any> => {
  try {
    const { status, keyword, page = 1, limit = 50 } = req.body as any;
    const limitNum = Math.min(Number(limit) || 50, 200);
    const pageNum = Math.max(Number(page) || 1, 1);
    const offset = (pageNum - 1) * limitNum;

    const where: any = {};
    if (status !== undefined && status !== null && String(status) !== '') where.status = Number(status) ? 1 : 0;
    if (keyword) where[Op.or] = [
      { bin_number: { [Op.like]: `%${String(keyword)}%` } },
      { bin_brand: { [Op.like]: `%${String(keyword)}%` } },
    ];

    const { count, rows } = await ApprovedBin.findAndCountAll({
      where,
      order: [['id', 'DESC']],
      limit: limitNum,
      offset,
    });

    return response(req as any, res as any, { total: count, list: rows, page: pageNum, limit: limitNum });
  } catch (err: any) {
    console.error('listApprovedBinsPost error:', err);
    return response(req as any, res as any, [], 'Internal server error', 500);
  }
};


export const getApprovedBin = async (req: Request, res: Response): Promise<any> => {
  try {
    const id = Number(req.params.id);
    if (!id) return response(req, res, [], 'Invalid id', 400);

    const rec = await ApprovedBin.findByPk(id);
    if (!rec) return response(req, res, [], 'Not found', 404);

    //res.json({ error: false, data: rec });
    return response(req, res, [rec], 'BIN fetched successfully', 200);
  } catch (err: any) {
    console.error('getApprovedBin error:', err);
    //res.status(500).json({ error: true, message: 'Internal server error' });
    return response(req, res, [], 'Internal server error', 500);
  }
};

export const updateApprovedBin = async (req: Request, res: Response): Promise<any> => {
  try {
    const id = Number(req.params.id);
    if (!id) return response(req, res, [], 'Invalid id', 400);

    const { bin_number, bin_brand, status } = req.body;

    if (bin_number !== undefined && !validateBinNumber(bin_number)) {
      //res.status(400).json({ error: true, message: 'bin_number must be 16 digits' });
      return response(req, res, [], 'bin_number must be 16 digits', 400);
    }

    // if bin_number changed ensure uniqueness
    if (bin_number) {
      const existing = await ApprovedBin.findOne({
        where: { bin_number: String(bin_number).trim(), id: { [Op.ne]: id } }
      });
      if (existing) {
        //res.status(409).json({ error: true, message: 'BIN already exists' });
        return response(req, res, [], 'BIN already exists', 409);
      }
    }

    const [updated] = await ApprovedBin.update({
      ...(bin_number !== undefined ? { bin_number: String(bin_number).trim() } : {}),
      ...(bin_brand !== undefined ? { bin_brand } : {}),
      ...(status !== undefined ? { status: Number(status) ? 1 : 0 } : {}),
    }, { where: { id } });

    if (!updated) return response(req, res, [], 'Not found or no change', 404);

    const rec = await ApprovedBin.findByPk(id);
    //res.json({ error: false, data: rec });
    return response(req, res, [rec], 'BIN updated successfully', 200);
  } catch (err: any) {
    console.error('updateApprovedBin error:', err);
    //res.status(500).json({ error: true, message: 'Internal server error' });
    return response(req, res, [], 'Internal server error', 500);
  }
};

export const deleteApprovedBin = async (req: Request, res: Response): Promise<any> => {
  try {
    const id = Number(req.params.id);
    if (!id) return response(req, res, [], 'Invalid id', 400);

    const rec = await ApprovedBin.findByPk(id);
    if (!rec) return response(req, res, [], 'Not found', 404);

    await rec.destroy();
    //res.json({ error: false, message: 'Deleted' });
    return response(req, res, [], 'Deleted', 200);
  } catch (err: any) {
    console.error('deleteApprovedBin error:', err);
    //res.status(500).json({ error: true, message: 'Internal server error' });
    return response(req, res, [], 'Internal server error', 500);
  }
};