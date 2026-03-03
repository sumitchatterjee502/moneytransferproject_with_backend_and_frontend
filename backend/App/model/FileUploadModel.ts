import { DataTypes } from 'sequelize';
import  DBConfig  from '../../config/DBConfig';

const FileUploadModel = DBConfig.define('file_upload', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    userId: {
        type: DataTypes.STRING,
        allowNull: true
    },
    fileName: {
        type: DataTypes.STRING,
        allowNull: true
    },
    filePath: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, {
    tableName: 'file_uploads',
    timestamps: true
});

//FileUploadModel.sync();

export default FileUploadModel;
