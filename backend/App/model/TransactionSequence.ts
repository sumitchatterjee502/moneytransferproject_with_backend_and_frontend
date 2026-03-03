import { Sequelize, DataTypes, Model } from "sequelize";
import DBConfig from "../../config/DBConfig";

interface TransactionSequenceAttributes {
  id?: number;
  prefix: string;
  lastSequence: number;
  createdAt?: Date;
  updatedAt?: Date;
}

class TransactionSequenceModel extends Model<TransactionSequenceAttributes> implements TransactionSequenceAttributes {
  public id!: number;
  public prefix!: string;
  public lastSequence!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

const TransactionSequence = DBConfig.define<TransactionSequenceModel>("transaction_sequence", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  prefix: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    field: 'prefix'
  },
  lastSequence: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'last_sequence'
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
      unique: true,
      fields: ['prefix']
    }
  ]
}) as typeof TransactionSequenceModel;

export default TransactionSequence;

