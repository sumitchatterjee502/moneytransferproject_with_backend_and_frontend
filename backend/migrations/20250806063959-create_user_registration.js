'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('user_registration', { 
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      username: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      firstname: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      lastname: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      userId: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
      },
      email: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      countryCode: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      mobile: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      usertype: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      isuseractive: {
        type: Sequelize.TINYINT,
        defaultValue: 1,
        allowNull: false,
      },
      isemailverified: {
        type: Sequelize.TINYINT,
        defaultValue: 0,
        allowNull: false,
      },
      profile_complete_status: {
        type: Sequelize.TINYINT,
        defaultValue: 0,
        allowNull: false,
      },
      dob: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      addressone: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      addresstwo: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      city: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      country: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      postalcode: {
        type: Sequelize.STRING,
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
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('user_registration');
  }
};
