import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { WhatsappService } from './whatsapp.service';
import {
  IsArray,
  IsString,
  IsNotEmpty,
  ValidateNested,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';

class BlastRecipientDto {
  @IsString() @IsNotEmpty() phone: string;
  @IsString() @IsOptional() name?: string;
}

class BlastDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BlastRecipientDto)
  recipients: BlastRecipientDto[];

  @IsString() @IsNotEmpty() message: string;
}

@ApiTags('WhatsApp')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  @Get('status')
  @ApiOperation({ summary: 'Check WhatsApp API connection status' })
  getStatus() {
    const isConfigured = !!(
      process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
    );
    return {
      configured: isConfigured,
      message: isConfigured
        ? 'WhatsApp API is configured'
        : 'WhatsApp API is not configured. Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in .env',
    };
  }

  @Post('blast')
  @ApiOperation({ summary: 'Send a blast message to multiple recipients' })
  async blast(@Body() dto: BlastDto, @Request() req: any) {
    const results: { phone: string; success: boolean; error?: string }[] = [];

    for (const recipient of dto.recipients) {
      try {
        const message = recipient.name
          ? `Halo ${recipient.name},\n\n${dto.message}`
          : dto.message;
        await this.whatsappService.sendTextMessage(recipient.phone, message);
        results.push({ phone: recipient.phone, success: true });
      } catch (err: any) {
        results.push({
          phone: recipient.phone,
          success: false,
          error: err.response?.data?.error?.message || err.message,
        });
      }
    }

    const sent = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;
    return { sent, failed, results };
  }
}
