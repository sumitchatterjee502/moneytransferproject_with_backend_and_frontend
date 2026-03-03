// models/Partner.ts

import { Sequelize, DataTypes, Model } from 'sequelize';
import DBConfig from '../../config/DBConfig';

interface PartnerAttributes {
  id?: number;
  title: string;
  logo?: string | null;  // Allow 'null' here
  connectedWith: number;
  createdBy: number;
  createdAt?: Date;
  updatedAt?: Date;
}

class PartnerModel extends Model<PartnerAttributes> implements PartnerAttributes {
  public id!: number;
  public title!: string;
  public logo?: string | null;  // Allow 'null' here
  public connectedWith!: number;
  public createdBy!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

const Partner = DBConfig.define<PartnerModel>('Partner', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  logo: {
    type: DataTypes.STRING,
    allowNull: true // Allow null for logo if no file is uploaded
  },
  connectedWith: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      isIn: [[1, 2, 3]] // Ensures only 1, 2, or 3 can be stored
    }
  },
  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
  }
}, {
  tableName: 'Partners',
  timestamps: true,
  freezeTableName: true
});

export default Partner;
