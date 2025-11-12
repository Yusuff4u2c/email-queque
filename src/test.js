import { log } from "node:console";
import nodemailer from "nodemailer";

nodemailer.createTestAccount((err, account) => {
  if (err) {
    console.error("Error creating test account:", err);
    return;
  }

  console.log(account);
});
