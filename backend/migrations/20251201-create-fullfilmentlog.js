'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const table = 'fullfilmentlog';
    const tableDesc = await queryInterface.describeTable(table).catch(() => null);
    if (!tableDesc) {
      await queryInterface.createTable(table, {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true,
        },
        txnno: {
          type: Sequelize.STRING,
          allowNull: true,
        },
        txntype: {
          type: Sequelize.STRING,
          allowNull: true,
        },
        userid: {
          type: Sequelize.STRING,
          allowNull: true,
        },
        request_payload: {
          type: Sequelize.TEXT("long"),
          allowNull: true,
        },
        endpoint: {
          type: Sequelize.STRING,
          allowNull: true,
        },
        response_payload: {
          type: Sequelize.TEXT("long"),
          allowNull: true,
        },
        status_code: {
          type: Sequelize.INTEGER,
          allowNull: true,
        },
        fullfilment_partner_name: {
          type: Sequelize.STRING,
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
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        },
      });

      await queryInterface.addIndex(table, ['txnno']);
      await queryInterface.addIndex(table, ['userid']);
      await queryInterface.addIndex(table, ['txntype']);
    }
  },

  down: async (queryInterface, Sequelize) => {
    const table = 'fullfilmentlog';
    const tableDesc = await queryInterface.describeTable(table).catch(() => null);
    if (tableDesc) {
      await queryInterface.dropTable(table);
    }
  }
};