//@author Hanzhe Wang
//@date 3/03/2024

//This file holds the html code for the send mail. It is in string format.

const date: Date = new Date();

const timestamp = date.toLocaleString('en-US', { timeStyle: 'full', dateStyle: 'full' });

export const mailTemplate: string =
  '<!doctype html>' +
  '<html lang="en">' +
  '<head>' +
  '<meta charset="UTF-8" />' +
  '<title>Email Example</title>' +
  '<style>' +
  /* Your CSS styles here */ //Optional later to make the mail prettier.
  '</style>' +
  '</head>' +
  '<body>' +
  '<h1>Verify your (enter title) email addres</h1>' + // This is the header of the mail.
  '<p>Please verify your email by clicking the following link: ' + // change message
  '<br>' +
  '<a href="https://www.w3schools.com/">Visit W3Schools.com!</a>' + //link verification or use code verification here!
  '<br>' +
  '<br>' +
  '<span type="text" id="output">' +
  timestamp + //this ensures that the content doesn't get minimized by gmail !!!
  '</span>' +
  '</p>' +
  '</body>' +
  '</html>';
