import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Owner } from './entities/owner.entity';
import { Resident } from '../residents/entities/resident.entity';
import { RegisterOwnerDto } from './dto/register-owner.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Owner)
    private ownersRepository: Repository<Owner>,
    @InjectRepository(Resident)
    private residentsRepository: Repository<Resident>,
    private jwtService: JwtService,
  ) {}

  async registerOwner(registerDto: RegisterOwnerDto): Promise<any> {
    const existingOwner = await this.ownersRepository.findOne({ where: { email: registerDto.email } });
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
        role: 'OWNER'
      }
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

    const isMatch = await bcrypt.compare(loginDto.password, owner.password_hash);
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
        role: 'OWNER'
      }
    };
  }

  async loginResident(loginDto: LoginDto): Promise<any> {
    const query = this.residentsRepository
      .createQueryBuilder('resident')
      .addSelect('resident.password_hash')
      .where('resident.email = :email', { email: loginDto.email })
      .leftJoinAndSelect('resident.owner', 'owner');

    // If there are multiple owners for this email, we might need a differentiator later.
    // For now, if multiple found, we take the first one or throw if we can't decide.
    const residents = await query.getMany();
    
    if (residents.length === 0) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Temporary logic: if multiple, the user might need to use a specific link.
    // For MVP, we'll try to find the one that matches the password.
    let resident = null;
    for (const res of residents) {
      if (res.password_hash && await bcrypt.compare(loginDto.password, res.password_hash)) {
        resident = res;
        break;
      }
    }

    if (!resident) {
      throw new UnauthorizedException('Invalid credentials or account not set up');
    }

    const payload = { sub: resident.id, email: resident.email, role: 'resident' };
    return {
      access_token: await this.jwtService.signAsync(payload),
      resident: {
        id: resident.id,
        email: resident.email,
        full_name: resident.full_name,
        phone_number: resident.phone_number,
        owner_company: resident.owner?.company_name,
        role: 'RESIDENT'
      }
    };
  }
}
