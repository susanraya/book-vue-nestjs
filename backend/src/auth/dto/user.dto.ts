/**
 * The signed-in or newly created person, as returned in API responses.
 */
import { ApiProperty } from "@nestjs/swagger";

export class UserDto {
  @ApiProperty({ description: "The account's unique identifier.", format: "uuid" })
  id!: string;

  @ApiProperty({ description: "The account's email address." })
  email!: string;
}
