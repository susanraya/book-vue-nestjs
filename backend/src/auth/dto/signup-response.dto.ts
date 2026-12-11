/**
 * Response body of POST /auth/signup.
 *
 * The new account is always included. `token` is present when the person is signed in
 * immediately; when it is absent, the person should proceed to the sign-in page.
 */
import { ApiProperty } from "@nestjs/swagger";

import { UserDto } from "./user.dto";

export class SignupResponseDto {
  @ApiProperty({ description: "The account that was created.", type: UserDto })
  user!: UserDto;

  @ApiProperty({
    description: "An opaque session token, present when the new account is signed in immediately.",
    required: false,
  })
  token?: string;
}
