import { ConflictException, ForbiddenException } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

describe('UsersController', () => {
  const service = { create: vi.fn(), findAll: vi.fn(), findOne: vi.fn(), update: vi.fn(), remove: vi.fn() };
  let controller: UsersController;

  beforeEach(() => {
    vi.resetAllMocks();
    controller = new UsersController(service as unknown as UsersService);
  });

  it('forwards admin create, list and delete operations', () => {
    const createDto = { email: 'new@example.com' } as any;
    service.create.mockReturnValue('created');
    service.findAll.mockReturnValue('users');
    service.remove.mockReturnValue('removed');
    expect(controller.create(createDto)).toBe('created');
    const admin = { userId: 'admin-1', role: 'ADMIN' };
    expect(controller.findAll({ page: 2, limit: 5 })).toBe('users');
    expect(controller.remove('user-2', admin)).toBe('removed');
    expect(() => controller.remove('admin-1', admin)).toThrow(ConflictException);
    expect(service.findAll).toHaveBeenCalledWith(2, 5);
    expect(service.create).toHaveBeenCalledWith(createDto);
    expect(service.remove).toHaveBeenCalledWith('user-2');
  });

  it('allows a user to view and update their own profile', () => {
    const user = { userId: 'user-1', role: 'USER' };
    const dto = { fullName: 'New name' } as any;
    service.findOne.mockReturnValue('profile');
    service.update.mockReturnValue('updated');
    expect(controller.findOne('user-1', user)).toBe('profile');
    expect(controller.update('user-1', dto, user)).toBe('updated');
    expect(service.findOne).toHaveBeenCalledWith('user-1');
    expect(service.update).toHaveBeenCalledWith('user-1', dto);
  });

  it('allows an admin to access another profile and blocks another user', async () => {
    const admin = { userId: 'admin-1', role: 'ADMIN' };
    expect(() => controller.findOne('user-2', { userId: 'user-1', role: 'USER' })).toThrow(ForbiddenException);
    expect(() => controller.update('user-2', {} as any, { userId: 'user-1', role: 'USER' })).toThrow(ForbiddenException);
    await controller.findOne('user-2', admin);
    await controller.update('user-2', {} as any, admin);
    expect(service.findOne).toHaveBeenCalledWith('user-2');
    expect(service.update).toHaveBeenCalledWith('user-2', {});
  });
});
