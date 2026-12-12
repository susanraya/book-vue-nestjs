import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module";
import { ApiController } from "./api.controller";
import { ShelfBooksService } from "./shelf-books.service";

/** API. */
@Module({
  imports: [AuthModule],
  controllers: [ApiController],
  providers: [ShelfBooksService],
})
export class ApiModule {}
