/**
 * Response body of POST /auth/login.
 *
 * Carries the opaque session token a signed-in person uses on later requests
 * (as a bearer token), alongside the account it belongs to.
 */
import { ApiProperty } from "@nestjs/swagger";

import { UserDto } from "./user.dto";

export class LoginResponseDto {
  @ApiProperty({ description: "An opaque session token to use on later authenticated requests." })
  token!: string;

  @ApiProperty({ description: "The account that signed in.", type: UserDto })
  user!: UserDto;
}
