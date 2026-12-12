/**
 * Request body of POST /shelves/{shelfId}/books.
 */
import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class AddBookDto {
  @ApiProperty({ description: "The book's title, 255 characters or fewer.", example: "Dune" })
  @IsString()
  @IsNotEmpty({ message: "title is required" })
  @MaxLength(255, { message: "title must be 255 characters or fewer" })
  title!: string;

  @ApiProperty({
    description: "The book's author, 255 characters or fewer.",
    example: "Frank Herbert",
  })
  @IsString()
  @IsNotEmpty({ message: "author is required" })
  @MaxLength(255, { message: "author must be 255 characters or fewer" })
  author!: string;
}
