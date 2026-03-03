
import { Request, Response } from 'express';
import {sanitizeAlphaNumeric} from '../../../../Helpers/inputValidatior'
import { AesDecryption } from '../../../../Utils/util';
import { saveFileDetails } from '../../../controller/FileUploadController';

const fileUploadHandler = (req: Request, res: Response): void => {
    try {
        const { ref   } = req.query;
        const userId = ref as string
        if (!userId) {
            res.status(400).json({ error: true, message: 'userId is required' });
            return;
        }
        let userIdValidate = sanitizeAlphaNumeric(userId);
            
        if(!userIdValidate){
            res.status(400).json({ error: true, message:'Enter a valid user id', responseData : [] });
        }

        const userIdData = AesDecryption(userId) as string;
        
        req.body.userId = userIdData

        if (!req.file) {
            res.status(400).json({ error: true, message: 'No file uploaded' });
            return;
        }

        const file_name = req.file.filename as string;
        const file_path = req.file.path as string;

        req.file.path = file_path
        req.file.filename = file_name

        saveFileDetails(req, res)

    } catch (error) {
        res.status(400).json({ error: true, message: 'Bad Request', responseData : [] });
    }    
};

export default fileUploadHandler;
