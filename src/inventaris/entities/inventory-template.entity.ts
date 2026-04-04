import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Owner } from '../../auth/entities/owner.entity';

export enum ItemCondition {
  GOOD = 'baik',
  MINOR_DAMAGE = 'rusak ringan',
  MAJOR_DAMAGE = 'rusak berat',
  MISSING = 'hilang',
}

@Entity('inventory_templates')
export class InventoryTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  owner_id: string;

  @ManyToOne(() => Owner)
  @JoinColumn({ name: 'owner_id' })
  owner: Owner;

  @Column()
  name: string;

  @Column('int', { default: 1 })
  qty: number;

  @Column({ type: 'enum', enum: ItemCondition, default: ItemCondition.GOOD })
  condition: ItemCondition;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  purchase_price: number;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ nullable: true })
  photo_url: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  deleted_at: Date | null;
}
