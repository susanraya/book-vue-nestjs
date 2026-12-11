/**
 * Handlers for Auth.
 *
 * Every handler is a stub returning a placeholder. The shape comes from the approved
 * API spec; the behaviour does not exist yet.
 */
import { Body, Controller, Post } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOperation,
} from "@nestjs/swagger";

import { ErrorDto } from "../errors";
import { AuthService } from "./auth.service";
import { SignupResponseDto } from "./dto/signup-response.dto";
import { SignupDto } from "./dto/signup.dto";

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** Create an account with email and password; rejects a duplicate email or invalid input. */
  @ApiOperation({
    operationId: "post_auth_signup",
    summary:
      "Create an account with email and password; rejects a duplicate email or invalid input.",
  })
  @ApiCreatedResponse({ type: SignupResponseDto })
  @ApiConflictResponse({ type: ErrorDto, description: "The email address is already registered." })
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: "The email or password is missing or the email is malformed.",
  })
  @Post("/auth/signup")
  postAuthSignup(@Body() body: SignupDto): Promise<SignupResponseDto> {
    return this.authService.signup(body);
  }
}
