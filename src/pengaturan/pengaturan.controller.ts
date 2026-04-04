import { Controller, Get, Put, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PengaturanService } from './pengaturan.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Pengaturan')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('settings')
export class PengaturanController {
  constructor(private readonly pengaturanService: PengaturanService) {}

  @Get()
  @ApiOperation({ summary: 'Get current owner settings' })
  getSettings(@Request() req: any) {
    return this.pengaturanService.getSettings(req.user.id);
  }

  @Put()
  @ApiOperation({
    summary: 'Update owner settings (business profile + billing rules)',
  })
  updateSettings(@Body() dto: UpdateSettingsDto, @Request() req: any) {
    return this.pengaturanService.updateSettings(req.user.id, dto);
  }
}
