'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('exchange_rates', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      source_currency: {
        type: Sequelize.STRING(3),
        allowNull: false
      },
      target_currency: {
        type: Sequelize.STRING(3),
        allowNull: false
      },
      rate: {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: false
      },
      start_date: {
        type: 'TIMESTAMP',
        allowNull: false
      },
      end_date: {
        type: 'TIMESTAMP',
        allowNull: true
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      created_by: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      description: {
        type: Sequelize.STRING,
        allowNull: true
      },
      created_at: {
        type: 'TIMESTAMP',
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: 'TIMESTAMP',
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
      }
    });

    // Add indexes
    await queryInterface.addIndex('exchange_rates', ['source_currency', 'target_currency', 'is_active']);
    await queryInterface.addIndex('exchange_rates', ['start_date', 'end_date']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('exchange_rates');
  }
};
