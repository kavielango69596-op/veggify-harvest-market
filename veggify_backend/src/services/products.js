import { Category } from '../models/Catalog.js';
import { ApiError, pick } from '../utils/helpers.js';
import { removeImages, saveImages } from './storage.js';

const FIELDS = ['name', 'description', 'category', 'price', 'discountPercent', 'unit', 'stock', 'harvestDate', 'isOrganic', 'isSeasonal', 'isAvailable'];

/** Applies validated form data + image changes to a product (shared by farmer create/edit and admin edit). */
export async function applyProductForm(product, body, files = []) {
  if (!(await Category.exists({ _id: body.category }))) throw new ApiError(400, 'Selected category does not exist');
  const kept = (product.images ?? []).filter((url) => body.existingImages.includes(url));
  if (kept.length + files.length === 0) throw new ApiError(400, 'Add at least one product image');
  if (kept.length + files.length > 5) throw new ApiError(400, 'A product can have at most 5 images');

  const removed = (product.images ?? []).filter((url) => !kept.includes(url));
  const added = await saveImages(files, 'products');
  Object.assign(product, pick(body, FIELDS), { images: [...kept, ...added] });
  await product.save();
  await removeImages(removed);
  return product;
}
