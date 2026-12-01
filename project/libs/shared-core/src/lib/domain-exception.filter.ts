import { HttpStatus } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { STATUS_CODES } from 'node:http';

interface ExceptionRule {
  error: new (...parameters: never[]) => Error;
  status: HttpStatus;
}

export class DomainExceptionFilter implements ExceptionFilter {
  constructor(private readonly rules: readonly ExceptionRule[]) {}

  catch(error: Error, host: ArgumentsHost) {
    const statusCode =
      this.rules.find((rule) => error instanceof rule.error)?.status ??
      HttpStatus.INTERNAL_SERVER_ERROR;

    host.switchToHttp().getResponse().status(statusCode).json({
      statusCode,
      message: error.message,
      error: STATUS_CODES[statusCode],
    });
  }
}
