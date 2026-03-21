import { Request, Response, NextFunction } from 'express';
import pool from '../db/pool';
import { createError } from '../middleware/errorHandler';

export async function getDatasets(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT d.*, f.name as folder_name
       FROM datasets d
       LEFT JOIN folders f ON d.folder_id = f.id
       WHERE d.user_id=$1 AND d.is_deleted=FALSE
       ORDER BY d.created_at DESC`,
      [req.user!.id]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
}

export async function getTrash(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await pool.query(
      `DELETE FROM datasets WHERE user_id=$1 AND is_deleted=TRUE
       AND deleted_at < NOW() - INTERVAL '30 days'`,
      [req.user!.id]
    );
    const result = await pool.query(
      `SELECT * FROM datasets WHERE user_id=$1 AND is_deleted=TRUE ORDER BY deleted_at DESC`,
      [req.user!.id]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
}

export async function createDataset(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const {
      folder_id, name, filename, file_title, row_count,
      col1, col2, chart_type, color, labels, values1, values2,
      all_headers, all_types, all_samples
    } = req.body as {
      folder_id?: number; name: string; filename: string; file_title: string;
      row_count: number; col1: string; col2: string; chart_type: string;
      color: string; labels: string[]; values1: number[]; values2: number[];
      all_headers?: string[]; all_types?: string[]; all_samples?: string[][];
    };

    if (!name || !labels?.length) return next(createError('Name and labels are required', 400));

    const result = await pool.query(
      `INSERT INTO datasets
        (user_id, folder_id, name, filename, file_title, row_count, col1, col2,
         chart_type, color, labels, values1, values2,
         all_headers, all_types, all_samples)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       RETURNING *`,
      [
        req.user!.id, folder_id || null, name, filename, file_title || '',
        row_count, col1, col2 || '', chart_type, color,
        JSON.stringify(labels), JSON.stringify(values1), JSON.stringify(values2 || []),
        JSON.stringify(all_headers || []),
        JSON.stringify(all_types || []),
        JSON.stringify(all_samples || []),
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
}

export async function updateDataset(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const { chart_type, color, top10, folder_id, name } = req.body as {
      chart_type?: string; color?: string; top10?: boolean;
      folder_id?: number; name?: string;
    };

    const result = await pool.query(
      `UPDATE datasets
       SET chart_type=COALESCE($1, chart_type),
           color=COALESCE($2, color),
           top10=COALESCE($3, top10),
           folder_id=$4,
           name=COALESCE($5, name)
       WHERE id=$6 AND user_id=$7 AND is_deleted=FALSE
       RETURNING *`,
      [chart_type, color, top10, folder_id ?? null, name, id, req.user!.id]
    );
    if (!result.rows[0]) return next(createError('Dataset not found', 404));
    res.json(result.rows[0]);
  } catch (err) { next(err); }
}

export async function softDeleteDataset(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `UPDATE datasets SET is_deleted=TRUE, deleted_at=NOW()
       WHERE id=$1 AND user_id=$2 AND is_deleted=FALSE RETURNING name`,
      [id, req.user!.id]
    );
    if (!result.rows[0]) return next(createError('Dataset not found', 404));
    res.json({ message: `"${result.rows[0].name}" moved to trash` });
  } catch (err) { next(err); }
}

export async function restoreDataset(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `UPDATE datasets SET is_deleted=FALSE, deleted_at=NULL
       WHERE id=$1 AND user_id=$2 AND is_deleted=TRUE RETURNING *`,
      [id, req.user!.id]
    );
    if (!result.rows[0]) return next(createError('Dataset not found in trash', 404));
    res.json(result.rows[0]);
  } catch (err) { next(err); }
}

export async function permanentDelete(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM datasets WHERE id=$1 AND user_id=$2', [id, req.user!.id]);
    res.json({ message: 'Dataset permanently deleted' });
  } catch (err) { next(err); }
}

export async function emptyTrash(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await pool.query('DELETE FROM datasets WHERE user_id=$1 AND is_deleted=TRUE', [req.user!.id]);
    res.json({ message: 'Trash emptied' });
  } catch (err) { next(err); }
}