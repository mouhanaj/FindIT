import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ItemsService } from './items.service.js';
import { ItemStatus, ItemType } from './schemas/item.schema.js';

describe('ItemsService', () => {
  const item = { save: vi.fn() };
  const model = {
    find: vi.fn(), findById: vi.fn(), findOneAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(), countDocuments: vi.fn(),
  };
  const claims = { updateMany: vi.fn(), deleteMany: vi.fn() };
  const query = () => ({ populate: vi.fn().mockReturnThis(), sort: vi.fn().mockReturnThis(), skip: vi.fn().mockReturnThis(), limit: vi.fn().mockReturnThis(), exec: vi.fn() });
  let service: ItemsService;

  beforeEach(() => {
    vi.resetAllMocks();
    service = new ItemsService(Object.assign(function (this: any, data: unknown) { Object.assign(this, data); this.save = item.save; }, model) as any, claims as any);
    claims.updateMany.mockReturnValue({ exec: vi.fn() });
    claims.deleteMany.mockReturnValue({ exec: vi.fn() });
  });

  it('creates an item with its owner', async () => {
    item.save.mockResolvedValue('saved');
    await expect(service.create({ title: 'Keys' } as any, 'owner')).resolves.toBe('saved');
    expect(item.save).toHaveBeenCalled();
  });

  it('filters, sorts and paginates item results', async () => {
    const list = query();
    const count = { exec: vi.fn().mockResolvedValue(11) };
    model.find.mockReturnValue(list);
    model.countDocuments.mockReturnValue(count);
    list.exec.mockResolvedValue(['item']);
    const result = await service.findAll({ search: 'keys', category: 'Personal', type: ItemType.LOST, page: 2, limit: 5 } as any);
    expect(model.find).toHaveBeenCalledWith({ $or: [{ title: { $regex: 'keys', $options: 'i' } }, { description: { $regex: 'keys', $options: 'i' } }], category: { $regex: '^Personal$', $options: 'i' }, type: ItemType.LOST });
    expect(list.skip).toHaveBeenCalledWith(5);
    expect(list.limit).toHaveBeenCalledWith(5);
    expect(result.pagination).toEqual({ total: 11, page: 2, limit: 5, totalPages: 3 });
  });

  it('rejects malformed IDs and reports missing items', async () => {
    await expect(service.findOne('bad')).rejects.toBeInstanceOf(BadRequestException);
    const find = query();
    model.findById.mockReturnValue(find);
    find.exec.mockResolvedValue(null);
    await expect(service.findOne('507f1f77bcf86cd799439011')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates and deletes an item or reports it missing', async () => {
    model.findById.mockReturnValue({ exec: vi.fn().mockResolvedValue({ userId: 'owner' }) });
    const updateQuery = { exec: vi.fn().mockResolvedValue({ _id: 'id' }) };
    model.findOneAndUpdate.mockReturnValue(updateQuery);
    await expect(service.update('507f1f77bcf86cd799439011', { title: 'New' } as any, 'owner', 'USER')).resolves.toEqual({ _id: 'id' });
    const deleteQuery = { exec: vi.fn().mockResolvedValue({ _id: 'id' }) };
    model.findByIdAndDelete.mockReturnValue(deleteQuery);
    await expect(service.remove('507f1f77bcf86cd799439011', 'owner', 'USER')).resolves.toEqual({ message: 'Item deleted successfully' });
    deleteQuery.exec.mockResolvedValue(null);
    await expect(service.remove('507f1f77bcf86cd799439011', 'owner', 'USER')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('treats search text literally instead of as a regular expression', async () => {
    const list = query();
    model.find.mockReturnValue(list);
    model.countDocuments.mockReturnValue({ exec: vi.fn().mockResolvedValue(0) });
    await service.findAll({ category: '.*', location: 'Hall (A)' } as any);
    expect(model.find).toHaveBeenCalledWith({
      category: { $regex: '^\\.\\*$', $options: 'i' },
      location: { $regex: 'Hall \\(A\\)', $options: 'i' },
    });
  });

  it('refuses status transitions that skip the claim workflow', async () => {
    const update = (from: ItemStatus, to: ItemStatus) => {
      model.findById.mockReturnValue({ exec: vi.fn().mockResolvedValue({ userId: 'owner', status: from }) });
      model.findOneAndUpdate.mockReturnValue({ exec: vi.fn().mockResolvedValue({ _id: 'id', status: to }) });
      return service.update('507f1f77bcf86cd799439011', { status: to } as any, 'owner', 'USER');
    };
    await expect(update(ItemStatus.OPEN, ItemStatus.CLAIMED)).rejects.toBeInstanceOf(ConflictException);
    await expect(update(ItemStatus.RESOLVED, ItemStatus.OPEN)).rejects.toBeInstanceOf(ConflictException);
    await expect(update(ItemStatus.CLAIMED, ItemStatus.RESOLVED)).resolves.toMatchObject({ status: ItemStatus.RESOLVED });
    expect(claims.updateMany).toHaveBeenCalledOnce();
  });

  it('allows only the owner or an admin to change or delete an item', async () => {
    model.findById.mockReturnValue({ exec: vi.fn().mockResolvedValue({ userId: 'owner' }) });
    await expect(service.update('507f1f77bcf86cd799439011', {} as any, 'other', 'USER')).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.remove('507f1f77bcf86cd799439011', 'other', 'USER')).rejects.toBeInstanceOf(ForbiddenException);

    const updateQuery = { exec: vi.fn().mockResolvedValue({ _id: 'id' }) };
    model.findOneAndUpdate.mockReturnValue(updateQuery);
    await expect(service.update('507f1f77bcf86cd799439011', {} as any, 'admin', 'ADMIN')).resolves.toEqual({ _id: 'id' });
    const deleteQuery = { exec: vi.fn().mockResolvedValue({ _id: 'id' }) };
    model.findByIdAndDelete.mockReturnValue(deleteQuery);
    await expect(service.remove('507f1f77bcf86cd799439011', 'admin', 'ADMIN')).resolves.toEqual({ message: 'Item deleted successfully' });
  });
});
