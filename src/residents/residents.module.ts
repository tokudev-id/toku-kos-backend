import { Module } from '@nestjs/common';
import { ResidentsService } from './residents.service';
import { ResidentsController } from './residents.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ResidentTenancy } from './entities/resident.entity';
import { ResidentProfile } from './entities/resident-profile.entity';
import { RentContract } from './entities/rent-contract.entity';
import { Room } from '../rooms/entities/room.entity';
import { FileUploadModule } from '../common/services/file-upload.module';
import { IntegrationsModule } from '../integrations/integrations.module';
import { ResidentProfileService } from './resident-profile.service';
import { RentContractService } from './rent-contract.service';
import { FinanceModule } from '../finance/finance.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ResidentProfile,
      ResidentTenancy,
      RentContract,
      Room,
    ]),
    FileUploadModule,
    IntegrationsModule,
    FinanceModule,
  ],
  controllers: [ResidentsController],
  providers: [ResidentsService, ResidentProfileService, RentContractService],
  exports: [ResidentProfileService],
})
export class ResidentsModule {}
