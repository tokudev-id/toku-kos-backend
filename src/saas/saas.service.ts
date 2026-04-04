import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Subscription,
  SubscriptionStatus,
} from './entities/subscription.entity';
import { SubscriptionPlan } from './entities/subscription-plan.entity';
import { Room } from '../rooms/entities/room.entity';

@Injectable()
export class SaasService {
  constructor(
    @InjectRepository(Subscription)
    private subscriptionsRepository: Repository<Subscription>,
    @InjectRepository(SubscriptionPlan)
    private plansRepository: Repository<SubscriptionPlan>,
    @InjectRepository(Room)
    private roomsRepository: Repository<Room>,
  ) {}

  async getPlans(): Promise<SubscriptionPlan[]> {
    return this.plansRepository.find({ order: { price_per_month: 'ASC' } });
  }

  async getActiveSubscription(ownerId: string): Promise<Subscription | null> {
    return (
      this.subscriptionsRepository.findOne({
        where: { owner_id: ownerId, status: SubscriptionStatus.ACTIVE },
        relations: ['plan'],
        order: { created_at: 'DESC' },
      }) ??
      this.subscriptionsRepository.findOne({
        where: { owner_id: ownerId },
        relations: ['plan'],
        order: { created_at: 'DESC' },
      })
    );
  }

  async getUsage(
    ownerId: string,
  ): Promise<{ rooms_used: number; plan_room_limit: number | null }> {
    const subscription = await this.getActiveSubscription(ownerId);
    const rooms_used = await this.roomsRepository
      .createQueryBuilder('room')
      .innerJoin('room.property', 'property')
      .where('property.owner_id = :ownerId', { ownerId })
      .getCount();

    return {
      rooms_used,
      plan_room_limit: subscription?.plan?.max_rooms ?? null,
    };
  }

  async upgradeSubscription(
    ownerId: string,
    planId: string,
  ): Promise<Subscription> {
    const plan = await this.plansRepository.findOne({ where: { id: planId } });
    if (!plan) throw new NotFoundException(`Plan ${planId} not found`);

    const currentSub = await this.subscriptionsRepository.findOne({
      where: { owner_id: ownerId, status: SubscriptionStatus.ACTIVE },
    });

    if (currentSub) {
      currentSub.status = SubscriptionStatus.CANCELLED;
      await this.subscriptionsRepository.save(currentSub);
    }

    // Create new subscription immediately
    const now = new Date();
    const nextMonth = new Date(now);
    nextMonth.setMonth(now.getMonth() + 1);

    const newSub = this.subscriptionsRepository.create({
      owner_id: ownerId,
      plan_id: planId,
      status: SubscriptionStatus.ACTIVE,
      current_period_start: now,
      current_period_end: nextMonth,
      cancel_at_period_end: false,
    });

    return await this.subscriptionsRepository.save(newSub);
  }
}
