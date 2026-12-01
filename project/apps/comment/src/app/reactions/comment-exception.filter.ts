import { Catch, HttpStatus } from '@nestjs/common';
import {
  DomainExceptionFilter,
  RelatedServiceUnavailableError,
} from '@project/shared-core';
import {
  CommentForbiddenError,
  CommentNotFoundError,
  CommentPostNotFoundError,
} from './comment.errors';

const COMMENT_EXCEPTION_RULES = [
  { error: CommentNotFoundError, status: HttpStatus.NOT_FOUND },
  { error: CommentPostNotFoundError, status: HttpStatus.NOT_FOUND },
  { error: CommentForbiddenError, status: HttpStatus.FORBIDDEN },
  {
    error: RelatedServiceUnavailableError,
    status: HttpStatus.SERVICE_UNAVAILABLE,
  },
];

@Catch(...COMMENT_EXCEPTION_RULES.map((rule) => rule.error))
export class CommentExceptionFilter extends DomainExceptionFilter {
  constructor() {
    super(COMMENT_EXCEPTION_RULES);
  }
}
