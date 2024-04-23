//@author Hanzhe Wang
//@date 3/03/2024

//This file holds the html code for the send mail. It is in string format.

const date: Date = new Date();

const timestamp = date.toLocaleString('en-US', { timeStyle: 'full', dateStyle: 'full' });

export const mailPurgeNotification: string =
  '<!doctype html>' +
  '<html lang="en">' +
  '<head>' +
  '<meta charset="UTF-8" />' +
  '<title>Purge notification</title>' +
  '<style>' +
  /* Your CSS styles here */ //Optional later to make the mail prettier.
  '</style>' +
  '</head>' +
  '<body>' +
  '<h1>Inactivity warning</h1>' + // This is the header of the mail.
  "<p>Hey, we haven't seen you in a while. Are you still using our service? In 30 days your account and data will be deleted. If you wish to continue using our services, please login within the next 30 days. If not you can ignore this e-mail and your data will be securely erased." +
  '<br>' +
  '<br>' +
  '<br>' +
  '<span type="text" id="output">' +
  timestamp + //this ensures that the content doesn't get minimized by gmail !!!
  '</span>' +
  '</p>' +
  '</body>' +
  '</html>';
