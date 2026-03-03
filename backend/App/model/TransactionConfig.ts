import { Sequelize, DataTypes, Model } from "sequelize";
import DBConfig from "../../config/DBConfig";

interface TransactionConfigAttributes {
  id?: number;
  transactionType: 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY';
  transactionFee: number;
  currency: string;
  minimumValue: number;
  maximumValue: number;
  minimumDenomination: number;
  approvedPaymentCardsLink?: string | null;
  transactionReferencePrefix: string;
  priceList: any;
  priceListZwg: any;
  status: boolean;
  createdBy: number;
  createdAt?: Date;
  updatedAt?: Date;
}

class TransactionConfigModel extends Model<TransactionConfigAttributes> implements TransactionConfigAttributes {
  public id!: number;
  public transactionType!: 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY';
  public transactionFee!: number;
  public currency!: string;
  public minimumValue!: number;
  public maximumValue!: number;
  public minimumDenomination!: number;
  public approvedPaymentCardsLink?: string | null;
  public transactionReferencePrefix!: string;
  public priceList!: any;
  public priceListZwg!: any;
  public status!: boolean;
  public createdBy!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

const TransactionConfig = DBConfig.define<TransactionConfigModel>("transaction_config", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  transactionType: {
    type: DataTypes.ENUM('SEND_MONEY', 'AIRTIME', 'ELECTRICITY'),
    allowNull: false,
    field: 'transaction_type'
  },
  transactionFee: {
    type: DataTypes.DECIMAL(15, 6),
    allowNull: false,
    defaultValue: 0.00,
    field: 'transaction_fee'
  },
  currency: {
    type: DataTypes.STRING(3),
    allowNull: false,
    field: 'currency'
  },
  minimumValue: {
    type: DataTypes.DECIMAL(15, 6),
    allowNull: false,
    defaultValue: 0.00,
    field: 'minimum_value'
  },
  maximumValue: {
    type: DataTypes.DECIMAL(15, 6),
    allowNull: false,
    defaultValue: 0.00,
    field: 'maximum_value'
  },
  minimumDenomination: {
    type: DataTypes.DECIMAL(15, 6),
    allowNull: false,
    defaultValue: 0.00,
    field: 'minimum_denomination'
  },
  approvedPaymentCardsLink: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'approved_payment_cards_link'
  },
  transactionReferencePrefix: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: 'transaction_reference_prefix'
  },
  priceList: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: []
  },
  priceListZwg: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: []
  },
  status: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'status'
  },
  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'created_by'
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
      fields: ['transaction_type', 'status']
    },
    {
      fields: ['currency']
    },
    {
      fields: ['transaction_reference_prefix']
    }
  ]
}) as typeof TransactionConfigModel;

export default TransactionConfig;

