// @author Luna Mei Baeyens, Joran Dams
// @date 2023-11-13

import * as readline from 'readline';
import { WebSocket } from 'ws';
import { commandRegistry } from './user-commands.mjs';

/**
 * Reads the user input and sends it to handleUserMessage.
 */
async function sendUserMessage(ws: WebSocket): Promise<void> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: false,
    });
    rl.question('> ', (message) => {
      handleUserMessage(message, ws);
      resolve();
    });
  });
}

/**
 * Takes message and executes the given instruction and sends it to the server.
 * Takes message and client websocket as input.
 */
function handleUserMessage(message: string, ws: WebSocket) {
  const messageSplit: string[] = message.split(' ');
  if (messageSplit[0] !== undefined) {
    const command: string = messageSplit[0];
    const params = messageSplit.slice(1);
    const commandHandler = commandRegistry[command];
    if (commandHandler) {
      commandHandler.execute(params, ws);
    } else {
      console.log(`\n'${message}' is not a valid command. Type 'help' to see valid commands.\n`);
    }
  }
}

async function sendUserMessages(ws: WebSocket) {
  while (!ws || ws.readyState === WebSocket.OPEN) {
    await sendUserMessage(ws);
  }
}

export { sendUserMessages };
