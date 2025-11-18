export type EmailJobData = {
  from: string;
  to: string;
  subject: string;
  text: string;
};

export type BulkEmailRequest = {
  from: string;
  recipients: string[];
  subject: string;
  text: string;
};
