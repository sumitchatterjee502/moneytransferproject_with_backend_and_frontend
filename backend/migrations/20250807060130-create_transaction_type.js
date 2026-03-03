'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
    await queryInterface.createTable('transaction_type', { 
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      transactionName:  {
        type: Sequelize.STRING,
        allowNull: true,
      },
      transactionType:  {
        type: Sequelize.TINYINT,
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

    // Add unique constraint for productName, productId, currency
    await queryInterface.addConstraint('transaction_type', {
      fields: ['transactionName', 'transactionType'],
      type: 'unique',
      name: 'unique_transactionName_transactionType'
    })
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('transaction_type');
     */
    await queryInterface.dropTable('transaction_type');
  }
};
