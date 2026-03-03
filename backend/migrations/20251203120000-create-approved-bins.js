'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const table = 'approved_bins';
    const tableDesc = await queryInterface.describeTable(table).catch(() => null);
    if (!tableDesc) {
      await queryInterface.createTable(table, {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true,
        },
        bin_number: {
          // store as string to preserve leading zeros and avoid JS bigint issues
          type: Sequelize.STRING(16),
          allowNull: false,
          unique: true,
        },
        bin_brand: {
          type: Sequelize.STRING,
          allowNull: true,
        },
        status: {
          type: Sequelize.TINYINT,
          allowNull: false,
          defaultValue: 1, // 1 = active, 0 = inactive
        },
        created_by: {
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
      await queryInterface.addIndex(table, ['bin_number']);
      await queryInterface.addIndex(table, ['status']);
    }
  },

  down: async (queryInterface/*, Sequelize*/) => {
    const table = 'approved_bins';
    const tableDesc = await queryInterface.describeTable(table).catch(() => null);
    if (tableDesc) {
      await queryInterface.dropTable(table);
    }
  }
};