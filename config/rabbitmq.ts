import amqplib from "amqplib";

let connection: amqplib.ChannelModel | null = null;
let channel: amqplib.Channel | null = null;

export async function connectRabbitMQ() {
  try {
    connection = await amqplib.connect(
      process.env.RABBITMQ_URL || "amqp://localhost:5672"
    );
    channel = await connection.createChannel();
    return channel;
  } catch (error) {
    console.log(error);
  }
}

export function getChannel() {
  if (!channel) {
    throw new Error("Channel not connected");
  }
  return channel;
}

export async function closeConnection() {
  if (channel) await channel.close();
  if (connection) await connection.close();
}
