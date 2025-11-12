import dotenv from "dotenv";
dotenv.config();

import express from "express";
import nodemailer from "nodemailer";
import Bull from "bull";

const app = express();
app.use(express.json());

type EmailType = {
  from: string;
  subject: string;
  text: string;
};

const emailQueue = new Bull("emailQueue");

const transporter = nodemailer.createTransport({
  host: "sandbox.smtp.mailtrap.io",
  port: 2525,
  secure: false,
  pool: true,
  maxConnections: 2,
  maxMessages: 10,
  socketTimeout: 20000,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

const addEmailToQueue = async (email: EmailType) => {
  await emailQueue.add(email, {
    attempts: 5,
    backoff: { type: "exponential", delay: 4000 },
  });
};

emailQueue.process(2, async (job: Bull.Job<EmailType>) => {
  const userEmails = [
    "user1@example.com",
    "user2@example.com",
    "user3@example.com",
    "user4@example.com",
  ];

  const htmlContent = `
    <h2>We just launched something awesome</h2>
    <p>Log in to check it out!</p>
    <small>You received this email because you have an active account.</small>
  `;

  await transporter.sendMail({
    from: job.data.from,
    to: userEmails.join(", "),
    subject: job.data.subject,
    html: htmlContent,
    text: job.data.text,
  });
  console.log("Sent to", userEmails);
});

// Event listeners
emailQueue.on("completed", (job) => {
  console.log(`Job completed: ${job.id}`);
});

emailQueue.on("failed", (job, err) => {
  console.log(`Job failed: ${job.id}`, err);
});

// Home route
app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.post("/send-email", async (req, res) => {
  try {
    const { from, subject, text } = req.body;
    await addEmailToQueue({ from, subject, text });

    return res.json({ message: "Email queued for sending" });
  } catch (error) {
    console.log(error);

    return res.status(500).json({ message: "Error sending email" });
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
