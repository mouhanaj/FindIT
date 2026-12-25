import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ClaimsService } from './claims.service.js';
import { ClaimStatus } from './entities/claim.entity.js';
import { ItemStatus } from '../items/schemas/item.schema.js';

describe('ClaimsService', () => {
  const claims = { findOne: vi.fn(), create: vi.fn(), findById: vi.fn(), findOneAndUpdate: vi.fn(), updateMany: vi.fn(), findByIdAndDelete: vi.fn() };
  const items = { findById: vi.fn(), find: vi.fn(), findOneAndUpdate: vi.fn(), updateOne: vi.fn() };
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
    const claim = { _id: '507f1f77bcf86cd799439015', itemId: '507f1f77bcf86cd799439014', status: ClaimStatus.PENDING };
    const item = { _id: '507f1f77bcf86cd799439014', userId: '507f1f77bcf86cd799439012', status: ItemStatus.OPEN };
    const approved = { ...claim, status: ClaimStatus.APPROVED };
    claims.findById.mockResolvedValue(claim);
    items.findById.mockResolvedValue(item);
    items.findOneAndUpdate.mockResolvedValue(item);
    claims.findOneAndUpdate.mockResolvedValue(approved);
    claims.updateMany.mockReturnValue({ exec: vi.fn().mockResolvedValue({}) });
    await expect(service.update('507f1f77bcf86cd799439015', { status: ClaimStatus.APPROVED } as any, '507f1f77bcf86cd799439012', 'USER')).resolves.toBe(approved);
    expect(items.findOneAndUpdate).toHaveBeenCalledWith({ _id: item._id, status: ItemStatus.OPEN }, { $set: { status: ItemStatus.CLAIMED } });
    expect(claims.updateMany).toHaveBeenCalledOnce();
    await expect(service.update('bad', {} as any, 'user', 'USER')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lets the item owner reject another user claim without claiming the item', async () => {
    const itemOwnerId = '507f1f77bcf86cd799439012';
    const claimantId = '507f1f77bcf86cd799439013';
    const item = { userId: itemOwnerId, status: ItemStatus.OPEN };
    const claim = { itemId: '507f1f77bcf86cd799439014', userId: claimantId, status: ClaimStatus.PENDING };
    const rejected = { ...claim, status: ClaimStatus.REJECTED };
    claims.findById.mockResolvedValue(claim);
    items.findById.mockResolvedValue(item);
    claims.findOneAndUpdate.mockResolvedValue(rejected);

    await expect(service.update('507f1f77bcf86cd799439015', { status: ClaimStatus.REJECTED } as any, itemOwnerId, 'USER')).resolves.toBe(rejected);
    expect(items.findOneAndUpdate).not.toHaveBeenCalled();
    expect(claims.updateMany).not.toHaveBeenCalled();
    await expect(service.update('507f1f77bcf86cd799439015', { status: ClaimStatus.APPROVED } as any, claimantId, 'USER')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('supports the two-user lifecycle: claimant submits and item owner approves', async () => {
    const itemOwnerId = '507f1f77bcf86cd799439012';
    const claimantId = '507f1f77bcf86cd799439013';
    const itemId = '507f1f77bcf86cd799439014';
    const claimId = '507f1f77bcf86cd799439015';
    const item = { _id: itemId, userId: itemOwnerId, status: ItemStatus.OPEN };
    const claim = { _id: claimId, itemId, userId: claimantId, status: ClaimStatus.PENDING };
    const approved = { ...claim, status: ClaimStatus.APPROVED };
    items.findById.mockResolvedValue(item);
    claims.findOne.mockResolvedValue(null);
    claims.create.mockResolvedValue(claim);
    await expect(service.create({ itemId, description: 'Proof that this is my backpack.' } as any, claimantId)).resolves.toBe(claim);
    expect(claims.create).toHaveBeenCalledWith(expect.objectContaining({ userId: expect.any(Object) }));

    claims.findById.mockResolvedValue(claim);
    items.findOneAndUpdate.mockResolvedValue(item);
    claims.findOneAndUpdate.mockResolvedValue(approved);
    claims.updateMany.mockReturnValue({ exec: vi.fn().mockResolvedValue({ modifiedCount: 0 }) });
    await expect(service.update(claimId, { status: ClaimStatus.APPROVED } as any, itemOwnerId, 'USER')).resolves.toBe(approved);
  });

  it('gives the item back when the claim was withdrawn during its approval', async () => {
    const itemOwnerId = '507f1f77bcf86cd799439012';
    const item = { _id: '507f1f77bcf86cd799439014', userId: itemOwnerId, status: ItemStatus.OPEN };
    claims.findById.mockResolvedValue({ _id: '507f1f77bcf86cd799439015', itemId: item._id, status: ClaimStatus.PENDING });
    items.findById.mockResolvedValue(item);
    items.findOneAndUpdate.mockResolvedValue(item);
    claims.findOneAndUpdate.mockResolvedValue(null);
    await expect(service.update('507f1f77bcf86cd799439015', { status: ClaimStatus.APPROVED } as any, itemOwnerId, 'USER')).rejects.toBeInstanceOf(ConflictException);
    expect(items.updateOne).toHaveBeenCalledWith({ _id: item._id, status: ItemStatus.CLAIMED }, { $set: { status: ItemStatus.OPEN } });
  });

  it('lets a claimant withdraw a pending claim but not a processed one', async () => {
    const claimantId = '507f1f77bcf86cd799439013';
    const claim = { itemId: '507f1f77bcf86cd799439014', userId: claimantId, status: ClaimStatus.REJECTED };
    claims.findById.mockResolvedValue(claim);
    items.findById.mockResolvedValue({ userId: '507f1f77bcf86cd799439012' });
    await expect(service.remove('507f1f77bcf86cd799439015', claimantId, 'USER')).rejects.toBeInstanceOf(ConflictException);
    claims.findById.mockResolvedValue({ ...claim, status: ClaimStatus.PENDING });
    await expect(service.remove('507f1f77bcf86cd799439015', claimantId, 'USER')).resolves.toEqual({ message: 'Claim deleted successfully' });
  });
});
