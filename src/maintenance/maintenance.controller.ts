import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { MaintenanceService } from './maintenance.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Maintenance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('maintenance')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Post('resident')
  @ApiOperation({ summary: 'Create a maintenance ticket (Resident)' })
  create(@Body() createTicketDto: CreateTicketDto, @Request() req: any) {
    return this.maintenanceService.createByResident(
      createTicketDto,
      req.user.id,
    );
  }

  @Get('owner')
  @ApiOperation({ summary: 'Get all tickets for owner' })
  findAllOwner(@Request() req: any) {
    return this.maintenanceService.findAllByOwner(req.user.id);
  }

  @Get('resident')
  @ApiOperation({ summary: 'Get all tickets for resident' })
  findAllResident(@Request() req: any) {
    return this.maintenanceService.findAllByResident(req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get ticket details' })
  findOne(@Param('id') id: string, @Request() req: any) {
    const role = req.user.role; // Assuming role is in JWT payload
    return this.maintenanceService.findOne(id, req.user.id, role);
  }

  @Patch(':id/owner')
  @ApiOperation({ summary: 'Update ticket status/priority (Owner)' })
  update(
    @Param('id') id: string,
    @Body() updateTicketDto: UpdateTicketDto,
    @Request() req: any,
  ) {
    return this.maintenanceService.updateByOwner(
      id,
      updateTicketDto,
      req.user.id,
    );
  }
}
