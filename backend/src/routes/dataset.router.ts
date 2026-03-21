// src/routes/dataset.router.ts
import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/authenticate';

const router = Router();
router.use(authenticate);

// ── GET /api/datasets ─────────────────────────────────────────────────────
// Returns ALL datasets for the user (folder is just metadata, not a filter)
router.get('/', async (req: AuthRequest, res: Response) => {
  const datasets = await prisma.dataset.findMany({
    where: { userId: req.userId },
    include: { folder: { select: { id: true, name: true } } },
    orderBy: { uploadedAt: 'desc' },
  });
  return res.json(datasets);
});

// ── GET /api/datasets/by-folder/:folderId ─────────────────────────────────
router.get('/by-folder/:folderId', async (req: AuthRequest, res: Response) => {
  const { folderId } = req.params;
  const datasets = await prisma.dataset.findMany({
    where: {
      userId: req.userId,
      folderId: folderId === 'none' ? null : folderId,
    },
    include: { folder: { select: { id: true, name: true } } },
    orderBy: { uploadedAt: 'desc' },
  });
  return res.json(datasets);
});

// ── POST /api/datasets ────────────────────────────────────────────────────
router.post('/', async (req: AuthRequest, res: Response) => {
  const {
    name, filename, fileTitle, chartType, color,
    col1, col2, rowCount, labels, values1, values2,
    folderId,
  } = req.body as {
    name: string;
    filename: string;
    fileTitle: string;
    chartType: string;
    color: string;
    col1: string;
    col2?: string;
    rowCount: number;
    labels: string[];
    values1: number[];
    values2?: number[];
    folderId?: string;
  };

  if (!name || !filename || !col1 || !labels?.length) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const dataset = await prisma.dataset.create({
    data: {
      name,
      filename,
      fileTitle: fileTitle ?? '',
      chartType,
      color,
      col1,
      col2: col2 ?? '',
      rowCount,
      labels,
      values1,
      values2: values2 ?? [],
      folderId: folderId ?? null,
      userId: req.userId!,
    },
    include: { folder: { select: { id: true, name: true } } },
  });

  return res.status(201).json(dataset);
});

// ── PATCH /api/datasets/:id ───────────────────────────────────────────────
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  const existing = await prisma.dataset.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!existing) return res.status(404).json({ error: 'Dataset not found' });

  const { chartType, color, top10, folderId, name } = req.body as {
    chartType?: string;
    color?: string;
    top10?: boolean;
    folderId?: string | null;
    name?: string;
  };

  const updated = await prisma.dataset.update({
    where: { id: req.params.id },
    data: {
      ...(chartType !== undefined && { chartType }),
      ...(color !== undefined && { color }),
      ...(top10 !== undefined && { top10 }),
      ...(folderId !== undefined && { folderId }),
      ...(name !== undefined && { name }),
    },
    include: { folder: { select: { id: true, name: true } } },
  });

  return res.json(updated);
});

// ── DELETE /api/datasets/:id → moves to trash ─────────────────────────────
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const dataset = await prisma.dataset.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!dataset) return res.status(404).json({ error: 'Dataset not found' });

  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

  await prisma.trashItem.create({
    data: {
      datasetId: dataset.id,
      name: dataset.name,
      filename: dataset.filename,
      rowCount: dataset.rowCount,
      dataSnapshot: dataset as object,
      userId: req.userId!,
      expiresAt,
    },
  });

  await prisma.dataset.delete({ where: { id: req.params.id } });
  return res.json({ message: 'Moved to trash' });
});

// ── GET /api/datasets/trash ───────────────────────────────────────────────
router.get('/trash/list', async (req: AuthRequest, res: Response) => {
  // Clean up expired items first
  await prisma.trashItem.deleteMany({
    where: { userId: req.userId, expiresAt: { lt: new Date() } },
  });

  const items = await prisma.trashItem.findMany({
    where: { userId: req.userId },
    orderBy: { deletedAt: 'desc' },
  });
  return res.json(items);
});

// ── POST /api/datasets/trash/:id/restore ──────────────────────────────────
router.post('/trash/:id/restore', async (req: AuthRequest, res: Response) => {
  const item = await prisma.trashItem.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!item) return res.status(404).json({ error: 'Trash item not found' });

  const snap = item.dataSnapshot as Record<string, unknown>;

  const restored = await prisma.dataset.create({
    data: {
      name: snap.name as string,
      filename: snap.filename as string,
      fileTitle: (snap.fileTitle as string) ?? '',
      chartType: (snap.chartType as string) ?? 'bar',
      color: (snap.color as string) ?? 'red',
      col1: snap.col1 as string,
      col2: (snap.col2 as string) ?? '',
      rowCount: snap.rowCount as number,
      labels: snap.labels as string[],
      values1: snap.values1 as number[],
      values2: (snap.values2 as number[]) ?? [],
      folderId: null, // restore without folder
      userId: req.userId!,
    },
  });

  await prisma.trashItem.delete({ where: { id: req.params.id } });
  return res.json(restored);
});

// ── DELETE /api/datasets/trash/:id ───────────────────────────────────────
router.delete('/trash/:id', async (req: AuthRequest, res: Response) => {
  const item = await prisma.trashItem.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!item) return res.status(404).json({ error: 'Trash item not found' });

  await prisma.trashItem.delete({ where: { id: req.params.id } });
  return res.json({ message: 'Permanently deleted' });
});

export default router;
