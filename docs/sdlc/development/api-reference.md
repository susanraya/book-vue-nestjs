# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| POST | /auth/login | postAuthLogin | `backend/src/auth/auth.controller.ts:64` | — |
| POST | /auth/logout | postAuthLogout | `backend/src/api/api.controller.ts:55` | — |
| POST | /auth/signup | postAuthSignup | `backend/src/auth/auth.controller.ts:43` | — |
| DELETE | /books/{bookId} | deleteBooksByBookid | `backend/src/books/books.controller.ts:120` | — |
| PATCH | /books/{bookId} | patchBooksByBookid | `backend/src/books/books.controller.ts:94` | — |
| GET | /health | health | `backend/src/health.controller.ts:6` | — |
| GET | /me | getMe | `backend/src/auth/auth.controller.ts:81` | — |
| GET | /shelves | getShelves | `backend/src/shelves/shelves.controller.ts:60` | — |
| POST | /shelves | postShelves | `backend/src/shelves/shelves.controller.ts:40` | — |
| DELETE | /shelves/{shelfId} | deleteShelvesByShelfid | `backend/src/api/api.controller.ts:81` | — |
| PATCH | /shelves/{shelfId} | patchShelvesShelfId | `backend/src/shelves/shelves.controller.ts:82` | — |
| GET | /shelves/{shelfId}/books | getShelvesByShelfidBooks | `backend/src/api/api.controller.ts:109` | — |
| GET | /shelves/{shelfId}/books | getShelvesByShelfidBooks | `backend/src/books/books.controller.ts:73` | — |
| POST | /shelves/{shelfId}/books | postShelvesByShelfidBooks | `backend/src/api/api.controller.ts:138` | — |
| POST | /shelves/{shelfId}/books | postShelvesByShelfidBooks | `backend/src/books/books.controller.ts:51` | — |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
_Code matches the designed API._
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `e260265`
<!-- sdlc:auto:end source -->
