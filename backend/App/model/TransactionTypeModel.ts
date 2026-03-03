import { Sequelize, DataTypes } from 'sequelize';
import DBConfig from '../../config/DBConfig';

const TransactionTypeModel = DBConfig.define(
    'transaction_type',{
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        transactionName:  {
            type: DataTypes.STRING,
            allowNull: true,
        },
        transactionType:  {
            type: DataTypes.TINYINT,
            allowNull: true,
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
                fields: ['transactionName']
            }
        ]
    }
)

export default TransactionTypeModel