import { Sequelize, DataTypes } from 'sequelize';
import DBConfig from '../../config/DBConfig';

const TransactionHistoryModel = DBConfig.define('transaction_history', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    productId: {
        type: DataTypes.STRING,
        allowNull: true
    },
    transactionRef: {
        type: DataTypes.STRING,
        allowNull: true
    },
    paymentRef: {
        type: DataTypes.STRING,
        allowNull: true
    },
    transactionType: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    userId: {
        type: DataTypes.STRING,
        allowNull: true
    },
    mno: {
        type: DataTypes.STRING,
        allowNull: true
    },
    currency: {
        type: DataTypes.STRING,
        allowNull: true
    },
    mobile: {
        type: DataTypes.STRING,
        allowNull: true
    },
    meterNumber: {
        type: DataTypes.STRING,
        allowNull: true
    },
    countryCode: {
        type: DataTypes.STRING,
        allowNull: true
    },
    amount: {
        type: DataTypes.STRING,
        allowNull: true
    },
    transactionDescription: {
        type: DataTypes.STRING,
        allowNull: true
    },
    transactionStatus: {
        type: DataTypes.TINYINT,
        defaultValue: 0,
        allowNull: false,
    },
    webHookStatus: {
        type: DataTypes.TINYINT,
        defaultValue: 0,
        allowNull: false,
    },
    discount: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    message: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    rechargeData: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
    notes: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    fee: {
        type: DataTypes.DECIMAL(15, 6),
        allowNull: true,
        defaultValue: 0.00,
    },
    totalPayable: {
        type: DataTypes.DECIMAL(15, 6),
        allowNull: true,
    },
    exchangeRate: {
        type: DataTypes.DECIMAL(15, 6),
        allowNull: true,
    },
    feeDetails: {
        type: DataTypes.JSON,
        allowNull: true,
    },
    payment_gateway_status: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    payment_fullfillment_status: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    paymentMethodId: {
        type: DataTypes.INTEGER,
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
})

export default TransactionHistoryModel