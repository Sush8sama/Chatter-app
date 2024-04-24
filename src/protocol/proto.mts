export type UserId = string;
export type ChannelId = string;
export type UserNick = string;
export type ChannelName = string;
export type MessageId = number;
export type FileId = string;
export interface Message {
  to?: string;
  msg: string;
}
