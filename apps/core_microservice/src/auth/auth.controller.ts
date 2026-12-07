import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiKeyGuard } from "./internal-api-key.guard.js";
import { CreateAccountDTO } from "./create-account.dto.js";
import { AccountService } from "./accounts.service.js";
import { SkipThrottle } from "@nestjs/throttler";

@Controller('internal/accounts')
@UseGuards(ApiKeyGuard)
export class AuthController {

  constructor(private readonly accountService: AccountService) {}

  @SkipThrottle()
  @Post()
  createAccount(@Body() dto: CreateAccountDTO) {
    return this.accountService.create(dto);
  }
}