import { Router } from 'express';
import {
  getDatasets,
  getTrash,
  createDataset,
  updateDataset,
  softDeleteDataset,
  restoreDataset,
  permanentDelete,
  emptyTrash,
} from '../controllers/datasetController';
import { authenticateToken } from '../middleware/auth';

const router = Router();
router.use(authenticateToken);

// ── Trash routes FIRST (before /:id to avoid conflicts) ──
router.get('/trash', getTrash);
router.post('/trash/:id/restore', restoreDataset);
router.delete('/trash/:id', permanentDelete);
router.delete('/trash', emptyTrash);

// ── Dataset CRUD ──
router.get('/', getDatasets);
router.post('/', createDataset);
router.patch('/:id', updateDataset);
router.delete('/:id', softDeleteDataset);

export default router;
