import { Testimonial } from '@/lib/models';
import { getOneHandler, updateHandler, deleteHandler } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

export const GET = getOneHandler(Testimonial, {}, MANAGER_ROLES);
export const PUT = updateHandler(Testimonial, MANAGER_ROLES);
export const PATCH = updateHandler(Testimonial, MANAGER_ROLES);
// No soft-delete flag on testimonials, and a removed quote should really go.
export const DELETE = deleteHandler(Testimonial, 'hard', MANAGER_ROLES);
