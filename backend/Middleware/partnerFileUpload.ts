import { Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import Partner from "../App/model/Partner";
import { response } from "../Helpers/response";

// Configure multer for logo upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(process.cwd(), 'uploads', 'partner-logos');
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `partner-logo-${uniqueSuffix}${ext}`);
  }
});

// File filter for image validation
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and WEBP images are allowed.'));
  }
};

// Multer configuration
export const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Upload partner logo
export const uploadPartnerLogo = async (req: Request, res: Response): Promise<any> => {
  try {
    const { partnerId } = req.body;
    const uploadedBy = (req as any).authUser?.id;

    if (!uploadedBy) {
      // Delete uploaded file if authentication fails
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return response(req, res, [], "User authentication required", 401);
    }

    if (!partnerId) {
      // Delete uploaded file if partnerId is missing
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return response(req, res, [], "Partner ID is required", 400);
    }

    if (!req.file) {
      return response(req, res, [], "No file uploaded", 400);
    }

    // Check if partner exists
    const partner = await Partner.findByPk(Number(partnerId));
    if (!partner) {
      // Delete uploaded file if partner doesn't exist
      fs.unlinkSync(req.file.path);
      return response(req, res, [], "Partner not found", 404);
    }

    // Delete old logo if exists
    if (partner.logo) {
      const oldLogoPath = path.join(process.cwd(), partner.logo);
      if (fs.existsSync(oldLogoPath)) {
        try {
          fs.unlinkSync(oldLogoPath);
        } catch (error) {
          console.error("Error deleting old logo:", error);
        }
      }
    }

    // Store relative path
    const relativePath = req.file.path.replace(process.cwd(), '').replace(/\\/g, '/');
    
    // Update partner with new logo path
    await Partner.update(
      { logo: relativePath },
      { where: { id: Number(partnerId) } }
    );

    const updatedPartner = await Partner.findByPk(Number(partnerId));

    const responseData = {
      partnerId: partnerId,
      fileName: req.file.filename,
      filePath: `${req.protocol}://${req.get('host')}${relativePath}`,
      fileSize: req.file.size,
      mimeType: req.file.mimetype
    };

    return response(
      req,
      res,
      [responseData],
      "Partner logo uploaded successfully",
      200
    );
  } catch (err) {
    // Delete uploaded file if error occurs
    if (req.file) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (deleteError) {
        console.error("Error deleting file after error:", deleteError);
      }
    }
    console.error("uploadPartnerLogo error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

// Delete partner logo
export const deletePartnerLogo = async (req: Request, res: Response): Promise<any> => {
  try {
    const { partnerId } = req.params;
    const deletedBy = (req as any).authUser?.id;

    if (!deletedBy) {
      return response(req, res, [], "User authentication required", 401);
    }

    if (!partnerId || isNaN(Number(partnerId))) {
      return response(req, res, [], "Valid partner ID is required", 400);
    }

    const partner = await Partner.findByPk(Number(partnerId));
    if (!partner) {
      return response(req, res, [], "Partner not found", 404);
    }

    if (!partner.logo) {
      return response(req, res, [], "Partner has no logo to delete", 404);
    }

    // Delete logo file
    const logoPath = path.join(process.cwd(), partner.logo);
    if (fs.existsSync(logoPath)) {
      try {
        fs.unlinkSync(logoPath);
      } catch (error) {
        console.error("Error deleting logo file:", error);
        return response(req, res, [], "Error deleting logo file", 500);
      }
    }

    // Update partner record
    await Partner.update(
      { logo: null },
      { where: { id: Number(partnerId) } }
    );

    return response(
      req,
      res,
      [],
      "Partner logo deleted successfully",
      200
    );
  } catch (err) {
    console.error("deletePartnerLogo error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

// Get partner logo
export const getPartnerLogo = async (req: Request, res: Response): Promise<any> => {
  try {
    const { partnerId } = req.params;

    if (!partnerId || isNaN(Number(partnerId))) {
      return response(req, res, [], "Valid partner ID is required", 400);
    }

    const partner = await Partner.findByPk(Number(partnerId));
    if (!partner) {
      return response(req, res, [], "Partner not found", 404);
    }

    if (!partner.logo) {
      return response(req, res, [], "Partner has no logo", 404);
    }

    const logoPath = path.join(process.cwd(), partner.logo);
    if (!fs.existsSync(logoPath)) {
      return response(req, res, [], "Logo file not found", 404);
    }

    const responseData = {
      partnerId: partnerId,
      logoUrl: `${req.protocol}://${req.get('host')}${partner.logo}`,
      fileName: path.basename(partner.logo)
    };

    return response(
      req,
      res,
      [responseData],
      "Partner logo retrieved successfully",
      200
    );
  } catch (err) {
    console.error("getPartnerLogo error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};