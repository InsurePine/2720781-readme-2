import { Injectable, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';

@Injectable()
export class NotificationMailer implements OnApplicationShutdown {
  private readonly transport;
  private readonly from: string;
  private readonly subject: string;

  constructor(config: ConfigService) {
    const timeout = config.getOrThrow<number>('SMTP_TIMEOUT_MS');
    this.from = config.getOrThrow<string>('SMTP_FROM');
    this.subject = config.getOrThrow<string>('MAILING_SUBJECT');
    this.transport = createTransport({
      pool: true,
      maxConnections: 1,
      host: config.getOrThrow<string>('SMTP_HOST'),
      port: config.getOrThrow<number>('SMTP_PORT'),
      secure: config.getOrThrow<boolean>('SMTP_SECURE'),
      auth: config.get<string>('SMTP_USER')
        ? {
            user: config.getOrThrow<string>('SMTP_USER'),
            pass: config.getOrThrow<string>('SMTP_PASSWORD'),
          }
        : undefined,
      connectionTimeout: timeout,
      greetingTimeout: timeout,
      socketTimeout: timeout,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
  }

  async send(recipientEmail: string, content: { text: string; html: string }) {
    await this.transport.sendMail({
      from: this.from,
      to: recipientEmail,
      subject: this.subject,
      ...content,
    });
  }

  onApplicationShutdown() {
    this.transport.close();
  }
}
