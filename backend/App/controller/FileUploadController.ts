import FileUploadModel from '../model/FileUploadModel';
import UserRegistration from '../model/UserRegistration';
import UserLoginModel from '../model/UserLoginModel';
import { response } from '../../Helpers/response';

export const saveFileDetails = async (req: any, res: any) => {
    const {userId } = req.body
    const {path, filename } = req.file

    // Find the user by email
    const user = await UserLoginModel.findOne({
        include: [{
            model: UserRegistration,
            as: 'user',
            where: { userId: userId, isemailverified: 1, isuseractive: 1 },
            attributes: ['id', 'username']
        }],
        attributes: ['userId', 'email']
    });

    if (!user) {
        return response(req,res, [], 'User not found or inactive', 401);
    }
    
    // If a record exists for this user, update it; otherwise, create a new one
    const existingFile = await FileUploadModel.findOne({ where: { userId: userId } });

    if (existingFile) {
        await existingFile.update({
            fileName: filename,
            filePath: path
        });
    } else {
        await FileUploadModel.create({
            userId,
            fileName: filename,
            filePath: path
        });
    }

    return response(req,res, [{
        file: filename,
        filePath: path,
    }], 'File uploaded successfully', 200);
};
