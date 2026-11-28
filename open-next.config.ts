import { defineCloudflareConfig } from '@opennextjs/cloudflare'

const base = defineCloudflareConfig()

export default {
  ...base,
  buildCommand: 'cross-env OPEN_NEXT_BUILD=1 pnpm run build:next',
  cloudflare: {
    ...base.cloudflare,
    // @libsql/client 0.14.0 advertises a workerd export that Next file-tracing
    // does not copy. Use the Node build (nodejs_compat is enabled).
    useWorkerdCondition: false,
    dangerousDisableConfigValidation: true,
  },
}
