'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('product_mapping',{
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true,
        },
        productName:  {
          type: Sequelize.STRING,
          allowNull: true,
        },
        productId:  {
          type: Sequelize.INTEGER,
          allowNull: true,
        },
        networkPrefix:{
          type: Sequelize.STRING,
          allowNull: true,
        },
        currency:  {
          type: Sequelize.STRING,
          allowNull: true,
        },
        isActive:  {
          type: Sequelize.TINYINT,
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
      },
      {
        freezeTableName : true
      }
    );

    // Add unique constraint for productName, productId, currency
    await queryInterface.addConstraint('product_mapping', {
      fields: ['productName', 'productId', 'currency'],
      type: 'unique',
      name: 'unique_productName_productId_currency'
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('product_mapping');
  }
};
