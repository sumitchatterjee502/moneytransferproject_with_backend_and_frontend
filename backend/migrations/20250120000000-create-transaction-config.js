'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('transaction_config', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      transaction_type: {
        type: Sequelize.ENUM('SEND_MONEY', 'AIRTIME', 'ELECTRICITY'),
        allowNull: false
      },
      transaction_fee: {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: false,
        defaultValue: 0.00
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false
      },
      minimum_value: {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: false,
        defaultValue: 0.00
      },
      maximum_value: {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: false,
        defaultValue: 0.00
      },
      minimum_denomination: {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: false,
        defaultValue: 0.00
      },
      approved_payment_cards_link: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Link to list of approved payment cards (for Money Transfer only)'
      },
      transaction_reference_prefix: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      priceList: {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: []
      },
      priceListZwg: {
        type: Sequelize.JSON,
        allowNull: true,
        defaultValue: []
      },
      status: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      created_by: {
        type: Sequelize.INTEGER,
        allowNull: false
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
    await queryInterface.addIndex('transaction_config', ['transaction_type', 'status']);
    await queryInterface.addIndex('transaction_config', ['currency']);
    await queryInterface.addIndex('transaction_config', ['transaction_reference_prefix']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('transaction_config');
  }
};

