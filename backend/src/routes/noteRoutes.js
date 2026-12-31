import express from 'express';
import {
  listNotes,
  createNote,
  markNoteRead,
  deleteNote,
} from '../controllers/noteController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/authorize.js';

const router = express.Router();

router.use(authenticate);

router.get('/', listNotes);
router.post('/', requireAdmin, createNote);
router.patch('/:id/read', markNoteRead);
router.delete('/:id', requireAdmin, deleteNote);

export default router;
