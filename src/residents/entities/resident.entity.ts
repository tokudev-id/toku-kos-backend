import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Index, Unique } from 'typeorm';
import { Owner } from '../../auth/entities/owner.entity';

export enum ResidentStatus {
  ACTIVE = 'ACTIVE',
  CHECKOUT = 'CHECKOUT',
}

@Entity('residents')
@Unique(['email', 'owner_id'])
export class Resident {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  owner_id: string;

  @ManyToOne(() => Owner)
  @JoinColumn({ name: 'owner_id' })
  owner: Owner;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true, select: false })
  password_hash: string;

  @Column()
  full_name: string;

  @Column({ nullable: true })
  phone_number: string;

  @Column({ nullable: true })
  identity_card_url: string;

  @Column({ nullable: true })
  emergency_contact: string;

  @Column({ type: 'date', nullable: true })
  check_in_date: Date;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'enum', enum: ResidentStatus, default: ResidentStatus.ACTIVE })
  status: ResidentStatus;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
