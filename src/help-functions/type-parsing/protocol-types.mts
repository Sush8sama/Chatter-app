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
  decodeBitLength: z.number(),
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

export const ViewFriends = z.string();
export type ViewFriends = z.infer<typeof ViewFriends>;

export const ViewFriendsResponse = z.array(z.string());
export type ViewFriendsResponse = z.infer<typeof ViewFriendsResponse>;

export const ViewFriendRequests = z.string();
export type ViewFriendRequests = z.infer<typeof ViewFriendRequests>;

export const ViewFriendRequestResponse = z.array(z.string());
export type ViewFriendRequestResponse = z.infer<typeof ViewFriendRequestResponse>;

export const ChannelInfoSchema = z.object({
  channelName: z.string(),
  channelID: z.string(),
  user: z.string(),
  action: z.string(),
});
export type ChannelInfoSchema = z.infer<typeof ChannelInfoSchema>;

export const ViewUsers = z.string();
export type ViewUsers = z.infer<typeof ViewUsers>;

export const ViewUsersResponse = z.array(z.string());
export type ViewUsersResponse = z.infer<typeof ViewUsersResponse>;

export const ViewChannel = z.string();
export type ViewChannel = z.infer<typeof ViewChannel>;

export const ViewChannelResponse = z.array(z.string());
export type ViewChannelResponse = z.infer<typeof ViewChannelResponse>;

export const MessageInfo = z.object({
  M_id: z.string(),
  time: z.string(),
  sender: z.string(),
  to: z.string(),
  msg: z.string(),
  channel: z.string(),
  action: z.string(),
});
export type MessageInfo = z.infer<typeof MessageInfo>;

export const Login = z.object({
  username: z.string(),
  password: z.number(),
});
export type Login = z.infer<typeof Login>;

export const Register = z.object({
  username: z.string(),
  password: z.number(),
  nickname: z.string().optional(),
});
export type Register = z.infer<typeof Register>;

export const LoginResponse = z.object({
  goal: z.string(),
  success: z.string(),
  message: z.string(),
});
export type LoginResponse = z.infer<typeof LoginResponse>;

export const LogoutInfo = z.string();
export type LogoutInfo = z.infer<typeof LogoutInfo>;

export const LoginInfo = z.string();
export type LoginInfo = z.infer<typeof LogoutInfo>;

export const MessageResponse = z.object({
  action: z.string(),
  sender: z.string(),
  channel: z.string(),
  message: z.string(),
});
export type MessageResponse = z.infer<typeof MessageResponse>;

export const FriendResponse = z.object({
  goal: z.string(),
  message: z.string(),
});
export type FriendResponse = z.infer<typeof FriendResponse>;

export const ChannelResponse = z.object({
  goal: z.string(),
  message: z.string(),
});
export type ChannelResponse = z.infer<typeof ChannelResponse>;

export const MessageLookup = z.object({
  time: z.string(),
  channel: z.string(),
});
export type MessageLookup = z.infer<typeof MessageLookup>;

export const MessageLookupResponse = z.array(z.string());
export type MessageLookupResponse = z.infer<typeof MessageLookupResponse>;

export const typeList = [
  'Not_Implemented',
  'Test',
  'FileSharing',
  'RequestFile',
  'ChannelInfoSchema',
  'MessageInfo',
  'Login',
  'Register',
  'LoginResponse',
  'UserInfo',
  'ViewUsers',
  'ViewUsersResponse',
  'ViewChannel',
  'ViewChannelResponse',
  'LogoutInfo',
  'ChannelResponse',
  'MessageResponse',
  'LoginInfo',
  'MessageLookup',
  'MessageLookupResponse',
  'FriendInfo',
  'FriendResponse',
  'ViewFriends',
  'ViewFriendsResponse',
  'ViewFriendRequestResponse',
  'ViewFriendRequests',
];
