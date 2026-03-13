import { AppDataSource } from '../data-source';
import { Owner } from '../../auth/entities/owner.entity';
import { Property } from '../../properties/entities/property.entity';
import { Room, RoomStatus, RoomType } from '../../rooms/entities/room.entity';
import { Resident } from '../../residents/entities/resident.entity';
import { RentContract, ContractStatus } from '../../residents/entities/rent-contract.entity';
import { MaintenanceTicket, TicketStatus, TicketPriority } from '../../maintenance/entities/maintenance-ticket.entity';
import * as bcrypt from 'bcrypt';

async function seed() {
  await AppDataSource.initialize();
  console.log('Data Source has been initialized!');

  const queryRunner = AppDataSource.createQueryRunner();
  await queryRunner.connect();

  try {
    // Clear existing data (Order matters because of FK)
    console.log('Cleaning existing data...');
    await queryRunner.query('TRUNCATE maintenance_tickets, payments, invoices, rent_contracts, residents, rooms, properties, owners RESTART IDENTITY CASCADE');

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
      zip_code: '12810'
    });
    const prop2 = propertyRepo.create({
      name: 'Modern Stay Senopati',
      address: 'Jl. Senopati No. 45, Jakarta Selatan',
      owner_id: owner1.id,
      city: 'Jakarta',
      province: 'DKI Jakarta',
      zip_code: '12190'
    });
    await propertyRepo.save([prop1, prop2]);

    // 3. Create Rooms
    console.log('Seeding Rooms...');
    const roomRepo = AppDataSource.getRepository(Room);
    const rooms = [];
    for (let i = 1; i <= 5; i++) {
        rooms.push(roomRepo.create({
            room_code: `A-${100 + i}`,
            type: RoomType.DELUXE,
            price_per_month: 2500000,
            price_per_year: 28000000,
            status: i === 1 ? RoomStatus.OCCUPIED : RoomStatus.AVAILABLE,
            property_id: prop1.id,
            facilities: ['AC', 'WiFi', 'Kamar Mandi Dalam']
        }));
    }
    await roomRepo.save(rooms);

    // 4. Create Resident
    console.log('Seeding Residents...');
    const residentRepo = AppDataSource.getRepository(Resident);
    const resident1 = residentRepo.create({
        full_name: 'Andi Wijaya',
        email: 'resident@example.com',
        password_hash: passwordHash,
        phone_number: '6285511223344',
        owner_id: owner1.id,
    });
    await residentRepo.save(resident1);

    // 5. Create Contract
    console.log('Seeding Contracts...');
    const contractRepo = AppDataSource.getRepository(RentContract);
    const contract1 = contractRepo.create({
        resident_id: resident1.id,
        room_id: rooms[0].id,
        start_date: new Date('2024-01-01'),
        end_date: new Date('2024-12-31'),
        agreed_price_per_month: 2500000,
        status: ContractStatus.ACTIVE,
    });
    await contractRepo.save(contract1);

    // 6. Create Maintenance Ticket
    console.log('Seeding Maintenance Tickets...');
    const ticketRepo = AppDataSource.getRepository(MaintenanceTicket);
    const ticket1 = ticketRepo.create({
        owner_id: owner1.id,
        property_id: prop1.id,
        room_id: rooms[0].id,
        resident_id: resident1.id,
        title: 'AC Tidak Dingin',
        description: 'AC di kamar rembes air dan udara kurang dingin.',
        status: TicketStatus.OPEN,
        priority: TicketPriority.HIGH,
    });
    await ticketRepo.save(ticket1);

    console.log('Seeding completed successfully! 🚀');
    console.log('-----------------------------------');
    console.log('Owner Demo: owner@example.com / password123');
    console.log('Resident Demo: resident@example.com / password123');
    console.log('-----------------------------------');

  } catch (error) {
    console.error('Error during seeding:', error);
  } finally {
    await AppDataSource.destroy();
  }
}

seed();
