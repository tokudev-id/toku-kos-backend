import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Owner } from '../../auth/entities/owner.entity';

export enum MediaType {
  GENERAL = 'GENERAL',
  ROOM_PHOTO = 'ROOM_PHOTO',
  PROPERTY_PHOTO = 'PROPERTY_PHOTO',
  PAYMENT_PROOF = 'PAYMENT_PROOF',
}

@Entity('media')
export class Media {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column()
  owner_id!: string;

  @ManyToOne(() => Owner)
  @JoinColumn({ name: 'owner_id' })
  owner!: Owner;

  @Column()
  url!: string;

  @Column({ nullable: true })
  public_id?: string;

  @Column({ nullable: true })
  original_name?: string;

  @Column({ nullable: true })
  mime_type?: string;

  @Column({ type: 'int', nullable: true })
  file_size?: number;

  @Column({
    type: 'enum',
    enum: MediaType,
    default: MediaType.GENERAL,
  })
  type!: MediaType;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  deleted_at!: Date | null;
}
