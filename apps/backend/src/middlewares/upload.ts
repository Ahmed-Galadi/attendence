import multer from 'multer';
import { AppError } from './errorHandler';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// In-memory upload (buffer forwarded straight to MinIO). 5 MB cap, images only.
export const uploadAvatar = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) cb(null, true);
    else cb(new AppError(400, 'Only JPEG, PNG, WebP or GIF images are allowed'));
  },
}).single('avatar');
