/**
 * Response body of POST /auth/logout.
 *
 * Confirms that the caller's session has been revoked.
 */
import { ApiProperty } from "@nestjs/swagger";

export class LogoutResponseDto {
  @ApiProperty({ description: "Confirms the session has been revoked." })
  success!: boolean;
}
