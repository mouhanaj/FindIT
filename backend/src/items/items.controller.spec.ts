import { ItemsController } from './items.controller.js';
import { ItemsService } from './items.service.js';
import { ItemType } from './schemas/item.schema.js';

describe('ItemsController', () => {
  const service = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
  let controller: ItemsController;

  beforeEach(() => {
    vi.resetAllMocks();
    controller = new ItemsController(service as unknown as ItemsService);
  });

  it('creates an item for the authenticated user', () => {
    const dto = { title: 'Keys' } as any;
    service.create.mockReturnValue('created');
    expect(controller.create(dto, { userId: 'user-1', role: 'USER' })).toBe('created');
    expect(service.create).toHaveBeenCalledWith(dto, 'user-1');
  });

  it('forwards list filters', () => {
    const query = { search: 'keys', type: ItemType.LOST } as any;
    service.findAll.mockReturnValue('items');
    expect(controller.findAll(query)).toBe('items');
    expect(service.findAll).toHaveBeenCalledWith(query);
  });

  it('forwards find, update and delete operations', () => {
    const update = { title: 'Updated' } as any;
    service.findOne.mockReturnValue('one');
    service.update.mockReturnValue('updated');
    service.remove.mockReturnValue('removed');
    expect(controller.findOne('id')).toBe('one');
    const user = { userId: 'owner', role: 'USER' };
    expect(controller.update('id', update, user)).toBe('updated');
    expect(controller.remove('id', user)).toBe('removed');
    expect(service.findOne).toHaveBeenCalledWith('id');
    expect(service.update).toHaveBeenCalledWith('id', update, 'owner', 'USER');
    expect(service.remove).toHaveBeenCalledWith('id', 'owner', 'USER');
  });
});
