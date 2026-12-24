
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';

import { User, UserDocument, UserRole } from './schemas/user.schema.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {}



  async findByEmailWithPassword(email: string) {
    return this.userModel
      .findOne({ email: email.toLowerCase() })
      .select('+password')
      .exec();
  }


  // CREATE USER
  async create(createUserDto: CreateUserDto) {
    const { fullName, email, password } = createUserDto;

    const existingUser = await this.userModel.findOne({
      email: email.toLowerCase(),
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    try {
      const user = await this.userModel.create({
        fullName,
        email: email.toLowerCase(),
        password: hashedPassword,
      });

      const { password: _password, ...safeUser } = user.toObject();

      return safeUser;
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('Email already exists');
      }
      throw error;
    }
  }

  async createAdmin(createUserDto: CreateUserDto) {
    const admins = await this.userModel.countDocuments({ role: UserRole.ADMIN }).exec();
    if (admins > 0) {
      throw new ConflictException('An admin account is already configured');
    }
    const existingUser = await this.userModel.findOne({ email: createUserDto.email.toLowerCase() });
    if (existingUser) throw new ConflictException('Email already exists');

    const password = await bcrypt.hash(createUserDto.password, 10);
    try {
      const user = await this.userModel.create({
        fullName: createUserDto.fullName,
        email: createUserDto.email.toLowerCase(),
        password,
        role: UserRole.ADMIN,
      }) as UserDocument;
      const { password: _password, ...safeUser } = user.toObject();
      return safeUser;
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new ConflictException('Email already exists');
      throw error;
    }
  }

  // GET ALL USERS
  async findAll(page = 1, limit = 10) {
    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      throw new BadRequestException('Invalid pagination parameters');
    }

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.userModel
        .find()
        .select('-password')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 })
        .exec(),

      this.userModel.countDocuments(),
    ]);

    return {
      data: users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // GET ONE USER
  async findOne(id: string) {
    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      throw new BadRequestException('Invalid user ID');
    }

    const user = await this.userModel
      .findById(id)
      .select('-password')
      .exec();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // UPDATE USER
  async update(id: string, updateUserDto: UpdateUserDto) {
    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      throw new BadRequestException('Invalid user ID');
    }

    if (updateUserDto.email) {
      updateUserDto.email = updateUserDto.email.toLowerCase();
    }

    try {
      const user = await this.userModel
        .findByIdAndUpdate(
          id,
          updateUserDto,
          {
            new: true,
            runValidators: true,
          },
        )
        .select('-password')
        .exec();

      if (!user) {
        throw new NotFoundException('User not found');
      }

      return user;
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('Email already exists');
      }
      throw error;
    }
  }

  // DELETE USER
  async remove(id: string) {
    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
      throw new BadRequestException('Invalid user ID');
    }

    const user = await this.userModel.findByIdAndDelete(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      message: 'User deleted successfully',
    };
  }
}
