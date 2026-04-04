import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Owner } from '../../auth/entities/owner.entity';
import { RentContract } from './rent-contract.entity';
import { ResidentProfile } from './resident-profile.entity';

export enum ResidentStatus {
  ACTIVE = 'ACTIVE',
  CHECKOUT = 'CHECKOUT',
}

@Entity('resident_tenancies')
@Index(
  'IDX_tenancies_profile_owner_active_unique',
  ['profile_id', 'owner_id'],
  {
    unique: true,
    where: '"deleted_at" IS NULL',
  },
)
export class ResidentTenancy {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  owner_id: string;

  @ManyToOne(() => Owner)
  @JoinColumn({ name: 'owner_id' })
  owner: Owner;

  @Index()
  @Column()
  profile_id: string;

  @ManyToOne(() => ResidentProfile, { eager: true })
  @JoinColumn({ name: 'profile_id' })
  profile: ResidentProfile;

  @Column({ nullable: true })
  emergency_contact: string;

  @Column({ type: 'date', nullable: true })
  check_in_date: Date;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({
    type: 'enum',
    enum: ResidentStatus,
    default: ResidentStatus.ACTIVE,
  })
  status: ResidentStatus;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  deleted_at: Date | null;

  @OneToMany(() => RentContract, (contract) => contract.resident)
  history: RentContract[];

  get full_name(): string | undefined {
    return this.profile?.full_name;
  }

  get email(): string | undefined {
    return this.profile?.email;
  }

  get phone_number(): string | undefined {
    return this.profile?.phone_number;
  }

  get identity_card_url(): string | undefined {
    return this.profile?.identity_card_url;
  }

  get password_hash(): string | undefined {
    return this.profile?.password_hash;
  }
}

export { ResidentTenancy as Resident };
