import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { auth } from '@/lib/auth';
import { ADMIN_ROLES, type Role } from '@/lib/constants';

/* -------------------------------------------------------------- responses */

export function ok(data: unknown, message = 'OK', extra: Record<string, unknown> = {}) {
  return NextResponse.json({ status: true, message, data, ...extra });
}

export function fail(message: string, status = 500) {
  return NextResponse.json({ status: false, message }, { status });
}

// Raw schema paths make a poor error message — "That farmerCode is already in
// use" was shown for a code the admin never typed, which reads like a bug in
// their input rather than one in ours.
const FIELD_LABELS: Record<string, string> = {
  farmerCode: 'farmer code',
  employeeCode: 'employee code',
  phone: 'phone number',
  email: 'email address',
};

/** A duplicate key is a user-fixable input problem, not a server fault. */
export function duplicateFail(error: { keyPattern?: Record<string, unknown> }) {
  const field = Object.keys(error.keyPattern ?? {})[0] ?? 'value';
  return fail(`That ${FIELD_LABELS[field] ?? field} is already in use`, 409);
}

/* ------------------------------------------------------------------ auth */

export interface SessionUser {
  id: string;
  role?: string;
  name?: string;
  email?: string;
}

export async function getUser(request: Request): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  return (session?.user as SessionUser) ?? null;
}

/**
 * Returns the signed-in user, or a ready-to-return 401/403 response.
 * Callers destructure and bail on `res`, which keeps every route's guard
 * to two lines and identical in shape.
 */
export async function requireUser(
  request: Request,
  roles: readonly Role[] | readonly string[] = ADMIN_ROLES
): Promise<{ user: SessionUser; res: null } | { user: null; res: NextResponse }> {
  const user = await getUser(request);
  if (!user) return { user: null, res: fail('Not signed in', 401) };
  if (roles.length && !roles.includes(user.role as never)) {
    return { user: null, res: fail('Forbidden', 403) };
  }
  return { user, res: null };
}

/* ------------------------------------------------------------ list query */

export interface ListOptions {
  /** Fields matched case-insensitively against `?search=`. */
  searchFields?: string[];
  /** Query params copied straight into the filter when present. */
  filterFields?: string[];
  /** Always-applied filter, e.g. `{ isDeleted: { $ne: true } }`. */
  baseFilter?: Record<string, unknown>;
  /** Mongoose populate specs applied to the list query. */
  populate?: { path: string; select?: string }[];
  /**
   * Date field that `?from` / `?to` narrow. Without it a screen showing "this
   * month's total" above an all-time list has no way to make the two agree.
   */
  dateField?: string;
  defaultSort?: string;
  maxLimit?: number;
}

export function buildListQuery(request: Request, options: ListOptions = {}) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const limit = Math.min(options.maxLimit ?? 200, Math.max(1, Number(searchParams.get('limit')) || 20));
  const sortBy = searchParams.get('sortBy') || options.defaultSort || 'createdAt';
  const sortOrder: 1 | -1 = searchParams.get('sortOrder') === 'asc' ? 1 : -1;

  const filter: Record<string, unknown> = { ...(options.baseFilter ?? {}) };

  const search = searchParams.get('search')?.trim();
  if (search && options.searchFields?.length) {
    filter.$or = options.searchFields.map((f) => ({ [f]: { $regex: search, $options: 'i' } }));
  }

  for (const field of options.filterFields ?? []) {
    const value = searchParams.get(field);
    if (value === null || value === '') continue;
    if (value === 'true' || value === 'false') filter[field] = value === 'true';
    else filter[field] = value;
  }

  if (options.dateField) {
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const range: Record<string, Date> = {};
    if (from) {
      const start = new Date(from);
      start.setHours(0, 0, 0, 0);
      if (!Number.isNaN(start.getTime())) range.$gte = start;
    }
    if (to) {
      // `to` is inclusive in the date pickers, so run to the end of that day.
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      if (!Number.isNaN(end.getTime())) range.$lte = end;
    }
    if (Object.keys(range).length) filter[options.dateField] = range;
  }

  return { page, limit, sortBy, sortOrder, sort: { [sortBy]: sortOrder } as Record<string, 1 | -1>, filter, searchParams };
}

