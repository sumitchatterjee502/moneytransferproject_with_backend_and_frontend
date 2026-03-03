import { Request, Response } from 'express';
import Partner from '../../model/Partner';
import UserRegistration from '../../model/UserRegistration';
import { upload } from '../../../Middleware/fileUpload';

// Get all partners
export const listPartners = async (req: Request, res: Response): Promise<any> => {
  try {

    const { page = 1, limit = 50, connectedWith }: { page?: number, limit?: number, connectedWith?: number } = req.body || {};

    const offset = (Number(page) - 1) * Number(limit);

    const whereClause: any = {};

    if (connectedWith) {
      whereClause.connectedWith = connectedWith;
    }

    const partners = await Partner.findAndCountAll({
      where: whereClause,
      limit: Number(limit),
      offset: offset,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: UserRegistration,
          as: 'creator',
          attributes: ['id', 'firstname', 'lastname', 'username', 'email']
        }
      ]
    });

    const rows = partners.rows.map((partner: any) => {
      const plain = partner.toJSON();
      const creator = plain.creator;
      const nameFromFirstLast = creator ? `${creator.firstname || ''} ${creator.lastname || ''}`.trim() : '';
      return {
        ...plain,
        createdByName: creator ? (nameFromFirstLast || creator.username || creator.email) : null
      };
    });

    return res.status(200).json({
      data: rows,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(partners.count / Number(limit)),
        totalItems: partners.count,
        itemsPerPage: Number(limit),
      },
      message: 'Partners fetched successfully',
    });
  } catch (err) {
    console.error("listPartners error:", err);
    return res.status(500).json({ message: 'Internal server error', error: err });
  }
};


// Create Partner
export const createPartner = async (req: Request, res: Response): Promise<any> => {
  try {
    upload.single('logo')(req, res, async (err: any) => {
      if (err) {
        return res.status(400).json({ message: 'File upload failed', error: err.message });
      }

      const { title, connectedWith } = req.body;

      const authUser = (req as any).authUser;
      const createdBy = authUser?.id;

      if (!createdBy) {
        return res.status(401).json({ message: 'User authentication required' });
      }

      if (!title || title.trim().length === 0) {
        return res.status(400).json({ message: 'Title is required and cannot be empty' });
      }

      const validConnections = [1, 2, 3];
      if (!connectedWith || !validConnections.includes(Number(connectedWith))) {
        return res.status(400).json({ message: 'connectedWith must be one of: 1 (Airtime), 2 (Electricity), or 3 (SendMoney)' });
      }

      const existingPartner = await Partner.findOne({
        where: {
          title: title.trim(),
          connectedWith: connectedWith
        }
      });

      if (existingPartner) {
        return res.status(400).json({ message: 'A partner with the same title and connected service already exists' });
      }

      const logoPath = req.file ? req.file.path : null;

      const newPartner = await Partner.create({
        title: title.trim(),
        logo: logoPath,
        connectedWith: Number(connectedWith),
        createdBy
      });
      return res.status(201).json({ message: 'Partner created successfully', partner: newPartner });
    });
  } catch (err) {
    console.error("createPartner error:", err);
    return res.status(500).json({ message: 'Internal server error', error: err });
  }
};

// Get partner by ID
export const getPartnerById = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({ message: 'Valid partner ID is required' });
    }

    const partner = await Partner.findByPk(Number(id), {
      include: [
        {
          model: UserRegistration,
          as: 'creator',
          attributes: ['id', 'firstname', 'lastname', 'username', 'email']
        }
      ]
    });

    if (!partner) {
      return res.status(404).json({ message: 'Partner not found' });
    }

    const plain = (partner as any).toJSON();
    const creator = plain.creator;
    const nameFromFirstLast = creator ? `${creator.firstname || ''} ${creator.lastname || ''}`.trim() : '';
    const responsePartner = {
      ...plain,
      createdByName: creator ? (nameFromFirstLast || creator.username || creator.email) : null
    };

    return res.status(200).json({
      partner: responsePartner,
      message: 'Partner fetched successfully',
    });
  } catch (err) {
    console.error("getPartnerById error:", err);
    return res.status(500).json({ message: 'Internal server error', error: err });
  }
};

// Update partner by ID
export const updatePartner = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;
    const { title, connectedWith } = req.body;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({ message: 'Valid partner ID is required' });
    }

    if (!title || title.trim().length === 0) {
      return res.status(400).json({ message: 'Title is required and cannot be empty' });
    }

    const validConnections = [1, 2, 3];
    if (!connectedWith || !validConnections.includes(Number(connectedWith))) {
      return res.status(400).json({ message: 'connectedWith must be one of: 1 (Airtime), 2 (Electricity), or 3 (SendMoney)' });
    }

    upload.single('logo')(req, res, async (err: any) => {
      if (err) {
        return res.status(400).json({ message: 'File upload failed', error: err.message });
      }

      const logoPath = req.file ? req.file.path : null;

      const partner = await Partner.findByPk(Number(id));

      if (!partner) {
        return res.status(404).json({ message: 'Partner not found' });
      }

      const updatedPartnerData: any = {
        title: title.trim(),
        connectedWith: Number(connectedWith),
      };

      if (logoPath) {
        updatedPartnerData.logo = logoPath;
      }

      const updatedPartner = await partner.update(updatedPartnerData);

      return res.status(200).json({
        partner: updatedPartner,
        message: 'Partner updated successfully',
      });
    });
  } catch (err) {
    console.error("updatePartner error:", err);
    return res.status(500).json({ message: 'Internal server error', error: err });
  }
};

//  delete partner
export const deletePartner = async (req: Request, res: Response): Promise<any> => {
  try {
    const { id } = req.params;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({ message: 'Valid partner ID is required' });
    }

    const partner = await Partner.findByPk(Number(id));

    if (!partner) {
      return res.status(404).json({ message: 'Partner not found' });
    }

    await partner.destroy();

    return res.status(200).json({
      message: 'Partner deleted successfully',
    });
  } catch (err) {
    console.error("deletePartner error:", err);
    return res.status(500).json({ message: 'Internal server error', error: err });
  }
};


