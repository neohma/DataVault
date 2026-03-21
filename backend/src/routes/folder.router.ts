// src/routes/folder.router.ts
import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/authenticate';

const router = Router();

// All routes require auth
router.use(authenticate);

// ── GET /api/folders ──────────────────────────────────────────────────────
router.get('/', async (req: AuthRequest, res: Response) => {
  const folders = await prisma.folder.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'asc' },
  });
  return res.json(folders);
});

// ── POST /api/folders ─────────────────────────────────────────────────────
router.post('/', async (req: AuthRequest, res: Response) => {
  const { name } = req.body as { name: string };
  if (!name?.trim()) return res.status(400).json({ error: 'Folder name is required' });

  const folder = await prisma.folder.create({
    data: { name: name.trim(), userId: req.userId! },
  });
  return res.status(201).json(folder);
});

// ── DELETE /api/folders/:id ───────────────────────────────────────────────
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const folder = await prisma.folder.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!folder) return res.status(404).json({ error: 'Folder not found' });

  // Unlink datasets from this folder (set folderId to null)
  await prisma.dataset.updateMany({
    where: { folderId: req.params.id },
    data: { folderId: null },
  });

  await prisma.folder.delete({ where: { id: req.params.id } });
  return res.json({ message: 'Folder deleted' });
});

export default router;
