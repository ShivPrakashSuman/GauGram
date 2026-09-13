import { Expense } from '@/lib/models';
import { listHandler, createHandler } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

const OPTS = {
  searchFields: ['title', 'reference', 'notes'],
  filterFields: ['category', 'paymentMode'],
  baseFilter: { isDeleted: { $ne: true } },
  // So the rows on screen cover exactly the period the totals above them do.
  dateField: 'expenseDate',
  defaultSort: 'expenseDate',
};

export const GET = listHandler(Expense, OPTS, MANAGER_ROLES);
export const POST = createHandler(Expense, MANAGER_ROLES);
