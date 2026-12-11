/**
 * Request body of POST /auth/login.
 */
import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, IsString } from "class-validator";

export class LoginDto {
  @ApiProperty({ description: "The account's email address.", example: "newuser@example.com" })
  @IsEmail({}, { message: "email must be a valid email address" })
  @IsNotEmpty({ message: "email is required" })
  email!: string;

  @ApiProperty({ description: "The account's password.", example: "Tr0ub4dor&3" })
  @IsString()
  @IsNotEmpty({ message: "password is required" })
  password!: string;
}
