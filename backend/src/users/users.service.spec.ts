import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  const model = { findOne: vi.fn(), create: vi.fn(), find: vi.fn(), countDocuments: vi.fn(), findById: vi.fn(), findByIdAndUpdate: vi.fn(), findByIdAndDelete: vi.fn() };
  const items = { find: vi.fn(), deleteMany: vi.fn(), updateMany: vi.fn() };
  const claims = { find: vi.fn(), deleteMany: vi.fn() };
  const result = (value: unknown) => ({ select: vi.fn().mockReturnThis(), exec: vi.fn().mockResolvedValue(value) });
  let service: UsersService;

  beforeEach(() => {
    vi.resetAllMocks();
    service = new UsersService(Object.assign(function () {}, model) as any, items as any, claims as any);
  });

  it('creates a normalized user and removes the password from the result', async () => {
    model.findOne.mockResolvedValue(null);
    model.create.mockResolvedValue({ toObject: () => ({ email: 'test@example.com', password: 'hash' }) });
    await expect(service.create({ fullName: 'Test', email: 'TEST@example.com', password: 'pw' } as any)).resolves.toEqual({ email: 'test@example.com' });
    expect(model.create).toHaveBeenCalledWith(expect.objectContaining({ email: 'test@example.com', password: expect.any(String) }));
  });

  it('rejects duplicate email and invalid pagination', async () => {
    model.findOne.mockResolvedValue({ _id: 'existing' });
    await expect(service.create({ email: 'test@example.com', password: 'pw' } as any)).rejects.toBeInstanceOf(ConflictException);
    await expect(service.findAll(0, 10)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.findAll(1, 101)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('creates the first admin only when none exists', async () => {
    model.countDocuments.mockReturnValue({ exec: vi.fn().mockResolvedValue(0) });
    model.findOne.mockResolvedValue(null);
    model.create.mockResolvedValue({ toObject: () => ({ email: 'admin@example.com', password: 'hash', role: 'ADMIN' }) });
    await expect(service.createAdmin({ fullName: 'Admin', email: 'ADMIN@example.com', password: 'pw' } as any)).resolves.toEqual({ email: 'admin@example.com', role: 'ADMIN' });
    expect(model.create).toHaveBeenCalledWith(expect.objectContaining({ role: 'ADMIN', email: 'admin@example.com' }));
    model.countDocuments.mockReturnValue({ exec: vi.fn().mockResolvedValue(1) });
    await expect(service.createAdmin({ fullName: 'Other', email: 'other@example.com', password: 'pw' } as any)).rejects.toBeInstanceOf(ConflictException);
  });

  it('finds and updates a user while rejecting invalid and missing IDs', async () => {
    const chain = { select: vi.fn().mockReturnThis(), exec: vi.fn().mockResolvedValue({ _id: '507f1f77bcf86cd799439011' }) };
    model.findById.mockReturnValue(chain);
    await expect(service.findOne('507f1f77bcf86cd799439011')).resolves.toEqual({ _id: '507f1f77bcf86cd799439011' });
    await expect(service.findOne('bad')).rejects.toBeInstanceOf(BadRequestException);
    const updateChain = { select: vi.fn().mockReturnThis(), exec: vi.fn().mockResolvedValue({ email: 'new@example.com' }) };
    model.findByIdAndUpdate.mockReturnValue(updateChain);
    const dto = { email: 'NEW@example.com' } as any;
    await expect(service.update('507f1f77bcf86cd799439011', dto)).resolves.toEqual({ email: 'new@example.com' });
    expect(dto.email).toBe('new@example.com');
    updateChain.exec.mockResolvedValue(null);
    await expect(service.update('507f1f77bcf86cd799439011', {} as any)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deletes a user with their content or reports it missing', async () => {
    items.find.mockReturnValue(result([{ _id: 'item-1' }]));
    claims.find.mockReturnValue(result([{ itemId: 'item-2' }]));
    for (const fn of [items.deleteMany, items.updateMany, claims.deleteMany]) fn.mockReturnValue(result({}));
    model.findByIdAndDelete.mockResolvedValue({ _id: '507f1f77bcf86cd799439011' });
    await expect(service.remove('507f1f77bcf86cd799439011')).resolves.toEqual({ message: 'User deleted successfully' });
    expect(items.deleteMany).toHaveBeenCalledWith({ userId: '507f1f77bcf86cd799439011' });
    expect(items.updateMany).toHaveBeenCalledWith({ _id: { $in: ['item-2'] }, status: 'CLAIMED' }, { $set: { status: 'OPEN' } });
    model.findByIdAndDelete.mockResolvedValue(null);
    await expect(service.remove('507f1f77bcf86cd799439011')).rejects.toBeInstanceOf(NotFoundException);
  });
});
