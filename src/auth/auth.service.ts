import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Owner } from './entities/owner.entity';
import { RegisterOwnerDto } from './dto/register-owner.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { ResidentProfileService } from '../residents/resident-profile.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Owner)
    private ownersRepository: Repository<Owner>,
    private residentProfileService: ResidentProfileService,
    private jwtService: JwtService,
  ) {}

  async registerOwner(registerDto: RegisterOwnerDto): Promise<any> {
    const existingOwner = await this.ownersRepository.findOne({
      where: { email: registerDto.email },
    });
    if (existingOwner) {
      throw new ConflictException('Email already exists');
    }

    const salt = await bcrypt.genSalt();
    const password_hash = await bcrypt.hash(registerDto.password, salt);

    const owner = this.ownersRepository.create({
      ...registerDto,
      password_hash,
    });

    await this.ownersRepository.save(owner);

    const payload = { sub: owner.id, email: owner.email, role: 'owner' };
    return {
      access_token: await this.jwtService.signAsync(payload),
      owner: {
        id: owner.id,
        email: owner.email,
        full_name: owner.full_name,
        company_name: owner.company_name,
        role: 'OWNER',
      },
    };
  }

  async login(loginDto: LoginDto): Promise<any> {
    const owner = await this.ownersRepository
      .createQueryBuilder('owner')
      .addSelect('owner.password_hash')
      .where('owner.email = :email', { email: loginDto.email })
      .getOne();
    if (!owner) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(
      loginDto.password,
      owner.password_hash,
    );
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: owner.id, email: owner.email, role: 'owner' };
    return {
      access_token: await this.jwtService.signAsync(payload),
      owner: {
        id: owner.id,
        email: owner.email,
        full_name: owner.full_name,
        company_name: owner.company_name,
        role: 'OWNER',
      },
    };
  }

  async loginResident(loginDto: LoginDto): Promise<any> {
    const profile = await this.residentProfileService.findByEmailWithPassword(
      loginDto.email,
    );
    if (!profile || !profile.password_hash) {
      throw new UnauthorizedException(
        'Invalid credentials or account not set up',
      );
    }

    const isMatch = await bcrypt.compare(
      loginDto.password,
      profile.password_hash,
    );
    if (!isMatch) {
      throw new UnauthorizedException(
        'Invalid credentials or account not set up',
      );
    }

    const payload = { sub: profile.id, email: profile.email, role: 'resident' };
    return {
      access_token: await this.jwtService.signAsync(payload),
      resident: {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        phone_number: profile.phone_number,
        role: 'RESIDENT',
      },
    };
  }
}
