import { Customer } from '@/lib/models';
import { listHandler, createHandler } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

const OPTS = {
  searchFields: ['name', 'phone', 'email', 'city'],
  filterFields: ['status'],
  baseFilter: { status: { $ne: 'deleted' } },
};

export const GET = listHandler(Customer, OPTS, MANAGER_ROLES);
export const POST = createHandler(Customer, MANAGER_ROLES);
