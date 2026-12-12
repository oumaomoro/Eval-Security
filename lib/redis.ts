import { Redis } from "@upstash/redis";

/**
 * Serverless Upstash Redis client initialized from
 * UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.
 */
export const redis = Redis.fromEnv();
