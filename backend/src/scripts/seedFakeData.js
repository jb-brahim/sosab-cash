import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { BankAccount } from '../models/BankAccount.js';
import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { Transfer } from '../models/Transfer.js';
import { BankReconciliation } from '../models/BankReconciliation.js';
import { AuditLog } from '../models/AuditLog.js';
import { transferService } from '../services/transferService.js';
import { balanceService } from '../services/balanceService.js';
import { connectDB, disconnectDB } from '../config/database.js';
import { logger } from '../utils/logger.js';

export const seedFakeData = async () => {
  try {
    logger.info('Starting fake demo data seeding...');

    // 1. Get Admin / Comptroller user
    const adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      throw new Error('Admin user not found. Please run seedAdmin.js first.');
    }

    // 2. Find and rename/update initial balances for the 2 accounts (Sosab & Entreprise)
    const acc1 = await BankAccount.findOne({ name: { $in: ['Sosab', 'Bank Account 1'] } });
    const acc2 = await BankAccount.findOne({ name: { $in: ['Entreprise', 'Bank Account 2'] } });

    if (!acc1 || !acc2) {
      throw new Error('Default bank accounts not found. Please run seedAdmin.js first.');
    }

    acc1.name = 'Sosab';
    acc2.name = 'Entreprise';

    // Set realistic opening balance as of 2026-01-01
    // Sosab: 24,500.000 TND
    // Entreprise: 12,800.000 TND
    acc1.initialBalance = 24500000;
    acc1.initialBalanceDate = new Date('2026-01-01T00:00:00.000Z');
    await acc1.save();

    acc2.initialBalance = 12800000;
    acc2.initialBalanceDate = new Date('2026-01-01T00:00:00.000Z');
    await acc2.save();

    logger.info(`Updated initial balances: ${acc1.name} = 24,500 TND, ${acc2.name} = 12,800 TND`);

    // 3. Clean previous transactions & transfers for clean slate
    await Transaction.deleteMany({});
    await Transfer.deleteMany({});
    await BankReconciliation.deleteMany({});
    await AuditLog.deleteMany({});
    logger.info('Cleared previous transactions, transfers, reconciliations, and logs.');

    // 4. Fetch categories
    const categories = await Category.find({});
    const catMap = {};
    for (const c of categories) {
      catMap[c.name] = c._id;
    }

    // Helper to get category or fallback
    const getCat = (name, type) => {
      if (catMap[name]) return catMap[name];
      const match = categories.find((c) => c.type === type);
      return match ? match._id : categories[0]._id;
    };

    // 5. Seed realistic transactions across January & February 2026
    const sampleTransactions = [
      // --- JANUARY 2026 ---
      {
        accountId: acc1._id,
        type: 'income',
        amount: 8500000, // 8,500.000 TND
        date: new Date('2026-01-05T10:00:00.000Z'),
        category: getCat('Client Payment', 'income'),
        description: 'Règlement Facture F2026-001 - Société Alpha Tech',
        reference: 'VIR 84920',
        createdBy: adminUser._id,
      },
      {
        accountId: acc2._id,
        type: 'income',
        amount: 4250000, // 4,250.000 TND
        date: new Date('2026-01-08T14:30:00.000Z'),
        category: getCat('Client Payment', 'income'),
        description: 'Virement Client Magasin Général',
        reference: 'VIR 99214',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'expense',
        amount: 2200000, // 2,200.000 TND
        date: new Date('2026-01-10T09:00:00.000Z'),
        category: getCat('Bills', 'expense'),
        description: 'Loyer Mensuel Siège Social & Bureaux',
        reference: 'CHQ 44102',
        createdBy: adminUser._id,
      },
      {
        accountId: acc2._id,
        type: 'expense',
        amount: 3150000, // 3,150.000 TND
        date: new Date('2026-01-15T11:20:00.000Z'),
        category: getCat('Supplier Payment', 'expense'),
        description: 'Paiement Fournisseur Quincaillerie Industrielle',
        reference: 'VIR 10294',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'income',
        amount: 2100000, // 2,100.000 TND
        date: new Date('2026-01-18T16:00:00.000Z'),
        category: getCat('Cash Deposit', 'income'),
        description: 'Versement Espèces Recette Boutique',
        reference: 'VERS 3381',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'expense',
        amount: 6450000, // 6,450.000 TND
        date: new Date('2026-01-25T11:00:00.000Z'),
        category: getCat('Salaries', 'expense'),
        description: 'Virement Salaires Équipe Janvier 2026',
        reference: 'SAL 2026-01',
        createdBy: adminUser._id,
      },
      {
        accountId: acc2._id,
        type: 'expense',
        amount: 820000, // 820.000 TND
        date: new Date('2026-01-28T09:45:00.000Z'),
        category: getCat('Bills', 'expense'),
        description: 'STEG Facture Électricité & Gaz Usine',
        reference: 'STEG 9482',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'expense',
        amount: 45500, // 45.500 TND
        date: new Date('2026-01-31T17:00:00.000Z'),
        category: getCat('Bank Fees', 'expense'),
        description: 'Frais Tenue de Compte & Commissions BIAT',
        reference: 'FRAIS JANV',
        createdBy: adminUser._id,
      },

      // --- FEBRUARY 2026 ---
      {
        accountId: acc1._id,
        type: 'income',
        amount: 12800000, // 12,800.000 TND
        date: new Date('2026-02-03T10:15:00.000Z'),
        category: getCat('Client Payment', 'income'),
        description: 'Paiement Contrat Annuel - Groupe Ben Salem',
        reference: 'VIR 77201',
        createdBy: adminUser._id,
      },
      {
        accountId: acc2._id,
        type: 'income',
        amount: 3650000, // 3,650.000 TND
        date: new Date('2026-02-07T14:00:00.000Z'),
        category: getCat('Client Payment', 'income'),
        description: 'Règlement Prestation Consulting - MedTech SARL',
        reference: 'VIR 88102',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'expense',
        amount: 4300000, // 4,300.000 TND
        date: new Date('2026-02-12T15:30:00.000Z'),
        category: getCat('Supplier Payment', 'expense'),
        description: 'Paiement Fournisseur Matières Premières Plastique',
        reference: 'VIR 55201',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'expense',
        amount: 1890000, // 1,890.000 TND
        date: new Date('2026-02-16T11:00:00.000Z'),
        category: getCat('Purchases', 'expense'),
        description: 'Achat Matériel Informatique & Écrans Bureaux',
        reference: 'FACT 3392',
        createdBy: adminUser._id,
      },
      {
        accountId: acc2._id,
        type: 'expense',
        amount: 1450000, // 1,450.000 TND
        date: new Date('2026-02-20T10:00:00.000Z'),
        category: getCat('Taxes', 'expense'),
        description: 'Paiement Déclaration TVA & Retenue à la Source',
        reference: 'RECETTE FIN',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'income',
        amount: 5400000, // 5,400.000 TND
        date: new Date('2026-02-24T16:30:00.000Z'),
        category: getCat('Client Payment', 'income'),
        description: 'Encaissement Chèque Client Carrefour Market',
        reference: 'CHQ 89201',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'expense',
        amount: 6450000, // 6,450.000 TND
        date: new Date('2026-02-25T11:00:00.000Z'),
        category: getCat('Salaries', 'expense'),
        description: 'Virement Salaires Équipe Février 2026',
        reference: 'SAL 2026-02',
        createdBy: adminUser._id,
      },
      {
        accountId: acc2._id,
        type: 'expense',
        amount: 115000, // 115.000 TND
        date: new Date('2026-02-26T09:00:00.000Z'),
        category: getCat('Bills', 'expense'),
        description: 'Abonnement Internet Fibre Tunisie Telecom',
        reference: 'TT 49201',
        createdBy: adminUser._id,
      },

      // --- NOVEMBER 2026 ---
      {
        accountId: acc1._id,
        type: 'income',
        amount: 11200000, // 11,200.000 TND
        date: new Date('2026-11-06T10:00:00.000Z'),
        category: getCat('Client Payment', 'income'),
        description: 'Règlement Facture F2026-112 - Société Alpha Tech',
        reference: 'VIR 91021',
        createdBy: adminUser._id,
      },
      {
        accountId: acc2._id,
        type: 'income',
        amount: 4800000, // 4,800.000 TND
        date: new Date('2026-11-12T15:00:00.000Z'),
        category: getCat('Client Payment', 'income'),
        description: 'Virement Client Magasin Général - Novembre',
        reference: 'VIR 91540',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'expense',
        amount: 6450000, // 6,450.000 TND
        date: new Date('2026-11-25T11:00:00.000Z'),
        category: getCat('Salaries', 'expense'),
        description: 'Virement Salaires Équipe Novembre 2026',
        reference: 'SAL 2026-11',
        createdBy: adminUser._id,
      },
      {
        accountId: acc2._id,
        type: 'expense',
        amount: 1950000, // 1,950.000 TND
        date: new Date('2026-11-27T09:30:00.000Z'),
        category: getCat('Supplier Payment', 'expense'),
        description: 'Paiement Fournisseur Emballage & Logistique',
        reference: 'VIR 60120',
        createdBy: adminUser._id,
      },

      // --- DECEMBER 2026 (Current Month) ---
      {
        accountId: acc1._id,
        type: 'income',
        amount: 14500000, // 14,500.000 TND
        date: new Date('2026-12-04T10:30:00.000Z'),
        category: getCat('Client Payment', 'income'),
        description: 'Paiement Contrat Fin d’Année - Groupe Ben Salem',
        reference: 'VIR 98410',
        createdBy: adminUser._id,
      },
      {
        accountId: acc2._id,
        type: 'income',
        amount: 6200000, // 6,200.000 TND
        date: new Date('2026-12-09T14:15:00.000Z'),
        category: getCat('Client Payment', 'income'),
        description: 'Règlement Facture F2026-128 - Carrefour Market',
        reference: 'CHQ 92041',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'expense',
        amount: 2200000, // 2,200.000 TND
        date: new Date('2026-12-10T09:00:00.000Z'),
        category: getCat('Bills', 'expense'),
        description: 'Loyer Mensuel Siège Social - Décembre',
        reference: 'CHQ 44912',
        createdBy: adminUser._id,
      },
      {
        accountId: acc2._id,
        type: 'expense',
        amount: 2850000, // 2,850.000 TND
        date: new Date('2026-12-14T11:45:00.000Z'),
        category: getCat('Supplier Payment', 'expense'),
        description: 'Paiement Fournisseur Quincaillerie Industrielle',
        reference: 'VIR 66290',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'income',
        amount: 3400000, // 3,400.000 TND
        date: new Date('2026-12-19T16:00:00.000Z'),
        category: getCat('Cash Deposit', 'income'),
        description: 'Versement Espèces Recette Boutique Décembre',
        reference: 'VERS 4109',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'expense',
        amount: 6450000, // 6,450.000 TND
        date: new Date('2026-12-24T11:00:00.000Z'),
        category: getCat('Salaries', 'expense'),
        description: 'Virement Salaires Équipe Décembre 2026',
        reference: 'SAL 2026-12',
        createdBy: adminUser._id,
      },
      {
        accountId: acc2._id,
        type: 'expense',
        amount: 940000, // 940.000 TND
        date: new Date('2026-12-27T10:15:00.000Z'),
        category: getCat('Bills', 'expense'),
        description: 'STEG Facture Électricité & Gaz Décembre',
        reference: 'STEG 10492',
        createdBy: adminUser._id,
      },
      {
        accountId: acc1._id,
        type: 'expense',
        amount: 1450000, // 1,450.000 TND
        date: new Date('2026-12-28T13:30:00.000Z'),
        category: getCat('Taxes', 'expense'),
        description: 'Déclaration TVA & Retenue à la Source Décembre',
        reference: 'RECETTE FIN 12',
        createdBy: adminUser._id,
      },
    ];

    for (const tx of sampleTransactions) {
      await Transaction.create(tx);
    }
    logger.info(`Inserted ${sampleTransactions.length} operations.`);

    // 6. Create Inter-Account Transfers
    logger.info('Creating inter-account transfers...');
    await transferService.createTransfer({
      fromAccountId: acc1._id,
      toAccountId: acc2._id,
      amount: 3000000, // 3,000.000 TND
      date: new Date('2026-01-20T11:00:00.000Z'),
      description: 'Approvisionnement Compte Entreprise',
      reference: 'VIR-INT-001',
      userId: adminUser._id,
    });

    await transferService.createTransfer({
      fromAccountId: acc2._id,
      toAccountId: acc1._id,
      amount: 1500000, // 1,500.000 TND
      date: new Date('2026-02-18T14:00:00.000Z'),
      description: 'Équilibrage Trésorerie & Retour Excédent',
      reference: 'VIR-INT-002',
      userId: adminUser._id,
    });

    await transferService.createTransfer({
      fromAccountId: acc1._id,
      toAccountId: acc2._id,
      amount: 2000000, // 2,000.000 TND
      date: new Date('2026-12-22T12:00:00.000Z'),
      description: 'Alimentation Compte Entreprise - Fin d’année',
      reference: 'VIR-INT-003',
      userId: adminUser._id,
    });
    logger.info('Inter-account transfers created successfully.');

    // 7. Calculate and create a Reconciliation for January on Account 1 (BIAT)
    const biatJanClosing = await balanceService.calculateAccountBalance(acc1._id, '2026-01-31');
    await BankReconciliation.create({
      accountId: acc1._id,
      month: 1,
      year: 2026,
      closingStatementBalance: biatJanClosing.balance, // Exact match
      calculatedClosingBalance: biatJanClosing.balance,
      difference: 0,
      status: 'matched',
      notes: 'Rapprochement mensuel validé conforme avec extrait BIAT officiel n° 2026/01.',
      createdBy: adminUser._id,
    });
    logger.info('Sample matched reconciliation created for January 2026.');

    logger.info('Fake data seeding finished successfully!');
  } catch (error) {
    logger.error(`Error seeding fake data: ${error.message}`);
    throw error;
  }
};

// Run if called directly
if (process.argv[1]?.endsWith('seedFakeData.js')) {
  (async () => {
    try {
      await connectDB();
      await seedFakeData();
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error(err);
      process.exit(1);
    }
  })();
}
