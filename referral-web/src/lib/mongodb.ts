import mongoose, { ClientSession } from 'mongoose';

declare global {
  var __lokiMongooseConn: {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
    uri: string | null;
  } | undefined;
}

const cached = globalThis.__lokiMongooseConn ?? {
  conn: null,
  promise: null,
  uri: null,
};
globalThis.__lokiMongooseConn = cached;

export async function connectMongo(customUri?: string): Promise<typeof mongoose> {
  const uri = customUri || process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not configured');
  }

  if (cached.conn && cached.uri === uri && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise || cached.uri !== uri) {
    cached.uri = uri;
    cached.promise = mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 20,
    });
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (err) {
    cached.promise = null;
    cached.conn = null;
    throw err;
  }
}

/**
 * Runs an operation inside an ACID MongoDB transaction with snapshot read concern
 * and majority write concern, retrying transient transaction errors automatically.
 */
export async function runInTransaction<T>(
  fn: (session: ClientSession) => Promise<T>
): Promise<T> {
  await connectMongo();
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(
      async () => {
        result = await fn(session);
      },
      {
        readPreference: 'primary',
        readConcern: { level: 'snapshot' },
        writeConcern: { w: 'majority' },
      }
    );
    return result;
  } finally {
    await session.endSession();
  }
}
