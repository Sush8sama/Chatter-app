// @author Hanzhe Wang
// @date 20/11/2023

import { BTree } from '../database/b-trees.mjs';
import type { Message } from '../database/interfaces.mjs';
import { Query } from '../database/queries.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { MessageLookupResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import type { ChannelId, MessageId, UserId } from '../protocol/proto.mjs';
import type { IWebSocket } from '../protocol/ws-interface.mjs';

/**
 * This function is used to streamline getting the time string from messages.
 * @param messageId : Id of the message
 * @param db : database query object
 * @param channelId : channel in which the message was send.
 * @returns : time in the format of a "Date" object ==> date.getTime().
 */
async function messageGetTime(messageId: MessageId, db: Query, channelId: ChannelId): Promise<number> {
  // console.log(messageId + ' ' + channelId);
  const message = await db.getMessage(messageId, channelId);
  if (message === undefined) throw new Error('MESSAGE DOES NOT EXIST');
  const time = message.time;
  const timeFormat = new Date(time);
  return timeFormat.getTime();
}

/**
 * this implementation:
 * returns up to 5 messages.
 * the message closest to the time asked ==> most accurate, two extra messages that come later and two messages that come earlier.
 * if there are less than two messages later or earlier than the most accurate message then this will return less than 5 messages.
 * returned array will have the most accurate message at index 0, followed by the other messages in chronological order.
 *
 * changing this implementation will change how to select the returned messages.
 * @param arraySource : Array in which the messages are sourced.
 * @param arrayOutput : Array in which we will store the correct messages.
 * @param index : index of the most accurate message.
 */
function addHigherandLower(
  arraySource: Array<MessageId>,
  arrayOutput: Array<MessageId | undefined>,
  index: number,
): void {
  arrayOutput.push(arraySource[index]);
  if (index >= 2) {
    arrayOutput.push(arraySource[index - 2]);
    arrayOutput.push(arraySource[index - 1]);
  } else if (index > 0) {
    arrayOutput.push(arraySource[index - 1]);
  }
  if (index < arraySource.length - 2) {
    arrayOutput.push(arraySource[index + 1]);
    arrayOutput.push(arraySource[index + 2]);
  } else if (index < arraySource.length - 1) {
    arrayOutput.push(arraySource[index + 1]);
  }
}

/**
 * rounds a given number downwards.
 * @param number : number to be rounded
 * @returns : rounded number
 */
function round(number: number): number {
  const string = number.toString();
  const numbers = string.split('.');
  if (numbers[0] === undefined) throw new Error();
  return +numbers[0];
}

/**
 * Simple binary search algorithm.
 * @param array : chronologically sorted array of messages.
 * @param time : target time
 * @param db :database query object
 * @param channelId :Channel in which the messages are send
 * @returns : array of 5 messages
 */
async function binarySearch(
  array: Array<MessageId>,
  time: number,
  db: Query,
  channelId: ChannelId,
): Promise<Array<MessageId | undefined>> {
  const messages = new Array<MessageId | undefined>();
  let low = 0;
  let high = array.length - 1;
  //in case that time is "out of bounds" of the first and last send message.
  if (time <= (await messageGetTime(array[low] as string, db, channelId))) addHigherandLower(array, messages, low);
  else if (time >= (await messageGetTime(array[high] as string, db, channelId))) {
    addHigherandLower(array, messages, high);
  }
  // time is definatly in bounds.
  else
    while (low < high) {
      if (low === high - 1) {
        const lowdiff = time - (await messageGetTime(array[low] as string, db, channelId));
        const highdiff = (await messageGetTime(array[high] as string, db, channelId)) - time;
        if (array[low] === undefined || array[high] === undefined) throw new Error('SHOULD NOT HAPPEN');
        lowdiff < highdiff ? addHigherandLower(array, messages, low) : addHigherandLower(array, messages, high);
        break;
      }
      const a = round((low + high) / 2);
      // console.log(a);
      if ((await messageGetTime(array[a] as string, db, channelId)) === time) {
        addHigherandLower(array, messages, a);
        break;
      }
      if ((await messageGetTime(array[a] as string, db, channelId)) > time) {
        // console.log('HIGH');
        high = a;
      } else {
        // console.log('LOW');
        low = a;
      }
    }
  return messages;
}

