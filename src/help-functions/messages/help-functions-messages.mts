// @author Luna Mei Baeyens, Joran Dams
// @date 2023-11-20

export function getTime(): string {
  const currTime: string = new Date().getHours().toString() + ':' + new Date().getMinutes().toString();
  const currDate: string =
    new Date().getDate().toString() +
    '-' +
    (new Date().getMonth() + 1).toString() +
    '-' +
    new Date().getFullYear().toString();
  const result: string = currDate + ' ' + currTime;
  return result;
}
