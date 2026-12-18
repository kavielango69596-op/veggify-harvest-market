import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env.js';

export const notFound = (req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });

export function errorHandler(err, _req, res, _next) {
  let status = err.status ?? 500;
  let message = err.message || 'Something went wrong';

  if (err instanceof ZodError) { status = 400; message = err.issues[0]?.message ?? 'Invalid input'; }
  else if (err.name === 'CastError') { status = 400; message = 'Invalid id'; }
  else if (err.code === 11000) { status = 409; message = `${Object.keys(err.keyValue ?? {})[0] ?? 'Value'} already exists`; }
  else if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors)[0]?.message ?? message; }
  else if (err instanceof multer.MulterError) { status = 400; message = err.code === 'LIMIT_FILE_SIZE' ? 'Each image must be under 5MB' : err.message; }

  if (status >= 500) { console.error(err); if (env.isProd) message = 'Something went wrong. Please try again.'; }
  res.status(status).json({ message });
}
