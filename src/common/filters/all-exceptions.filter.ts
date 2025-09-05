// filters/all-exceptions.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { Response, Request } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';

    // Type narrowing: check if exception is QueryFailedError
    if (exception instanceof QueryFailedError) {
      const error = exception as QueryFailedError & {
        driverError?: { code?: string; detail?: string; routine?: string };
      };
      status = HttpStatus.BAD_REQUEST;
      message = error.driverError?.detail ?? exception.message;

      // Logger
      this.logger.error({
        type: 'DatabaseError',
        message: message,
        path: request.url,
        method: request.method,
      });

      return response.status(status).json({
        success: false,
        statusCode: status,
        timestamp: new Date().toISOString(),
        path: request.url,
        error: 'Database Error',
        message,
      });
    }

    // Check if exception is HttpException
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      // TypeScript safe access
      message =
        typeof res === 'string'
          ? res
          : ((res as { message?: string }).message ?? exception.message);

      this.logger.error({
        type: 'HttpException',
        message,
        path: request.url,
        method: request.method,
      });

      return response.status(status).json({
        success: false,
        statusCode: status,
        timestamp: new Date().toISOString(),
        path: request.url,
        error: 'Http Error',
        message,
      });
    }

    // For unknown exceptions
    const unknownError = exception as Error; // safe cast
    message = unknownError.message ?? 'Internal server error';

    this.logger.error({
      type: 'UnknownError',
      message,
      path: request.url,
      method: request.method,
      stack: unknownError.stack,
    });

    return response.status(status).json({
      success: false,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      error: 'Internal Server Error',
      message,
    });
  }
}
