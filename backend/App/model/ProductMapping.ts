import { Sequelize, DataTypes } from 'sequelize';
import  DBConfig  from '../../config/DBConfig';

const ProductMapping = DBConfig.define('product_mapping',{
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    productName:  {
        type: DataTypes.STRING,
        allowNull: true,
    },
    productId:  {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    networkPrefix:{
        type: DataTypes.STRING,
        allowNull: true,
    },
    currency:  {
        type: DataTypes.STRING,
        allowNull: true,
    },
    isActive:  {
        type: DataTypes.TINYINT,
        defaultValue : 0,
        allowNull: false,
    },
    createdAt: {
        type: 'TIMESTAMP',
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        allowNull: false
    },
    updatedAt: {
        type: 'TIMESTAMP',
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        allowNull: false
    }
},{
    freezeTableName : true,
    indexes: [
        {
            unique: true,
            fields: ['productName', 'productId', 'currency']
        }
    ]
})

export default ProductMapping