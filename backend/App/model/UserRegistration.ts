import { Sequelize, DataTypes } from 'sequelize';
import DBConfig from '../../config/DBConfig';

//test
const UserRegistration = DBConfig.define(
    'user_registration',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        username: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        firstname: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        lastname: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        userId: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
        },
        user_payment_id: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        response_json: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        countryCode: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        mobile: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        usertype: {
            type: DataTypes.ENUM('USER', 'ADMIN', 'OPERATOR'),
            allowNull: false,
            defaultValue: 'USER',
        },
        isuseractive: {
            type: DataTypes.TINYINT,
            defaultValue: 1,
            allowNull: false,
        },
        isemailverified: {
            type: DataTypes.TINYINT,
            defaultValue: 0,
            allowNull: false,
        },
        profile_complete_status: {
            type: DataTypes.TINYINT,
            defaultValue: 0,
            allowNull: false,
        },
        dob: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        addressone: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        addresstwo: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        city: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        country: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        postalcode: {
            type: DataTypes.STRING,
            allowNull: true,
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

    }, {
    freezeTableName: true,
    indexes: [
        {
            unique: true,
            fields: ['userId']
        }
    ]
}
)

//UserRegistration.sync();

export default UserRegistration;