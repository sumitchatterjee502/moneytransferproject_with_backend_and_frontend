import { DataTypes } from 'sequelize';
import DBConfig from '../../config/DBConfig';

const FullfilmentLog = DBConfig.define('fullfilmentlog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  txnno: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  txntype: {
    type: DataTypes.NUMBER,
    allowNull: true,
  },
  userid: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  request_payload: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  endpoint: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  response_payload: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  status_code: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  fullfilment_partner_name: {
    type: DataTypes.STRING,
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

export default FullfilmentLog;