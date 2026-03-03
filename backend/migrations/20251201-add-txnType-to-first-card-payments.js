'use strict';

const { after } = require("node:test");

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const table = 'first_card_payments';
    const column = 'txnType';
    const tableDesc = await queryInterface.describeTable(table).catch(() => ({}));
    if (!tableDesc[column]) {
      await queryInterface.addColumn(table, column, {
        type: Sequelize.STRING,
        allowNull: true,
        after: 'txnId',
      });
    }
  },

  down: async (queryInterface, Sequelize) => {
    const table = 'first_card_payments';
    const column = 'txnType';
    const tableDesc = await queryInterface.describeTable(table).catch(() => ({}));
    if (tableDesc[column]) {
      await queryInterface.removeColumn(table, column);
    }
  }
};