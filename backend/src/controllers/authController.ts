import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db/pool';
import { createError } from '../middleware/errorHandler';

export async function signIn(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body as { email: string; password: string };

    if (!email || !password) {
      return next(createError('Email and password are required', 400));
    }

    const result = await pool.query(
      'SELECT id, name, role, email, password FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );

    const user = result.rows[0];
    if (!user) {
      return next(createError('Invalid email or password', 401));
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return next(createError('Invalid email or password', 401));
    }

    const secret = process.env.JWT_SECRET || 'fallback_secret';
    const token = jwt.sign(
      { id: user.id, email: user.email },
      secret,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      token,
      user: { id: user.id, name: user.name, role: user.role, email: user.email },
    });
  } catch (err) {
    next(err);
  }
}

export async function getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await pool.query(
      'SELECT id, name, role, email, created_at FROM users WHERE id = $1',
      [req.user!.id]
    );
    if (!result.rows[0]) return next(createError('User not found', 404));
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, role, email, currentPassword, newPassword } = req.body as {
      name: string; role: string; email: string;
      currentPassword?: string; newPassword?: string;
    };

    if (!name || !email) return next(createError('Name and email are required', 400));

    const userRes = await pool.query('SELECT * FROM users WHERE id = $1', [req.user!.id]);
    const user = userRes.rows[0];
    if (!user) return next(createError('User not found', 404));

    let hashedPassword = user.password;

    if (currentPassword && newPassword) {
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) return next(createError('Current password is incorrect', 400));
      if (newPassword.length < 6) return next(createError('Password must be at least 6 characters', 400));
      hashedPassword = await bcrypt.hash(newPassword, 10);
    }

    const updated = await pool.query(
      `UPDATE users SET name=$1, role=$2, email=$3, password=$4, updated_at=NOW()
       WHERE id=$5 RETURNING id, name, role, email`,
      [name, role || 'Staff', email.toLowerCase().trim(), hashedPassword, req.user!.id]
    );

    res.json(updated.rows[0]);
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email } = req.body as { email: string };
    const result = await pool.query('SELECT id FROM users WHERE email=$1', [email.toLowerCase().trim()]);
    if (!result.rows[0]) return next(createError('No account found with that email', 404));

    // Generate 6-digit code (store in memory for demo; use Redis in production)
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    // In production: send email. For demo, return code in response.
    res.json({ message: 'Reset code generated', code, note: 'In production this would be emailed.' });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, newPassword } = req.body as { email: string; newPassword: string };
    if (!email || !newPassword) return next(createError('Email and new password required', 400));
    if (newPassword.length < 6) return next(createError('Password must be at least 6 characters', 400));

    const hashed = await bcrypt.hash(newPassword, 10);
    const result = await pool.query(
      'UPDATE users SET password=$1, updated_at=NOW() WHERE email=$2 RETURNING id',
      [hashed, email.toLowerCase().trim()]
    );
    if (!result.rows[0]) return next(createError('User not found', 404));
    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    next(err);
  }
}
