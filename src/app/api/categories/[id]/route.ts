import { Category } from '@/lib/models';
import { getOneHandler, updateHandler, deleteHandler } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

export const GET = getOneHandler(Category, {}, MANAGER_ROLES);
export const PUT = updateHandler(Category, MANAGER_ROLES);
export const PATCH = updateHandler(Category, MANAGER_ROLES);
// The dashboard offers a separate Deactivate toggle (PUT isActive), so Delete
// here is a real removal.
export const DELETE = deleteHandler(Category, 'hard', MANAGER_ROLES);
