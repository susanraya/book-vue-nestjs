/**
 * Handlers for Books.
 */
import { Body, Controller, Param, Patch, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiNotFoundResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger";

import { AuthenticatedRequest, SessionGuard } from "../auth/session.guard";
import { ErrorDto } from "../errors";
import { BooksService } from "./books.service";
import { BookDto } from "./dto/book.dto";
import { UpdateBookDto } from "./dto/update-book.dto";

@Controller()
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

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
}
