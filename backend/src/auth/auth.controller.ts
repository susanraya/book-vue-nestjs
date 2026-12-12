/**
 * Handlers for Auth.
 *
 * Every handler is a stub returning a placeholder. The shape comes from the approved
 * API spec; the behaviour does not exist yet.
 */
import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import { ErrorDto } from "../errors";
import { AuthService } from "./auth.service";
import { LoginResponseDto } from "./dto/login-response.dto";
import { LoginDto } from "./dto/login.dto";
import { SignupResponseDto } from "./dto/signup-response.dto";
import { SignupDto } from "./dto/signup.dto";
import { UserDto } from "./dto/user.dto";
import { AuthenticatedRequest, SessionGuard } from "./session.guard";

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

  /** Sign in; returns an opaque session token in the body. One generic message on failure. */
  @ApiOperation({
    operationId: "post_auth_login",
    summary:
      "Sign in; returns an opaque session token in the body. One generic message on failure.",
  })
  @ApiOkResponse({ type: LoginResponseDto })
  @ApiUnauthorizedResponse({
    type: ErrorDto,
    description: "The email address is not registered or the password is incorrect.",
  })
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: "The email or password is missing or the email is malformed.",
  })
  @HttpCode(200)
  @Post("/auth/login")
  postAuthLogin(@Body() body: LoginDto): Promise<LoginResponseDto> {
    return this.authService.login(body);
  }

  /** Return the signed-in person; used by the SPA to gate views. */
  @ApiOperation({
    operationId: "get_me",
    summary: "Return the signed-in person; used by the SPA to gate views.",
  })
  @ApiBearerAuth()
  @ApiOkResponse({ type: UserDto })
  @ApiUnauthorizedResponse({
    type: ErrorDto,
    description: "No valid session token was presented.",
  })
  @UseGuards(SessionGuard)
  @Get("/me")
  getMe(@Req() request: AuthenticatedRequest): UserDto {
    return request.user;
  }
}
