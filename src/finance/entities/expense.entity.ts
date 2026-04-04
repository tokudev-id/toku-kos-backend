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

export enum ExpenseCategory {
  STAFF_SALARY = 'Gaji Staff / Penjaga Kost',
  WATER = 'Pembayaran Air Bulanan',
  ELECTRICITY = 'Pembayaran Listrik Bulanan',
  SUPPLIES = 'Alat-alat Kost',
  GAS = 'Tabung Gas Dapur',
  RENOVATION = 'Renovasi / Perbaikan',
  OTHER = 'Lainnya',
}

@Entity('expenses')
export class Expense {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  owner_id: string;

  @ManyToOne(() => Owner)
  @JoinColumn({ name: 'owner_id' })
  owner: Owner;

  @Index()
  @Column({ nullable: true })
  property_id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: ExpenseCategory,
    default: ExpenseCategory.OTHER,
  })
  category: ExpenseCategory;

  @Column('decimal', { precision: 10, scale: 2 })
  amount: number;

  @Column({ type: 'date' })
  expense_date: Date;

  @Column({ nullable: true })
  receipt_image_url: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  deleted_at: Date | null;
}
