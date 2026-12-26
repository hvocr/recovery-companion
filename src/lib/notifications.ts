export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!notificationsSupported()) return 'denied'
  return await Notification.requestPermission()
}

export function scheduleDailyReminder(hour: number, minute: number, message: string): number {
  const now = new Date()
  const target = new Date()
  target.setHours(hour, minute, 0, 0)
  if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1)
  const delay = target.getTime() - now.getTime()
  const id = window.setTimeout(() => {
    if (Notification.permission === 'granted') {
      new Notification('Recovery Companion', { body: message, icon: '/icons/icon-192.png' })
    }
    scheduleDailyReminder(hour, minute, message)
  }, delay)
  return id
}

export function cancelReminder(id: number): void {
  clearTimeout(id)
}
