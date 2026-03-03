import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../../config/DBConfig';

interface CityAttributes {
  id: number;
  name: string;
  countryCode: string; // ISO code, e.g., GHA, ZWE, GBR
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

type CityCreationAttributes = Optional<CityAttributes, 'id' | 'isActive' | 'createdAt' | 'updatedAt'>;

class City extends Model<CityAttributes, CityCreationAttributes> implements CityAttributes {
  public id!: number;
  public name!: string;
  public countryCode!: string;
  public isActive!: boolean;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

City.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    countryCode: {
      type: DataTypes.STRING(3),
      allowNull: false,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    sequelize,
    tableName: 'cities',
    modelName: 'City',
    timestamps: true,
  }
);

export default City;


