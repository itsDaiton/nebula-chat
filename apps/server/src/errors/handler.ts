import type { FastifyReply, FastifyRequest } from 'fastify';
import { RequestValidationError } from 'fastify-zod-openapi';
import {
  AppError,
  ConflictError,
  ERROR_MESSAGE,
  errorCodeForStatus,
  isAppError,
  ValidationError,
} from '@nebula-chat/errors';
import type { ErrorCode } from '@nebula-chat/errors';
import { componentLogger, logEvent } from '@nebula-chat/otel';
import { recordErrorType } from '@server/errors/requestErrorType';
import { requestPath } from '@server/utils/http/requestPath';

// PostgreSQL constraint violations give the client a safe message; the driver error rides along as the AppError's `cause`.
const PG_ERRORS: Readonly<Record<string, (cause: Error) => AppError>> = {
  '23505': (cause) =>
    new ConflictError('A record with the same unique value already exists.', { cause }),
  '23503': (cause) => new ConflictError('A related record could not be found.', { cause }),
  '23502': (cause) => new ValidationError('Missing required data for this operation.', { cause }),
  '23514': (cause) =>
    new ValidationError('Provided data did not satisfy a required rule.', { cause }),
};

const isErrorStatus = (value: unknown): value is number =>
  typeof value === 'number' && value >= 400 && value <= 599;

/** The error status a thrown value carries itself, as Fastify's own errors do. */
const ownStatus = (err: Error): number | undefined => {
  const { statusCode, status } = err as { statusCode?: unknown; status?: unknown };
  return [statusCode, status].find(isErrorStatus);
};

/**
 * A request that failed its route's Zod schema. Fastify wraps the failure in its
 * own FST_ERR_VALIDATION error, and the Zod issues ride along in `validation`.
 */
const isRequestValidationFailure = (err: Error): boolean => {
  const { validation } = err as { validation?: unknown };
  return (
    Array.isArray(validation) && validation.some((entry) => entry instanceof RequestValidationError)
  );
};

const pgMapper = (err: Error) => {
  const { code } = err as { code?: unknown };
  return typeof code === 'string' ? PG_ERRORS[code] : undefined;
};

const toAppError = (err: Error): AppError => {
  if (isAppError(err)) {
    return err;
  }
  if (isRequestValidationFailure(err)) {
    // The Zod message names schema paths and enum values; the client gets a fixed one.
    return new ValidationError(ERROR_MESSAGE.Validation, { cause: err });
  }
  const pgError = pgMapper(err);
  if (pgError) {
    return pgError(err);
  }
  // A framework error is classified by its status and answered with that code's fixed message.
  const frameworkCode = errorCodeForStatus(ownStatus(err) ?? 500);
  return new AppError(frameworkCode, ERROR_MESSAGE[frameworkCode], { cause: err });
};

const requestFailureFields = (
  err: unknown,
  req: FastifyRequest,
  errorType: ErrorCode,
  status: number,
) => ({
  err,
  'error.type': errorType,
  'http.request.method': req.method,
  'url.path': requestPath(req),
  'http.response.status_code': status,
});

/**
 * The one `error` line a failed request writes, `http.request.failed`. Exported
 * for a hijacked reply, which never reaches `errorHandler` but fails the same way.
 */
export const logRequestFailed = (
  err: unknown,
  req: FastifyRequest,
  reply: FastifyReply,
  errorType: ErrorCode,
  status: number,
): void => {
  logEvent(
    componentLogger(reply.log, 'http'),
    'error',
    'http.request.failed',
    requestFailureFields(err, req, errorType, status),
    `${req.method} ${requestPath(req)} failed · ${errorType}`,
  );
};

/**
 * Logs once, here: a 5xx as `http.request.failed`, a 4xx whose Zod or framework message was withheld as
 * `http.request.rejected` (`warn`); the code is always recorded for `http.request.completed`.
 */
export const errorHandler = (err: Error, req: FastifyRequest, reply: FastifyReply): void => {
  const appError = toAppError(err);
  // A framework error's own status (415, 503, …) is more precise than its code's.
  const status = ownStatus(err) ?? appError.status;
  recordErrorType(req, appError.code);

  if (status >= 500) {
    logRequestFailed(err, req, reply, appError.code, status);
  } else if (appError !== err && !pgMapper(err)) {
    logEvent(
      componentLogger(reply.log, 'http'),
      'warn',
      'http.request.rejected',
      requestFailureFields(err, req, appError.code, status),
      `${req.method} ${requestPath(req)} rejected · ${appError.code}`,
    );
  }

  reply.status(status).send(appError.toEnvelope());
};
