/**
 * The API's error body and the error codes its endpoints return.
 *
 * One shared DTO describes every error response; each endpoint cites the codes it can
 * return so the generated client and its callers know what to expect.
 */
import { ApiProperty } from "@nestjs/swagger";

export class ErrorDto {
  @ApiProperty({ description: "A stable machine-readable error code." })
  code!: string;

  @ApiProperty({ description: "A short, human-readable message describing the error." })
  message!: string;
}

export const EMAIL_ALREADY_REGISTERED = {
  status: 409,
  code: "EMAIL_ALREADY_REGISTERED",
  message: "An account with this email address already exists.",
};

export const VALIDATION_ERROR = {
  status: 400,
  code: "VALIDATION_ERROR",
  message: "The request is missing required fields or contains invalid values.",
};

export const INVALID_CREDENTIALS = {
  status: 401,
  code: "INVALID_CREDENTIALS",
  message: "The email address or password is incorrect.",
};

export const SHELF_NAME_TAKEN = {
  status: 409,
  code: "SHELF_NAME_TAKEN",
  message: "A shelf with this name already exists.",
};

export const SHELF_NOT_FOUND = {
  status: 404,
  code: "SHELF_NOT_FOUND",
  message: "No shelf with this id exists for the signed-in person.",
};

export const BOOK_NOT_FOUND = {
  status: 404,
  code: "BOOK_NOT_FOUND",
  message: "No book with this id exists for the signed-in person.",
};

export const UNAUTHORIZED = {
  status: 401,
  code: "UNAUTHORIZED",
  message: "A valid session is required to access this resource.",
};