function checkPrivate(message: Message, user: UserId) {
  if (message.to === undefined) return true;
  else {
    if (message.to === user || message.sender === user) return true;
  }
  return false;
}

/**
 *
 * @param time
 * @param channelId
 * @param user
 * @param db
 * @param ws
 * @returns
 */
// export async function messageLookupWithDB(
//   time: string,
//   channelId: ChannelId,
//   user: UserId,
//   db: Query,
//   ws: IWebSocket,
// ): Promise<Array<Message | undefined>> {
//   const messages = await db.loadMessagesFrom(channelId, -1);

//   if (messages === undefined) return []; // means that there are no messages in this channel!
//   const messagesWithPrivate: Array<Message> = [];

//   for (const message of messages) {
//     if (checkPrivate(message, user)) messagesWithPrivate.push(message);
//   }
//   if (messagesWithPrivate.length === 0) return [];
//   const messageIds = messagesWithPrivate.flatMap((x) => x.M_id);

//   const timeAsked = new Date(time);
//   // console.log(timeAsked);

//   const result = await binarySearch(messageIds, timeAsked.getTime(), db, channelId);
//   const resultArray = result.flatMap(async (x) => await db.getMessage(x as string, channelId));
//   const resultstrArray = await Promise.all(
//     result.map(async (x) => {
//       if (typeof x === 'string') {
//         const message = await db.getMessage(x, channelId);
//         if (message) {
//           return message.sender + ' ~ ' + message.time + ' > ' + message.msg;
//         }
//       }
//       return ''; // Handle the case when x is not a string or getMessage returns undefined
//     }),
//   );

//   const response: MessageLookupResponse = MessageLookupResponse.parse(resultstrArray);
//   const responsestr = JSON.stringify(response, null);
//   sendData(responsestr, 'MessageLookupResponse', ws);
//   return resultArray;
// }

export async function messagelookupBtree(
  time: Array<number>,
  channelId: ChannelId,
  user: UserId,
  db: Query,
  ws: IWebSocket,
): Promise<Array<Message | undefined>> {
  const messages = await db.loadMessagesFrom(channelId, -1);

  if (messages === undefined) return []; // means that there are no messages in this channel!
  const messagesWithPrivate: Array<Message> = [];
  // const order = Math.max(3, Math.ceil(Math.sqrt(messages.length) / 2));
  const order = 3;
  const btree = new BTree(order);

  for (const message of messages) {
    if (checkPrivate(message, user)) messagesWithPrivate.push(message);
  }
  if (messagesWithPrivate.length === 0) return [];

  for (const message of messagesWithPrivate) {
    btree.insert(message);
  }
  const timeAsked = new Date(
    time[0] as number,
    (time[1] as number) - 1,
    time[2] as number,
    time[3] as number,
    time[4] as number,
    time[5] as number,
  );

  const result = btree.search(timeAsked);
  const resultArray = result;

  // let encripted: boolean = false;
  // if (db.getChannel(channelId)?.isEncrypted) {
  //   encripted = true;
  // }
  const isEncrypted = db.getChannel(channelId)?.isEncrypted === true;

  const filteredArray = resultArray.filter((message) => message);
  // const lastArray = new Array(filteredArray.length);
  const lastArray = new Array<string>();

  let i: number = 0;
  let date;
  while (i < filteredArray.length) {
    date = new Date(filteredArray[i]!.time);
    const string = date.toLocaleString('en-BE', { timeStyle: 'long', dateStyle: 'medium' });
    const message = filteredArray[i]!;
    let msg: string;
    if (isEncrypted && typeof message.msg !== 'string') {
      const encryptedMsg: string | undefined = message.msg.find(
        (element: [string, string]) => element[0] === user,
      )?.[1];
      if (encryptedMsg === undefined) {
        i++;
        continue;
      }
      msg = encryptedMsg;
    } else {
      msg = message.msg as string;
    }
    // lastArray[i] = message.sender + ' ~ ' + string + ' > ' + msg;
    i++;
    lastArray.push(message.sender + ' ~ ' + string + ' > ' + msg);
  }
  // if (encripted) {
  //   lastArray = filteredArray.map((message) => message!.sender + ' ~ ' + message!.time + ' > ' + message!.msg[0]![1]);
  // } else {
  //   lastArray = filteredArray.map(
  //     (message) => message!.sender + ' ~ ' + message!.time + ' > ' + (message!.msg as string),
  //   );
  // }

  const response: MessageLookupResponse = MessageLookupResponse.parse({
    array: lastArray,
    channel: channelId,
    isEncrypted: isEncrypted,
  });

  const responsestr = JSON.stringify(response, null);
  sendData(responsestr, 'MessageLookupResponse', ws);
  return resultArray;
}

