import { Expense } from '@/lib/models';
import { getOneHandler, updateHandler, deleteHandler } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

export const GET = getOneHandler(Expense, {}, MANAGER_ROLES);
export const PUT = updateHandler(Expense, MANAGER_ROLES);
export const PATCH = updateHandler(Expense, MANAGER_ROLES);
export const DELETE = deleteHandler(Expense, 'isDeleted', MANAGER_ROLES);
