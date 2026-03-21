// src/routes/stats.router.ts — Dashboard statistics
import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/authenticate';

const router = Router();
router.use(authenticate);

// GET /api/stats — returns aggregated counts for the dashboard
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const [datasetCount, trashCount, folderCount] = await Promise.all([
      prisma.dataset.count({ where: { userId: req.userId } }),
      prisma.trashItem.count({ where: { userId: req.userId } }),
      prisma.folder.count({ where: { userId: req.userId } }),
    ]);

    const datasets = await prisma.dataset.findMany({
      where: { userId: req.userId },
      select: { rowCount: true, col1: true, values1: true },
    });

    const totalRows = datasets.reduce((s, d) => s + d.rowCount, 0);

    // Average return/persistency
    const returnDs = datasets.filter(
      (d) => d.col1.toLowerCase().includes('return') ||
             d.col1.toLowerCase().includes('%') ||
             d.col1.toLowerCase().includes('persist')
    );
    let avgReturn: number | null = null;
    if (returnDs.length) {
      const allVals = returnDs.flatMap((d) => d.values1 as number[]);
      if (allVals.length) {
        avgReturn = Math.round((allVals.reduce((a, b) => a + b, 0) / allVals.length) * 10) / 10;
      }
    }

    return res.json({
      datasetCount,
      trashCount,
      folderCount,
      totalRows,
      avgReturn,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
