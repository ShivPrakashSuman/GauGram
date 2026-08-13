import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI as string;

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI environment variable is not defined");
}

// The database name must be spelled out in the URI path. Without it both
// mongoose and the raw MongoClient in `auth.ts` fall back to "test", which is
// silent in dev and loses every write in production.
export const DB_NAME = MONGODB_URI.match(/\/([^/?]+)(?:\?|$)/)?.[1];

if (!DB_NAME) {
  throw new Error(
    "MONGODB_URI is missing a database name — expected .../<dbName>?<options>"
  );
}

// Cache the mongoose connection to avoid re-connecting on every request
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var _mongooseCache: MongooseCache;
}

if (!global._mongooseCache) {
  global._mongooseCache = { conn: null, promise: null };
}

const cache = global._mongooseCache;

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) {
    return cache.conn;
  }

  if (!cache.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    };

    cache.promise = mongoose.connect(MONGODB_URI, opts).then((m) => {
      console.log(`✅ MongoDB connected: ${m.connection.host}`);
      return m;
    });
  }

  try {
    cache.conn = await cache.promise;
  } catch (e) {
    cache.promise = null;
    console.error("❌ MongoDB connection error:", e);
    throw e;
  }

  return cache.conn;
}