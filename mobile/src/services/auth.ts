import { createAuthService } from '@hydrates/shared';
import { api } from './api';

export const authService = createAuthService(api);
