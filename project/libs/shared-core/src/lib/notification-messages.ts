import { plainToInstance, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsISO8601,
  IsInt,
  IsMongoId,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
  validateSync,
} from 'class-validator';

export const NotificationEvent = {
  SendQueued: 'notify.email.send',
  UsersRequest: 'notify.users.snapshot',
  UsersPage: 'notify.users.snapshot.page',
  PostsRequest: 'notify.posts.snapshot',
  PostsPage: 'notify.posts.snapshot.page',
  Continue: 'notify.digest.continue',
} as const;

export class InvalidBrokerMessageError extends Error {}

export class RunMessage {
  @IsUUID('4')
  runId!: string;
}

class SnapshotRequest extends RunMessage {
  @IsInt()
  @Min(1)
  @Max(1000)
  limit!: number;
}

export class UsersSnapshotRequest extends SnapshotRequest {
  @ValidateIf((_object, value) => value !== undefined)
  @Length(1, 200)
  after?: string;
}

export class PostsSnapshotRequest extends SnapshotRequest {
  @ValidateIf((_object, value) => value !== undefined)
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(/T.*(?:Z|[+-]\d{2}:\d{2})$/)
  from?: string;

  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(/T.*(?:Z|[+-]\d{2}:\d{2})$/)
  to!: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Length(1, 200)
  after?: string;
}

export class MailingRecipient {
  @IsMongoId()
  id!: string;

  @IsEmail()
  email!: string;
}

export class MailingPublication {
  @IsUUID('4')
  id!: string;

  @IsString()
  @Length(1, 1000)
  title!: string;

  @IsISO8601({ strict: true, strictSeparator: true })
  publishedAt!: string;
}

export class UsersSnapshotPage extends RunMessage {
  @ValidateIf((_object, value) => value !== undefined)
  @Length(1, 200)
  after?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Length(1, 200)
  nextAfter?: string;

  @IsArray()
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => MailingRecipient)
  items!: MailingRecipient[];
}

export class PostsSnapshotPage extends RunMessage {
  @ValidateIf((_object, value) => value !== undefined)
  @Length(1, 200)
  after?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Length(1, 200)
  nextAfter?: string;

  @IsArray()
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => MailingPublication)
  items!: MailingPublication[];
}

export function parseBrokerMessage<T extends object>(
  dto: new () => T,
  payload: unknown,
): T {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload))
    throw new InvalidBrokerMessageError('Ожидается объект сообщения');
  const value = plainToInstance(dto, payload);
  if (
    validateSync(value, {
      whitelist: true,
      forbidNonWhitelisted: true,
      validationError: { target: false, value: false },
    }).length
  )
    throw new InvalidBrokerMessageError('Некорректное сообщение');
  return value;
}
