'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('transactions', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      txnId: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
      },
      senderId: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      recipientId: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      sendAmount: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      receivedAmount: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      fee: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      exchangeRate: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      totalPayable: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "PENDING_PAYMENT", // Status: PENDING_PAYMENT, PAYMENT_CONFIRMED, FAILED_PAYMENT
      },
      purposeOfTransfer: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      notes: {
        type: Sequelize.STRING,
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
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('transactions');
  },
};
