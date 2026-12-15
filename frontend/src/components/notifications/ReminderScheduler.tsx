import { useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { getReminderAgenda } from '../../services/hydration'
import type { ReminderAgenda } from '../../types/hydration'

export default function ReminderScheduler() {
  const { user } = useAuth()
  const [agenda, setAgenda] = useState<ReminderAgenda | null>(null)

  useEffect(() => {
    let active = true
    const refresh = () => {
      getReminderAgenda()
        .then((currentAgenda) => { if (active) setAgenda(currentAgenda) })
        .catch(() => { if (active) setAgenda(null) })
    }
    const refreshOnChange = () => refresh()
    refresh()
    window.addEventListener('hydrates:reminders-updated', refreshOnChange)
    const refreshTimer = window.setInterval(refresh, 15 * 60 * 1000)
    return () => {
      active = false
      window.clearInterval(refreshTimer)
      window.removeEventListener('hydrates:reminders-updated', refreshOnChange)
    }
  }, [user?.id])

  useEffect(() => {
    if (
      !user || !agenda?.lembretes_ativos || agenda.horarios.length === 0 ||
      typeof Notification === 'undefined' || Notification.permission !== 'granted'
    ) return

    const notifyIfScheduled = () => {
      const now = new Date()
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      if (!agenda.horarios.includes(time)) return

      const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const deliveryKey = `hydrates.reminder.last.${user.id}`
      const scheduledKey = `${date}-${time}`
      if (localStorage.getItem(deliveryKey) === scheduledKey) return

      try {
        const notification = new Notification('Hora de se hidratar 💧', {
          body: 'Faça uma pausa e registre um gole de água no Hydrates.',
          tag: `hydrates-${user.id}-${scheduledKey}`,
        })
        notification.onclick = () => {
          window.focus()
          notification.close()
        }
        localStorage.setItem(deliveryKey, scheduledKey)
      } catch {
        // O navegador pode bloquear a entrega mesmo após conceder permissão.
      }
    }

    notifyIfScheduled()
    const timer = window.setInterval(notifyIfScheduled, 15_000)
    document.addEventListener('visibilitychange', notifyIfScheduled)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', notifyIfScheduled)
    }
  }, [agenda, user])

  return null
}
