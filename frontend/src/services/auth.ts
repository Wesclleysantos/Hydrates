import { createAuthService } from '@hydrates/shared';
import { api } from './api';

const authService = createAuthService(api);

export const loginRequest = authService.loginRequest;
export const registerRequest = authService.registerRequest;
export const updateProfileRequest = authService.updateProfileRequest;
export const deleteAccountRequest = authService.deleteAccountRequest;
