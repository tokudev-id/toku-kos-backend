import { Module } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { RoomsController } from './rooms.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Room } from './entities/room.entity';
import { PropertiesModule } from '../properties/properties.module';
import { SaasModule } from '../saas/saas.module';

@Module({
  imports: [TypeOrmModule.forFeature([Room]), PropertiesModule, SaasModule],
  controllers: [RoomsController],
  providers: [RoomsService],
})
export class RoomsModule {}
