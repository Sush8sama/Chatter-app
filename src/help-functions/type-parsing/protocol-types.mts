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

export const typeList = ['FileSharing', 'Test'];
