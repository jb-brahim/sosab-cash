import { AccountantNote } from '../models/AccountantNote.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';

export const listNotes = async (req, res, next) => {
  try {
    const { accountId, limit = 20 } = req.query;
    const filter = {};
    if (accountId) {
      filter.$or = [{ accountId }, { accountId: null }];
    }

    const notes = await AccountantNote.find(filter)
      .populate('accountId', 'name bankName')
      .populate('createdBy', 'fullName username role')
      .sort({ createdAt: -1 })
      .limit(Math.min(parseInt(limit, 10) || 20, 50));

    return ApiResponse.success(res, {
      message: 'Notes retrieved successfully',
      data: notes,
    });
  } catch (error) {
    next(error);
  }
};

export const createNote = async (req, res, next) => {
  try {
    const { title, content, tag = 'info', accountId = null } = req.body;

    if (!title || !title.trim()) {
      throw ApiError.badRequest('Le titre est obligatoire');
    }
    if (!content || !content.trim()) {
      throw ApiError.badRequest('Le contenu du message est obligatoire');
    }

    const allowedTags = ['rapport', 'urgent', 'rappel', 'info'];
    const safeTag = allowedTags.includes(tag) ? tag : 'info';

    const note = await AccountantNote.create({
      title: title.trim(),
      content: content.trim(),
      tag: safeTag,
      accountId: accountId || null,
      createdBy: req.user._id,
    });

    const populated = await AccountantNote.findById(note._id)
      .populate('accountId', 'name bankName')
      .populate('createdBy', 'fullName username role');

    return ApiResponse.created(res, {
      message: 'Note envoyée avec succès',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const markNoteRead = async (req, res, next) => {
  try {
    const note = await AccountantNote.findById(req.params.id);
    if (!note) {
      throw ApiError.notFound('Note introuvable');
    }

    if (!note.isReadByBoss) {
      note.isReadByBoss = true;
      note.readAt = new Date();
      await note.save();
    }

    const populated = await AccountantNote.findById(note._id)
      .populate('accountId', 'name bankName')
      .populate('createdBy', 'fullName username role');

    return ApiResponse.success(res, {
      message: 'Note marquée comme lue',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteNote = async (req, res, next) => {
  try {
    const note = await AccountantNote.findByIdAndDelete(req.params.id);
    if (!note) {
      throw ApiError.notFound('Note introuvable');
    }

    return ApiResponse.success(res, {
      message: 'Note supprimée avec succès',
      data: { id: req.params.id },
    });
  } catch (error) {
    next(error);
  }
};
