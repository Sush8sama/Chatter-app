import WebSocket from 'ws';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { clearScreen, setCursorTopLeft, showCursor } from '../chat-client-ui/ui-commands.mjs';
import { menu } from '../chat-client-ui/ui-menu.mjs';
import { clearAllMessages } from '../chat-client-ui/ui-messages.mjs';

let userOpenChannel: string | undefined;
let channelUserPublicKeys: Map<string, string> = new Map();
let userPrivateKey: string | undefined;
let userSymmetricKey: Buffer | undefined;

export function setUserOpenChannel(channel: string | undefined) {
  if (getUserOpenChannel() !== undefined) {
    clearAllMessages();
  }
  userOpenChannel = channel;
}

export function getUserOpenChannel(): string | undefined {
  return userOpenChannel;
}

export function printUserOpenChannel(): string {
  const open_channel = getUserOpenChannel();
  if (open_channel !== undefined) {
    if (open_channel.length > 20) {
      return '> ';
    } else {
      return open_channel + ' > ';
    }
  } else {
    return '> ';
  }
}

/**
 * Add (UserId, PublicKey) pairs to the map.
 * Called when a user opens an encrypted channel, and when a new user joins.
 * @param map with (UserId, PublicKey) pairs
 */
export function addPublicKeys(map: Map<string, string>) {
  for (const [key, value] of map) {
    channelUserPublicKeys.set(key, value);
  }
}

/**
 * Remove (UserId, PublicKey) pairs from the map.
 * Called when a user leaves an encrypted channel.
 * @param map with (UserId, PublicKey) pairs
 */
export function removePublicKeys(map: Map<string, string>) {
  for (const [key, _value] of map) {
    channelUserPublicKeys.delete(key);
  }
}

/**
 * Remove all pairs from the map.
 * Called to clear all previous entries before a user opens a new channel.
 */
export function flushPublicKeys() {
  channelUserPublicKeys = new Map();
}

/**
 * Retrieve the map with (UserId, PublicKey) pairs.
 * Called when a user sends a message in an encrypted channel.
 * @returns map with (UserId, PublicKey) pairs
 */
export function getPublicKeys(): Map<string, string> {
  return channelUserPublicKeys;
}

/**
 * Initialize the user's private key when logging in or registering.
 * @param key
 */
export function setUserPrivateKey(key: string) {
  userPrivateKey = key;
}

/**
 * Return the user's private key for decrypting messages.
 * @returns the user's private key
 */
export function getUserPrivateKey(): string | undefined {
  return userPrivateKey;
}

/**
 * Return the user's symmetric key for encrypting messages.
 * @returns the user's symmetric key in a Buffer
 */
export function getUserSymmetricKey(): Buffer | undefined {
  return userSymmetricKey;
}

/**
 * Initialize the user's symmetric key when logging in.
 * @param key the user's symmetric key in a Buffer
 */
export function setUserSymmetricKey(key: Buffer) {
  userSymmetricKey = key;
}

/**
 * Check if the user is in an encrypted channel.
 * Called when a user sends a message.
 * @returns true if the user is in an encrypted channel, false otherwise
 */
export function isEncryptedChannel(): boolean {
  return userOpenChannel !== undefined && channelUserPublicKeys.size > 0;
}

//shuts down server by adding all info to dB and closing process + websocket
export function clientStop(ws: WebSocket) {
  clearScreen();
  setCursorTopLeft();
  showCursor();
  sendData(JSON.stringify(''), 'LogoutInfo', ws);
  process.exit(0);
}

export function enableMessaging(ws: WebSocket) {
  menu(ws);
}
