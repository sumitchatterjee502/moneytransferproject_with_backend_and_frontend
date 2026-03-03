'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('transactions', 'recipientId', {
      type: Sequelize.INTEGER,
      allowNull: false,
      // references: {
      //   model: 'recipients',
      //   key: 'id',
      // },
      // onDelete: 'CASCADE',
      // onUpdate: 'CASCADE',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('transactions', 'recipientId', {
      type: Sequelize.STRING,
      allowNull: false,
    });
  }
};