export function paginationOf(total: number, page: number, limit: number) {
  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit) || 1,
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
}

/* --------------------------------------------------------- crud handlers */

type AnyModel = mongoose.Model<any>;

/** `roles: null` marks a route the public site is allowed to read unauthenticated. */
export function listHandler(
  model: AnyModel,
  options: ListOptions = {},
  roles: readonly string[] | null = ADMIN_ROLES
) {
  return async (request: Request) => {
    try {
      if (roles) {
        const { res } = await requireUser(request, roles);
        if (res) return res;
      }
      await connectDB();

      const { page, limit, sort, filter } = buildListQuery(request, options);

      let query = model
        .find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit);
      for (const p of options.populate ?? []) query = query.populate(p.path, p.select);

      const [items, total] = await Promise.all([query.lean(), model.countDocuments(filter)]);
      return ok(items, 'Fetched', { pagination: paginationOf(total, page, limit) });
    } catch (error: any) {
      return fail(error.message);
    }
  };
}

export function createHandler(
  model: AnyModel,
  roles = ADMIN_ROLES,
  transform?: (body: any, user: SessionUser) => any | Promise<any>
) {
  return async (request: Request) => {
    try {
      const { user, res } = await requireUser(request, roles);
      if (res) return res;
      await connectDB();

      let body = await request.json();
      if (transform) body = await transform(body, user!);
      body.createdBy = user!.id;

      const doc = await model.create(body);
      return NextResponse.json({ status: true, message: 'Created', data: doc }, { status: 201 });
    } catch (error: any) {
      if (error?.code === 11000) return duplicateFail(error);
      return fail(error.message, 400);
    }
  };
}

export function getOneHandler(
  model: AnyModel,
  options: { populate?: { path: string; select?: string }[] } = {},
  roles = ADMIN_ROLES
) {
  return async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
    try {
      const { res } = await requireUser(request, roles);
      if (res) return res;
      await connectDB();

      const { id } = await ctx.params;
      if (!mongoose.isValidObjectId(id)) return fail('Not found', 404);

      let query = model.findById(id);
      for (const p of options.populate ?? []) query = query.populate(p.path, p.select);
      const doc = await query.lean();

      return doc ? ok(doc, 'Fetched') : fail('Not found', 404);
    } catch (error: any) {
      return fail(error.message);
    }
  };
}

export function updateHandler(model: AnyModel, roles = ADMIN_ROLES) {
  return async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
    try {
      const { res } = await requireUser(request, roles);
      if (res) return res;
      await connectDB();

      const { id } = await ctx.params;
      if (!mongoose.isValidObjectId(id)) return fail('Not found', 404);

      const body = await request.json();
      delete body._id;
      delete body.createdBy;

      const doc = await model.findByIdAndUpdate(id, body, { new: true, runValidators: true });
      return doc ? ok(doc, 'Updated') : fail('Not found', 404);
    } catch (error: any) {
      if (error?.code === 11000) return duplicateFail(error);
      return fail(error.message, 400);
    }
  };
}

/**
 * Soft delete where the schema supports it, hard delete otherwise — the
 * dashboard's delete buttons must never orphan an order or a milk entry.
 */
export function deleteHandler(
  model: AnyModel,
  mode: 'isDeleted' | 'status' | 'hard' = 'isDeleted',
  roles = ADMIN_ROLES
) {
  return async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
    try {
      const { res } = await requireUser(request, roles);
      if (res) return res;
      await connectDB();

      const { id } = await ctx.params;
      if (!mongoose.isValidObjectId(id)) return fail('Not found', 404);

      let doc;
      if (mode === 'hard') {
        doc = await model.findByIdAndDelete(id);
      } else if (mode === 'status') {
        doc = await model.findByIdAndUpdate(id, { status: 'inactive' }, { new: true });
      } else {
        doc = await model.findByIdAndUpdate(
          id,
          { isDeleted: true, deletedAt: new Date() },
          { new: true }
        );
      }

      return doc ? ok({ _id: id }, 'Deleted') : fail('Not found', 404);
    } catch (error: any) {
      return fail(error.message);
    }
  };
}
