/**
 * Request body of POST /auth/signup.
 */
import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, IsString } from "class-validator";

export class SignupDto {
  @ApiProperty({ description: "The new account's email address.", example: "newuser@example.com" })
  @IsEmail({}, { message: "email must be a valid email address" })
  @IsNotEmpty({ message: "email is required" })
  email!: string;

  @ApiProperty({
    description: "The new account's password, stored only as a hash.",
    example: "Tr0ub4dor&3",
  })
  @IsString()
  @IsNotEmpty({ message: "password is required" })
  password!: string;
}
