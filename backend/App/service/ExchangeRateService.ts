import ExchangeRate from "../model/ExchangeRate";

export class ExchangeRateService {
  /**
   * Get the current active exchange rate for a currency pair
   * @param sourceCurrency - Source currency code (e.g., 'GBP')
   * @param targetCurrency - Target currency code (e.g., 'USD')
   * @returns Promise<number | null> - The exchange rate or null if not found
   */
  static async getCurrentRate(sourceCurrency: string, targetCurrency: string): Promise<number | null> {
    try {
      const src = String(sourceCurrency).toUpperCase();
      const dst = String(targetCurrency).toUpperCase();

      const exchangeRate = await ExchangeRate.findOne({
        where: {
          sourceCurrency: src,
          targetCurrency: dst,
          isActive: true
        },
        attributes: ['rate', 'startDate', 'endDate', 'createdAt', 'updatedAt']
      });

      if (!exchangeRate) {
        return null;
      }

      return parseFloat(exchangeRate.rate.toString());
    } catch (error) {
      console.error('Error fetching current exchange rate:', error);
      return null;
    }
  }

  /**
   * Get exchange rate details with metadata
   * @param sourceCurrency - Source currency code
   * @param targetCurrency - Target currency code
   * @returns Promise<object | null> - Exchange rate details or null
   */
  static async getRateDetails(sourceCurrency: string, targetCurrency: string): Promise<any | null> {
    try {
      const src = String(sourceCurrency).toUpperCase();
      const dst = String(targetCurrency).toUpperCase();

      const exchangeRate = await ExchangeRate.findOne({
        where: {
          sourceCurrency: src,
          targetCurrency: dst,
          isActive: true
        },
        attributes: [
          'id',
          'sourceCurrency', 
          'targetCurrency', 
          'rate', 
          'startDate', 
          'endDate', 
          'isActive', 
          'createdBy', 
          'description', 
          'createdAt', 
          'updatedAt'
        ]
      });

      if (!exchangeRate) {
        return null;
      }

      return {
        id: exchangeRate.id,
        sourceCurrency: exchangeRate.sourceCurrency,
        targetCurrency: exchangeRate.targetCurrency,
        rate: parseFloat(exchangeRate.rate.toString()),
        startDate: exchangeRate.startDate,
        endDate: exchangeRate.endDate,
        isActive: exchangeRate.isActive,
        createdBy: exchangeRate.createdBy,
        description: exchangeRate.description,
        createdAt: exchangeRate.createdAt,
        updatedAt: exchangeRate.updatedAt
      };
    } catch (error) {
      console.error('Error fetching exchange rate details:', error);
      return null;
    }
  }

  /**
   * Get exchange rate history for a currency pair
   * @param sourceCurrency - Source currency code
   * @param targetCurrency - Target currency code
   * @param limit - Number of records to return (default: 50)
   * @returns Promise<Array> - Array of historical exchange rates
   */
  static async getRateHistory(sourceCurrency: string, targetCurrency: string, limit: number = 50): Promise<any[]> {
    try {
      const src = String(sourceCurrency).toUpperCase();
      const dst = String(targetCurrency).toUpperCase();

      const exchangeRates = await ExchangeRate.findAll({
        where: {
          sourceCurrency: src,
          targetCurrency: dst
        },
        attributes: [
          'id',
          'sourceCurrency', 
          'targetCurrency', 
          'rate', 
          'startDate', 
          'endDate', 
          'isActive', 
          'createdBy', 
          'description', 
          'createdAt', 
          'updatedAt'
        ],
        order: [['createdAt', 'DESC']],
        limit: limit
      });

      return exchangeRates.map(rate => ({
        id: rate.id,
        sourceCurrency: rate.sourceCurrency,
        targetCurrency: rate.targetCurrency,
        rate: parseFloat(rate.rate.toString()),
        startDate: rate.startDate,
        endDate: rate.endDate,
        isActive: rate.isActive,
        createdBy: rate.createdBy,
        description: rate.description,
        createdAt: rate.createdAt,
        updatedAt: rate.updatedAt
      }));
    } catch (error) {
      console.error('Error fetching exchange rate history:', error);
      return [];
    }
  }

  /**
   * Check if an exchange rate exists for a currency pair
   * @param sourceCurrency - Source currency code
   * @param targetCurrency - Target currency code
   * @returns Promise<boolean> - True if rate exists, false otherwise
   */
  static async rateExists(sourceCurrency: string, targetCurrency: string): Promise<boolean> {
    try {
      const src = String(sourceCurrency).toUpperCase();
      const dst = String(targetCurrency).toUpperCase();

      const count = await ExchangeRate.count({
        where: {
          sourceCurrency: src,
          targetCurrency: dst,
          isActive: true
        }
      });

      return count > 0;
    } catch (error) {
      console.error('Error checking if exchange rate exists:', error);
      return false;
    }
  }

  /**
   * Get all available currency pairs
   * @returns Promise<Array> - Array of available currency pairs
   */
  static async getAvailablePairs(): Promise<string[]> {
    try {
      const pairs = await ExchangeRate.findAll({
        where: {
          isActive: true
        },
        attributes: ['sourceCurrency', 'targetCurrency'],
        group: ['sourceCurrency', 'targetCurrency'],
        raw: true
      });

      return pairs.map(pair => `${pair.sourceCurrency}/${pair.targetCurrency}`);
    } catch (error) {
      console.error('Error fetching available currency pairs:', error);
      return [];
    }
  }
}
