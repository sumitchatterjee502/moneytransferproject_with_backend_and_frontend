import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../../config/DBConfig';

interface PurposeAttributes {
  id: number;
  name: string;
  description?: string | null;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

type PurposeCreationAttributes = Optional<PurposeAttributes, 'id' | 'isActive' | 'description' | 'createdAt' | 'updatedAt'>;

class Purpose extends Model<PurposeAttributes, PurposeCreationAttributes> implements PurposeAttributes {
  public id!: number;
  public name!: string;
  public description!: string | null;
  public isActive!: boolean;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Purpose.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING(120),
      allowNull: false
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  },
  {
    sequelize,
    tableName: 'purposes',
    modelName: 'Purpose',
    timestamps: true
  }
);

export default Purpose;


