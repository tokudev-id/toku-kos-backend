import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { LaporanService } from './laporan.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Laporan')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('laporan')
export class LaporanController {
  constructor(private readonly laporanService: LaporanService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get 6-month financial KPI summary' })
  getSummary(@Request() req: any) {
    return this.laporanService.getSummary(req.user.id);
  }

  @Get('cashflow')
  @ApiOperation({ summary: 'Get monthly cashflow data for the last 6 months' })
  getCashflow(@Request() req: any) {
    return this.laporanService.getCashflow(req.user.id);
  }

  @Get('export')
  @ApiOperation({ summary: 'Export 12-month financial report to CSV' })
  async exportReport(@Request() req: any) {
    const csv = await this.laporanService.exportReport(req.user.id);
    return { data: csv, filename: 'laporan_keuangan.csv' };
  }
}
