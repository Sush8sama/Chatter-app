export type UserId = string;
export type ChannelId = string;
export type UserNick = string;
export type ChannelName = string;
export type MessageId = string;

export interface MessageId {
  to?: string;
  msg: string;
}
