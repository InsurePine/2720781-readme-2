import { plainToInstance } from 'class-transformer';
import {
  IsEmail,
  IsISO8601,
  IsUUID,
  Length,
  validateSync,
} from 'class-validator';

export const NotificationEvent = {
  UserCreated: 'user.created',
  PostPublished: 'post.published',
  PostRemoved: 'post.removed',
  PostDeleted: 'post.deleted',
} as const;

export class InvalidBrokerMessageError extends Error {}

export class UserCreatedEvent {
  @Length(1, 100)
  id!: string;

  @IsEmail()
  email!: string;
}

export class PostRemovedEvent {
  @IsUUID('4')
  id!: string;
}

export class PostPublishedEvent extends PostRemovedEvent {
  @Length(1, 1000)
  title!: string;

  @IsISO8601()
  publishedAt!: string;
}

export function parseBrokerMessage<T extends object>(
  dto: new () => T,
  payload: unknown,
): T {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new InvalidBrokerMessageError('Ожидается объект сообщения');
  }
  const value = plainToInstance(dto, payload);
  if (
    validateSync(value, { whitelist: true, forbidNonWhitelisted: true }).length
  ) {
    throw new InvalidBrokerMessageError('Некорректное сообщение');
  }
  return value;
}
