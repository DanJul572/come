import type { ApiErrorBody, ApiErrorCode, ApiErrorDetail } from "@come/shared";
import type { ErrorRequestHandler, RequestHandler, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors/AppError";
import { logger, serializeError } from "../lib/logger";

function sendError(
  res: Response,
  status: number,
  code: ApiErrorCode,
  message: string,
  details?: ApiErrorDetail[],
  meta?: Record<string, unknown>,
): void {
  const body: ApiErrorBody = { error: { code, message, ...(details ? { details } : {}), ...(meta ? { meta } : {}) } };
  res.status(status).json(body);
}

/** Converts Zod issues into the API's `details` format, e.g. { path: "newPassword", message: "..." }. */
function zodDetails(error: ZodError): ApiErrorDetail[] {
  return error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
}

/** express.json() (body-parser) marks its own errors with a `type` field. */
function bodyParserErrorType(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "type" in error) {
    const type = (error as { type: unknown }).type;
    return typeof type === "string" ? type : undefined;
  }
  return undefined;
}

/**
 * The single place that turns errors into HTTP responses. Controllers and services
 * simply `throw`; Express 5 forwards errors from async handlers here automatically.
 */
export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  // If part of the response was already sent, Express must close the connection itself.
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    sendError(res, error.status, error.code, error.message, error.details, error.meta);
    return;
  }

  if (error instanceof ZodError) {
    sendError(res, 422, "VALIDATION_ERROR", "Data tidak valid", zodDetails(error));
    return;
  }

  const parserErrorType = bodyParserErrorType(error);
  if (parserErrorType === "entity.parse.failed") {
    sendError(res, 400, "INVALID_JSON", "Format JSON tidak valid");
    return;
  }
  if (parserErrorType === "entity.too.large") {
    sendError(res, 413, "PAYLOAD_TOO_LARGE", "Data yang dikirim terlalu besar");
    return;
  }

  // Unknown error = bug. Log the details for developers, but never send them to the
  // client (stack traces can reveal internals).
  logger.error("Unhandled error", { method: req.method, path: req.originalUrl, ...serializeError(error) });
  sendError(res, 500, "INTERNAL_ERROR", "Terjadi kesalahan pada server");
};

/** Placed after all /api routes: an unknown endpoint returns JSON, not Express's HTML page. */
export const apiNotFoundHandler: RequestHandler = (_req, res) => {
  sendError(res, 404, "NOT_FOUND", "Endpoint tidak ditemukan");
};
