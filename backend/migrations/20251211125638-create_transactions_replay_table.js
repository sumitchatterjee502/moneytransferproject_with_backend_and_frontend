'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('transaction_replays', {
      id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true
      },
      transaction_id: {
        type: Sequelize.STRING(128),
        allowNull: false
      },
      transaction_type: {
        type: Sequelize.INTEGER(1),
        allowNull: false
      },
      initiated_by_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true
      },
      attempt_count: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0
      },
      last_attempt_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      status: {
        type: Sequelize.STRING(32), // PENDING | SUCCESS | FAILED
        allowNull: false,
        defaultValue: 'PENDING'
      },
      payload: {
        type: Sequelize.TEXT('long'),
        allowNull: true
      },
      response: {
        type: Sequelize.TEXT('long'),
        allowNull: true
      },
      created_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('transaction_replays', ['transaction_id']);
    await queryInterface.addIndex('transaction_replays', ['initiated_by_id']);
  },

  async down(queryInterface /*, Sequelize */) {
    await queryInterface.dropTable('transaction_replays');
  }
};