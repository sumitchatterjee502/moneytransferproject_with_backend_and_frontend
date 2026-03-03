import TransactionFee from "../model/TransactionFee";

export class TransactionFeeService {
  /**
   * Calculate transaction fee for a given amount and transaction type
   * @param amount - The transaction amount
   * @param transactionType - Type of transaction (SEND_MONEY, AIRTIME, ELECTRICITY)
   * @param feeType - Type of fee (FLAT, PERCENTAGE)
   * @param currency - Currency code (optional)
   * @returns Promise<{fee: number, feeDetails: any} | null> - Calculated fee and details
   */
  static async calculateFee(
    amount: number, 
    transactionType: 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY',
    feeType: 'FLAT' | 'PERCENTAGE',
    currency?: string
  ): Promise<{fee: number, feeDetails: any} | null> {
    try {
      if (amount <= 0) {
        return null;
      }

      const whereClause: any = {
        transactionType,
        feeType,
        isActive: true
      };

      if (currency) {
        whereClause.currency = String(currency).toUpperCase();
      }

      const transactionFee = await TransactionFee.findOne({
        where: whereClause,
        attributes: [
          'id',
          'feeType', 
          'transactionType', 
          'feeValue', 
          'currency', 
          'minimumFee', 
          'maximumFee', 
          'startDate', 
          'endDate', 
          'isActive', 
          'createdBy', 
          'description', 
          'createdAt', 
          'updatedAt'
        ]
      });

      if (!transactionFee) {
        return null;
      }

      let calculatedFee = 0;

      if (transactionFee.feeType === 'FLAT') {
        calculatedFee = parseFloat(transactionFee.feeValue.toString());
      } else if (transactionFee.feeType === 'PERCENTAGE') {
        calculatedFee = (amount * parseFloat(transactionFee.feeValue.toString())) / 100;
        // calculatedFee = parseFloat(transactionFee.feeValue.toString()); // remove later
      }

      // Apply minimum fee if specified
      if (transactionFee.minimumFee !== null && transactionFee.minimumFee !== undefined) {
        const minimumFee = parseFloat(transactionFee.minimumFee.toString());
        if (calculatedFee < minimumFee) {
          calculatedFee = minimumFee;
        }
      }

      // Apply maximum fee if specified
      if (transactionFee.maximumFee !== null && transactionFee.maximumFee !== undefined) {
        const maximumFee = parseFloat(transactionFee.maximumFee.toString());
        if (calculatedFee > maximumFee) {
          calculatedFee = maximumFee;
        }
      }

      return {
        fee: calculatedFee,
        feeDetails: {
          id: transactionFee.id,
          feeType: transactionFee.feeType,
          transactionType: transactionFee.transactionType,
          feeValue: parseFloat(transactionFee.feeValue.toString()),
          currency: transactionFee.currency,
          minimumFee: transactionFee.minimumFee !== null && transactionFee.minimumFee !== undefined ? parseFloat(transactionFee.minimumFee.toString()) : null,
          maximumFee: transactionFee.maximumFee !== null && transactionFee.maximumFee !== undefined ? parseFloat(transactionFee.maximumFee.toString()) : null,
          description: transactionFee.description,
          createdAt: transactionFee.createdAt,
          updatedAt: transactionFee.updatedAt
        }
      };
    } catch (error) {
      console.error('Error calculating transaction fee:', error);
      return null;
    }
  }

  /**
   * Get the current active fee configuration for a transaction type and fee type
   * @param transactionType - Type of transaction
   * @param feeType - Type of fee
   * @param currency - Currency code (optional)
   * @returns Promise<any | null> - Fee configuration or null
   */
  static async getCurrentFeeConfig(
    transactionType: 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY',
    feeType: 'FLAT' | 'PERCENTAGE',
    currency?: string
  ): Promise<any | null> {
    try {
      const whereClause: any = {
        transactionType,
        feeType,
        isActive: true
      };

      if (currency) {
        whereClause.currency = String(currency).toUpperCase();
      }

      const transactionFee = await TransactionFee.findOne({
        where: whereClause,
        attributes: [
          'id',
          'feeType', 
          'transactionType', 
          'feeValue', 
          'currency', 
          'minimumFee', 
          'maximumFee', 
          'startDate', 
          'endDate', 
          'isActive', 
          'createdBy', 
          'description', 
          'createdAt', 
          'updatedAt'
        ]
      });

      if (!transactionFee) {
        return null;
      }

      return {
        id: transactionFee.id,
        feeType: transactionFee.feeType,
        transactionType: transactionFee.transactionType,
        feeValue: parseFloat(transactionFee.feeValue.toString()),
        currency: transactionFee.currency,
        minimumFee: transactionFee.minimumFee !== null && transactionFee.minimumFee !== undefined ? parseFloat(transactionFee.minimumFee.toString()) : null,
        maximumFee: transactionFee.maximumFee !== null && transactionFee.maximumFee !== undefined ? parseFloat(transactionFee.maximumFee.toString()) : null,
        startDate: transactionFee.startDate,
        endDate: transactionFee.endDate,
        isActive: transactionFee.isActive,
        createdBy: transactionFee.createdBy,
        description: transactionFee.description,
        createdAt: transactionFee.createdAt,
        updatedAt: transactionFee.updatedAt
      };
    } catch (error) {
      console.error('Error fetching current fee config:', error);
      return null;
    }
  }

