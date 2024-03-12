//@author Hanzhe Wang
//@date 3/03/2024

import { it, describe, expect, vi, afterAll } from 'vitest';
import { mailTemplate } from './mail-template.html.mjs';
import {
  sendCustomMailEmail,
  sendCustomMailSMTP,
  sendMailEmail,
  sendMailSMTP,
  sendVerMailEmail,
  sendVerMailSMTP,
} from './send-mail.mjs';

sendCustomMailEmail('team7.peno@gmail.com', 'test', mailTemplate);
describe('send-mail tests', () => {
  const consoleMock = vi.spyOn(console, 'log').mockImplementation(() => undefined);

  afterAll(() => {
    consoleMock.mockReset();
  });

  const mailaddress: string = 'team7.peno@gmail.com';
  const subject: string = 'test mail';

  it('can send custom mail using an email', () => {
    expect(() => sendCustomMailEmail(mailaddress, subject, mailTemplate)).not.toThrow();
  });

  it('can send mail with predefined mailtemplate using an email', () => {
    expect(() => sendMailEmail(mailaddress, subject)).not.toThrow();
  });

  it('can send verificationmail using an email', () => {
    expect(() => sendVerMailEmail(mailaddress)).not.toThrow();
  });

  it('can send custom mail using an SMTP server', () => {
    expect(() => sendCustomMailSMTP(mailaddress, subject, mailTemplate)).not.toThrow();
  });

  it('can send mail with predefined mailtemplate using an SMTP server', () => {
    expect(() => sendMailSMTP(mailaddress, subject)).not.toThrow();
  });

  it('can send verificationmail with predefined mailtemplate using an SMTP server', () => {
    expect(() => sendVerMailSMTP(mailaddress)).not.toThrow();
  });
});
