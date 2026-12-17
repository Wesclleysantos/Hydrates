import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CHANNEL_ID = 'hydration-reminders';
const MAX_DAILY_NOTIFICATIONS = 60;

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Lembretes de hidratação',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'default',
  });
}

export async function getReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await ensureAndroidChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: true } });
  return requested.granted;
}

export async function cancelHydrationReminders(): Promise<void> {
  if (Platform.OS !== 'web') await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function scheduleHydrationReminders(times: string[]): Promise<number> {
  if (Platform.OS === 'web') return 0;
  if (times.length > MAX_DAILY_NOTIFICATIONS) {
    throw new Error(`A agenda tem ${times.length} horários. Aumente o intervalo para manter até ${MAX_DAILY_NOTIFICATIONS} notificações diárias.`);
  }

  await ensureAndroidChannel();
  await Notifications.cancelAllScheduledNotificationsAsync();

  for (const time of times) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(time);
    if (!match) continue;
    const hour = Number(match[1]);
    const minute = Number(match[2]);
    if (hour > 23 || minute > 59) continue;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Hora de se hidratar 💧',
        body: 'Faça uma pausa para beber água.',
        sound: 'default',
        data: { kind: 'hydration-reminder' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: CHANNEL_ID,
      },
    });
  }
  return times.length;
}