  /**
   * Get fee history for a specific transaction type and fee type
   * @param transactionType - Type of transaction
   * @param feeType - Type of fee
   * @param limit - Number of records to return
   * @returns Promise<Array> - Array of historical fees
   */
  static async getFeeHistory(
    transactionType: 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY',
    feeType: 'FLAT' | 'PERCENTAGE',
    limit: number = 50
  ): Promise<any[]> {
    try {
      const transactionFees = await TransactionFee.findAll({
        where: {
          transactionType,
          feeType
        },
        attributes: [
          'id',
          'feeType', 
          'transactionType', 
          'feeValue', 
          'currency', 
          'minimumFee', 
          'maximumFee', 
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

      return transactionFees.map(fee => ({
        id: fee.id,
        feeType: fee.feeType,
        transactionType: fee.transactionType,
        feeValue: parseFloat(fee.feeValue.toString()),
        currency: fee.currency,
        minimumFee: fee.minimumFee !== null && fee.minimumFee !== undefined ? parseFloat(fee.minimumFee.toString()) : null,
        maximumFee: fee.maximumFee !== null && fee.maximumFee !== undefined ? parseFloat(fee.maximumFee.toString()) : null,
        startDate: fee.startDate,
        endDate: fee.endDate,
        isActive: fee.isActive,
        createdBy: fee.createdBy,
        description: fee.description,
        createdAt: fee.createdAt,
        updatedAt: fee.updatedAt
      }));
    } catch (error) {
      console.error('Error fetching fee history:', error);
      return [];
    }
  }

  /**
   * Check if a fee configuration exists for a transaction type and fee type
   * @param transactionType - Type of transaction
   * @param feeType - Type of fee
   * @param currency - Currency code (optional)
   * @returns Promise<boolean> - True if fee exists, false otherwise
   */
  static async feeExists(
    transactionType: 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY',
    feeType: 'FLAT' | 'PERCENTAGE',
    currency?: string
  ): Promise<boolean> {
    try {
      const whereClause: any = {
        transactionType,
        feeType,
        isActive: true
      };

      if (currency) {
        whereClause.currency = String(currency).toUpperCase();
      }

      const count = await TransactionFee.count({
        where: whereClause
      });

      return count > 0;
    } catch (error) {
      console.error('Error checking if fee exists:', error);
      return false;
    }
  }

  /**
   * Get all available fee configurations
   * @returns Promise<Array> - Array of available fee configurations
   */
  static async getAvailableFeeConfigs(): Promise<any[]> {
    try {
      const fees = await TransactionFee.findAll({
        where: {
          isActive: true
        },
        attributes: [
          'id',
          'feeType', 
          'transactionType', 
          'feeValue', 
          'currency', 
          'minimumFee', 
          'maximumFee', 
          'description'
        ],
        order: [['transactionType', 'ASC'], ['feeType', 'ASC']]
      });

      return fees.map(fee => ({
        id: fee.id,
        feeType: fee.feeType,
        transactionType: fee.transactionType,
        feeValue: parseFloat(fee.feeValue.toString()),
        currency: fee.currency,
        minimumFee: fee.minimumFee !== null && fee.minimumFee !== undefined ? parseFloat(fee.minimumFee.toString()) : null,
        maximumFee: fee.maximumFee !== null && fee.maximumFee !== undefined ? parseFloat(fee.maximumFee.toString()) : null,
        description: fee.description
      }));
    } catch (error) {
      console.error('Error fetching available fee configs:', error);
      return [];
    }
  }

  /**
   * Calculate fee for send money (convenience method)
   * @param amount - Transfer amount
   * @param currency - Currency code (optional)
   * @returns Promise<{fee: number, feeDetails: any} | null>
   */
  static async calculateSendMoneyFee(amount: number, currency?: string): Promise<{fee: number, feeDetails: any} | null> {
    return this.calculateFee(amount, 'SEND_MONEY', 'FLAT', currency);
  }

  /**
   * Calculate fee for airtime (convenience method)
   * @param amount - Airtime amount
   * @param currency - Currency code (optional)
   * @returns Promise<{fee: number, feeDetails: any} | null>
   */
  static async calculateAirtimeFee(amount: number, currency?: string): Promise<{fee: number, feeDetails: any} | null> {
    return this.calculateFee(amount, 'AIRTIME', 'PERCENTAGE', currency);
  }

  /**
   * Calculate fee for electricity (convenience method)
   * @param amount - Electricity amount
   * @param currency - Currency code (optional)
   * @returns Promise<{fee: number, feeDetails: any} | null>
   */
  static async calculateElectricityFee(amount: number, currency?: string): Promise<{fee: number, feeDetails: any} | null> {
    return this.calculateFee(amount, 'ELECTRICITY', 'PERCENTAGE', currency);
  }
}
