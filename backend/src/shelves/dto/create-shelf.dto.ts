/**
 * Request body of POST /shelves.
 */
import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class CreateShelfDto {
  @ApiProperty({
    description: "The shelf's name, 100 characters or fewer, unique per person.",
    example: "To Read",
  })
  @IsString()
  @IsNotEmpty({ message: "name is required" })
  @MaxLength(100, { message: "name must be 100 characters or fewer" })
  name!: string;
}
