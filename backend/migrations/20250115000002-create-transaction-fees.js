'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('transaction_fees', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      fee_type: {
        type: Sequelize.ENUM('FLAT', 'PERCENTAGE'),
        allowNull: false
      },
      transaction_type: {
        type: Sequelize.ENUM('SEND_MONEY', 'AIRTIME', 'ELECTRICITY'),
        allowNull: false
      },
      fee_value: {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: false
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: true
      },
      minimum_fee: {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: true
      },
      maximum_fee: {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: true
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
    await queryInterface.addIndex('transaction_fees', ['transaction_type', 'fee_type', 'is_active']);
    await queryInterface.addIndex('transaction_fees', ['start_date', 'end_date']);
    await queryInterface.addIndex('transaction_fees', ['currency']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('transaction_fees');
  }
};
