/**
 * Handlers for Books.
 */
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
} from "@nestjs/swagger";

import { AuthenticatedRequest, SessionGuard } from "../auth/session.guard";
import { ErrorDto } from "../errors";
import { BooksService } from "./books.service";
import { BookDto } from "./dto/book.dto";
import { CreateBookDto } from "./dto/create-book.dto";
import { UpdateBookDto } from "./dto/update-book.dto";

@Controller()
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  /** Add a book; title and author required, max 255 chars. Rejects when the shelf is full. */
  @ApiOperation({
    operationId: "post_shelves_shelfid_books",
    summary:
      "Add a book; title and author required, max 255 chars. Rejects when the shelf is full.",
  })
  @ApiParam({ name: "shelfId", type: String })
  @ApiBearerAuth()
  @ApiCreatedResponse({ type: BookDto })
  @ApiNotFoundResponse({
    type: ErrorDto,
    description: "No shelf with this id exists for the signed-in person.",
  })
  @UseGuards(SessionGuard)
  @Post("/shelves/:shelfId/books")
  postShelvesByShelfidBooks(
    @Req() request: AuthenticatedRequest,
    @Param("shelfId") shelfId: string,
    @Body() body: CreateBookDto,
  ): Promise<BookDto> {
    return this.booksService.createForShelf(request.user.id, shelfId, body);
  }

  /** List a shelf's books newest-first with title, author and read status. */
  @ApiOperation({
    operationId: "get_shelves_shelfid_books",
    summary: "List a shelf's books newest-first with title, author and read status.",
  })
  @ApiParam({ name: "shelfId", type: String })
  @ApiBearerAuth()
  @ApiOkResponse({ type: BookDto, isArray: true })
  @ApiNotFoundResponse({
    type: ErrorDto,
    description: "No shelf with this id exists for the signed-in person.",
  })
  @UseGuards(SessionGuard)
  @Get("/shelves/:shelfId/books")
  getShelvesByShelfidBooks(
    @Req() request: AuthenticatedRequest,
    @Param("shelfId") shelfId: string,
  ): Promise<BookDto[]> {
    return this.booksService.listForShelf(request.user.id, shelfId);
  }

  /** Edit title/author, toggle read status, or move to another owned shelf. Not-found if not owned; shelf-is-full if target full. */
  @ApiOperation({
    operationId: "patch_books_by_bookid",
    summary:
      "Edit title/author, toggle read status, or move to another owned shelf. Not-found if not owned; shelf-is-full if target full.",
  })
  @ApiBearerAuth()
  @ApiOkResponse({ type: BookDto })
  @ApiNotFoundResponse({
    type: ErrorDto,
    description: "No book with this id exists for the signed-in person.",
  })
  @UseGuards(SessionGuard)
  @Patch("/books/:bookId")
  patchBooksByBookid(
    @Req() request: AuthenticatedRequest,
    @Param("bookId") bookId: string,
    @Body() body: UpdateBookDto,
  ): Promise<BookDto> {
    return this.booksService.update(request.user.id, bookId, body);
  }

  /** Delete a book. Not-found if not owned. */
  @ApiOperation({
    operationId: "delete_books_by_bookid",
    summary: "Delete a book. Not-found if not owned.",
  })
  @ApiParam({
    name: "bookId",
    type: String,
  })
  @ApiBearerAuth()
  @ApiNoContentResponse({ description: "The book was deleted." })
  @ApiNotFoundResponse({
    type: ErrorDto,
    description: "No book with this id exists for the signed-in person.",
  })
  @UseGuards(SessionGuard)
  @HttpCode(204)
  @Delete("/books/:bookId")
  deleteBooksByBookid(
    @Req() request: AuthenticatedRequest,
    @Param("bookId") bookId: string,
  ): Promise<void> {
    return this.booksService.remove(request.user.id, bookId);
  }
}
