import { createClient } from "redis";

const redisClient = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});

(async () => {
  await redisClient.connect();
  console.log("Connected to Redis");
  // Configure Redis for LFU eviction
  await redisClient.configSet("maxmemory", "100mb"); // Set cache size limit
  await redisClient.configSet("maxmemory-policy", "allkeys-lfu"); // LFU eviction policy
})();

export default redisClient;
