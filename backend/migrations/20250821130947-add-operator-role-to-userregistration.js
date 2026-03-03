'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('user_registration', 'usertype', {
      type: Sequelize.ENUM('USER', 'ADMIN', 'OPERATOR'),
      allowNull: false,
      defaultValue: 'USER'
    });
  },

  async down(queryInterface, Sequelize) {
    // Revert back to only USER and ADMIN
    await queryInterface.changeColumn('user_registration', 'usertype', {
      type: Sequelize.ENUM('USER', 'ADMIN'),
      allowNull: false,
      defaultValue: 'USER'
    });
  }
};
