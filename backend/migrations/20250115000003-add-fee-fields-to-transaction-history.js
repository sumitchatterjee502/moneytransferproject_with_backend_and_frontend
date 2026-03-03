'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Check if transaction_history table exists
    const tableExists = await queryInterface.showAllTables().then(tables => 
      tables.includes('transaction_history')
    );
    
    if (!tableExists) {
      console.log('transaction_history table does not exist yet. Skipping migration.');
      return;
    }

    // Check if columns already exist before adding them
    const tableDescription = await queryInterface.describeTable('transaction_history');
    
    if (!tableDescription.fee) {
      await queryInterface.addColumn('transaction_history', 'fee', {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: true,
        defaultValue: 0.00,
        comment: 'Transaction fee amount'
      });
    }

    if (!tableDescription.totalPayable) {
      await queryInterface.addColumn('transaction_history', 'totalPayable', {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: true,
        comment: 'Total amount payable including fee'
      });
    }

    if (!tableDescription.exchangeRate) {
      await queryInterface.addColumn('transaction_history', 'exchangeRate', {
        type: Sequelize.DECIMAL(15, 6),
        allowNull: true,
        comment: 'Exchange rate used for currency conversion'
      });
    }

    if (!tableDescription.feeDetails) {
      await queryInterface.addColumn('transaction_history', 'feeDetails', {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Detailed fee information including fee type, percentage, etc.'
      });
    }
  },

  async down(queryInterface, Sequelize) {
    // Check if table exists before trying to remove columns
    const tableExists = await queryInterface.showAllTables().then(tables => 
      tables.includes('transaction_history')
    );
    
    if (!tableExists) {
      console.log('transaction_history table does not exist. Skipping rollback.');
      return;
    }

    const tableDescription = await queryInterface.describeTable('transaction_history');
    
    if (tableDescription.fee) {
      await queryInterface.removeColumn('transaction_history', 'fee');
    }
    if (tableDescription.totalPayable) {
      await queryInterface.removeColumn('transaction_history', 'totalPayable');
    }
    if (tableDescription.exchangeRate) {
      await queryInterface.removeColumn('transaction_history', 'exchangeRate');
    }
    if (tableDescription.feeDetails) {
      await queryInterface.removeColumn('transaction_history', 'feeDetails');
    }
  }
};
