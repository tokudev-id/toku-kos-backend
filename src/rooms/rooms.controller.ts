import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { RoomsService } from './rooms.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { QueryRoomDto } from './dto/query-room.dto';

@ApiTags('Rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new room' })
  create(@Body() createRoomDto: CreateRoomDto, @Request() req: any) {
    return this.roomsService.create(createRoomDto, req.user.id);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all rooms for the owner (across all properties)',
  })
  findAll(
    @Request() req: any,
    @Query() { page, limit, search, type, status }: QueryRoomDto,
  ) {
    return this.roomsService.findAll(
      req.user.id,
      page,
      limit,
      search,
      type,
      status,
    );
  }

  @Get('property/:propertyId')
  @ApiOperation({ summary: 'Get all rooms by property ID' })
  findAllByProperty(
    @Param('propertyId') propertyId: string,
    @Request() req: any,
    @Query() { page, limit, search, type, status }: QueryRoomDto,
  ) {
    return this.roomsService.findAllByProperty(
      propertyId,
      req.user.id,
      page,
      limit,
      search,
      type,
      status,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single room by ID' })
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.roomsService.findOne(id, req.user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a room' })
  update(
    @Param('id') id: string,
    @Body() updateDto: UpdateRoomDto,
    @Request() req: any,
  ) {
    return this.roomsService.update(id, updateDto, req.user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a room' })
  remove(@Param('id') id: string, @Request() req: any) {
    return this.roomsService.remove(id, req.user.id);
  }
}
