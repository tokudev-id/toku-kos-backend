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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { InventarisService } from './inventaris.service';
import {
  CreateInventoryTemplateDto,
  UpdateInventoryTemplateDto,
  UpdateRoomInventoryItemDto,
} from './dto/inventory.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Inventaris')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('inventory')
export class InventarisController {
  constructor(private readonly inventarisService: InventarisService) {}

  @Post('templates')
  @ApiOperation({ summary: 'Create a new inventory template item' })
  createTemplate(@Body() dto: CreateInventoryTemplateDto, @Request() req: any) {
    return this.inventarisService.createTemplate(dto, req.user.id);
  }

  @Get('templates')
  @ApiOperation({ summary: 'Get all inventory template items' })
  findAllTemplates(@Request() req: any) {
    return this.inventarisService.findAllTemplates(req.user.id);
  }

  @Patch('templates/:id')
  @ApiOperation({ summary: 'Update an inventory template item' })
  updateTemplate(
    @Param('id') id: string,
    @Body() dto: UpdateInventoryTemplateDto,
    @Request() req: any,
  ) {
    return this.inventarisService.updateTemplate(id, dto, req.user.id);
  }

  @Delete('templates/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an inventory template item' })
  removeTemplate(@Param('id') id: string, @Request() req: any) {
    return this.inventarisService.removeTemplate(id, req.user.id);
  }

  @Get('rooms/:roomId')
  @ApiOperation({ summary: 'Get inventory items for a specific room' })
  getRoomInventory(@Param('roomId') roomId: string) {
    return this.inventarisService.getRoomInventory(roomId);
  }

  @Patch('rooms/:roomId/items/:itemId')
  @ApiOperation({ summary: 'Update condition/qty of a room inventory item' })
  updateRoomItem(
    @Param('itemId') itemId: string,
    @Body() dto: UpdateRoomInventoryItemDto,
  ) {
    return this.inventarisService.updateRoomInventoryItem(itemId, dto);
  }
}
