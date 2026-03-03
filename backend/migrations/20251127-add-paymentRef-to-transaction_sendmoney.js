'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const table = 'transaction_sendmoney';
    const column = 'paymentRef';
    const tableDesc = await queryInterface.describeTable(table).catch(() => ({}));
    if (!tableDesc[column]) {
      await queryInterface.addColumn(table, column, {
        type: Sequelize.STRING,
        allowNull: true,
        after: "txnId",
      });
    }
  },

  down: async (queryInterface, Sequelize) => {
    const table = 'transaction_sendmoney';
    const column = 'paymentRef';
    const tableDesc = await queryInterface.describeTable(table).catch(() => ({}));
    if (tableDesc[column]) {
      await queryInterface.removeColumn(table, column);
    }
  }
};