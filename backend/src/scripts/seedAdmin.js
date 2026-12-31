import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { BankAccount } from '../models/BankAccount.js';
import { Category } from '../models/Category.js';
import { ENV } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { connectDB, disconnectDB } from '../config/database.js';

export const seedDatabase = async () => {
  try {
    logger.info('Starting database seeding...');

    // 1. Seed Admin User
    const existingAdmin = await User.findOne({ username: ENV.ADMIN_USERNAME.toLowerCase() });
    if (!existingAdmin) {
      const passwordHash = await User.hashPassword(ENV.ADMIN_PASSWORD);
      await User.create({
        fullName: ENV.ADMIN_NAME,
        username: ENV.ADMIN_USERNAME.toLowerCase(),
        passwordHash,
        role: 'admin',
        isActive: true,
      });
      logger.info(`Admin user "${ENV.ADMIN_USERNAME}" created successfully.`);
    } else {
      logger.info(`Admin user "${ENV.ADMIN_USERNAME}" already exists. Skipping.`);
    }

    // 2. Seed Boss / Viewer User
    const existingBoss = await User.findOne({ username: ENV.BOSS_USERNAME.toLowerCase() });
    if (!existingBoss) {
      const passwordHash = await User.hashPassword(ENV.BOSS_PASSWORD);
      await User.create({
        fullName: ENV.BOSS_NAME,
        username: ENV.BOSS_USERNAME.toLowerCase(),
        passwordHash,
        role: 'viewer',
        isActive: true,
      });
      logger.info(`Boss / Viewer user "${ENV.BOSS_USERNAME}" created successfully.`);
    } else {
      logger.info(`Boss user "${ENV.BOSS_USERNAME}" already exists. Skipping.`);
    }

    // 3. Seed Default Bank Account (Sosab — UBCI)
    const defaultAccounts = [
      {
        name: 'Sosab',
        bankName: 'UBCI',
        accountNumber: '',
        currency: 'TND',
        initialBalance: 0, // 0 millimes
        initialBalanceDate: new Date('2026-01-01T00:00:00.000Z'),
      },
    ];

    for (const accData of defaultAccounts) {
      const exists = await BankAccount.findOne({ name: accData.name });
      if (!exists) {
        await BankAccount.create(accData);
        logger.info(`Bank account "${accData.name}" created.`);
      } else {
        logger.info(`Bank account "${accData.name}" already exists. Skipping.`);
      }
    }

    // 4. Seed Default Categories
    const defaultCategories = [
      // Income
      { name: 'Client Payment', type: 'income', description: 'Payments received from clients' },
      { name: 'Cash Deposit', type: 'income', description: 'Cash deposited into bank account' },
      { name: 'Bank Deposit', type: 'income', description: 'Direct bank deposit' },
      { name: 'Other Income', type: 'income', description: 'Miscellaneous income' },
      // Expense
      { name: 'Supplier Payment', type: 'expense', description: 'Payments to vendors and suppliers' },
      { name: 'Salaries', type: 'expense', description: 'Employee payroll and compensations' },
      { name: 'Taxes', type: 'expense', description: 'State and corporate taxes' },
      { name: 'Bank Fees', type: 'expense', description: 'Bank maintenance and transfer commissions' },
      { name: 'Purchases', type: 'expense', description: 'Equipment and operational purchases' },
      { name: 'Bills', type: 'expense', description: 'Utilities, internet, and office expenses' },
      { name: 'Withdrawals', type: 'expense', description: 'Cash withdrawals' },
      { name: 'Other Expenses', type: 'expense', description: 'Miscellaneous expenses' },
    ];

    for (const cat of defaultCategories) {
      const exists = await Category.findOne({ name: cat.name, type: cat.type });
      if (!exists) {
        await Category.create(cat);
        logger.info(`Category "${cat.name}" (${cat.type}) created.`);
      }
    }

    logger.info('Database seeding completed successfully.');
  } catch (error) {
    logger.error(`Error during seeding: ${error.message}`);
    throw error;
  }
};

// If run directly from CLI
if (process.argv[1]?.endsWith('seedAdmin.js')) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase();
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      process.exit(1);
    }
  })();
}
