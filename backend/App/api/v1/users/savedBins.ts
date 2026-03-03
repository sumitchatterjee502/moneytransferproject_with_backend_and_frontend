// ...existing code...
import { Request, Response } from 'express';
import UserRegistration from "../../../model/UserRegistration";
import ApprovedBin from "../../../model/ApprovedBin";
import { response } from '../../../../Helpers/response';

// Existing card path – proceed with payment processing
const checkBins = async (req: Request, res: Response): Promise<any> => {
 // try {
    const userId = (req as any)?.user?.id;
    console.log("Request userId:", userId);
    if (!userId) {
      //res.status(400).json({ error: true, message: 'User Id is required', responseData: [] });
      return response(req, res, [], 'User Id is required', 400);
    }

    const userData = await UserRegistration.findOne({
            where: { id: userId, isuseractive: 1 }
        });

    if (!userData) {
      //res.status(403).json({ error: true, message: 'User is not active or does not exist', responseData: [] });
      return response(req, res, [], 'User is not active or does not exist', 403);
    }

    // check bin number from body (or query)
    //const binNumberRaw = (req.body && req.body.bin_number) ?? req.query?.bin_number;
    const { bin_number: binNumberRaw } = req.body;  
    if (!binNumberRaw) {
      //res.status(400).json({ error: true, message: 'bin_number is required', responseData: [] });
      return response(req, res, [], 'bin_number is required', 400);
    }
    const binNumber = String(binNumberRaw).trim();

    if (!/^\d{16}$/.test(binNumber)) {
      //res.status(400).json({ error: true, message: 'bin_number must be 16 digits', responseData: [] });
      return response(req, res, [], 'bin_number must be 16 digits', 400);
    }

    try {
      const bin = await ApprovedBin.findOne({ where: { bin_number: binNumber, status : 1 } });
      if (!bin) {
        //res.status(200).json({ error: true, message: 'Card is not allowed for this transaction please contact support', responseData: [] });        
        return response(req, res, [], 'Card is not allowed for this transaction please contact support', 200);
      }
      //res.status(200).json({ error: false, message: 'Card is allowed for this transaction', responseData: bin });
      return response(req, res, [bin], 'Card is allowed for this transaction', 200);
    } catch (err: any) {
      console.error('checkBins error:', err);
      //res.status(500).json({ error: true, message: 'Internal server error', responseData: [] });
      return response(req, res, [], 'Internal server error', 500);
    }
};

export default checkBins;