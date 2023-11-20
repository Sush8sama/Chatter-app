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
  fileData: z.string(),
  decodeData: z.string(),
});
export type FileSharing = z.infer<typeof FileSharing>;

export const RequestFile = z.object({
  from: z.string(),
  to: z.string(),
  fileID: z.string(),
});
export type RequestFile = z.infer<typeof RequestFile>;

export const ChannelInfoSchema = z.object({
  channelName: z.string(),
  channelID: z.string(),
  user: z.string(),
  action: z.string(),
});
export type ChannelInfoSchema = z.infer<typeof ChannelInfoSchema>;

export const MessageInfo = z.object({
  M_id: z.string(),
  time: z.string(),
  sender: z.string(),
  to: z.string(),
  msg: z.string(),
});
export type MessageInfo = z.infer<typeof MessageInfo>;

export const typeList = ['Not_Implemented', 'Test', 'FileSharing', 'ChannelInfoSchema', 'MessageInfo'];
