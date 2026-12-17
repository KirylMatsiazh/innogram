import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from "@nestjs/common";
import { ApiKeyGuard } from "./internal-api-key.guard.js";
import { CreateAccountDTO } from "./create-account.dto.js";
import { AccountService } from "./accounts.service.js";
import { SkipThrottle } from "@nestjs/throttler";
import { ByEmailDTO } from "./by-email.dto.js";
import { ByProviderDTO } from "./by-provider.dto.js";
import { Public } from "./public.decorator.js";

@Public()
@Controller('internal/accounts')
@UseGuards(ApiKeyGuard)
@SkipThrottle()
export class AuthController {

  constructor(private readonly accountService: AccountService) {}

  @Post()
  createAccount(@Body() dto: CreateAccountDTO) {
    return this.accountService.create(dto);
  }

  @Get('by-email')
  findByEmail(@Query() query: ByEmailDTO){
    return this.accountService.findByEmail(query.email);
  }

  @Get('by-provider')
  findByProvider(@Query() query: ByProviderDTO){
    return this.accountService.findByProvider(query.provider, query.providerId);
  }

  @Get(':userId')
  findById(@Param('userId', ParseUUIDPipe) userId: string){
    return this.accountService.findById(userId);
  }
}