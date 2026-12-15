import { createHydrationService } from '@hydrates/shared';
import { api } from './api';

export const hydrationService = createHydrationService(api);
