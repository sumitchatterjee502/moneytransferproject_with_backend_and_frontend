//Databse ORM initialize
import { Sequelize } from 'sequelize';

const sequelize = new Sequelize(
    process.env.DBNAME || '', 
    process.env.DBUSER || '', 
    process.env.DBPWD || '', {
        host: process.env.DBHOST,
        dialect:'mysql', /* one of 'mysql' | 'postgres' | 'sqlite' | 'mariadb' | 'mssql' | 'db2' | 'snowflake' | 'oracle' */
        logging: false // USING FOR OFF ALL SQL QUERY STATUS 
    }
);

export default sequelize;