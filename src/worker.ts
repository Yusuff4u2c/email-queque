import dotenv from "dotenv";
dotenv.config();

import nodemailer from "nodemailer";
import Bull from "bull";
import { EmailJobData } from "./email.types";

const transporter = nodemailer.createTransport({
  host: "sandbox.smtp.mailtrap.io",
  port: 2525,
  secure: false,
  pool: true,
  maxConnections: 5,
  maxMessages: 20,
  socketTimeout: 30000,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

const emailQueue = new Bull<EmailJobData>("emailQueue");

const getHtmlContent = (bodyText: string) => {
  return `
    <body style="font-family: 'Poppins', Arial, sans-serif">
        <table width="100%" border="0" cellspacing="0" cellpadding="0">
            <tr>
                <td align="center" style="padding: 20px;">
                    <table class="content" width="600" border="0" cellspacing="0" cellpadding="0" style="border-collapse: collapse; border: 1px solid #cccccc;">
                        <tr>
                            <td class="header" style="background-color: #345C72; padding: 40px; text-align: center; color: white; font-size: 24px;">
                            Personalized Email
                            </td>
                        </tr>
                        <tr>
                            <td class="body" style="padding: 40px; text-align: left; font-size: 16px; line-height: 1.6;">
                            Dear DigitSend Recipient, <br><br>
                            ${bodyText} 
                            </td>
                        </tr>
                        <tr>
                            <td class="footer" style="background-color: #333333; padding: 40px; text-align: center; color: white; font-size: 14px;">
                            Copyright &copy; 2024 | DigitSend
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
  `;
};

emailQueue.process(2, async (job: Bull.Job<EmailJobData>) => {
  const { from, to, subject, text } = job.data;
  const htmlContent = getHtmlContent(text);

  try {
    await transporter.sendMail({
      from: from,
      to: to,
      subject: subject,
      html: htmlContent,
      text: text,
    });
  } catch (error) {
    throw error;
  }
});

emailQueue.on("completed", (job) => {
  console.log(`Job completed: ${job.id}`);
});

emailQueue.on("failed", (job, err) => {
  console.error(
    `Job failed: ${job.id}. Attempt ${job.attemptsMade}/${job.opts.attempts}`,
    err.message
  );
});

console.log("Email Worker started and listening for jobs...");
