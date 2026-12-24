import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  it('rejects credentials for an unknown account', async () => {
    const users = { findByEmailWithPassword: vi.fn().mockResolvedValue(null) };
    const jwt = { signAsync: vi.fn() };
    const config = { get: vi.fn().mockReturnValue('a'.repeat(32)) };
    const service = new AuthService(users as any, jwt as any, config as any);
    await expect(service.login({ email: 'unknown@example.com', password: 'bad' } as any)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(users.findByEmailWithPassword).toHaveBeenCalledWith('unknown@example.com');
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('registers standard users and requires the configured admin setup token', async () => {
    const users = { create: vi.fn().mockResolvedValue('registered'), createAdmin: vi.fn().mockResolvedValue('admin') };
    const config = { get: vi.fn().mockReturnValue('s'.repeat(32)) };
    const service = new AuthService(users as any, {} as any, config as any);
    const dto = { fullName: 'Admin', email: 'admin@example.com', password: 'longpassword', setupToken: 's'.repeat(32) } as any;
    await expect(service.register(dto)).resolves.toBe('registered');
    await expect(service.setupAdmin(dto)).resolves.toBe('admin');
    expect(users.create).toHaveBeenCalledWith(dto);
    expect(users.createAdmin).toHaveBeenCalledWith({ fullName: 'Admin', email: 'admin@example.com', password: 'longpassword' });
    await expect(service.setupAdmin({ ...dto, setupToken: 'x'.repeat(32) })).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
