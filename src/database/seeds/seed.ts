import { AppDataSource } from '../data-source';
import { Owner } from '../../auth/entities/owner.entity';
import { Property } from '../../properties/entities/property.entity';
import { Room, RoomStatus, RoomType } from '../../rooms/entities/room.entity';
import { ResidentProfile } from '../../residents/entities/resident-profile.entity';
import { ResidentTenancy } from '../../residents/entities/resident.entity';
import {
  RentContract,
  ContractStatus,
} from '../../residents/entities/rent-contract.entity';
import {
  MaintenanceTicket,
  TicketStatus,
  TicketPriority,
} from '../../maintenance/entities/maintenance-ticket.entity';
import * as bcrypt from 'bcrypt';

async function seed() {
  await AppDataSource.initialize();
  console.log('Data Source has been initialized!');

  const queryRunner = AppDataSource.createQueryRunner();
  await queryRunner.connect();

  try {
    // Clear existing data (Order matters because of FK)
    console.log('Cleaning existing data...');
    await queryRunner.query(
      'TRUNCATE maintenance_tickets, payments, invoices, rent_contracts, resident_tenancies, resident_profiles, rooms, properties, owners RESTART IDENTITY CASCADE',
    );

    const passwordHash = await bcrypt.hash('password123', 10);

    // 1. Create Owners
    console.log('Seeding Owners...');
    const ownerRepo = AppDataSource.getRepository(Owner);
    const owner1 = ownerRepo.create({
      full_name: 'Pak Budi Junaidi',
      email: 'owner@example.com',
      password_hash: passwordHash,
      phone_number: '628123456789',
      company_name: 'Budi Kos Group',
    });
    await ownerRepo.save(owner1);

    const owner2 = ownerRepo.create({
      full_name: 'Ibu Siti Aminah',
      email: 'siti@example.com',
      password_hash: passwordHash,
      phone_number: '628987654321',
      company_name: 'Siti Property',
    });
    await ownerRepo.save(owner2);

    // 2. Create Properties
    console.log('Seeding Properties...');
    const propertyRepo = AppDataSource.getRepository(Property);
    const prop1 = propertyRepo.create({
      name: 'Kosan Asri Tebet',
      address: 'Jl. Tebet Barat No. 12, Jakarta Selatan',
      owner_id: owner1.id,
      city: 'Jakarta',
      province: 'DKI Jakarta',
      zip_code: '12810',
    });
    const prop2 = propertyRepo.create({
      name: 'Modern Stay Senopati',
      address: 'Jl. Senopati No. 45, Jakarta Selatan',
      owner_id: owner1.id,
      city: 'Jakarta',
      province: 'DKI Jakarta',
      zip_code: '12190',
    });
    const prop3 = propertyRepo.create({
      name: 'Siti Residence BSD',
      address: 'Greenwich Park 1, BSD City',
      owner_id: owner2.id,
      city: 'Tangerang',
      province: 'Banten',
      zip_code: '15310',
    });
    await propertyRepo.save([prop1, prop2, prop3]);

    // 3. Create Rooms
    console.log('Seeding Rooms...');
    const roomRepo = AppDataSource.getRepository(Room);

    // Rooms for Owner 1, Property 1
    const rooms1 = [];
    for (let i = 1; i <= 5; i++) {
      rooms1.push(
        roomRepo.create({
          room_code: `A-${100 + i}`,
          type: RoomType.DELUXE,
          price_per_month: 2500000,
          price_per_year: 28000000,
          status: i === 1 ? RoomStatus.OCCUPIED : RoomStatus.AVAILABLE,
          property_id: prop1.id,
          facilities: ['AC', 'WiFi', 'Kamar Mandi Dalam'],
        }),
      );
    }

    // Rooms for Owner 2, Property 3
    const rooms3 = [];
    for (let i = 1; i <= 3; i++) {
      rooms3.push(
        roomRepo.create({
          room_code: `B-${i}`,
          type: RoomType.STANDARD,
          price_per_month: 1500000,
          price_per_year: 16000000,
          status: i === 1 ? RoomStatus.OCCUPIED : RoomStatus.AVAILABLE,
          property_id: prop3.id,
          facilities: ['WiFi', 'Kamar Mandi Dalam'],
        }),
      );
    }
    await roomRepo.save([...rooms1, ...rooms3]);

    // 4. Create Resident Profiles + Tenancies
    console.log('Seeding Resident Profiles & Tenancies...');
    const profileRepo = AppDataSource.getRepository(ResidentProfile);
    const tenancyRepo = AppDataSource.getRepository(ResidentTenancy);

    const profileA1 = profileRepo.create({
      full_name: 'Andi Wijaya',
      email: 'andi@example.com',
      password_hash: passwordHash,
      phone_number: '6285511223344',
    });

    const profileA2 = profileRepo.create({
      full_name: 'Budi Santoso',
      email: 'resident@example.com', // Legacy demo email
      password_hash: passwordHash,
      phone_number: '6285511223355',
    });

    const profileB1 = profileRepo.create({
      full_name: 'Siti Rahma',
      email: 'siti.resident@example.com',
      password_hash: passwordHash,
      phone_number: '6285511223366',
    });

    await profileRepo.save([profileA1, profileA2, profileB1]);

    const tenancyA1 = tenancyRepo.create({
      profile_id: profileA1.id,
      owner_id: owner1.id,
      status: 'ACTIVE' as any,
      check_in_date: new Date('2024-01-01'),
    });

    const tenancyA2 = tenancyRepo.create({
      profile_id: profileA2.id,
      owner_id: owner1.id,
      status: 'ACTIVE' as any,
      check_in_date: new Date('2024-01-05'),
    });

    const tenancyB1 = tenancyRepo.create({
      profile_id: profileB1.id,
      owner_id: owner2.id,
      status: 'ACTIVE' as any,
      check_in_date: new Date('2024-02-01'),
    });

    const crossOwnerAndi = tenancyRepo.create({
      profile_id: profileA1.id,
      owner_id: owner2.id,
      status: 'CHECKOUT' as any,
      check_in_date: new Date('2023-01-01'),
    });

    await tenancyRepo.save([tenancyA1, tenancyA2, tenancyB1, crossOwnerAndi]);

    // 5. Create Contracts
    console.log('Seeding Contracts...');
    const contractRepo = AppDataSource.getRepository(RentContract);

    // Contract Owner 1
    await contractRepo.save(
      contractRepo.create({
        tenancy_id: tenancyA1.id,
        room_id: rooms1[0].id,
        start_date: new Date('2024-01-01'),
        end_date: new Date('2024-12-31'),
        agreed_price_per_month: 2500000,
        status: ContractStatus.ACTIVE,
      }),
    );

    // Contract Owner 2
    await contractRepo.save(
      contractRepo.create({
        tenancy_id: tenancyB1.id,
        room_id: rooms3[0].id,
        start_date: new Date('2024-02-01'),
        end_date: new Date('2025-01-31'),
        agreed_price_per_month: 1500000,
        status: ContractStatus.ACTIVE,
      }),
    );

    // 6. Create Maintenance Ticket
    console.log('Seeding Maintenance Tickets...');
    const ticketRepo = AppDataSource.getRepository(MaintenanceTicket);
    await ticketRepo.save(
      ticketRepo.create({
        owner_id: owner1.id,
        property_id: prop1.id,
        room_id: rooms1[0].id,
        resident_id: tenancyA1.id,
        title: 'AC Tidak Dingin',
        description: 'AC di kamar rembes air dan udara kurang dingin.',
        status: TicketStatus.OPEN,
        priority: TicketPriority.HIGH,
      }),
    );

    console.log('Seeding completed successfully! 🚀');
    console.log('-----------------------------------');
    console.log('Owner 1: owner@example.com / password123');
    console.log('Owner 2: siti@example.com / password123');
    console.log('Resident A1: andi@example.com / password123');
    console.log('Resident B1: siti.resident@example.com / password123');
    console.log('-----------------------------------');
  } catch (error) {
    console.error('Error during seeding:', error);
  } finally {
    await AppDataSource.destroy();
  }
}

seed();
