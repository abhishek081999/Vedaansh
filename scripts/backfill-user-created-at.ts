// One-off migration: give users without `createdAt` the time their ObjectId was made.
// Users made by the NextAuth adapter (Google sign-in) before src/auth.ts set the
// timestamps have none, so admin "newest first" and signup counts left them out.
// The ObjectId is generated at insert, so its time is the signup time.
//
//   npx tsx scripts/backfill-user-created-at.ts            # dry run (counts only)
//   npx tsx scripts/backfill-user-created-at.ts --apply    # update + write rollback file
//   npx tsx scripts/backfill-user-created-at.ts --rollback migration-backups/<file>.json
//
// Only users with no `createdAt` change. `updatedAt` is set to the same time where it is missing too.
import { config } from 'dotenv'
import fs from 'fs'
import path from 'path'
import mongoose from 'mongoose'

config({ path: '.env.local' })
config()

const MISSING = { createdAt: { $exists: false } }

type Backup = { ids: string[]; updatedAtSet: string[] }

async function main() {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI not found')
  await mongoose.connect(uri, { dbName: process.env.MONGODB_DB_NAME || 'jyotish' })
  const users = mongoose.connection.collection('users')

  const args = process.argv.slice(2)
  const rollbackIdx = args.indexOf('--rollback')
  if (rollbackIdx >= 0) {
    const file = args[rollbackIdx + 1]
    const backup = JSON.parse(fs.readFileSync(file, 'utf8')) as Backup
    const toId = (id: string) => new mongoose.Types.ObjectId(id)
    const a = await users.updateMany({ _id: { $in: backup.ids.map(toId) } }, { $unset: { createdAt: '' } })
    const b = await users.updateMany({ _id: { $in: backup.updatedAtSet.map(toId) } }, { $unset: { updatedAt: '' } })
    console.log(`Removed createdAt from ${a.modifiedCount} and updatedAt from ${b.modifiedCount} users`)
    return
  }

  const total = await users.countDocuments({})
  const matches = await users.find(MISSING, { projection: { _id: 1, updatedAt: 1 } }).toArray()
  console.log(`Users: ${total}. Without createdAt: ${matches.length}`)
  if (matches.length) {
    const times = matches.map(u => (u._id as mongoose.Types.ObjectId).getTimestamp().getTime())
    console.log(`Their ObjectId times run from ${new Date(Math.min(...times)).toISOString()} to ${new Date(Math.max(...times)).toISOString()}`)
  }

  if (!args.includes('--apply')) {
    console.log('Dry run — nothing changed. Re-run with --apply.')
    return
  }
  if (!matches.length) return

  const dir = path.resolve('migration-backups')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `user-created-at-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
  const backup: Backup = {
    ids: matches.map(u => String(u._id)),
    updatedAtSet: matches.filter(u => u.updatedAt == null).map(u => String(u._id)),
  }
  fs.writeFileSync(file, JSON.stringify(backup, null, 2))

  // The filter repeats MISSING, so a user who got a createdAt meanwhile keeps it.
  const r = await users.updateMany(
    { _id: { $in: matches.map(u => u._id) }, ...MISSING },
    [{ $set: {
      createdAt: { $toDate: '$_id' },
      updatedAt: { $ifNull: ['$updatedAt', { $toDate: '$_id' }] },
    } }],
  )
  console.log(`Updated ${r.modifiedCount} users. Rollback file: ${path.relative(process.cwd(), file)}`)
}

main()
  .catch(err => { console.error(err); process.exitCode = 1 })
  .finally(() => mongoose.disconnect())
