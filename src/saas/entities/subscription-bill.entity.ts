import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Subscription } from './subscription.entity';

export enum BillStatus {
  PENDING = 'PENDING',
  PAST_DUE = 'PAST_DUE', // Updated to match domain needs
  PAID = 'PAID',
  FAILED = 'FAILED',
}

@Entity('subscription_bills')
export class SubscriptionBill {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  subscription_id: string;

  @ManyToOne(() => Subscription)
  @JoinColumn({ name: 'subscription_id' })
  subscription: Subscription;

  @Column({ unique: true })
  invoice_number: string;

  @Column('decimal', { precision: 10, scale: 2 })
  amount: number;

  @Column({ type: 'enum', enum: BillStatus, default: BillStatus.PENDING })
  status: BillStatus;

  @Column({ type: 'date' })
  due_date: Date;

  @Column({ nullable: true })
  payment_gateway_url: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
