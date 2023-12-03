// @author Hanzhe Wang
// @date 20/11/2023

import type { Message } from '../database/interfaces.mjs';
import { Query } from '../database/queries.mjs';
import { sendData } from '../help-functions/type-parsing/data-parser.mjs';
import { MessageLookupResponse } from '../help-functions/type-parsing/protocol-types.mjs';
import type { ChannelId, MessageId } from '../protocol/proto.mjs';
import type { IWebSocket } from '../protocol/ws-interface.mjs';

/**
 * This function is used to streamline getting the time string from messages.
 * @param messageId : Id of the message
 * @param db : database query object
 * @param channelId : channel in which the message was send.
 * @returns : time in the format of a "Date" object ==> date.getTime().
 */
function messageGetTime(messageId: MessageId, db: Query, channelId: ChannelId): number {
  // console.log(messageId + ' ' + channelId);
  const message = db.getMessage(messageId, channelId);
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
function binarySearch(
  array: Array<MessageId>,
  time: number,
  db: Query,
  channelId: ChannelId,
): Array<MessageId | undefined> {
  const messages = new Array<MessageId | undefined>();
  let low = 0;
  let high = array.length - 1;
  //in case that time is "out of bounds" of the first and last send message.
  if (time <= messageGetTime(array[low] as string, db, channelId)) addHigherandLower(array, messages, low);
  else if (time >= messageGetTime(array[high] as string, db, channelId)) addHigherandLower(array, messages, high);
  // time is definatly in bounds.
  else
    while (low < high) {
      if (low === high - 1) {
        const lowdiff = time - messageGetTime(array[low] as string, db, channelId);
        const highdiff = messageGetTime(array[high] as string, db, channelId) - time;
        if (array[low] === undefined || array[high] === undefined) throw new Error('SHOULD NOT HAPPEN');
        lowdiff < highdiff ? addHigherandLower(array, messages, low) : addHigherandLower(array, messages, high);
        break;
      }
      const a = round((low + high) / 2);
      // console.log(a);
      if (messageGetTime(array[a] as string, db, channelId) === time) {
        addHigherandLower(array, messages, a);
        break;
      }
      if (messageGetTime(array[a] as string, db, channelId) > time) {
        // console.log('HIGH');
        high = a;
      } else {
        // console.log('LOW');
        low = a;
      }
    }
  return messages;
}

/**
 *
 * Given a time, channel and database query it will serach for up to 5 messages around the given time.
 * in the following format: [most accurate message, two messages before the most accurate message (if they exist), two messages after the most accurate message (if they exist)]
 *
 *
 * @param time : string input of the inquested time for a message in a given channel
 * @param channelId : the channel in which the message will be searched
 * @param db : database query
 * @returns : returns an array of messages with the requested messages
 */
// export function messageLookupWithDB(time: string, channelId: ChannelId, db: Query): Array<Message | undefined> {
//   // const channel = db.getChannel(channelId) as Channel;
//   const messages = db.loadMessagesFrom(channelId, -1);

//   if (messages === undefined) return []; // means that there are no messages in this channel!
//   const messageIds = messages.flatMap((x) => x.M_id);

//   const timeAsked = new Date(time);
//   // console.log(timeAsked);

//   const result = binarySearch(messageIds, timeAsked.getTime(), db, channelId);
//   const resultArray = result.flatMap((x) => db.getMessage(x as string, channelId));
//   return resultArray;
// }

export function messageLookupWithDB(
  time: string,
  channelId: ChannelId,
  db: Query,
  ws: IWebSocket,
): Array<Message | undefined> {
  const messages = db.loadMessagesFrom(channelId, -1);

  if (messages === undefined) return []; // means that there are no messages in this channel!
  const messageIds = messages.flatMap((x) => x.M_id);
  time = time.replace('_', ' ');

  const timeAsked = new Date(time);
  // console.log(timeAsked);

  const result = binarySearch(messageIds, timeAsked.getTime(), db, channelId);
  const resultArray = result.flatMap((x) => db.getMessage(x as string, channelId));
  const resultstrArray = resultArray.flatMap((x) => x?.sender + ' ~ ' + x?.time + ' > ' + x?.msg);

  const response: MessageLookupResponse = MessageLookupResponse.parse(resultstrArray);
  const responsestr = JSON.stringify(response, null);
  sendData(responsestr, 'MessageLookupResponse', ws);
  return resultArray;
}
