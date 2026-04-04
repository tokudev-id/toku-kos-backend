import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ResidentTenancy } from './resident.entity';
import { Room } from '../../rooms/entities/room.entity';

export enum ContractStatus {
  ACTIVE = 'ACTIVE',
  TERMINATED = 'TERMINATED',
  COMPLETED = 'COMPLETED',
}

@Entity('rent_contracts')
export class RentContract {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  tenancy_id: string;

  @ManyToOne(() => ResidentTenancy)
  @JoinColumn({ name: 'tenancy_id' })
  resident: ResidentTenancy;

  @Index()
  @Column()
  room_id: string;

  @ManyToOne(() => Room)
  @JoinColumn({ name: 'room_id' })
  room: Room;

  @Column({ type: 'date' })
  start_date: Date;

  @Column({ type: 'date' })
  end_date: Date;

  @Column('decimal', { precision: 10, scale: 2 })
  agreed_price_per_month: number;

  @Column({ type: 'integer', default: 1 })
  billing_cycle_months: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  deposit_amount: number;

  @Column({ default: false })
  is_deposit_returned: boolean;

  @Column({
    type: 'enum',
    enum: ContractStatus,
    default: ContractStatus.ACTIVE,
  })
  status: ContractStatus;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  get resident_id(): string {
    return this.tenancy_id;
  }

  set resident_id(value: string) {
    this.tenancy_id = value;
  }
}
