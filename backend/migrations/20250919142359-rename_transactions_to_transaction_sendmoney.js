'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.renameTable('transactions', 'transaction_sendmoney');
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.renameTable('transaction_sendmoney', 'transactions');
  }
};
