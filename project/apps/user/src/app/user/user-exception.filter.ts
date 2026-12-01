import { Catch, HttpStatus } from '@nestjs/common';
import { DomainExceptionFilter } from '@project/shared-core';
import {
  EmailAlreadyExistsError,
  InvalidCredentialsError,
  InvalidPasswordError,
  InvalidRefreshTokenError,
  UserNotFoundError,
} from './user.errors';

const USER_EXCEPTION_RULES = [
  { error: UserNotFoundError, status: HttpStatus.NOT_FOUND },
  { error: EmailAlreadyExistsError, status: HttpStatus.CONFLICT },
  { error: InvalidCredentialsError, status: HttpStatus.UNAUTHORIZED },
  { error: InvalidPasswordError, status: HttpStatus.UNAUTHORIZED },
  { error: InvalidRefreshTokenError, status: HttpStatus.UNAUTHORIZED },
];

@Catch(...USER_EXCEPTION_RULES.map((rule) => rule.error))
export class UserExceptionFilter extends DomainExceptionFilter {
  constructor() {
    super(USER_EXCEPTION_RULES);
  }
}
