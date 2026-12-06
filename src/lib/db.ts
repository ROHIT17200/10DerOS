import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  lastError: string | null;
  lastFailedAt: number | null;
}

declare global {
  // eslint-disable-next-line no-var
  var _mongooseCache: MongooseCache | undefined;
}

const FAILURE_COOLDOWN_MS = 15_000;

const cached: MongooseCache = global._mongooseCache ?? {
  conn: null,
  promise: null,
  lastError: null,
  lastFailedAt: null,
};

global._mongooseCache = cached;

export function isMongoConfigured(): boolean {
  const uri = process.env.MONGODB_URI?.trim();
  return Boolean(uri && (uri.startsWith("mongodb://") || uri.startsWith("mongodb+srv://")));
}

export async function connectToDatabase(): Promise<{
  connected: boolean;
  error?: string;
}> {
  if (!isMongoConfigured()) {
    return {
      connected: false,
      error: "MONGODB_URI is not configured in environment variables.",
    };
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return { connected: true };
  }

  // Avoid repeatedly blocking every SSR/API call when Atlas is unreachable
  if (
    cached.lastFailedAt &&
    Date.now() - cached.lastFailedAt < FAILURE_COOLDOWN_MS
  ) {
    return {
      connected: false,
      error: cached.lastError || "MongoDB Atlas temporarily unreachable",
    };
  }

  if (!cached.promise) {
    const uri = process.env.MONGODB_URI!.trim();
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 3000,
        socketTimeoutMS: 10000,
        maxPoolSize: 10,
      })
      .then((m) => {
        cached.lastError = null;
        cached.lastFailedAt = null;
        return m;
      })
      .catch((err) => {
        cached.promise = null;
        cached.lastFailedAt = Date.now();
        cached.lastError =
          err instanceof Error ? err.message : "Failed to connect to MongoDB";
        throw err;
      });
  }

  try {
    cached.conn = await cached.promise;
    return { connected: true };
  } catch (err) {
    return {
      connected: false,
      error:
        err instanceof Error
          ? err.message
          : "Unable to connect to MongoDB Atlas",
    };
  }
}
