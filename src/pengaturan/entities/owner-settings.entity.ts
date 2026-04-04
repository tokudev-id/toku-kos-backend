import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Owner } from '../../auth/entities/owner.entity';

export enum PenaltyType {
  FLAT = 'flat',
  PERCENTAGE = 'percentage',
}

@Entity('owner_settings')
export class OwnerSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  owner_id: string;

  @ManyToOne(() => Owner)
  @JoinColumn({ name: 'owner_id' })
  owner: Owner;

  @Column({ nullable: true })
  brand_name: string;

  @Column({ nullable: true })
  contact_email: string;

  @Column({ nullable: true })
  whatsapp_number: string;

  @Column({ type: 'text', nullable: true })
  bank_account: string;

  @Column('int', { default: 1 })
  billing_date: number;

  @Column({ type: 'enum', enum: PenaltyType, default: PenaltyType.FLAT })
  penalty_type: PenaltyType;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  penalty_per_day: number;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
