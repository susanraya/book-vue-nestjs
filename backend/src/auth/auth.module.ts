import { Module } from "@nestjs/common";

import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { SessionGuard } from "./session.guard";
import { SessionService } from "./session.service";

/** Auth. */
@Module({
  controllers: [AuthController],
  providers: [AuthService, SessionGuard, SessionService],
  exports: [AuthService, SessionGuard, SessionService],
})
export class AuthModule {}
