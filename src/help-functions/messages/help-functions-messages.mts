// @author Luna Mei Baeyens, Joran Dams
// @date 2023-11-20

function getTime(): string {
  const currHours = new Date().getHours();
  let currHoursStrings = currHours.toString();
  const currMinutes = new Date().getMinutes();
  let currMinutesStrings = currMinutes.toString();
  if (currHours < 10) {
    currHoursStrings = '0' + currHours.toString();
  }
  if (currMinutes < 10) {
    currMinutesStrings = '0' + currMinutes.toString();
  }
  const currTime: string = currHoursStrings + ':' + currMinutesStrings;
  const currDate: string =
    new Date().getDate().toString() +
    '-' +
    (new Date().getMonth() + 1).toString() +
    '-' +
    new Date().getFullYear().toString();
  const result: string = currDate + ' ' + currTime;
  return result;
}
