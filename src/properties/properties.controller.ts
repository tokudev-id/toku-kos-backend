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
import { PropertiesService } from './properties.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { QueryPropertyDto } from './dto/query-property.dto';

@ApiTags('Properties')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('properties')
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new property' })
  create(@Body() createPropertyDto: CreatePropertyDto, @Request() req: any) {
    return this.propertiesService.create(createPropertyDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all properties for the authenticated owner' })
  findAll(
    @Request() req: any,
    @Query() { page, limit, search }: QueryPropertyDto,
  ) {
    return this.propertiesService.findAll(req.user.id, page, limit, search);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific property by ID' })
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.propertiesService.findOne(id, req.user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a property' })
  update(
    @Param('id') id: string,
    @Body() updateDto: UpdatePropertyDto,
    @Request() req: any,
  ) {
    return this.propertiesService.update(id, updateDto, req.user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a property' })
  remove(@Param('id') id: string, @Request() req: any) {
    return this.propertiesService.remove(id, req.user.id);
  }
}
