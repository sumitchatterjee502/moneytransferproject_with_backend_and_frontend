import { DataTypes, Sequelize, Model, Optional } from 'sequelize';
import DBConfig from '../../config/DBConfig';

const ApprovedBin = DBConfig.define(
  'approved_bins',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    bin_number: {
      type: DataTypes.STRING(16),
      allowNull: false,
      unique: true,
    },
    bin_brand: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    status: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 1,
    },
    created_by: {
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
  },
  { freezeTableName: true }
);

export default ApprovedBin;