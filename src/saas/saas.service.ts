import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Subscription, SubscriptionStatus } from './entities/subscription.entity';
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
    return this.subscriptionsRepository.findOne({
      where: { owner_id: ownerId, status: SubscriptionStatus.ACTIVE },
      relations: ['plan'],
      order: { created_at: 'DESC' },
    }) ?? this.subscriptionsRepository.findOne({
      where: { owner_id: ownerId },
      relations: ['plan'],
      order: { created_at: 'DESC' },
    });
  }

  async getUsage(ownerId: string): Promise<{ rooms_used: number; plan_room_limit: number | null }> {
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
}
