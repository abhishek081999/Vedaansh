// Raw MongoClient for collections outside Mongoose (NextAuth adapter, account deletion).
// It is Mongoose's own client, so the app keeps one connection pool.

import type { MongoClient } from 'mongodb'
import connectDB from '@/lib/db/mongodb'

async function mongooseClient(): Promise<MongoClient> {
  const m = await connectDB()
  // Mongoose ships its own copy of the driver (a patch version apart); the client is the same at runtime.
  return m.connection.getClient() as unknown as MongoClient
}

/**
 * Lazy promise: connects on first await, not at import (auth.ts creates it at module load,
 * which also runs during the build). A failed connect is retried on the next await.
 */
export function getMongoClientPromise(): Promise<MongoClient> {
  let inner: Promise<MongoClient> | undefined
  const start = () => {
    if (!inner) {
      inner = mongooseClient()
      inner.catch(() => { inner = undefined })
    }
    return inner
  }
  return {
    then: (onFulfilled, onRejected) => start().then(onFulfilled, onRejected),
    catch: (onRejected) => start().catch(onRejected),
    finally: (onFinally) => start().finally(onFinally),
    [Symbol.toStringTag]: 'Promise',
  } as Promise<MongoClient>
}

export function getMongoClientPromiseForDb(): Promise<MongoClient> {
  return getMongoClientPromise()
}

export async function getMongoDb() {
  const client = await getMongoClientPromise()
  return client.db(process.env.MONGODB_DB_NAME || 'jyotish')
}
