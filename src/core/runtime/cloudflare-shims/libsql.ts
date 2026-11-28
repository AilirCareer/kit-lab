export default class Database {
  constructor() {
    throw new Error('Native libsql is not available on Cloudflare Workers. Use a remote Turso DATABASE_URL.')
  }
}
