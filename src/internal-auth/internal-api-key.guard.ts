import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Request } from "express";

@Injectable()
export class InternalApiKeyGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    if (request.path.startsWith("/health")) {
      return true;
    }

    const configuredKey = this.configService.get<string>("INTERNAL_API_KEY");
    const incomingKey = request.header("x-internal-api-key");

    if (!configuredKey || incomingKey !== configuredKey) {
      throw new UnauthorizedException("Invalid internal API key");
    }

    return true;
  }
}
