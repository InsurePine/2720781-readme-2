import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'email_subscribers' })
export class Subscriber {
  @Prop({ type: String, required: true }) _id!: string;
  @Prop({ type: String, required: true }) email!: string;
  @Prop({ type: [String], default: [] }) deliveredPostIds!: string[];
}

@Schema({ collection: 'mailing_posts' })
export class MailingPost {
  @Prop({ type: String, required: true }) _id!: string;
  @Prop({ type: String, required: true }) title!: string;
  @Prop({ type: Date, required: true }) publishedAt!: Date;
  @Prop({ type: Boolean, default: true }) active!: boolean;
  @Prop({ type: Boolean, default: false }) sent!: boolean;
}

export const SubscriberSchema = SchemaFactory.createForClass(Subscriber);
export const MailingPostSchema = SchemaFactory.createForClass(MailingPost);
MailingPostSchema.index({ sent: 1, active: 1, publishedAt: 1 });
