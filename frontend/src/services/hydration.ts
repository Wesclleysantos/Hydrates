import { createHydrationService } from '@hydrates/shared';
import { api } from './api';

const hydrationService = createHydrationService(api);

export const listBeverages = hydrationService.listBeverages;
export const createBeverage = hydrationService.createBeverage;
export const removeBeverage = hydrationService.removeBeverage;
export const getDailyProgress = hydrationService.getDailyProgress;
export const setDailyGoal = hydrationService.setDailyGoal;
export const registerConsumption = hydrationService.registerConsumption;
export const getConsumptionHistory = hydrationService.getConsumptionHistory;
export const getActiveAchievements = hydrationService.getActiveAchievements;
export const getUnlockedAchievements = hydrationService.getUnlockedAchievements;
export const getHydrationSettings = hydrationService.getHydrationSettings;
export const updateHydrationSettings = hydrationService.updateHydrationSettings;
export const getReminderAgenda = hydrationService.getReminderAgenda;