export async function messageLookupWithDB(
  time: Array<number>,
  channelId: ChannelId,
  user: UserId,
  db: Query,
  ws: IWebSocket,
): Promise<Array<Message | undefined>> {
  const messages = await db.loadMessagesFrom(channelId, -1);

  if (messages === undefined) return []; // means that there are no messages in this channel!
  const messagesWithPrivate: Array<Message> = [];

  for (const message of messages) {
    if (checkPrivate(message, user)) messagesWithPrivate.push(message);
  }
  if (messagesWithPrivate.length === 0) return [];
  const messageIds = messagesWithPrivate.flatMap((x) => x.M_id);

  const timeAsked = new Date(
    time[0] as number,
    (time[1] as number) - 1,
    time[2] as number,
    time[3] as number,
    time[4] as number,
    time[5] as number,
  );
  const result = await binarySearch(messageIds, timeAsked.getTime(), db, channelId);
  const resultArray = await Promise.all(result.map(async (x) => await db.getMessage(x as string, channelId)));

  // let encripted: boolean = false;
  // if (db.getChannel(channelId)?.isEncrypted) {
  //   encripted = true;
  // }
  const isEncrypted = db.getChannel(channelId)?.isEncrypted === true;

  const filteredArray = resultArray.filter((message) => message);
  // const lastArray = new Array(filteredArray.length);
  const lastArray = new Array<string>();

  let i: number = 0;
  let date;
  while (i < filteredArray.length) {
    date = new Date(filteredArray[i]!.time);
    const string = date.toLocaleString('en-BE', { timeStyle: 'long', dateStyle: 'medium' });
    const message = filteredArray[i]!;
    let msg: string;
    if (isEncrypted && typeof message.msg !== 'string') {
      const encryptedMsg: string | undefined = message.msg.find(
        (element: [string, string]) => element[0] === user,
      )?.[1];
      if (encryptedMsg === undefined) {
        i++;
        continue;
      }
      msg = encryptedMsg;
    } else {
      msg = message.msg as string;
    }
    // lastArray[i] = message.sender + ' ~ ' + string + ' > ' + msg;
    i++;
    lastArray.push(message.sender + ' ~ ' + string + ' > ' + msg);
  }
  // if (encripted) {
  //   lastArray = filteredArray.map((message) => message!.sender + ' ~ ' + message!.time + ' > ' + message!.msg[0]![1]);
  // } else {
  //   lastArray = filteredArray.map(
  //     (message) => message!.sender + ' ~ ' + message!.time + ' > ' + (message!.msg as string),
  //   );
  // }

  const response: MessageLookupResponse = MessageLookupResponse.parse({
    array: lastArray,
    channel: channelId,
    isEncrypted: isEncrypted,
  });

  const responsestr = JSON.stringify(response, null);
  sendData(responsestr, 'MessageLookupResponse', ws);
  return resultArray;
}
