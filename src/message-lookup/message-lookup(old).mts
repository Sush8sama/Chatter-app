// @author Hanzhe Wang
// @date 20/11/2023

import type { Channel, Message } from '../database/interfaces.mjs';
import { Query } from '../database/queries.mjs';
import type { ChannelId, MessageId } from '../protocol/proto.mjs';

// returns a long string  which concats the time to yyyymmddhhmm format used for comparison
function messageGetTime(messageId: MessageId, db: Query, channelId: ChannelId): number {
  const message = db.getMessage(messageId, channelId);

  if (message === undefined) throw new Error('MESSAGE DOES NOT EXIST');
  const time = message.time;

  const timeAndDate = time.split(' ');

  if (timeAndDate[0] === undefined || timeAndDate[1] === undefined) throw new Error('TIME WRONG FORMAT');

  const dayMonthYear = timeAndDate[0].split('-');
  const hourMinutes = timeAndDate[1].split(':');

  if (
    dayMonthYear[0] === undefined ||
    dayMonthYear[1] === undefined ||
    dayMonthYear[2] === undefined ||
    hourMinutes[0] === undefined ||
    hourMinutes[1] === undefined
  ) {
    throw new Error('TIME WRONG FORMAT');
  }
  const day = dayMonthYear[0];
  const month = dayMonthYear[1];
  const year = dayMonthYear[2];
  const hour = hourMinutes[0];
  const minutes = hourMinutes[1];

  const timeCompare = year + month + day + hour + minutes;
  return +timeCompare;
}

// need to change so that it returns lets say 5 messages each time! (closest to time)
function binarySearch(array: Array<MessageId>, time: number, db: Query, channelId: ChannelId): MessageId | undefined {
  let low = 0;
  let high = array.length - 1;
  //in case that time is "out of bounds" of the first and last send message.
  if (time <= messageGetTime(array[low] as string, db, channelId)) return array[low];
  if (time >= messageGetTime(array[high] as string, db, channelId)) return array[high];

  // time is definatly in bounds.
  while (low < high) {
    if (low === high - 1) {
      const lowdiff = time - messageGetTime(array[low] as string, db, channelId);
      const highdiff = messageGetTime(array[high] as string, db, channelId) - time;
      return lowdiff < highdiff ? array[low] : array[high];
    }
    const a = (low + high) / 2;
    if (messageGetTime(array[a] as string, db, channelId) === time) return array[a];
    if (messageGetTime(array[a] as string, db, channelId) > time) {
      high = a;
    } else {
      low = a;
    }
  }
  return;
}

// could also instead of creating a query object --> use an existing query object.
// need to change parameters then.
export function messageLookup(
  time: string,
  channelId: ChannelId,
  dbClient: string,
  dbMessages: string,
  dbFiles: string,
): Message | undefined {
  const db = new Query(dbClient, dbMessages, dbFiles);
  const channel = db.getChannel(channelId) as Channel;
  const messages: MessageId[] = channel.messages;
  const timeAndDate = time.split(' ');

  if (timeAndDate[0] === undefined || timeAndDate[1] === undefined) throw new Error('TIME WRONG FORMAT');

  const dayMonthYear = timeAndDate[0].split('-');
  const hourMinutes = timeAndDate[1].split(':');

  if (
    dayMonthYear[0] === undefined ||
    dayMonthYear[1] === undefined ||
    dayMonthYear[2] === undefined ||
    hourMinutes[0] === undefined ||
    hourMinutes[1] === undefined
  ) {
    throw new Error('TIME WRONG FORMAT');
  }
  const day = dayMonthYear[0];
  const month = dayMonthYear[1];
  const year = dayMonthYear[2];
  const hour = hourMinutes[0];
  const minutes = hourMinutes[1];
  const timeCompare = year + month + day + hour + minutes;
  const timeCompareNumber = +timeCompare;

  const result = binarySearch(messages, timeCompareNumber, db, channelId);
  if (result !== undefined) {
    if (db.getMessage(result, channelId) !== undefined) return db.getMessage(result, channelId);
  }
  throw new Error('should not happen');
}
