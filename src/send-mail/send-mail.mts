//@author Hanzhe Wang
//@date 3/03/2024

import nodemailer from 'nodemailer';
import { mailTemplate } from './mail-template.html.mjs';
import { mailPurgeNotification } from './mail-purge-notification.html.mjs';

/**
 * Allows for a custom mail to be sent to a mail address using a html in string format. uses a mailservice to send mails.
 * this function uses the nodemailer library.
 * more info at: https://www.npmjs.com/package/@types/nodemailer
 *
 * these Email implementations should throw error upon sending to a non existing mail address.
 * @param targetMail target mail to be sent to.
 * @param subject subject of sent mail.
 * @param customhtml html of sent mail.
 */
export function sendCustomMailEmail(targetMail: string, subject: string, customhtml: string) {
  const transporter = nodemailer.createTransport({
    service: 'Outlook', // Use your email service
    auth: {
      user: 'chatbotteam7@outlook.com', // Your email address
      pass: 'Chatter7', // Your password
    },
  });

  // Set email options
  const mailOptions = {
    from: 'chatbotteam7@outlook.com', // Sender
    to: targetMail, // Recipient
    subject: subject, // Email subject
    html: customhtml, // Email HTML content
  };
  // Send the email
  transporter.sendMail(mailOptions, (error) => {
    if (error) {
      console.error('Email sending failed:', error);
      //throw new Error('Email sending failed:', error);
    }
  });
}
/**
 * Allows for mails to be send according to the predefined html format.
 *
 * these Email implementations should throw error upon sending to a non existing mail address.
 * @param targetMail target mail to be sent to.
 * @param subject subject of sent mail.
 */
export function sendMailEmail(targetMail: string, subject: string) {
  sendCustomMailEmail(targetMail, subject, mailTemplate);
}

/**
 * Allows for verification mails to be send according to the predefined html format.
 *
 * these Email implementations should throw error upon sending to a non existing mail address.
 * @param targetMail target mail to be sent to.
 */
export function sendVerMailEmail(targetMail: string) {
  sendMailEmail(targetMail, 'Verify your (title) email address.');
}

export function sendPurgeNotification(targetMail: string) {
  sendCustomMailEmail(targetMail, 'Inactivity warning', mailPurgeNotification);
}

/**
 * sends mails using a SMTP server. this implementation uses a free account on the following server: https://www.brevo.com/free-smtp-server/
 * @param targetMail target mail to be sent to.
 * @param subject subject of sent mail.
 * @param customhtml html of sent mail.
 */
export function sendCustomMailSMTP(targetMail: string, subject: string, customhtml: string) {
  const transporter = nodemailer.createTransport({
    host: 'smtp-relay.brevo.com', // Use your email service
    port: 587,
    secure: false,
    auth: {
      user: 'team7.peno@gmail.com', // Your email address
      pass: 'G9z83IwgbHd2vFcU', // Your password
    },
  });

  // Set email options
  const mailOptions = {
    from: 'chatbotteam7@outlook.com', // Sender
    to: targetMail, // Recipient
    subject: subject, // Email subject
    html: customhtml, // Email HTML content
  };
  // Send the email
  transporter.sendMail(mailOptions, (error) => {
    if (error) {
      throw new Error('Email sending failed:', error);
    }
  });
}

/**
 * sends mails using a SMTP server. this implementation uses a free account on the following server: https://www.brevo.com/free-smtp-server/
 * with predefined mail template.
 * @param targetMail target mail to be sent to.
 * @param subject subject of sent mail.
 */
export function sendMailSMTP(targetMail: string, subject: string) {
  sendCustomMailSMTP(targetMail, subject, mailTemplate);
}

/**
 * sends verification mails using a SMTP server. this implementation uses a free account on the following server: https://www.brevo.com/free-smtp-server/
 * @param targetMail target mail to be sent to.
 */

export function sendVerMailSMTP(targerMail: string) {
  sendMailSMTP(targerMail, 'Verfigy your (title) email address');
}
