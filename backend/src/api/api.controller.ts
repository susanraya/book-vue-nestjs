/**
 * Handlers for API.
 *
 * Endpoints the approved API spec declares without naming a component that owns them.
 */
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import { BookDto } from "../books/dto/book.dto";
import { AuthenticatedRequest, extractBearerToken, SessionGuard } from "../auth/session.guard";
import { SessionService } from "../auth/session.service";
import { ErrorDto } from "../errors";
import { AddBookDto } from "./dto/add-book.dto";
import { LogoutResponseDto } from "./dto/logout-response.dto";
import { ShelfBooksService } from "./shelf-books.service";

@Controller()
export class ApiController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly shelfBooksService: ShelfBooksService,
  ) {}

  /** Revoke the current session on the server. */
  @ApiOperation({
    operationId: "post_auth_logout",
    summary: "Revoke the current session on the server.",
  })
  @ApiBearerAuth()
  @ApiOkResponse({ type: LogoutResponseDto })
  @ApiUnauthorizedResponse({
    type: ErrorDto,
    description: "No valid session token was presented.",
  })
  @UseGuards(SessionGuard)
  @HttpCode(200)
  @Post("/auth/logout")
  postAuthLogout(@Req() request: AuthenticatedRequest): Promise<LogoutResponseDto> {
    return this.sessionService.revoke(extractBearerToken(request));
  }

  /** Delete a shelf and cascade-remove its books. Not-found if not owned. */
  @ApiOperation({
    operationId: "delete_shelves_by_shelfid",
    summary: "Delete a shelf and cascade-remove its books. Not-found if not owned.",
  })
  @ApiParam({
    name: "shelfId",
    type: String,
  })
  @ApiBearerAuth()
  @ApiOkResponse({ description: "The shelf was deleted." })
  @ApiNotFoundResponse({
    type: ErrorDto,
    description: "No shelf with this id exists for the signed-in person.",
  })
  @ApiUnauthorizedResponse({
    type: ErrorDto,
    description: "No valid session token was presented.",
  })
  @UseGuards(SessionGuard)
  @HttpCode(200)
  @Delete("/shelves/:shelfId")
  deleteShelvesByShelfid(
    @Req() request: AuthenticatedRequest,
    @Param("shelfId") shelfId: string,
  ): Promise<void> {
    return this.shelfBooksService.remove(request.user.id, shelfId);
  }

  /** List a shelf's books newest-first with title, author and read status. */
  @ApiOperation({
    operationId: "get_shelves_by_shelfid_books",
    summary: "List a shelf's books newest-first with title, author and read status.",
  })
  @ApiParam({
    name: "shelfId",
    type: String,
  })
  @ApiBearerAuth()
  @ApiOkResponse({ type: BookDto, isArray: true })
  @ApiNotFoundResponse({
    type: ErrorDto,
    description: "No shelf with this id exists for the signed-in person.",
  })
  @ApiUnauthorizedResponse({
    type: ErrorDto,
    description: "No valid session token was presented.",
  })
  @UseGuards(SessionGuard)
  @Get("/shelves/:shelfId/books")
  getShelvesByShelfidBooks(
    @Req() request: AuthenticatedRequest,
    @Param("shelfId") shelfId: string,
  ): Promise<BookDto[]> {
    return this.shelfBooksService.list(request.user.id, shelfId);
  }

  /** Add a book; title and author required, max 255 chars. Rejects when the shelf is full. */
  @ApiOperation({
    operationId: "post_shelves_by_shelfid_books",
    summary:
      "Add a book; title and author required, max 255 chars. Rejects when the shelf is full.",
  })
  @ApiParam({
    name: "shelfId",
    type: String,
  })
  @ApiBearerAuth()
  @ApiCreatedResponse({ type: BookDto })
  @ApiNotFoundResponse({
    type: ErrorDto,
    description: "No shelf with this id exists for the signed-in person.",
  })
  @ApiUnauthorizedResponse({
    type: ErrorDto,
    description: "No valid session token was presented.",
  })
  @UseGuards(SessionGuard)
  @Post("/shelves/:shelfId/books")
  postShelvesByShelfidBooks(
    @Req() request: AuthenticatedRequest,
    @Param("shelfId") shelfId: string,
    @Body() body: AddBookDto,
  ): Promise<BookDto> {
    return this.shelfBooksService.add(request.user.id, shelfId, body);
  }
}
