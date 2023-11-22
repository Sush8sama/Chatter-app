// @author Luna Mei Baeyens, Joran Dams
// @date 2023-11-20

export function getTime(): string {
  const result = new Date(Date.now()).toUTCString();
  return result;
}
