import { Request, Response } from "express";
import UserRegistration from "../../model/UserRegistration";
import TransactionHistoryModel from "../../model/TransactionHistoryModel";
import { response } from "../../../Helpers/response";
import { Sequelize, Op } from "sequelize";

export const getDashboardStats = async (req: Request, res: Response): Promise<any> => {
  try {
    const [
      totalUsers,
      totalOperators,
      totalTransactions,
      successfulTransactions,
      failedTransactions
    ] = await Promise.all([
      UserRegistration.count({ where: { usertype: "USER" } }),
      UserRegistration.count({ where: { usertype: "OPERATOR" } }),
      TransactionHistoryModel.count(),
      TransactionHistoryModel.count({ where: { transactionStatus: 1 } }),
      TransactionHistoryModel.count({ where: { transactionStatus: 2 } })
    ]);

    return response(req, res, {
      totalUsers,
      totalOperators,
      totalTransactions,
      successfulTransactions,
      failedTransactions
    }, "Dashboard stats fetched successfully", 200);
  } catch (err) {
    console.error("getDashboardStats error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

// second way 
export const getDashboardChartStats = async (req: any, res: any): Promise<any> => {
  try {
    const now = new Date();
    const startDate = new Date();
    startDate.setDate(now.getDate() - 7);

    const usersPerDay = await UserRegistration.findAll({
      where: { createdAt: { [Op.gte]: startDate }, usertype: "USER" },
      attributes: [
        [Sequelize.fn("DATE", Sequelize.col("createdAt")), "date"],
        [Sequelize.fn("COUNT", Sequelize.col("id")), "count"]
      ],
      group: [Sequelize.fn("DATE", Sequelize.col("createdAt"))],
      order: [[Sequelize.fn("DATE", Sequelize.col("createdAt")), "ASC"]],
      raw: true
    });

    const transactionsPerDay = await TransactionHistoryModel.findAll({
      where: { createdAt: { [Op.gte]: startDate } },
      attributes: [
        [Sequelize.fn("DATE", Sequelize.col("createdAt")), "date"],
        [Sequelize.fn("COUNT", Sequelize.col("id")), "count"]
      ],
      group: [Sequelize.fn("DATE", Sequelize.col("createdAt"))],
      order: [[Sequelize.fn("DATE", Sequelize.col("createdAt")), "ASC"]],
      raw: true
    });

    return response(req, res, {
      usersPerDay,
      transactionsPerDay
    }, "Dashboard chart stats fetched successfully", 200);
  } catch (err) {
    console.error("getDashboardChartStats error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

export const getGrowthStats = async (req: any, res: any): Promise<any> => {
  try {
    const now = new Date();

    const startOfThisWeek = new Date();
    startOfThisWeek.setDate(now.getDate() - 7);

    const startOfLastWeek = new Date();
    startOfLastWeek.setDate(now.getDate() - 14);
    const endOfLastWeek = new Date();
    endOfLastWeek.setDate(now.getDate() - 7);

    // Users
    const currentUsers = await UserRegistration.count({
      where: {
        usertype: "USER",
        createdAt: { [Op.gte]: startOfThisWeek }
      }
    });

    const previousUsers = await UserRegistration.count({
      where: {
        usertype: "USER",
        createdAt: { [Op.between]: [startOfLastWeek, endOfLastWeek] }
      }
    });

    let userGrowth = 0;
    if (previousUsers > 0) {
      userGrowth = ((currentUsers - previousUsers) / previousUsers) * 100;
    } else if (currentUsers > 0) {
      userGrowth = 100;
    }

    // TRANSACTIONS
    const currentTransactions = await TransactionHistoryModel.count({
      where: { createdAt: { [Op.gte]: startOfThisWeek } }
    });

    const previousTransactions = await TransactionHistoryModel.count({
      where: { createdAt: { [Op.between]: [startOfLastWeek, endOfLastWeek] } }
    });

    let transactionGrowth = 0;
    if (previousTransactions > 0) {
      transactionGrowth = ((currentTransactions - previousTransactions) / previousTransactions) * 100;
    } else if (currentTransactions > 0) {
      transactionGrowth = 100;
    }

    return response(req, res, {
      users: {
        current: currentUsers,
        growth: parseFloat(userGrowth.toFixed(2)),
        message: `Since last week`
      },
      transactions: {
        current: currentTransactions,
        growth: parseFloat(transactionGrowth.toFixed(2)),
        message: `Since last week`
      }
    }, "Growth stats fetched successfully", 200);

  } catch (err) {
    console.error("Growth API error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

export const getMonthlyUsersCounts = async (req: any, res: any): Promise<void> => {
    try {
        const { year = new Date().getFullYear() } = req.body || {};
        
        // Generate last 12 months in chronological order (oldest to newest)
        const months = Array.from({ length: 12 }, (_, i) => {
            const monthsAgo = 11 - i; // Start from 11 months ago, go to current month
            const currentDate = new Date();
            const targetDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - monthsAgo, 1);
            return { 
                month: targetDate.getMonth() + 1, // getMonth() is 0-indexed
                year: targetDate.getFullYear() 
            };
        });
        
        console.log("year", year);
        console.log("month", months);
        
        const result: any[] = months.map(({ month, year }) => ({
            month,
            year,
            count: 0,
            cumulativeCount: 0
        }));
        
        const { fn, col, literal } = require("sequelize");
        const yearInt = parseInt(year as string, 10);
        
        const stats = await UserRegistration.findAll({
            attributes: [
                [fn('MONTH', col('createdAt')), 'month'],
                [fn('YEAR', col('createdAt')), 'year'],
                [fn('COUNT', col('id')), 'count']
            ],
            where: literal(`YEAR(createdAt) IN (${yearInt}, ${yearInt - 1})`),
            group: [
                fn('YEAR', col('createdAt')),
                fn('MONTH', col('createdAt'))
            ],
            raw: true
        });
        
        // Populate result array with counts from the stats fetched
        stats.forEach((row: any) => {
            const month = parseInt(row.month);
            const year = parseInt(row.year);
            const count = parseInt(row.count);
            const monthObj = result.find(r => r.month === month && r.year === year);
            if (monthObj) {
                monthObj.count = count;
            }
        });
        
        // Calculate the cumulative count for each month
        let cumulativeCount = 0;
        result.forEach((monthData: any) => {
            cumulativeCount += monthData.count;
            monthData.cumulativeCount = cumulativeCount;
        });
        
        // Send the cumulative user count data for the graph
        response(req, res, result, "Monthly user counts fetched successfully", 200);
    } catch (err) {
        console.error("Admin monthly user count error:", err);
        response(req, res, [err], "Internal server error", 500);
    }
};




