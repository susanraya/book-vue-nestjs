/**
 * Handlers for Shelves.
 */
import { Body, Controller, Post, Req, UseGuards } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOperation,
} from "@nestjs/swagger";

import { AuthenticatedRequest, SessionGuard } from "../auth/session.guard";
import { ErrorDto } from "../errors";
import { CreateShelfDto } from "./dto/create-shelf.dto";
import { ShelfDto } from "./dto/shelf.dto";
import { ShelvesService } from "./shelves.service";

@Controller()
export class ShelvesController {
  constructor(private readonly shelvesService: ShelvesService) {}

  /** Create a shelf; name max 100 chars, unique per person. */
  @ApiOperation({
    operationId: "post_shelves",
    summary: "Create a shelf; name max 100 chars, unique per person.",
  })
  @ApiBearerAuth()
  @ApiCreatedResponse({ type: ShelfDto })
  @ApiConflictResponse({ type: ErrorDto, description: "A shelf with this name already exists." })
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: "The name is missing, empty, or longer than 100 characters.",
  })
  @UseGuards(SessionGuard)
  @Post("/shelves")
  postShelves(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateShelfDto,
  ): Promise<ShelfDto> {
    return this.shelvesService.create(request.user.id, body);
  }
}
