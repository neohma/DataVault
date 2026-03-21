export interface User {
  id: number;
  name: string;
  role: string;
  email: string;
  password?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Folder {
  id: number;
  user_id: number;
  name: string;
  created_at: Date;
}

export interface Dataset {
  id: number;
  user_id: number;
  folder_id: number | null;
  name: string;
  filename: string;
  file_title: string;
  row_count: number;
  col1: string;
  col2: string;
  chart_type: string;
  color: string;
  top10: boolean;
  labels: string[];
  values1: number[];
  values2: number[];
  is_deleted: boolean;
  deleted_at: Date | null;
  uploaded_at: Date;
  created_at: Date;
}

export interface AuthRequest extends Request {
  user?: { id: number; email: string };
}

// Express augmentation
declare global {
  namespace Express {
    interface Request {
      user?: { id: number; email: string };
    }
  }
}
