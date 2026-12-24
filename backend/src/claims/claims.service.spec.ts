import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ClaimsService } from './claims.service.js';
import { ClaimStatus } from './entities/claim.entity.js';
import { ItemStatus } from '../items/schemas/item.schema.js';

describe('ClaimsService', () => {
  const claims = { findOne: vi.fn(), create: vi.fn(), findById: vi.fn(), updateMany: vi.fn(), findByIdAndDelete: vi.fn() };
  const items = { findById: vi.fn(), find: vi.fn() };
  let service: ClaimsService;

  beforeEach(() => {
    vi.resetAllMocks();
    service = new ClaimsService(claims as any, items as any);
  });

  it('rejects malformed users and claiming an owned or unavailable item', async () => {
    await expect(service.create({ itemId: '507f1f77bcf86cd799439011' } as any, 'bad')).rejects.toBeInstanceOf(BadRequestException);
    items.findById.mockResolvedValue({ userId: '507f1f77bcf86cd799439012', status: ItemStatus.OPEN });
    await expect(service.create({ itemId: '507f1f77bcf86cd799439011' } as any, '507f1f77bcf86cd799439012')).rejects.toBeInstanceOf(ConflictException);
    items.findById.mockResolvedValue(null);
    await expect(service.create({ itemId: '507f1f77bcf86cd799439011' } as any, '507f1f77bcf86cd799439013')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('creates a claim for an available item when no duplicate exists', async () => {
    items.findById.mockResolvedValue({ userId: '507f1f77bcf86cd799439012', status: ItemStatus.OPEN });
    claims.findOne.mockResolvedValue(null);
    claims.create.mockResolvedValue({ status: ClaimStatus.PENDING });
    await expect(service.create({ itemId: '507f1f77bcf86cd799439011' } as any, '507f1f77bcf86cd799439013')).resolves.toEqual({ status: ClaimStatus.PENDING });
  });

  it('blocks unauthorized access and allows the claim owner to read it', async () => {
    const claim = { itemId: '507f1f77bcf86cd799439014', userId: '507f1f77bcf86cd799439013' };
    claims.findById.mockResolvedValue(claim);
    items.findById.mockResolvedValue({ userId: '507f1f77bcf86cd799439012' });
    await expect(service.findOne('507f1f77bcf86cd799439015', '507f1f77bcf86cd799439016', 'USER')).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.findOne('507f1f77bcf86cd799439015', '507f1f77bcf86cd799439013', 'USER')).resolves.toBe(claim);
  });

  it('approves a pending claim and rejects invalid or unauthorized updates', async () => {
    const claim = { _id: '507f1f77bcf86cd799439015', itemId: '507f1f77bcf86cd799439014', status: ClaimStatus.PENDING, save: vi.fn() };
    const item = { userId: '507f1f77bcf86cd799439012', status: ItemStatus.OPEN, save: vi.fn() };
    claims.findById.mockResolvedValue(claim);
    items.findById.mockResolvedValue(item);
    claims.updateMany.mockReturnValue({ exec: vi.fn().mockResolvedValue({}) });
    await expect(service.update('507f1f77bcf86cd799439015', { status: ClaimStatus.APPROVED } as any, '507f1f77bcf86cd799439012', 'USER')).resolves.toBe(claim);
    expect(item.status).toBe(ItemStatus.CLAIMED);
    expect(item.save).toHaveBeenCalled();
    expect(claim.save).toHaveBeenCalled();
    await expect(service.update('bad', {} as any, 'user', 'USER')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lets the item owner reject another user claim without claiming the item', async () => {
    const itemOwnerId = '507f1f77bcf86cd799439012';
    const claimantId = '507f1f77bcf86cd799439013';
    const item = { userId: itemOwnerId, status: ItemStatus.OPEN, save: vi.fn() };
    const claim = { itemId: '507f1f77bcf86cd799439014', userId: claimantId, status: ClaimStatus.PENDING, save: vi.fn() };
    claims.findById.mockResolvedValue(claim);
    items.findById.mockResolvedValue(item);

    await expect(service.update('507f1f77bcf86cd799439015', { status: ClaimStatus.REJECTED } as any, itemOwnerId, 'USER')).resolves.toBe(claim);
    expect(claim.status).toBe(ClaimStatus.REJECTED);
    expect(claim.save).toHaveBeenCalledOnce();
    expect(item.status).toBe(ItemStatus.OPEN);
    expect(item.save).not.toHaveBeenCalled();
    await expect(service.update('507f1f77bcf86cd799439015', { status: ClaimStatus.APPROVED } as any, claimantId, 'USER')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('supports the two-user lifecycle: claimant submits and item owner approves', async () => {
    const itemOwnerId = '507f1f77bcf86cd799439012';
    const claimantId = '507f1f77bcf86cd799439013';
    const itemId = '507f1f77bcf86cd799439014';
    const claimId = '507f1f77bcf86cd799439015';
    const item = { userId: itemOwnerId, status: ItemStatus.OPEN, save: vi.fn() };
    const claim = { _id: claimId, itemId, userId: claimantId, status: ClaimStatus.PENDING, save: vi.fn() };
    items.findById.mockResolvedValue(item);
    claims.findOne.mockResolvedValue(null);
    claims.create.mockResolvedValue(claim);
    await expect(service.create({ itemId, description: 'Proof that this is my backpack.' } as any, claimantId)).resolves.toBe(claim);
    expect(claims.create).toHaveBeenCalledWith(expect.objectContaining({ userId: expect.any(Object) }));

    claims.findById.mockResolvedValue(claim);
    claims.updateMany.mockReturnValue({ exec: vi.fn().mockResolvedValue({ modifiedCount: 0 }) });
    await expect(service.update(claimId, { status: ClaimStatus.APPROVED } as any, itemOwnerId, 'USER')).resolves.toBe(claim);
    expect(claim.userId).toBe(claimantId);
    expect(claim.status).toBe(ClaimStatus.APPROVED);
    expect(item.status).toBe(ItemStatus.CLAIMED);
  });
});
