import { getChannel } from "../config/rabbitmq";

const EXCHANGE_NAME = "click_events";
const QUEUE_NAME = "click_queue";

export async function setupQueue() {
  const channel = getChannel();
  await channel.assertExchange(EXCHANGE_NAME, "direct", { durable: true });
  await channel.assertQueue(QUEUE_NAME, { durable: true });
  await channel.bindQueue(QUEUE_NAME, EXCHANGE_NAME, "url.event");
}

export async function sendMessage(message: string) {
  try {
    const channel = getChannel();
    const messageBuffer = Buffer.from(JSON.stringify(message));

    channel.publish(EXCHANGE_NAME, "url.event", messageBuffer, {
      persistent: true,
    });
  } catch (error) {
    console.log(error);
  }
}

export async function listenForMessages(callback: (message: string) => void) {
  const channel = getChannel();

  channel.consume(QUEUE_NAME, (message) => {
    if (message) {
      callback(message.content.toString());
      channel.ack(message);
    }
  });
}
