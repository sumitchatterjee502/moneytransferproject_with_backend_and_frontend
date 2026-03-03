'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('transaction_history', { id: Sequelize.INTEGER });
     */
    await queryInterface.createTable('transaction_history', { 
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      productId:{
        type: Sequelize.STRING,
        allowNull: true
      },
      transactionRef: {
        type: Sequelize.STRING,
        allowNull: true
      },
      paymentRef: {
        type: Sequelize.STRING,
        allowNull: true
      },
      transactionType: {
        type: Sequelize.INTEGER,
        allowNull: true
      },
      userId: {
        type: Sequelize.STRING,
        allowNull: true
      },
      mno: {
        type: Sequelize.STRING,
        allowNull: true
      },
      currency: {
        type: Sequelize.STRING,
        allowNull: true
      },
      mobile: {
        type: Sequelize.STRING,
        allowNull: true
      },
      meterNumber: {
        type: Sequelize.STRING,
        allowNull: true
      },
      countryCode: {
        type: Sequelize.STRING,
        allowNull: true
      },
      amount: {
        type: Sequelize.STRING,
        allowNull: true
      },
      transactionDescription: {
        type: Sequelize.STRING,
        allowNull: true
      },
      transactionStatus: {
        type: Sequelize.TINYINT,
        defaultValue: 0,
        allowNull: false,
      },
      webHookStatus: {
        type: Sequelize.TINYINT,
        defaultValue: 0,
        allowNull: false,
      },
      discount:  {
        type: Sequelize.STRING,
        allowNull: true,
      },
      message:  {
        type: Sequelize.STRING,
        allowNull: true,
      },
      rechargeData:  {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      notes: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      fee: {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: true,
        defaultValue: 0.00,
      },
      totalPayable: {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: true,
      },
      exchangeRate: {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: true,
      },
      feeDetails: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      payment_gateway_status: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      payment_fullfillment_status: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      paymentMethodId: {
        type: Sequelize.INTEGER,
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
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('transaction_history');
     */
    await queryInterface.dropTable('transaction_history');
  }
};
