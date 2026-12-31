import path from 'path';
import XLSX from 'xlsx';
import { connectDB, disconnectDB } from '../config/database.js';
import { BankAccount } from '../models/BankAccount.js';
import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { User } from '../models/User.js';
import { balanceService } from '../services/balanceService.js';
import { dateHelpers } from '../utils/dateHelpers.js';

function parseExcelDate(val) {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val.getTime())) {
    return new Date(Date.UTC(val.getFullYear(), val.getMonth(), val.getDate(), 12, 0, 0));
  }
  if (typeof val === 'number') {
    // Excel serial date
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d, 12, 0, 0));
    }
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed || trimmed.toUpperCase() === 'TOTAL') return null;
    // DD/MM/YYYY
    const m = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) {
      const day = parseInt(m[1], 10);
      const month = parseInt(m[2], 10);
      const year = parseInt(m[3], 10);
      return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    }
    const iso = new Date(trimmed);
    if (!isNaN(iso.getTime())) return iso;
  }
  return null;
}

function toMillimes(val) {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return Math.round(val * 1000);
  const cleaned = String(val).replace(/[^\d.,-]/g, '').replace(/,/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : Math.round(num * 1000);
}

function classifyCategory(type, description, catMap) {
  const desc = (description || '').toUpperCase();

  if (type === 'income') {
    if (desc.includes('VERSEMENT') || desc.includes('ESPECE')) {
      return catMap['Cash Deposit'] || catMap['Bank Deposit'] || catMap['Client Payment'];
    }
    if (desc.includes('VIREMENT') || desc.includes('CHEQUE') || desc.includes('EFFET') || desc.includes('REMISE')) {
      return catMap['Client Payment'] || catMap['Bank Deposit'];
    }
    return catMap['Other Income'] || catMap['Client Payment'];
  }

  // Expense classification
  if (
    desc.includes('COMMISSION') ||
    desc.includes('TVA') ||
    desc.includes('PDL') ||
    desc.includes('AGIOS') ||
    desc.includes('FRAIS') ||
    desc.includes('COMM:') ||
    desc.includes('INTERET') ||
    desc.includes('TIMBRE')
  ) {
    return catMap['Bank Fees'] || catMap['Other Expenses'];
  }
  if (desc.includes('SALAIRE') || desc.includes('PAIE')) {
    return catMap['Salaries'] || catMap['Other Expenses'];
  }
  if (desc.includes('RETRAIT')) {
    return catMap['Withdrawals'] || catMap['Other Expenses'];
  }
  if (
    desc.includes('PREL-LOYER') ||
    desc.includes('LOYER') ||
    desc.includes('ORANGE') ||
    desc.includes('TELECOM') ||
    desc.includes('OOREDOO') ||
    desc.includes('STEG') ||
    desc.includes('SONEDE') ||
    desc.includes('ASSUR')
  ) {
    return catMap['Bills'] || catMap['Other Expenses'];
  }
  if (
    desc.includes('CNSS') ||
    desc.includes('RECETTE') ||
    desc.includes('RCVR FNCES') ||
    desc.includes('IMPOT') ||
    desc.includes('FISC')
  ) {
    return catMap['Taxes'] || catMap['Other Expenses'];
  }
  if (desc.includes('PAYM CARTE') || desc.includes('OLIBIYA') || desc.includes('SEGPV')) {
    return catMap['Purchases'] || catMap['Other Expenses'];
  }
  if (
    desc.includes('EFFET') ||
    desc.includes('CHEQUE') ||
    desc.includes('VIREMENT') ||
    desc.includes('FACT') ||
    desc.includes('REGL')
  ) {
    return catMap['Supplier Payment'] || catMap['Other Expenses'];
  }
  return catMap['Other Expenses'] || catMap['Supplier Payment'];
}

async function runImport() {
  const filePath =
    process.argv[2] ||
    path.resolve('c:/Users/brahi/OneDrive/Desktop/bank/extraits_ubci_2026_mensuel_v2.xlsx');

  console.log(`Reading workbook: ${filePath}`);
  const wb = XLSX.readFile(filePath, { cellDates: false });

  // 1. Read opening balance and expected monthly totals from Recap sheet
  const recapSheet = wb.Sheets['Recap'];
  const recapRows = XLSX.utils.sheet_to_json(recapSheet, { header: 1, raw: true });
  // Row index 1 is "01 - Janvier", Col F (index 5) is opening balance ("last month")
  const openingBalanceMillimes = toMillimes(recapRows[1]?.[5]);
  console.log(`Detected opening balance (01/01/2026): ${(openingBalanceMillimes / 1000).toFixed(3)} TND`);

  const expectedByMonth = {};
  for (let i = 1; i <= 12; i++) {
    const r = recapRows[i];
    if (!r) continue;
    expectedByMonth[i] = {
      label: r[0],
      credit: toMillimes(r[3]),
      debit: toMillimes(r[4]),
      closing: toMillimes(r[8]),
    };
  }

  await connectDB();

  const adminUser = await User.findOne({ role: 'admin' });
  const sosab = await BankAccount.findOne({ name: 'Sosab' });
  if (!adminUser || !sosab) {
    throw new Error('Admin user or Sosab bank account not found');
  }

  // Update Sosab opening balance & bankName
  sosab.bankName = 'UBCI';
  sosab.initialBalance = openingBalanceMillimes;
  sosab.initialBalanceDate = new Date('2026-01-01T00:00:00.000Z');
  await sosab.save();

  // Load categories map
  const categories = await Category.find({});
  const catMap = {};
  for (const c of categories) {
    catMap[c.name] = c._id;
  }

  // Clear existing Sosab transactions before clean import
  await Transaction.deleteMany({ accountId: sosab._id });

  // Parse all 12 monthly sheets
  const monthlySheetNames = wb.SheetNames.filter((name) => /^\d{2}_/.test(name));
  console.log(`Found ${monthlySheetNames.length} monthly sheets: ${monthlySheetNames.join(', ')}`);

  const docs = [];
  let skippedRows = 0;

  for (const sheetName of monthlySheetNames) {
    const sheet = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true });

    // Skip header row (index 0)
    for (let rIdx = 1; rIdx < rows.length; rIdx++) {
      const row = rows[rIdx];
      if (!row || row.length === 0) continue;

      const opDate = parseExcelDate(row[0]);
      if (!opDate) {
        skippedRows++;
        continue;
      }

      const rawDesc = String(row[1] || '').trim();
      const debitMillimes = toMillimes(row[2]);
      const creditMillimes = toMillimes(row[3]);
      const valueDate = parseExcelDate(row[4]);
      const refBanque = String(row[5] || '').trim();
      const manualNote = String(row[6] || '').trim();

      const notesParts = [];
      if (manualNote) notesParts.push(manualNote);
      if (valueDate) {
        notesParts.push(`Date valeur: ${valueDate.toISOString().split('T')[0]}`);
      }
      const notes = notesParts.join(' | ');

      if (debitMillimes > 0) {
        docs.push({
          accountId: sosab._id,
          type: 'expense',
          amount: debitMillimes,
          date: opDate,
          category: classifyCategory('expense', rawDesc, catMap),
          description: (rawDesc || 'Débit bancaire').slice(0, 500),
          reference: refBanque,
          notes,
          status: 'active',
          createdBy: adminUser._id,
        });
      }

      if (creditMillimes > 0) {
        docs.push({
          accountId: sosab._id,
          type: 'income',
          amount: creditMillimes,
          date: opDate,
          category: classifyCategory('income', rawDesc, catMap),
          description: (rawDesc || 'Crédit bancaire').slice(0, 500),
          reference: refBanque,
          notes,
          status: 'active',
          createdBy: adminUser._id,
        });
      }
    }
  }

  console.log(`Inserting ${docs.length} transactions into MongoDB Atlas (skipped ${skippedRows} footer/empty rows)...`);
  await Transaction.insertMany(docs, { ordered: false });

  // Verify reconciliation month-by-month against Recap sheet!
  console.log('\n--- MONTH-BY-MONTH RECONCILIATION vs EXCEL RECAP ---');
  let allMatched = true;
  for (let m = 1; m <= 12; m++) {
    const bounds = dateHelpers.getMonthBounds(2026, m);
    const bal = await balanceService.calculateAccountBalance(sosab._id, bounds.endDate);

    const [monthAgg] = await Transaction.aggregate([
      {
        $match: {
          accountId: sosab._id,
          status: 'active',
          date: { $gte: bounds.startDate, $lte: bounds.endDate },
        },
      },
      {
        $group: {
          _id: null,
          credit: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
          debit: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
          count: { $sum: 1 },
        },
      },
    ]);

    const gotCredit = monthAgg?.credit || 0;
    const gotDebit = monthAgg?.debit || 0;
    const gotClosing = bal.balance;
    const exp = expectedByMonth[m];

    const creditDiff = gotCredit - exp.credit;
    const debitDiff = gotDebit - exp.debit;
    const closingDiff = gotClosing - exp.closing;
    const ok = creditDiff === 0 && debitDiff === 0 && closingDiff === 0;
    if (!ok) allMatched = false;

    console.log(
      `Month ${String(m).padStart(2, '0')}: ${monthAgg?.count || 0} ops | ` +
        `Credit: ${(gotCredit / 1000).toFixed(3)} (diff ${creditDiff}) | ` +
        `Debit: ${(gotDebit / 1000).toFixed(3)} (diff ${debitDiff}) | ` +
        `Closing: ${(gotClosing / 1000).toFixed(3)} (diff ${closingDiff}) | ${ok ? 'EXACT MATCH' : 'MISMATCH!'}`
    );
  }

  console.log(`\nFINAL VERIFICATION: ${allMatched ? '100% EXACT MATCH TO THE MILLIME ACROSS ALL 12 MONTHS!' : 'DISCREPANCY DETECTED'}`);

  await disconnectDB();
  process.exit(allMatched ? 0 : 1);
}

runImport().catch((err) => {
  console.error('Import failed:', err);
  process.exit(1);
});
