/**
 * A shelf, as returned in API responses.
 */
import { ApiProperty } from "@nestjs/swagger";

export class ShelfDto {
  @ApiProperty({ description: "The shelf's unique identifier.", format: "uuid" })
  id!: string;

  @ApiProperty({ description: "The shelf's name." })
  name!: string;
}
