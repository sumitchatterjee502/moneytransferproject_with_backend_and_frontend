import { Sequelize, DataTypes, Model } from "sequelize";
import DBConfig from "../../config/DBConfig";

interface TransactionFeeAttributes {
  id?: number;
  feeType: 'FLAT' | 'PERCENTAGE';
  transactionType: 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY';
  feeValue: number;
  currency?: string | null;
  minimumFee?: number | null;
  maximumFee?: number | null;
  startDate: Date;
  endDate?: Date | null;
  isActive: boolean;
  createdBy: number;
  description?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

class TransactionFeeModel extends Model<TransactionFeeAttributes> implements TransactionFeeAttributes {
  public id!: number;
  public feeType!: 'FLAT' | 'PERCENTAGE';
  public transactionType!: 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY';
  public feeValue!: number;
  public currency?: string | null;
  public minimumFee?: number | null;
  public maximumFee?: number | null;
  public startDate!: Date;
  public endDate?: Date | null;
  public isActive!: boolean;
  public createdBy!: number;
  public description?: string | null;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

const TransactionFee = DBConfig.define<TransactionFeeModel>("transaction_fees", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  feeType: {
    type: DataTypes.ENUM('FLAT', 'PERCENTAGE'),
    allowNull: false,
    field: 'fee_type'
  },
  transactionType: {
    type: DataTypes.ENUM('SEND_MONEY', 'AIRTIME', 'ELECTRICITY'),
    allowNull: false,
    field: 'transaction_type'
  },
  feeValue: {
    type: DataTypes.DECIMAL(15, 6),
    allowNull: false,
    field: 'fee_value'
  },
  currency: {
    type: DataTypes.STRING(3),
    allowNull: true,
    field: 'currency'
  },
  minimumFee: {
    type: DataTypes.DECIMAL(15, 6),
    allowNull: true,
    field: 'minimum_fee'
  },
  maximumFee: {
    type: DataTypes.DECIMAL(15, 6),
    allowNull: true,
    field: 'maximum_fee'
  },
  startDate: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'start_date'
  },
  endDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'end_date'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'is_active'
  },
  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'created_by'
  },
  description: {
    type: DataTypes.STRING,
    allowNull: true
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
    field: 'created_at'
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
    field: 'updated_at'
  }
}, {
  freezeTableName: true,
  indexes: [
    {
      fields: ['transaction_type', 'fee_type', 'is_active']
    },
    {
      fields: ['start_date', 'end_date']
    },
    {
      fields: ['currency']
    }
  ]
}) as typeof TransactionFeeModel;

export default TransactionFee;
