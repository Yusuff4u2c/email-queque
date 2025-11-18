import dotenv from "dotenv";
dotenv.config();

import express from "express";
import Bull from "bull";
import { BulkEmailRequest, EmailJobData } from "./email.types";

const app = express();
app.use(express.json());

const emailQueue = new Bull<EmailJobData>("emailQueue");

// const transporter = nodemailer.createTransport({
//   host: "sandbox.smtp.mailtrap.io",
//   port: 2525,
//   secure: false,
//   pool: true,
//   maxConnections: 2,
//   maxMessages: 10,
//   socketTimeout: 20000,
//   auth: {
//     user: process.env.MAIL_USER,
//     pass: process.env.MAIL_PASS,
//   },
// });

const addEmailToQueue = async (data: EmailJobData) => {
  await emailQueue.add(data, {
    attempts: 2,
    backoff: { type: "exponential", delay: 4000 },
  });
};

// emailQueue.process(2, async (job: Bull.Job<EmailType>) => {
//   const userEmails = [
//     "user1@example.com",
//     "user2@example.com",
//     "user3@example.com",
//     "user4@example.com",
//   ];

//   const htmlContent = `
//     <body style="font-family: 'Poppins', Arial, sans-serif">
//     <table width="100%" border="0" cellspacing="0" cellpadding="0">
//         <tr>
//             <td align="center" style="padding: 20px;">
//                 <table class="content" width="600" border="0" cellspacing="0" cellpadding="0" style="border-collapse: collapse; border: 1px solid #cccccc;">
//                     <!-- Header -->
//                     <tr>
//                         <td class="header" style="background-color: #345C72; padding: 40px; text-align: center; color: white; font-size: 24px;">
//                         Responsive Email Template
//                         </td>
//                     </tr>

//                     <!-- Body -->
//                     <tr>
//                         <td class="body" style="padding: 40px; text-align: left; font-size: 16px; line-height: 1.6;">
//                         Hello, All! <br>
//                         Lorem odio soluta quae dolores sapiente voluptatibus recusandae aliquam fugit ipsam.
//                         <br><br>
//                             Lorem ipsum dolor sit amet consectetur adipisicing elit. Veniam corporis sint eum nemo animi velit exercitationem impedit. Incidunt, officia facilis  atque? Ipsam voluptas fugiat distinctio blanditiis veritatis.
//                         </td>
//                     </tr>

//                     <!-- Call to action Button -->
//                     <tr>
//                         <td style="padding: 0px 40px 0px 40px; text-align: center;">
//                             <!-- CTA Button -->
//                             <table cellspacing="0" cellpadding="0" style="margin: auto;">
//                                 <tr>
//                                     <td align="center" style="background-color: #345C72; padding: 10px 20px; border-radius: 5px;">
//                                         <a href="https://www.yourwebsite.com" target="_blank" style="color: #ffffff; text-decoration: none; font-weight: bold;">Book a Free Consulatation</a>
//                                     </td>
//                                 </tr>
//                             </table>
//                         </td>
//                     </tr>
//                     <tr>
//                         <td class="body" style="padding: 40px; text-align: left; font-size: 16px; line-height: 1.6;">
//                             Lorem ipsum dolor sit amet consectetur adipisicing elit. Veniam corporis sint eum nemo animi velit exercitationem impedit.
//                         </td>
//                     </tr>
//                     <!-- Footer -->
//                     <tr>
//                         <td class="footer" style="background-color: #333333; padding: 40px; text-align: center; color: white; font-size: 14px;">
//                         Copyright &copy; 2024 | Your brand name
//                         </td>
//                     </tr>
//                 </table>
//             </td>
//         </tr>
//     </table>
// </body>
//   `;

app.get("/", (req, res) => {
  res.send("Hello World! API is running...");
});

app.post("/send-email", async (req, res) => {
  try {
    const { from, recipients, subject, text } = req.body as BulkEmailRequest;

    if (!from || !recipients || !subject || !text) {
      return res
        .status(400)
        .json({ message: "Missing required fields in the request body" });
    }
    if (!recipients || recipients.length === 0) {
      return res
        .status(400)
        .json({ message: "Recipients list cannot be empty" });
    }

    const jobPromises = recipients.map((recipient) => {
      const jobData: EmailJobData = {
        from,
        to: recipient,
        subject,
        text,
      };
      return addEmailToQueue(jobData);
    });

    await Promise.all(jobPromises);

    return res.json({
      message: `${recipients.length} emails queued for sending.`,
    });
  } catch (error) {
    return res.status(500).json({ message: "Error queuing emails" });
  }
});

app.delete("/delete-queue", async (req, res) => {
  try {
    await emailQueue.obliterate({ force: true });
    return res.json({ message: "Email queue deleted" });
  } catch (error) {
    return res.status(500).json({ message: "Error deleting email queue" });
  }
});

app.listen(4300, () => {
  console.log("Server started at http://localhost:4300");
});
