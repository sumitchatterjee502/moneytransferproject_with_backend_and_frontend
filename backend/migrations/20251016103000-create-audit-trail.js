'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('audit_trail', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      entityType: {
        type: Sequelize.ENUM('AIRTIME_ELECTRICITY', 'SEND_MONEY'),
        allowNull: false
      },
      entityId: {
        type: Sequelize.STRING,
        allowNull: false
      },
      action: {
        type: Sequelize.ENUM('STATUS_UPDATE', 'CANCEL', 'REFUND_REQUEST', 'REFUND_APPROVE'),
        allowNull: false
      },
      previousStatus: {
        type: Sequelize.STRING,
        allowNull: true
      },
      newStatus: {
        type: Sequelize.STRING,
        allowNull: true
      },
      reason: {
        type: Sequelize.STRING,
        allowNull: true
      },
      performedByUserId: {
        type: Sequelize.STRING,
        allowNull: true
      },
      performedByUsername: {
        type: Sequelize.STRING,
        allowNull: true
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
      }
    });
    await queryInterface.addIndex('audit_trail', ['entityType', 'entityId']);
    await queryInterface.addIndex('audit_trail', ['action']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('audit_trail');
  }
};


