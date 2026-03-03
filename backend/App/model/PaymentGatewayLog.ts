import { DataTypes } from 'sequelize';
import DBConfig from '../../config/DBConfig';

const PaymentGatewayLog = DBConfig.define('payment_gateway_logs', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  userId: {
    type: DataTypes.STRING(100),
    allowNull: false,
    field: 'user_id',
  },
  username: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  transactionRef: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  transactionStatus: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  transactionType: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  endpoint: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  requestPayload: {
    type: DataTypes.TEXT('long'),
    allowNull: false,
    field: 'request_payload',
  },
  responsePayload: {
    type: DataTypes.TEXT('long'),
    allowNull: true,
    field: 'response_payload',
  },
  statusCode: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'status_code',
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DBConfig.literal('CURRENT_TIMESTAMP') as unknown as any,
    field: 'created_at',
  },
}, {
  freezeTableName: true,
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false, // Migration doesn't include updated_at column
});

export default PaymentGatewayLog;

