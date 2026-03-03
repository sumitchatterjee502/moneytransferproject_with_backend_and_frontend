import { Sequelize, DataTypes } from "sequelize";
import DBConfig from "../../config/DBConfig";
import Recipient from "../model/Recipient";

const Transaction = DBConfig.define("transaction_sendmoney", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  txnId: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  senderId: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  recipientId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: Recipient,
      key: "id",
    }
  },
  // new nullable payment reference from payment gateway
  paymentRef: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  sendAmount: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  sendAmountCurrency: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'GBP',
  },
  receivedAmount: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  receivedAmountCurrency: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'USD',
  },
  fee: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  exchangeRate: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  totalPayable: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  status: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: "PENDING_PAYMENT", // Status: INITIATED, PENDING_PAYMENT, PAYMENT_CONFIRMED, FAILED_PAYMENT, REFUND_REQUESTED,REFUND_INITIATED,REFUND_APPROVED,REFUNDED
  },
  purposeOfTransfer: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  notes: {
    type: DataTypes.STRING,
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
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
  },
}, {
  freezeTableName: true,
});

export default Transaction;
