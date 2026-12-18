import path from 'node:path';

export const UPLOAD_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || './data/uploads');
export const MAX_PHOTOS = 8;
export const MAX_BYTES = 8 * 1024 * 1024;
