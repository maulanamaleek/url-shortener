import { incrementCount } from "./incrementCount";
import { listenForMessages } from "./simpleQueue";

function handleMessage(message: string) {
  incrementCount(message.replace(/\"/g, ""));
}

export function startConsumer() {
  listenForMessages(handleMessage);
}
