import { Controller, Get, Post, Patch, Body, Param, UseGuards, Request, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ResidentsService } from './residents.service';
import { CreateResidentDto } from './dto/create-resident.dto';
import { UpdateResidentDto } from './dto/update-resident.dto';
import { ActivateResidentDto } from './dto/activate-resident.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PaginationParamsDto } from '../common/dto/pagination.dto';

@ApiTags('Residents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('residents')
export class ResidentsController {
  constructor(private readonly residentsService: ResidentsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new resident' })
  create(@Body() createResidentDto: CreateResidentDto, @Request() req: any) {
    return this.residentsService.create(createResidentDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all residents for the authenticated owner' })
  findAll(@Request() req: any, @Query() { page, limit }: PaginationParamsDto) {
    return this.residentsService.findAll(req.user.id, page, limit);
  }

  @Post(':id/upload-ktp')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload KTP image for a resident (uses Cloudinary CDN)' })
  uploadKtp(@Param('id') id: string, @UploadedFile() file: any, @Request() req: any) {
    return this.residentsService.uploadKtp(id, file, req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single resident' })
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.residentsService.findOne(id, req.user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update resident details' })
  update(@Param('id') id: string, @Body() updateDto: UpdateResidentDto, @Request() req: any) {
    return this.residentsService.update(id, updateDto, req.user.id);
  }

  @Post(':id/checkout')
  @ApiOperation({ summary: 'Mark resident as checked out' })
  checkout(@Param('id') id: string, @Request() req: any) {
    return this.residentsService.checkout(id, req.user.id);
  }

  @Post('activate')
  @ApiOperation({ summary: 'Activate resident account with a password' })
  activate(@Body() activateDto: ActivateResidentDto) {
    return this.residentsService.updatePassword(activateDto.id, activateDto.password);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get profile of the currently logged-in resident' })
  getMyProfile(@Request() req: any) {
    return this.residentsService.getMyProfile(req.user.id);
  }
}
