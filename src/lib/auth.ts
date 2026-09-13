import { betterAuth } from "better-auth";
import { bearer } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { MongoClient } from "mongodb";
import bcrypt from "bcryptjs";
import { DB_NAME } from "./db";

const client = new MongoClient(process.env.MONGODB_URI as string);
const db = client.db(DB_NAME);

/**
 * Better-auth refuses any state-changing request whose `Origin` is not trusted,
 * and its default trusted list is just `BETTER_AUTH_URL`. That single baked-in
 * hostname is fragile: the site is reachable through its production alias and
 * through a fresh preview URL per deploy, and every one of those got a bare
 * `403 INVALID_ORIGIN` on sign-up and sign-in.
 *
 * Trusting the host the request physically arrived on fixes that without
 * loosening anything. A browser will not let a page on another site forge the
 * `Host` header of a cross-site request — it only controls `Origin` — so a match
 * between the two is precisely the same-origin condition this check exists to
 * enforce. `evil.com` posting here still sends `Origin: https://evil.com`
 * against `Host: gaugram.vercel.app`, and is still rejected.
 */
function trustedOrigins(request?: Request) {
  const origins = new Set<string>();

  for (const configured of [process.env.BETTER_AUTH_URL, process.env.NEXT_PUBLIC_APP_URL]) {
    if (!configured) continue;
    try {
      origins.add(new URL(configured).origin);
    } catch {
      // A malformed env var must not take the whole origin check down with it.
    }
  }

  // Called once at start-up with no request, then again per request.
  const host = request?.headers.get("host");
  if (host) {
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
    origins.add(`${local ? "http" : "https"}://${host}`);
  }

  return [...origins];
}

export const auth = betterAuth({
  database: mongodbAdapter(db),
  trustedOrigins,
  user: {
    // Point better-auth at the existing `users` collection instead of letting it
    // create a second, parallel `user` collection. Farmer/Employee/Customer rows
    // reference `users._id`, so those links only survive if both systems agree
    // on one account table.
    modelName: "users",
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "customer",
        // Additional fields are client-writable at sign-up unless this is set,
        // so `POST /api/auth/sign-up/email` with `{"role":"super_admin"}` minted
        // an owner account for anyone who asked. Every dashboard guard and API
        // route authorises on this value, so it must only ever be set by the
        // server. Better-auth's own admin plugin marks its `role` the same way.
        input: false,
      },
      phone: {
        type: "string",
        required: false,
        // Also server-only. `/api/auth/resolve-login` maps a phone number back
        // to the account it belongs to, and sign-up did not check the number was
        // free — registering someone else's number hijacked their phone sign-in
        // and blocked an admin from ever creating that farmer. My Profile edits
        // phone through `/api/auth/profile`, not through better-auth, so nothing
        // in the app loses the ability to set it.
        input: false,
      },
      // Legacy rows store the picture as `avatar`, not better-auth's `image`.
      // Declaring it here is what puts it on the session for the header.
      avatar: {
        type: "string",
        required: false,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    // Pinned rather than left to the library default, which the sign-up form's
    // own `minLength` has to agree with — they were 8 and 6, so a 6-character
    // password passed the form and then failed with "Password too short".
    minPasswordLength: 8,
    password: {
      // Accounts predate better-auth and carry bcrypt hashes, so both sides of the
      // credential flow speak bcrypt — existing passwords keep working untouched.
      hash: async (password) => bcrypt.hash(password, 12),
      verify: async ({ hash, password }) => bcrypt.compare(password, hash),
    },
  },
  databaseHooks: {
    user: {
      create: {
        // A signup only writes a `users` row. Without a matching customer
        // profile the buyer is invisible on the dashboard's Customers screen and
        // their orders have nothing to attach to.
        after: async (user: { id: string; name?: string; email?: string; role?: string }) => {
          if (user.role && user.role !== 'customer') return;
          try {
            const { connectDB } = await import('./db');
            const { Customer } = await import('./models');
            await connectDB();
            await Customer.findOneAndUpdate(
              { user: user.id },
              {
                $setOnInsert: {
                  user: user.id,
                  userId: user.id,
                  name: user.name || 'Customer',
                  email: user.email,
                  phone: '',
                  status: 'active',
                },
              },
              { upsert: true }
            );
          } catch (error) {
            // Never fail a signup because the profile row could not be written —
            // the order route upserts it as a second chance.
            console.error('Could not create customer profile for', user.email, error);
          }
        },
      },
    },
  },
  plugins: [
    // A mobile app has no cookie jar. With this, the token returned by
    // /api/auth/sign-in/email can be replayed as `Authorization: Bearer <token>`
    // on every later call, so the same endpoints serve the website and the app.
    bearer(),
    nextCookies(),
  ],
});
