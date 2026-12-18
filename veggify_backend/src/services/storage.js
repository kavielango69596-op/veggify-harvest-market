import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { Image } from '../models/Order.js';

if (env.cloudinary.enabled) {
  cloudinary.config({ cloud_name: env.cloudinary.cloudName, api_key: env.cloudinary.apiKey, api_secret: env.cloudinary.apiSecret, secure: true });
}

const toCloudinary = (file, folder) => new Promise((resolve, reject) => {
  cloudinary.uploader.upload_stream(
    { folder: `veggify/${folder}`, transformation: [{ width: 1400, crop: 'limit', quality: 'auto', fetch_format: 'auto' }] },
    (err, result) => (err ? reject(err) : resolve(result.secure_url)),
  ).end(file.buffer);
});

/** Stores an uploaded image (Cloudinary when configured, MongoDB otherwise) and returns its public URL. */
export async function saveImage(file, folder) {
  if (env.cloudinary.enabled) return toCloudinary(file, folder);
  const img = await Image.create({ data: file.buffer, contentType: file.mimetype });
  return `${env.serverUrl}/api/images/${img._id}`;
}

/** Copies a remote image (e.g. a Google profile photo, which browsers often fail to hot-link) into our storage. Never throws. */
export async function importImage(url, folder) {
  if (!url) return undefined;
  try {
    const res = await fetch(url.replace(/=s\d+-c$/, '=s256-c')); // Google serves 96px by default
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await saveImage({ buffer: Buffer.from(await res.arrayBuffer()), mimetype: res.headers.get('content-type') ?? 'image/jpeg' }, folder);
  } catch (err) {
    console.error('Image import failed:', err.message);
    return url;
  }
}

export const saveImages = (files = [], folder) => Promise.all(files.map((f) => saveImage(f, folder)));

export async function removeImages(urls = []) {
  await Promise.all(urls.filter(Boolean).map(async (url) => {
    try {
      if (url.includes('res.cloudinary.com') && env.cloudinary.enabled) {
        const publicId = url.split('/upload/')[1]?.replace(/^v\d+\//, '').replace(/\.[^.]+$/, '');
        if (publicId) await cloudinary.uploader.destroy(publicId);
      } else if (url.includes('/api/images/')) {
        await Image.deleteOne({ _id: url.split('/api/images/')[1] });
      }
    } catch (err) {
      console.error('Image delete failed:', err.message);
    }
  }));
}
