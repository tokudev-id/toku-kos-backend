import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { SaasService } from './saas.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('SaaS Billing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('saas')
export class SaasController {
  constructor(private readonly saasService: SaasService) {}

  @Get('plans')
  @ApiOperation({ summary: 'Get all available subscription plans' })
  getPlans() {
    return this.saasService.getPlans();
  }

  @Get('subscription')
  @ApiOperation({ summary: 'Get current owner subscription' })
  getSubscription(@Request() req: any) {
    return this.saasService.getActiveSubscription(req.user.id);
  }

  @Post('subscription/upgrade')
  @ApiOperation({ summary: 'Upgrade subscription to a new plan' })
  upgradeSubscription(@Body('planId') planId: string, @Request() req: any) {
    return this.saasService.upgradeSubscription(req.user.id, planId);
  }

  @Get('usage')
  @ApiOperation({ summary: 'Get resource usage vs plan limits' })
  getUsage(@Request() req: any) {
    return this.saasService.getUsage(req.user.id);
  }
}
