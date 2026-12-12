/**
 * Handlers for Shelves.
 */
import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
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

  /** List the signed-in person's own shelves by name. */
  @ApiOperation({
    operationId: "get_shelves",
    summary: "List the signed-in person's own shelves by name.",
  })
  @ApiBearerAuth()
  @ApiOkResponse({ type: ShelfDto, isArray: true })
  @ApiUnauthorizedResponse({
    type: ErrorDto,
    description: "A valid session is required to access this resource.",
  })
  @UseGuards(SessionGuard)
  @Get("/shelves")
  getShelves(@Req() request: AuthenticatedRequest): Promise<ShelfDto[]> {
    return this.shelvesService.list(request.user.id);
  }
}
