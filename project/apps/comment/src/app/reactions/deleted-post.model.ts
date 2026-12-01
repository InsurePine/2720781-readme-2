import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'deleted_posts' })
export class DeletedPost {
  @Prop({ type: String, required: true })
  _id!: string;
}

export const DeletedPostSchema = SchemaFactory.createForClass(DeletedPost);
