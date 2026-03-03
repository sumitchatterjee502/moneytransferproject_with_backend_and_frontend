'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('user_login', { 
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true, 
      },
      email: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      passwordhash: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      authToken: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      clientIp: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      isloginactive: {
        type: Sequelize.TINYINT,
        defaultValue: 1,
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
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('user_login');
  }
};
