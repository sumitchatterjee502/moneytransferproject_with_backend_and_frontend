'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('transaction_sequence', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      prefix: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
        comment: 'Transaction reference prefix (e.g., ELC, AIR, TXN)'
      },
      last_sequence: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Last used sequence number'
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

    // Add index for faster lookups
    await queryInterface.addIndex('transaction_sequence', ['prefix'], {
      unique: true,
      name: 'idx_transaction_sequence_prefix'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('transaction_sequence');
  }
};
