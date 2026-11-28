/* eslint-disable */
interface __BaseEnv_CloudflareEnv {
	D1: D1Database;
	ASSETS: Fetcher;
	WORKER_SELF_REFERENCE: Fetcher /* payload-reusablekit */;
}
declare namespace Cloudflare {
	interface Env extends __BaseEnv_CloudflareEnv {}
}
interface CloudflareEnv extends __BaseEnv_CloudflareEnv {}
