"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("payment_gateway_logs", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      username: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      transactionRef: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      transactionStatus: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      transactionType: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      endpoint: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      request_payload: {
        type: Sequelize.TEXT("long"),
        allowNull: false,
      },
      response_payload: {
        type: Sequelize.TEXT("long"),
        allowNull: true,
      },
      status_code: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("payment_gateway_logs");
  },
};
