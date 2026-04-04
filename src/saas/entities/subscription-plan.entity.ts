import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('subscription_plans')
export class SubscriptionPlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column('decimal', { precision: 10, scale: 2 })
  price_per_month: number;

  @Column('decimal', { precision: 10, scale: 2 })
  price_per_year: number;

  @Column('int')
  max_properties: number;

  @Column('int')
  max_rooms: number;

  @Column({ default: false })
  has_wa_integration: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
