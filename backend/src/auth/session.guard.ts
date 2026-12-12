/**
 * Resolves the signed-in person from the `Authorization: Bearer <token>` header and
 * attaches it to the request as `request.user`; rejects with UNAUTHORIZED when the
 * token is missing or does not name a live session.
 */
import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import type { Request } from "express";

import { AuthService } from "./auth.service";
import { UserDto } from "./dto/user.dto";

export interface AuthenticatedRequest extends Request {
  user: UserDto;
}

/** The bearer token from the `Authorization` header, or undefined when it is absent. */
export function extractBearerToken(request: Request): string | undefined {
  const header = request.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  return scheme?.toLowerCase() === "bearer" ? token : undefined;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    request.user = await this.authService.userForToken(extractBearerToken(request));
    return true;
  }
}
