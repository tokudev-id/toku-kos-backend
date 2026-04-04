import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ResidentsService } from './residents.service';
import { RentContractService } from './rent-contract.service';
import { CreateResidentDto } from './dto/create-resident.dto';
import { CreateContractDto } from './dto/create-contract.dto';
import { UpdateTenancyDto } from './dto/update-resident.dto';
import { ActivateResidentDto } from './dto/activate-resident.dto';
import { UpdateContractDto } from './dto/update-contract.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Residents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('residents')
export class ResidentsController {
  constructor(
    private readonly residentsService: ResidentsService,
    private readonly contractService: RentContractService,
  ) {}

  @Post(':id/assign-room')
  @ApiOperation({
    summary: 'Assign a room and create a rent contract for this resident',
  })
  assignRoom(
    @Param('id') id: string,
    @Body() dto: CreateContractDto,
    @Request() req: any,
  ) {
    return this.contractService.assignRoom(id, req.user.id, dto);
  }

  @Get(':id/contracts')
  @ApiOperation({ summary: 'Get all contracts for a resident' })
  getContracts(@Param('id') id: string, @Request() req: any) {
    return this.contractService.getContracts(id, req.user.id);
  }

  @Patch(':id/contracts/:contractId')
  @ApiOperation({ summary: 'Update contract dates or agreed price (admin override)' })
  updateContract(
    @Param('id') id: string,
    @Param('contractId') contractId: string,
    @Body() dto: UpdateContractDto,
    @Request() req: any,
  ) {
    return this.contractService.updateContract(id, contractId, req.user.id, dto);
  }

  @Post(':id/contracts/:contractId/terminate')
  @ApiOperation({ summary: 'Terminate an active rent contract' })
  terminateContract(
    @Param('contractId') contractId: string,
    @Request() req: any,
  ) {
    return this.contractService.terminateContract(contractId, req.user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new resident' })
  create(@Body() createResidentDto: CreateResidentDto, @Request() req: any) {
    return this.residentsService.create(createResidentDto, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all residents for the authenticated owner' })
  findAll(@Request() req: any, @Query() { page, limit, search }: any) {
    return this.residentsService.findAll(req.user.id, page, limit, search);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get profile of the currently logged-in resident' })
  getMyProfile(@Request() req: any) {
    return this.residentsService.getMyProfile(req.user.id);
  }

  @Post('me/upload-ktp')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({
    summary:
      'Upload KTP image for current resident profile (uses Cloudinary CDN)',
  })
  uploadMyKtp(@UploadedFile() file: any, @Request() req: any) {
    return this.residentsService.uploadKtpForMyProfile(req.user.id, file);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single resident' })
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.residentsService.findOne(id, req.user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update resident details' })
  update(
    @Param('id') id: string,
    @Body() updateDto: UpdateTenancyDto,
    @Request() req: any,
  ) {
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
    return this.residentsService.updatePassword(
      activateDto.id,
      activateDto.password,
    );
  }
}
