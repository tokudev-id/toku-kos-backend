import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { Property } from '../../properties/entities/property.entity';

export enum RoomType {
  STANDARD = 'STANDARD',
  DELUXE = 'DELUXE',
  SUITE = 'SUITE',
}

export enum RoomStatus {
  AVAILABLE = 'AVAILABLE',
  OCCUPIED = 'OCCUPIED',
  MAINTENANCE = 'MAINTENANCE',
}

@Entity('rooms')
export class Room {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  property_id: string;

  @ManyToOne(() => Property)
  @JoinColumn({ name: 'property_id' })
  property: Property;

  @Column()
  room_code: string;

  @Column({ type: 'enum', enum: RoomType, default: RoomType.STANDARD })
  type: RoomType;

  @Column({ nullable: true })
  floor: string;

  @Column({ nullable: true })
  size: string;

  @Column('decimal', { precision: 10, scale: 2 })
  price_per_month: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  price_per_year: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  deposit: number;

  @Column({ type: 'enum', enum: RoomStatus, default: RoomStatus.AVAILABLE })
  status: RoomStatus;

  @Column({ default: false })
  electricity_included: boolean;

  @Column({ default: false })
  water_included: boolean;

  @Column({ nullable: true })
  photo_url: string;

  @Column({ type: 'jsonb', default: [] })
  facilities: string[];

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
