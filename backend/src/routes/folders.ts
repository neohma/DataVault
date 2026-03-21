import { Router } from 'express';
import { getFolders, createFolder, deleteFolder } from '../controllers/folderController';
import { authenticateToken } from '../middleware/auth';

const router = Router();
router.use(authenticateToken);

router.get('/', getFolders);
router.post('/', createFolder);
router.delete('/:id', deleteFolder);

export default router;
