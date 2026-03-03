import { Sequelize, DataTypes } from 'sequelize';
import DBConfig from '../../config/DBConfig';

const ApiLog = DBConfig.define('api_log', {
    method: DataTypes.STRING,
    url: DataTypes.STRING,
    headers: DataTypes.JSON,
    body: DataTypes.JSON,
    userId: DataTypes.STRING,
    response: DataTypes.JSON,
    statusCode: DataTypes.INTEGER,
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
});

//ApiLog.sync();

export default ApiLog