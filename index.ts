import dotenv from "dotenv";

dotenv.config();
import express from "express";
import router from "./routes";
import pool from "./config/db";
import { setupQueue } from "./lib/simpleQueue";
import { connectRabbitMQ } from "./config/rabbitmq";
import { startConsumer } from "./lib/messageConsumer";

const app = express();
const PORT = process.env.PORT || 8000;

app.use(express.json());
app.use(router);

async function startApp() {
  await connectRabbitMQ();
  await setupQueue();
  startConsumer();
}

startApp();

app.listen(PORT, () => {
  console.log("Server is running on port 8000");
});

pool.connect((err) => {
  if (err) {
    console.error("Error connecting to database:", err);
  } else {
    console.log("Connected to database");
  }
});
