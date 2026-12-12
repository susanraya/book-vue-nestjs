/**
 * The root module of the API for book vue nestjs.
 *
 * Generated from the approved architecture: one feature module per component that owns
 * endpoints, each with a controller holding one handler per endpoint the API spec
 * declares. Every generated handler is a stub that returns a placeholder, so the service
 * starts and passes its tests before a single handler is implemented.
 */
import { Module } from "@nestjs/common";

import { ApiModule } from "./api/api.module";
import { AuthModule } from "./auth/auth.module";
import { BooksModule } from "./books/books.module";
import { HealthController } from "./health.controller";
import { ShelvesModule } from "./shelves/shelves.module";

@Module({
  // ShelvesModule and BooksModule come before ApiModule: both declare real handlers for
  // paths (GET /shelves, GET/POST /shelves/{shelfId}/books) that ApiModule still only
  // scaffolds as stubs, and Nest registers routes in import order, so the real handler
  // must be reachable before the leftover stub for the same path.
  imports: [AuthModule, ShelvesModule, BooksModule, ApiModule],
  controllers: [HealthController],
})
export class AppModule {}
