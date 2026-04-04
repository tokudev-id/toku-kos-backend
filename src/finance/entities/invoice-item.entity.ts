import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  DeleteDateColumn,
} from 'typeorm';
import { Invoice } from './invoice.entity';

export enum InvoiceItemCategory {
  RENT = 'Sewa',
  ELECTRICITY = 'Listrik',
  WATER = 'Air',
  INTERNET = 'Internet',
  DEPOSIT = 'Deposit',
  OTHER = 'Lainnya',
}

@Entity('invoice_items')
export class InvoiceItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  invoice_id: string;

  @ManyToOne(() => Invoice, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'invoice_id' })
  invoice: Invoice;

  @Column()
  name: string;

  @Column('int', { default: 1 })
  qty: number;

  @Column('decimal', { precision: 10, scale: 2 })
  unit_price: number;

  @Column({
    type: 'enum',
    enum: InvoiceItemCategory,
    default: InvoiceItemCategory.OTHER,
  })
  category: InvoiceItemCategory;

  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  deleted_at: Date | null;
}
