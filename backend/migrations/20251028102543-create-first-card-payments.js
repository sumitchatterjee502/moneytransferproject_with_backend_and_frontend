'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('first_card_payments', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        // references UserRegistration.userId (string key used across the app)
        type: Sequelize.STRING,
        allowNull: false,
      },
      txnId: {
        // optional linkage to send money transaction if created
        type: Sequelize.STRING,
        allowNull: true,
      },
      cardFingerprint: {
        // stable identifier for a card if available from PSP; else hash of PAN
        type: Sequelize.STRING,
        allowNull: true,
      },
      card_number: {
        type: Sequelize.STRING(4),
        allowNull: true,
      },
      cardBrand: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      cardExpiryMonth: {
        type: Sequelize.TINYINT,
        allowNull: true,
      },
      cardExpiryYear: {
        type: Sequelize.SMALLINT,
        allowNull: true,
      },
      amount: {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: false,
        defaultValue: 0.00,
      },
      currency: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'GBP',
      },
      status: {
        // PENDING, APPROVED, DECLINED
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'PENDING',
      },
      makerUserId: {
        // who initiated (typically same as userId, but stored explicitly for audit)
        type: Sequelize.STRING,
        allowNull: true,
      },
      checkerUserId: {
        // admin/operator who approved/declined
        type: Sequelize.STRING,
        allowNull: true,
      },
      decisionReason: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      decidedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      is_first_transaction_completed: {
        type: Sequelize.TINYINT,
        allowNull: true,
        defaultValue: 0,
      },
      paymentMethodId: {
        type: Sequelize.INTEGER,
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
    await queryInterface.addIndex('first_card_payments', ['userId']);
    await queryInterface.addIndex('first_card_payments', ['txnId']);
    await queryInterface.addIndex('first_card_payments', ['status']);
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('first_card_payments');
  }
};
