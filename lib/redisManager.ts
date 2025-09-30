import { SetOptions } from "redis";
import redisClient from "../config/redis";

export const setCache = async (
  key: string,
  value: string,
  config?: SetOptions
) => {
  await redisClient.set(key, value, config);
};
