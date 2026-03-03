import UserRegistration from './UserRegistration';
import UserLoginModel from './UserLoginModel';
import TransactionHistoryModel from './TransactionHistoryModel';
import Transaction from './Transaction';
import Recipient from './Recipient';
import ExchangeRate from './ExchangeRate';
import FirstCardPayment from './FirstCardPayment';
import TransactionFee from './TransactionFee';
import Partner from './Partner';
import TransactionConfig from './TransactionConfig';
import PaymentGatewayLog from './PaymentGatewayLog';
import FullfilmentLog from './FullfilmentLog';


// Define associations
export const setupAssociations = () => {
    // UserRegistration has one UserLoginModel
    UserRegistration.hasOne(UserLoginModel, {
        foreignKey: 'userId',
        as: 'loginDetails'
    });

    // UserLoginModel belongs to UserRegistration
    UserLoginModel.belongsTo(UserRegistration, {
        foreignKey: 'userId',
        as: 'user'
    });

    // UserRegistration has many TransactionHistory
    UserRegistration.hasMany(TransactionHistoryModel, {
        foreignKey: 'userId',
        sourceKey: 'userId',
        as: 'transactions'
    });

    //  TransactionHistory belongs to UserRegistration (by userId string)
    TransactionHistoryModel.belongsTo(UserRegistration, {
        foreignKey: 'userId',
        targetKey: 'userId',
        as: 'user'
    });

    // Transaction belongs to Recipient 
    Transaction.belongsTo(Recipient, {
        foreignKey: 'recipientId',
        as: 'recipient'
    });

    // Recipient has many Transactions
    Recipient.hasMany(Transaction, {
        foreignKey: 'recipientId',
        as: 'transactions'
    });

    // Link send-money Transaction to sender (UserRegistration) via senderId -> userId
    UserRegistration.hasMany(Transaction, {
        foreignKey: 'senderId',
        sourceKey: 'userId',
        as: 'sendMoneyTransactions'
    });

    Transaction.belongsTo(UserRegistration, {
        foreignKey: 'senderId',
        targetKey: 'userId',
        as: 'sender'
    });

    // FirstCardPayment associations (link to User by userId)
    UserRegistration.hasMany(FirstCardPayment, {
        foreignKey: 'userId',
        sourceKey: 'userId',
        as: 'firstCardPayments'
    });
    FirstCardPayment.belongsTo(UserRegistration, {
        foreignKey: 'userId',
        targetKey: 'userId',
        as: 'user'
    });

    // ExchangeRate belongs to UserRegistration (created by)
    ExchangeRate.belongsTo(UserRegistration, {
        foreignKey: 'createdBy',
        targetKey: 'id',
        as: 'creator'
    });

    // UserRegistration has many ExchangeRates
    UserRegistration.hasMany(ExchangeRate, {
        foreignKey: 'createdBy',
        sourceKey: 'id',
        as: 'createdExchangeRates'
    });

    // TransactionFee belongs to UserRegistration (created by)
    TransactionFee.belongsTo(UserRegistration, {
        foreignKey: 'createdBy',
        targetKey: 'id',
        as: 'creator'
    });

    // UserRegistration has many TransactionFees
    UserRegistration.hasMany(TransactionFee, {
        foreignKey: 'createdBy',
        sourceKey: 'id',
        as: 'createdTransactionFees'
    });

    // Partner belongs to UserRegistration (created by)
    Partner.belongsTo(UserRegistration, {
        foreignKey: 'createdBy',
        targetKey: 'id',
        as: 'creator'
    });

    // UserRegistration has many Partners
    UserRegistration.hasMany(Partner, {
        foreignKey: 'createdBy',
        sourceKey: 'id',
        as: 'createdPartners'
    });

    // TransactionConfig belongs to UserRegistration (created by)
    TransactionConfig.belongsTo(UserRegistration, {
        foreignKey: 'createdBy',
        targetKey: 'id',
        as: 'creator'
    });

    // UserRegistration has many TransactionConfigs
    UserRegistration.hasMany(TransactionConfig, {
        foreignKey: 'createdBy',
        sourceKey: 'id',
        as: 'createdTransactionConfigs'
    });

    // TransactionHistoryModel has many PaymentGatewayLogs (via transactionRef)
    TransactionHistoryModel.hasMany(PaymentGatewayLog, {
        foreignKey: 'transactionRef',
        sourceKey: 'transactionRef',
        as: 'paymentGatewayLogs'
    });

    // PaymentGatewayLog belongs to TransactionHistoryModel (via transactionRef)
    PaymentGatewayLog.belongsTo(TransactionHistoryModel, {
        foreignKey: 'transactionRef',
        targetKey: 'transactionRef',
        as: 'transaction'
    });

    // TransactionHistoryModel has many FullfilmentLogs (via transactionRef -> txnno)
    TransactionHistoryModel.hasMany(FullfilmentLog, {
        foreignKey: 'txnno',
        sourceKey: 'transactionRef',
        as: 'FullfilmentLog',
    });

    // FullfilmentLog belongs to TransactionHistoryModel (via txnno -> transactionRef)
    FullfilmentLog.belongsTo(TransactionHistoryModel, {
        foreignKey: 'txnno',
        targetKey: 'transactionRef',
        as: 'transactionHistory',
    });

};

// Call setup function
setupAssociations(); 