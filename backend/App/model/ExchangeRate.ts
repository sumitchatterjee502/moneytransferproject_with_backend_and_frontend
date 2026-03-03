import { Sequelize, DataTypes, Model } from "sequelize";
import DBConfig from "../../config/DBConfig";

interface ExchangeRateAttributes {
  id?: number;
  sourceCurrency: string;
  targetCurrency: string;
  rate: number;
  startDate: Date;
  endDate?: Date | null;
  isActive: boolean;
  createdBy: number;
  description?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

class ExchangeRateModel extends Model<ExchangeRateAttributes> implements ExchangeRateAttributes {
  public id!: number;
  public sourceCurrency!: string;
  public targetCurrency!: string;
  public rate!: number;
  public startDate!: Date;
  public endDate?: Date | null;
  public isActive!: boolean;
  public createdBy!: number;
  public description?: string | null;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

const ExchangeRate = DBConfig.define<ExchangeRateModel>("exchange_rates", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  sourceCurrency: {
    type: DataTypes.STRING(3),
    allowNull: false,
    field: 'source_currency'
  },
  targetCurrency: {
    type: DataTypes.STRING(3),
    allowNull: false,
    field: 'target_currency'
  },
  rate: {
    type: DataTypes.DECIMAL(15, 6),
    allowNull: false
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
      fields: ['source_currency', 'target_currency', 'is_active']
    },
    {
      fields: ['start_date', 'end_date']
    }
  ]
}) as typeof ExchangeRateModel;

export default ExchangeRate;
