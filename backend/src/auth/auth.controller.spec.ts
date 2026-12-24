import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

describe('AuthController', () => {
  it('forwards login', async () => {
    const authService = { register: vi.fn().mockResolvedValue('registered'), login: vi.fn().mockResolvedValue('token'), setupAdmin: vi.fn().mockResolvedValue('admin') };
    const controller = new AuthController(authService as unknown as AuthService);
    const dto = { email: 'person@example.com', password: 'secret' } as any;
    await expect(controller.login(dto)).resolves.toBe('token');
    await expect(controller.register(dto)).resolves.toBe('registered');
    await expect(controller.setupAdmin({ ...dto, fullName: 'Test User', setupToken: 'x'.repeat(32) } as any)).resolves.toBe('admin');
    expect(authService.login).toHaveBeenCalledWith(dto);
    expect(authService.register).toHaveBeenCalledWith(dto);
  });
});
