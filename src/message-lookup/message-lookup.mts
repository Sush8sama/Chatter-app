// @author Hanzhe Wang
// @date 20/11/2023

import type { Channel, Message } from '../database/interfaces.mjs';
import { Query } from '../database/queries.mjs';
import type { ChannelId, MessageId } from '../protocol/proto.mjs';

/**
 * This function is used to streamline getting the time string from messages.
 * @param messageId : Id of the message
 * @param db : database query object
 * @param channelId : channel in which the message was send.
 * @returns : time in the format of a "Date" object ==> date.getTime().
 */
function messageGetTime(messageId: MessageId, db: Query, channelId: ChannelId): number {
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
      }
      const a = (low + high) / 2;
      if (messageGetTime(array[a] as string, db, channelId) === time) addHigherandLower(array, messages, a);
      if (messageGetTime(array[a] as string, db, channelId) > time) {
        high = a;
      } else {
        low = a;
      }
    }
  return messages;
}

/**
 *
 * @param time : string input, message lookup searches up to 5 messages closest to this time.
 * @param channelId : Channel in which the messages are searched in.
 * @param dbClient : Client files used for database.
 * @param dbMessages : Messages files used for datebase.
 * @param dbFiles : File containing shared files used for data base.
 * @returns : returns a single array containing up to 5 message Id's whith time closest to the given time input.
 */
export function messageIdLookup(
  time: string,
  channelId: ChannelId,
  dbClient: string,
  dbMessages: string,
  dbFiles: string,
): Array<MessageId | undefined> {
  const db = new Query(dbClient, dbMessages, dbFiles);
  const channel = db.getChannel(channelId) as Channel;
  const messages: MessageId[] = channel.messages;

  const timeAsked = new Date(time);

  const result = binarySearch(messages, timeAsked.getTime(), db, channelId);
  return result;
}
/**
 *
 * @param time : string input, message lookup searches up to 5 messages closest to this time.
 * @param channelId : Channel in which the messages are searched in.
 * @param dbClient : Client files used for database.
 * @param dbMessages : Messages files used for datebase.
 * @param dbFiles : File containing shared files used for data base.
 * @returns : returns a single array containing up to 5 message objects whith time closest to the given time input.
 */
export function messageLookup(
  time: string,
  channelId: ChannelId,
  dbClient: string,
  dbMessages: string,
  dbFiles: string,
): Array<Message | undefined> {
  const db = new Query(dbClient, dbMessages, dbFiles);
  const channel = db.getChannel(channelId) as Channel;
  const messages: MessageId[] = channel.messages;

  const timeAsked = new Date(time);

  const result = binarySearch(messages, timeAsked.getTime(), db, channelId);
  const resultArray = result.flatMap((x) => db.getMessage(x as string, channelId));
  return resultArray;
}

function test(string: string) {
  const test = new Date(string);
  return test;
}
const somethign1 = test('06-11-2023 12:11');
const somethign2 = test('06-11-2023');
const somethign3 = test('07-11-2023');

console.log(somethign1.toUTCString());
console.log(somethign1.getTime());
console.log(somethign2.toUTCString());
console.log(somethign2.getTime());
console.log(somethign3.toUTCString());
console.log(somethign3.getTime());

/**
 * vragen
 *
 * hoe werkt die time format??
 * (comparen gwn altijd met .getTime())??
 * hoe willen we de messages kiezen(5 messages)
 *
 *
 */
