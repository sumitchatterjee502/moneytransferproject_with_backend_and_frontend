'use strict';

const { after } = require("node:test");

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('transactions', 'sendAmountCurrency', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: 'GBP',
      after: 'sendAmount'
    });

    await queryInterface.addColumn('transactions', 'receivedAmountCurrency', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: 'USD',
      after: 'receivedAmount'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('transactions', 'sendAmountCurrency');
    await queryInterface.removeColumn('transactions', 'receivedAmountCurrency');
  },
};
