import express from "express";
import { generateShortId } from "../lib/shortId";
import pool from "../config/db";
import redisClient from "../config/redis";
import { setCache } from "../lib/redisManager";
import { sendMessage } from "../lib/simpleQueue";

const router = express.Router();

router.post("/shorten", async (req, res) => {
  let randomUuid = generateShortId();
  const originalUrl = req.body.originalUrl;
  const customCode = req.body.customCode;

  let isUnique = false;
  while (!isUnique) {
    const query = "SELECT * FROM urls WHERE shortId = $1";
    const values = customCode ? [customCode] : [randomUuid];
    const result = await pool.query(query, values);
    if (result.rows.length === 0) {
      isUnique = true;
    } else {
      if (customCode) {
        return res.status(400).json({
          message: "Custom code already exists",
        });
      }
      randomUuid = generateShortId();
    }
  }

  const query = "INSERT INTO urls(shortId, originalUrl) VALUES($1, $2)";
  const values = [customCode || randomUuid, originalUrl];
  await pool.query(query, values);
  return res.status(200).json({
    message: "URL shortened successfully ",
    shortId: customCode || randomUuid,
  });
});

router.get("/:id", async (req, res) => {
  // check from cache first
  const cacheItem = (await redisClient.get(req.params.id)) as string | null;
  if (cacheItem) {
    sendMessage(req.params.id);
    return res.status(302).redirect(cacheItem);
  }
  const query = "SELECT originalUrl FROM urls WHERE shortId = $1";
  const values = [req.params.id];
  const result = await pool.query(query, values);
  const originalUrl = result.rows[0].originalurl;
  setCache(req.params.id, originalUrl);
  sendMessage(req.params.id);

  return res.status(302).redirect(originalUrl);
});

export default router;
