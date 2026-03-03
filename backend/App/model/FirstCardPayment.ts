import { DataTypes } from 'sequelize';
import DBConfig from '../../config/DBConfig';

const FirstCardPayment = DBConfig.define('first_card_payments', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    userId: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    txnId: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    txnType: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    cardFingerprint: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    // store full card number (renamed from cardLast4 -> card_number)
    card_number: {
        type: DataTypes.STRING(32),
        allowNull: true,
    },
    // new field to store name on card
    name_on_card: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    cardBrand: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    cardExpiryMonth: {
        type: DataTypes.TINYINT,
        allowNull: true,
    },
    cardExpiryYear: {
        type: DataTypes.SMALLINT,
        allowNull: true,
    },
    amount: {
        type: DataTypes.DECIMAL(15, 6),
        allowNull: false,
        defaultValue: 0.00,
    },
    currency: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'GBP',
    },
    status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'PENDING',
    },
    makerUserId: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    checkerUserId: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    decisionReason: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
    decidedAt: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    is_first_transaction_completed: {
        type: DataTypes.TINYINT,
        allowNull: true,
        defaultValue: 0,
    },
    paymentMethodId: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DBConfig.literal('CURRENT_TIMESTAMP') as unknown as any,
    },
    updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DBConfig.literal('CURRENT_TIMESTAMP') as unknown as any,
    },
}, {
    freezeTableName: true,
});

export default FirstCardPayment;


