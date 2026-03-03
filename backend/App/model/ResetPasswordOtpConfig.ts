import { Sequelize, DataTypes } from 'sequelize';
import DBConfig from '../../config/DBConfig';

const ResetPasswordOtpConfig = DBConfig.define(
    "reset_pwd_otp",
    {
        id:{
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        userid: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        otp: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        status: {
            type: DataTypes.TINYINT,
            defaultValue : 0,
            allowNull: false,
        },
        createdAt: {
            type: 'TIMESTAMP',
            defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            allowNull: false
        },
        updatedAt: {
            type: 'TIMESTAMP',
            defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
            allowNull: false
        }
    },{
        freezeTableName : true,
    }
)

//ResetPasswordOtpConfig.sync();

export default ResetPasswordOtpConfig
