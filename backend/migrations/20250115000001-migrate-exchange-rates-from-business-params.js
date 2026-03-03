'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Get admin user ID (assuming admin user exists with ID 1)
    const adminUserId = 1; // You may need to adjust this based on your admin user ID
    
    // Check if business_parameters table exists before querying
    const tableExists = await queryInterface.showAllTables().then(tables => 
      tables.includes('business_parameters')
    );
    
    if (!tableExists) {
      console.log('business_parameters table does not exist yet. Skipping migration.');
      return;
    }
    
    // Find all exchange rate parameters from business_parameters table
    const exchangeRateParams = await queryInterface.sequelize.query(
      `SELECT * FROM business_parameters WHERE parameter LIKE 'exchange_rate_%'`,
      { type: Sequelize.QueryTypes.SELECT }
    );

    console.log(`Found ${exchangeRateParams.length} exchange rate parameters to migrate`);

    // Migrate each exchange rate parameter
    for (const param of exchangeRateParams) {
      try {
        // Parse the parameter name to extract currencies
        // Format: exchange_rate_GBP_USD
        const parts = param.parameter.split('_');
        if (parts.length >= 4 && parts[0] === 'exchange' && parts[1] === 'rate') {
          const sourceCurrency = parts[2].toUpperCase();
          const targetCurrency = parts[3].toUpperCase();
          const rate = parseFloat(param.value);

          if (!isNaN(rate) && rate > 0) {
            // Check if this exchange rate already exists
            const existingRate = await queryInterface.sequelize.query(
              `SELECT id FROM exchange_rates WHERE source_currency = ? AND target_currency = ? AND is_active = 1`,
              {
                replacements: [sourceCurrency, targetCurrency],
                type: Sequelize.QueryTypes.SELECT
              }
            );

            if (existingRate.length === 0) {
              // Insert the exchange rate
              await queryInterface.bulkInsert('exchange_rates', [{
                source_currency: sourceCurrency,
                target_currency: targetCurrency,
                rate: rate,
                start_date: param.created_at || new Date(),
                is_active: true,
                created_by: adminUserId,
                description: param.description || `Migrated from business parameter: ${param.parameter}`,
                created_at: new Date(),
                updated_at: new Date()
              }]);

              console.log(`Migrated exchange rate: ${sourceCurrency}/${targetCurrency} = ${rate}`);
            } else {
              console.log(`Exchange rate ${sourceCurrency}/${targetCurrency} already exists, skipping`);
            }
          } else {
            console.log(`Invalid rate value for ${param.parameter}: ${param.value}`);
          }
        } else {
          console.log(`Invalid parameter format: ${param.parameter}`);
        }
      } catch (error) {
        console.error(`Error migrating parameter ${param.parameter}:`, error);
      }
    }

    console.log('Exchange rate migration completed');
  },

  async down(queryInterface, Sequelize) {
    // Remove all exchange rates that were migrated from business parameters
    await queryInterface.sequelize.query(
      `DELETE FROM exchange_rates WHERE description LIKE 'Migrated from business parameter:%'`
    );
  }
};
