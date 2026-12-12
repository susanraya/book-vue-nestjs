/**
 * Request body of PATCH /shelves/{shelfId}.
 */
import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class RenameShelfDto {
  @ApiProperty({
    description: "The shelf's new name, 100 characters or fewer, unique per person.",
    example: "Favourites",
  })
  @IsString()
  @IsNotEmpty({ message: "name is required" })
  @MaxLength(100, { message: "name must be 100 characters or fewer" })
  name!: string;
}
