import { Request, Response, NextFunction } from 'express';
import pool from '../db/pool';
import { createError } from '../middleware/errorHandler';

export async function getFolders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await pool.query(
      'SELECT * FROM folders WHERE user_id=$1 ORDER BY created_at ASC',
      [req.user!.id]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
}

export async function createFolder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name } = req.body as { name: string };
    if (!name?.trim()) return next(createError('Folder name is required', 400));

    const result = await pool.query(
      'INSERT INTO folders (user_id, name) VALUES ($1, $2) RETURNING *',
      [req.user!.id, name.trim()]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
}

export async function deleteFolder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    await pool.query(
      'DELETE FROM folders WHERE id=$1 AND user_id=$2',
      [id, req.user!.id]
    );
    res.json({ message: 'Folder deleted' });
  } catch (err) { next(err); }
}
