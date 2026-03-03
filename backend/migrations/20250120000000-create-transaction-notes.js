'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('transaction_notes', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      transactionId: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: 'Transaction ID (can be TransactionHistoryModel.id or Transaction.txnId)'
      },
      transactionType: {
        type: Sequelize.ENUM('AIRTIME_ELECTRICITY', 'SEND_MONEY'),
        allowNull: false,
        comment: 'Type of transaction to determine which table to reference'
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: false,
        comment: 'The note content'
      },
      addedByUserId: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: 'User ID who added/updated this note'
      },
      addedByUsername: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: 'Username who added/updated this note (for quick display)'
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
      }
    });
    await queryInterface.addIndex('transaction_notes', ['transactionId', 'transactionType']);
    await queryInterface.addIndex('transaction_notes', ['addedByUserId']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('transaction_notes');
  }
};

