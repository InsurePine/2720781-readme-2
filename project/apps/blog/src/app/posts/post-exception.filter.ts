import { Catch, HttpStatus } from '@nestjs/common';
import {
  DomainExceptionFilter,
  RelatedServiceUnavailableError,
} from '@project/shared-core';
import {
  PostAlreadyRepostedError,
  PostForbiddenError,
  PostNotFoundError,
} from './post.errors';

const POST_EXCEPTION_RULES = [
  { error: PostNotFoundError, status: HttpStatus.NOT_FOUND },
  { error: PostForbiddenError, status: HttpStatus.FORBIDDEN },
  { error: PostAlreadyRepostedError, status: HttpStatus.CONFLICT },
  {
    error: RelatedServiceUnavailableError,
    status: HttpStatus.SERVICE_UNAVAILABLE,
  },
];

@Catch(...POST_EXCEPTION_RULES.map((rule) => rule.error))
export class PostExceptionFilter extends DomainExceptionFilter {
  constructor() {
    super(POST_EXCEPTION_RULES);
  }
}
