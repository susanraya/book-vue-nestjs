/**
 * Request body of PATCH /books/{bookId}.
 */
import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean, IsOptional } from "class-validator";

export class UpdateBookDto {
  @ApiProperty({
    description: "Set to true to mark the book read, or false to mark it unread.",
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  read?: boolean;
}
