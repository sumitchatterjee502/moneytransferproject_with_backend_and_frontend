'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const table = 'first_card_payments';
    const from = 'cardLast4';
    const to = 'card_number';

    const tableDesc = await queryInterface.describeTable(table);

    // rename cardLast4 -> card_number (or add if missing)
    if (tableDesc[from]) {
      await queryInterface.renameColumn(table, from, to);
      await queryInterface.changeColumn(table, to, {
        type: Sequelize.STRING(32),
        allowNull: true,
      });
    } else if (!tableDesc[to]) {
      await queryInterface.addColumn(table, to, {
        type: Sequelize.STRING(32),
        allowNull: true,
      });
    }

    // add name_on_card if not present
    if (!tableDesc['name_on_card']) {
      await queryInterface.addColumn(table, 'name_on_card', {
        type: Sequelize.STRING,
        allowNull: true,
      });
    }
  },

  down: async (queryInterface, Sequelize) => {
    const table = 'first_card_payments';
    const from = 'cardLast4';
    const to = 'card_number';

    const tableDesc = await queryInterface.describeTable(table);

    // revert card_number -> cardLast4 (or add if missing)
    if (tableDesc[to]) {
      await queryInterface.renameColumn(table, to, from);
      await queryInterface.changeColumn(table, from, {
        type: Sequelize.STRING(4),
        allowNull: true,
      });
    } else if (!tableDesc[from]) {
      await queryInterface.addColumn(table, from, {
        type: Sequelize.STRING(4),
        allowNull: true,
      });
    }

    // remove name_on_card if present
    if (tableDesc['name_on_card']) {
      await queryInterface.removeColumn(table, 'name_on_card');
    }
  }
};