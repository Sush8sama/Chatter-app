// @author Lars Jacobs, Wouter Lambrecht, Hanzhe Wang
// @date 2023-11-06

// PROTOCOL OBJECTS
// -> format:
// const ObjectName = z.object({
//   key1: z.type(),
//   key2: z.type(),
//   ...
// });
// export type ObjectName = z.infer<typeof ObjectName>;
//
// -> add 'ObjectName' to typeList

import { z } from 'zod';

export const Test = z.object({
  data: z.string(),
});
export type Test = z.infer<typeof Test>;

export const FileSharing = z.object({
  from: z.string(),
  to: z.string(),
  fileName: z.string(),
  //decodeBitLength: z.number(),
});
export type FileSharing = z.infer<typeof FileSharing>;

export const RequestFile = z.object({
  fileID: z.string(),
});
export type RequestFile = z.infer<typeof RequestFile>;

export const FriendInfo = z.object({
  sender: z.string(),
  receiver: z.string(),
  action: z.string(),
});
export type FriendInfo = z.infer<typeof FriendInfo>;

export const InviteInfo = z.object({
  sender: z.string(),
  receiver: z.string(),
  channel: z.string(),
  action: z.string(),
});
export type InviteInfo = z.infer<typeof InviteInfo>;

export const InviteResponse = z.object({
  goal: z.string(),
  message: z.string(),
  isSucces: z.boolean(),
});
export type InviteResponse = z.infer<typeof InviteResponse>;

export const View = z.object({
  view: z.string(),
  action: z.string(),
  channel: z.string(),
  user: z.string(),
});
export type View = z.infer<typeof View>;

export const ViewResponse = z.object({
  view: z.string(),
  action: z.string(),
  list: z.array(z.string()),
});
export type ViewResponse = z.infer<typeof ViewResponse>;

export const ChannelInfoSchema = z.object({
  channelName: z.string(),
  channelID: z.string(),
  user: z.string(),
  action: z.string(),
  type: z.string().optional(),
});
export type ChannelInfoSchema = z.infer<typeof ChannelInfoSchema>;

export const MessageInfo = z.object({
  M_id: z.string(),
  time: z.string(),
  sender: z.string(),
  to: z.string(),
  msg: z.union([z.string(), z.array(z.tuple([z.string(), z.string()]))]),
  channel: z.string(),
  action: z.string(),
});
export type MessageInfo = z.infer<typeof MessageInfo>;

export const Login = z.object({
  username: z.string(),
  password: z.string(),
});
export type Login = z.infer<typeof Login>;

export const Register = z.object({
  username: z.string(),
  password: z.string(),
  nickname: z.string(),
  salt: z.string(),
  otk: z.number(),
  publicKey: z.string(),
  privateKey: z.string(),
  iv: z.string(),
});
export type Register = z.infer<typeof Register>;

export const Salt = z.object({
  username: z.string(),
  salt: z.string().optional(),
});
export type Salt = z.infer<typeof Salt>;

export const LoginResponse = z.object({
  goal: z.string(),
  success: z.boolean(),
  message: z.string(),
  username: z.string().optional(),
  privateKey: z.string().optional(),
  iv: z.string().optional(),
});
export type LoginResponse = z.infer<typeof LoginResponse>;

export const Otk = z.object({
  email: z.string(),
  otk: z.number().optional(),
});
export type Otk = z.infer<typeof Otk>;

export const LogoutInfo = z.string();
export type LogoutInfo = z.infer<typeof LogoutInfo>;

export const LoginInfo = z.string();
export type LoginInfo = z.infer<typeof LogoutInfo>;

export const MessageResponse = z.object({
  goal: z.string(),
  sender: z.string(),
  channel: z.string(),
  message: z.string(),
  isEncrypted: z.boolean().optional(),
  time: z.string(),
});
export type MessageResponse = z.infer<typeof MessageResponse>;

export const MessageList = z.object({
  channel: z.string(),
  list: z.array(MessageResponse),
});
export type MessageList = z.infer<typeof MessageList>;

export const FriendResponse = z.object({
  goal: z.string(),
  message: z.string(),
  isSucces: z.boolean(),
});
export type FriendResponse = z.infer<typeof FriendResponse>;

export const ChannelResponse = z.object({
  goal: z.string(),
  isSucces: z.boolean(),
  message: z.string(),
  data: z.string().optional(),
});
export type ChannelResponse = z.infer<typeof ChannelResponse>;

export const MessageLookup = z.object({
  time: z.array(z.number()),
  channel: z.string(),
});
export type MessageLookup = z.infer<typeof MessageLookup>;

export const MessageLookupResponse = z.object({
  array: z.array(z.string()),
  channel: z.string(),
  isEncrypted: z.boolean(),
});

export type MessageLookupResponse = z.infer<typeof MessageLookupResponse>;

export const Notification = z.object({
  channel: z.string(),
  user: z.string(),
  type: z.string(),
  action: z.string(),
  data: z.string().optional(),
});
export type Notification = z.infer<typeof Notification>;

export const typeList = [
  'Not_Implemented',
  'Test',
  'FileSharing',
  'RequestFile',
  'ChannelInfoSchema',
  'MessageInfo',
  'Login',
  'Register',
  'Salt',
  'LoginResponse',
  'Otk',
  'UserInfo',
  'LogoutInfo',
  'ChannelResponse',
  'MessageResponse',
  'MessageList',
  'LoginInfo',
  'MessageLookup',
  'MessageLookupResponse',
  'FriendInfo',
  'FriendResponse',
  'View',
  'ViewResponse',
  'InviteInfo',
  'InviteResponse',
  'Notification',
];
