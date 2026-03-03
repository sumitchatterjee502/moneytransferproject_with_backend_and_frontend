import TransactionSequence from "../model/TransactionSequence";
import TransactionConfig from "../model/TransactionConfig";
import { Sequelize, QueryTypes } from "sequelize";
import DBConfig from "../../config/DBConfig";

export class TransactionIdService {
  /**
   * Generate a sequential transaction ID with prefix
   * Format: PREFIX + sequential number (00001-99999, then 100001-999999)
   * Example: ELC00001, ELC00002, ..., ELC99999, ELC100001, etc.
   * 
   * @param transactionType - Transaction type: 'SEND_MONEY', 'AIRTIME', or 'ELECTRICITY'
   * @param currency - Optional currency code for filtering config
   * @returns Promise<string> - Generated transaction ID
   */
  static async generateTransactionId(
    transactionType: 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY',
    currency?: string
  ): Promise<string> {
    try {
      // Get active transaction config for the transaction type
      const whereClause: any = {
        transactionType: transactionType,
        status: true
      };

      // if (currency) {
      //   whereClause.currency = String(currency).toUpperCase();
      // }

      const config = await TransactionConfig.findOne({
        where: whereClause,
        order: [['createdAt', 'DESC']]
      });

      if (!config) {
        throw new Error(`No active transaction config found for type: ${transactionType}${currency ? ` and currency: ${currency}` : ''}`);
      }

      const prefix = config.transactionReferencePrefix.toUpperCase();

      // Use database transaction to ensure atomicity and prevent race conditions
      return await DBConfig.transaction(async (transaction) => {
        // Use raw query with FOR UPDATE lock to ensure atomicity
        // Query returns an array of rows for QueryTypes.SELECT
        const results: any[] = await DBConfig.query(
          `SELECT * FROM transaction_sequence WHERE prefix = :prefix FOR UPDATE`,
          {
            replacements: { prefix },
            transaction,
            type: QueryTypes.SELECT
          }
        );

        let nextSequence: number;

        if (!results || results.length === 0) {
          // First time using this prefix, start with 1
          await TransactionSequence.create({
            prefix,
            lastSequence: 1
          }, { transaction });
          nextSequence = 1;
        } else {
          // Increment the sequence (use first row)
          const row = results[0];
          const lastSeq = row.last_sequence ?? row.lastSequence ?? 0;
          nextSequence = lastSeq + 1;
          
          // Reset to 100001 if we exceed 99999 (to skip to 6-digit format)
          if (nextSequence > 99999 && nextSequence < 100001) {
            nextSequence = 100001;
          }
          
          // If we exceed 999999, reset to 1 (wrap around)
          if (nextSequence > 999999) {
            nextSequence = 1;
          }

          await DBConfig.query(
            `UPDATE transaction_sequence SET last_sequence = :nextSeq, updated_at = NOW() WHERE prefix = :prefix`,
            {
              replacements: { nextSeq: nextSequence, prefix },
              transaction
            }
          );
        }

        // Format the sequence number
        let formattedSequence: string;
        if (nextSequence <= 99999) {
          // 5-digit format: 00001 to 99999
          formattedSequence = String(nextSequence).padStart(5, '0');
        } else {
          // 6-digit format: 100001 to 999999
          formattedSequence = String(nextSequence);
        }

        return `${prefix}${formattedSequence}`;
      });
    } catch (error) {
      console.error("Error generating transaction ID:", error);
      throw error;
    }
  }

  /**
   * Map numeric transaction type to string type
   * @param numericType - Numeric transaction type (1 = AIRTIME, 2 = ELECTRICITY, 3 = SEND_MONEY)
   * @returns Transaction type string
   */
  static mapNumericTransactionType(numericType: number): 'SEND_MONEY' | 'AIRTIME' | 'ELECTRICITY' {
    switch (numericType) {
      case 1:
        return 'AIRTIME';
      case 2:
        return 'ELECTRICITY';
      case 3:
        return 'SEND_MONEY';
      default:
        throw new Error(`Unknown transaction type: ${numericType}`);
    }
  }
}
