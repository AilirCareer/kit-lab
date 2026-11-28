// Any setup scripts you might need go here

// Load .env files
import 'dotenv/config'

// Ensure integration tests push the active site.config schema into the local D1 test DB
process.env.PAYLOAD_ENABLE_PUSH ??= '1'
