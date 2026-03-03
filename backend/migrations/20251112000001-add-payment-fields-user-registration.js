"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("user_registration", "user_payment_id", {
      type: Sequelize.STRING(100),
      allowNull: true,
      after: "userId",
    });

    await queryInterface.addColumn("user_registration", "response_json", {
      type: Sequelize.TEXT("long"),
      allowNull: true,
      after: "user_payment_id",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("user_registration", "user_payment_id");
    await queryInterface.removeColumn("user_registration", "response_json");
  },
};
