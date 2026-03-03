import { Sequelize, DataTypes } from 'sequelize';
import DBConfig from '../../config/DBConfig';

const UserLoginModel = DBConfig.define(
    'user_login',
    {
        id:{
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        userId:{
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true, 
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true, 
        },
        passwordhash: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        authToken: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        clientIp: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        isloginactive: {
            type: DataTypes.TINYINT,
            defaultValue : 1,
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
        indexes: [
            {
                unique: true,
                fields: ['email']
            }
        ]
    }
)

//UserLoginModel.sync()

export default UserLoginModel