// src/middleware/validate.ts — Request body validation helpers
import { Request, Response, NextFunction } from 'express';

type Rule = {
  field: string;
  required?: boolean;
  type?: 'string' | 'number' | 'boolean' | 'array';
  minLength?: number;
  maxLength?: number;
};

export function validate(rules: Rule[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const errors: string[] = [];

    for (const rule of rules) {
      const val = req.body[rule.field];

      if (rule.required && (val === undefined || val === null || val === '')) {
        errors.push(`${rule.field} is required`);
        continue;
      }

      if (val === undefined || val === null) continue;

      if (rule.type === 'string' && typeof val !== 'string') {
        errors.push(`${rule.field} must be a string`);
      }
      if (rule.type === 'number' && typeof val !== 'number') {
        errors.push(`${rule.field} must be a number`);
      }
      if (rule.type === 'array' && !Array.isArray(val)) {
        errors.push(`${rule.field} must be an array`);
      }
      if (rule.minLength && typeof val === 'string' && val.length < rule.minLength) {
        errors.push(`${rule.field} must be at least ${rule.minLength} characters`);
      }
      if (rule.maxLength && typeof val === 'string' && val.length > rule.maxLength) {
        errors.push(`${rule.field} must be at most ${rule.maxLength} characters`);
      }
    }

    if (errors.length > 0) {
      res.status(400).json({ error: errors[0], errors });
      return;
    }

    next();
  };
}
