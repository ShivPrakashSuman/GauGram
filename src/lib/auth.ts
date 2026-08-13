import { betterAuth } from "better-auth";
import { bearer } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { MongoClient } from "mongodb";
import bcrypt from "bcryptjs";
import { DB_NAME } from "./db";

const client = new MongoClient(process.env.MONGODB_URI as string);
const db = client.db(DB_NAME);

export const auth = betterAuth({
  database: mongodbAdapter(db),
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
      },
      phone: {
        type: "string",
        required: false,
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
