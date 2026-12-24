import { ClaimsController } from './claims.controller.js';
import { ClaimsService } from './claims.service.js';

describe('ClaimsController', () => {
  const service = {
    create: vi.fn(), findAll: vi.fn(), findOne: vi.fn(), update: vi.fn(), remove: vi.fn(),
  };
  let controller: ClaimsController;

  beforeEach(() => {
    vi.resetAllMocks();
    controller = new ClaimsController(service as unknown as ClaimsService);
  });

  it('forwards create and list with authenticated identity', () => {
    const dto = { itemId: 'item-1' } as any;
    const user = { userId: 'user-1', role: 'USER' };
    service.create.mockReturnValue('created');
    service.findAll.mockReturnValue('claims');
    expect(controller.create(dto, user)).toBe('created');
    expect(controller.findAll(user)).toBe('claims');
    expect(service.create).toHaveBeenCalledWith(dto, 'user-1');
    expect(service.findAll).toHaveBeenCalledWith('user-1', 'USER');
  });

  it('forwards find, update and delete with authenticated identity', () => {
    const user = { userId: 'user-1', role: 'ADMIN' };
    const dto = { status: 'APPROVED' } as any;
    service.findOne.mockReturnValue('claim');
    service.update.mockReturnValue('updated');
    service.remove.mockReturnValue('removed');
    expect(controller.findOne('claim-1', user)).toBe('claim');
    expect(controller.update('claim-1', dto, user)).toBe('updated');
    expect(controller.remove('claim-1', user)).toBe('removed');
    expect(service.findOne).toHaveBeenCalledWith('claim-1', 'user-1', 'ADMIN');
    expect(service.update).toHaveBeenCalledWith('claim-1', dto, 'user-1', 'ADMIN');
    expect(service.remove).toHaveBeenCalledWith('claim-1', 'user-1', 'ADMIN');
  });
});
