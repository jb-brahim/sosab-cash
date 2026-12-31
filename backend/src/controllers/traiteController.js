import { Traite } from '../models/Traite.js';
import { BankAccount } from '../models/BankAccount.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { dateHelpers } from '../utils/dateHelpers.js';

export const listTraites = async (req, res, next) => {
  try {
    const { accountId, status, search, month, year } = req.query;

    const baseFilter = { direction: 'payable' };
    if (accountId) baseFilter.accountId = accountId;

    const filter = { ...baseFilter };
    if (status && ['pending', 'paid', 'cancelled'].includes(status)) {
      filter.status = status;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ partyName: regex }, { traiteNumber: regex }, { notes: regex }];
    }

    // Optional month + year filter on dueDate
    if (month && year && month !== 'all') {
      const bounds = dateHelpers.getMonthBounds(parseInt(year, 10), parseInt(month, 10));
      filter.dueDate = { $gte: bounds.startDate, $lte: bounds.endDate };
    }

    // Sort by earliest due date first
    const traites = await Traite.find(filter)
      .populate('accountId', 'name bankName')
      .populate('createdBy', 'fullName username')
      .sort({ dueDate: 1, createdAt: -1 });

    // Compute totals for the currently filtered items
    const now = new Date();
    let totalPayable = 0;
    let pendingCount = 0;
    let paidCount = 0;
    let overdueCount = 0;

    for (const t of traites) {
      if (t.status === 'pending') {
        totalPayable += t.amount;
        pendingCount += 1;
        if (new Date(t.dueDate) < now) overdueCount += 1;
      } else if (t.status === 'paid') {
        paidCount += 1;
      }
    }

    // Return which months have pending/active traites (for calendar dots)
    const allForAccount = await Traite.find({
      ...baseFilter,
      status: { $ne: 'cancelled' },
    }).select('dueDate status');

    const monthCounts = {};
    for (const t of allForAccount) {
      const d = new Date(t.dueDate);
      const key = `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`;
      monthCounts[key] = (monthCounts[key] || 0) + 1;
    }

    return ApiResponse.success(res, {
      message: 'Traites retrieved successfully',
      data: {
        items: traites,
        monthCounts,
        summary: {
          totalPayable,
          pendingCount,
          paidCount,
          overdueCount,
          totalCount: traites.length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createTraite = async (req, res, next) => {
  try {
    const {
      accountId,
      direction = 'payable',
      partyName,
      amount,
      dueDate,
      issueDate,
      traiteNumber = '',
      notes = '',
    } = req.body;

    if (!accountId) throw ApiError.badRequest('Le compte bancaire est obligatoire');
    const account = await BankAccount.findById(accountId);
    if (!account) throw ApiError.badRequest('Compte bancaire introuvable');

    if (!partyName || !partyName.trim()) {
      throw ApiError.badRequest('Le nom du bénéficiaire est obligatoire');
    }

    const intAmount = Number(amount);
    if (!Number.isInteger(intAmount) || intAmount <= 0) {
      throw ApiError.badRequest('Le montant doit être un entier en millimes supérieur à 0');
    }
    if (!dueDate) {
      throw ApiError.badRequest("La date d'échéance est obligatoire");
    }

    const traite = await Traite.create({
      accountId,
      direction: direction === 'receivable' ? 'receivable' : 'payable',
      partyName: partyName.trim(),
      amount: intAmount,
      dueDate: new Date(dueDate),
      issueDate: issueDate ? new Date(issueDate) : new Date(),
      traiteNumber: traiteNumber.trim(),
      notes: notes.trim(),
      status: 'pending',
      createdBy: req.user._id,
    });

    const populated = await Traite.findById(traite._id)
      .populate('accountId', 'name bankName')
      .populate('createdBy', 'fullName username');

    return ApiResponse.created(res, {
      message: 'Traite ajoutée avec succès',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const updateTraiteStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['pending', 'paid', 'cancelled'].includes(status)) {
      throw ApiError.badRequest('Statut invalide');
    }

    const traite = await Traite.findById(req.params.id);
    if (!traite) throw ApiError.notFound('Traite introuvable');

    traite.status = status;
    traite.paidAt = status === 'paid' ? new Date() : null;
    await traite.save();

    const populated = await Traite.findById(traite._id)
      .populate('accountId', 'name bankName')
      .populate('createdBy', 'fullName username');

    return ApiResponse.success(res, {
      message: 'Statut de la traite mis à jour',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTraite = async (req, res, next) => {
  try {
    const traite = await Traite.findByIdAndDelete(req.params.id);
    if (!traite) throw ApiError.notFound('Traite introuvable');

    return ApiResponse.success(res, {
      message: 'Traite supprimée avec succès',
      data: { id: req.params.id },
    });
  } catch (error) {
    next(error);
  }
};
