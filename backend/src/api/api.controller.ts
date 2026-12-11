/**
 * Handlers for API.
 *
 * Endpoints the approved API spec declares without naming a component that owns them.
 *
 * Every handler is a stub returning a placeholder. The shape comes from the approved
 * API spec; the behaviour does not exist yet.
 */
import { Controller, Delete, Get, Patch, Post } from "@nestjs/common";
import { ApiOperation, ApiParam } from "@nestjs/swagger";

import { notImplemented } from "../stubs";

@Controller()
export class ApiController {
  /** Sign in; returns an opaque session token in the body. One generic message on failure. */
  @ApiOperation({
    operationId: "post_auth_login",
    summary:
      "Sign in; returns an opaque session token in the body. One generic message on failure.",
  })
  @Post("/auth/login")
  postAuthLogin(): Record<string, string> {
    return notImplemented("POST /auth/login");
  }

  /** Revoke the current session on the server. */
  @ApiOperation({
    operationId: "post_auth_logout",
    summary: "Revoke the current session on the server.",
  })
  @Post("/auth/logout")
  postAuthLogout(): Record<string, string> {
    return notImplemented("POST /auth/logout");
  }

  /** Return the signed-in person; used by the SPA to gate views. */
  @ApiOperation({
    operationId: "get_me",
    summary: "Return the signed-in person; used by the SPA to gate views.",
  })
  @Get("/me")
  getMe(): Record<string, string> {
    return notImplemented("GET /me");
  }

  /** List the signed-in person's shelves. */
  @ApiOperation({
    operationId: "get_shelves",
    summary: "List the signed-in person's shelves.",
  })
  @Get("/shelves")
  getShelves(): Record<string, string> {
    return notImplemented("GET /shelves");
  }

  /** Create a shelf; name max 100 chars, unique per person. */
  @ApiOperation({
    operationId: "post_shelves",
    summary: "Create a shelf; name max 100 chars, unique per person.",
  })
  @Post("/shelves")
  postShelves(): Record<string, string> {
    return notImplemented("POST /shelves");
  }

  /** Rename a shelf; same name rules. Not-found if not owned. */
  @ApiOperation({
    operationId: "patch_shelves_by_shelfid",
    summary: "Rename a shelf; same name rules. Not-found if not owned.",
  })
  @ApiParam({
    name: "shelfId",
    type: String,
  })
  @Patch("/shelves/:shelfId")
  patchShelvesByShelfid(): Record<string, string> {
    return notImplemented("PATCH /shelves/{shelfId}");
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
  @Delete("/shelves/:shelfId")
  deleteShelvesByShelfid(): Record<string, string> {
    return notImplemented("DELETE /shelves/{shelfId}");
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
  @Get("/shelves/:shelfId/books")
  getShelvesByShelfidBooks(): Record<string, string> {
    return notImplemented("GET /shelves/{shelfId}/books");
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
  @Post("/shelves/:shelfId/books")
  postShelvesByShelfidBooks(): Record<string, string> {
    return notImplemented("POST /shelves/{shelfId}/books");
  }

  /** Edit title/author, toggle read status, or move to another owned shelf. Not-found if not owned; shelf-is-full if target full. */
  @ApiOperation({
    operationId: "patch_books_by_bookid",
    summary:
      "Edit title/author, toggle read status, or move to another owned shelf. Not-found if not owned; shelf-is-full if target full.",
  })
  @ApiParam({
    name: "bookId",
    type: String,
  })
  @Patch("/books/:bookId")
  patchBooksByBookid(): Record<string, string> {
    return notImplemented("PATCH /books/{bookId}");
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
  @Delete("/books/:bookId")
  deleteBooksByBookid(): Record<string, string> {
    return notImplemented("DELETE /books/{bookId}");
  }
}
