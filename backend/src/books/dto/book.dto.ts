/**
 * A book, as returned in API responses.
 */
import { ApiProperty } from "@nestjs/swagger";

export class BookDto {
  @ApiProperty({ description: "The book's unique identifier.", format: "uuid" })
  id!: string;

  @ApiProperty({ description: "The book's title." })
  title!: string;

  @ApiProperty({ description: "The book's author." })
  author!: string;

  @ApiProperty({ description: "The id of the shelf this book is on.", format: "uuid" })
  shelfId!: string;

  @ApiProperty({ description: "Whether the book is marked as read." })
  read!: boolean;

  @ApiProperty({
    description: "The date the book was marked read, or null when it has none recorded.",
    type: String,
    format: "date",
    nullable: true,
  })
  readDate!: string | null;
}
