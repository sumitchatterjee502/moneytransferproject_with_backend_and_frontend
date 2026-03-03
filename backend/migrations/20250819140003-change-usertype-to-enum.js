'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('user_registration', 'usertype', {
      type: Sequelize.ENUM('USER', 'ADMIN'),
      allowNull: false,
      defaultValue: 'USER'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('user_registration', 'usertype', {
      type: Sequelize.INTEGER,
      allowNull: false,
    });

    if (queryInterface.sequelize.options.dialect === 'postgres') {
      await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_user_registration_usertype";');
    }
  }
};
