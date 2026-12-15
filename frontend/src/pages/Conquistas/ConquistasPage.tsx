import { useEffect, useMemo, useState } from 'react'
import PageHeading from '../../components/PageHeading'
import { getApiErrorMessage } from '../../services/apiError'
import { getActiveAchievements, getUnlockedAchievements } from '../../services/hydration'
import type { Achievement, UnlockedAchievement } from '../../types/hydration'

type Filter = 'all' | 'unlocked' | 'locked'
type AchievementView = Achievement & { unlockedAt: string | null }

const numberFormat = new Intl.NumberFormat('pt-BR')

const criteriaLabels: Record<string, string> = {
  primeiro_consumo: 'Registre seu primeiro consumo.',
  meta_atingida: 'Alcance sua meta diária de hidratação.',
  sequencia_3_dias: 'Atinja sua meta por 3 dias consecutivos.',
  sequencia_7_dias: 'Atinja sua meta por 7 dias consecutivos.',
}

const criteriaIcons: Record<string, string> = {
  primeiro_consumo: '滴',
  meta_atingida: '◎',
  sequencia_3_dias: '✳',
  sequencia_7_dias: '✦',
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}

export default function ConquistasPage() {
  const [activeAchievements, setActiveAchievements] = useState<Achievement[]>([])
  const [unlockedAchievements, setUnlockedAchievements] = useState<UnlockedAchievement[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([getActiveAchievements(), getUnlockedAchievements()])
      .then(([available, unlocked]) => {
        if (!active) return
        setActiveAchievements(available.filter((achievement) => achievement.ativa))
        setUnlockedAchievements(unlocked)
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError, 'Não foi possível carregar suas conquistas.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const unlockedByAchievementId = useMemo(
    () => new Map(unlockedAchievements.map((achievement) => [achievement.conquista_id, achievement])),
    [unlockedAchievements],
  )
  const achievements: AchievementView[] = activeAchievements.map((achievement) => ({
    ...achievement,
    unlockedAt: unlockedByAchievementId.get(achievement.id)?.desbloqueada_em ?? null,
  }))
  const unlockedCount = achievements.filter((achievement) => achievement.unlockedAt !== null).length
  const lockedCount = achievements.length - unlockedCount
  const points = achievements.reduce((total, achievement) => total + (achievement.unlockedAt ? achievement.pontos : 0), 0)
  const progressPercent = achievements.length ? (unlockedCount / achievements.length) * 100 : 0
  const visibleAchievements = achievements.filter((achievement) => {
    if (filter === 'unlocked') return achievement.unlockedAt !== null
    if (filter === 'locked') return achievement.unlockedAt === null
    return true
  })

  return (
    <div className="achievements-page">
      <PageHeading eyebrow="CADA GOLE CONTA" title="Suas conquistas." description="Celebre os passos que você já deu e descubra os próximos marcos da sua jornada." />

      {error && <div className="dashboard-alert error" role="alert">{error}</div>}

      {loading ? (
        <div className="achievement-loading" aria-label="Carregando conquistas"><div /><div /><div /></div>
      ) : (
        <>
          <section className="achievement-overview" aria-label="Resumo das conquistas">
            <div className="achievement-overview-main">
              <span className="achievement-overview-icon" aria-hidden="true">✦</span>
              <div><p className="card-kicker">SUA JORNADA</p><h2>{unlockedCount} de {achievements.length} conquistas</h2><p>Continue cuidando de você, um hábito de cada vez.</p></div>
            </div>
            <div className="achievement-progress-block">
              <div className="achievement-progress-track" role="progressbar" aria-label="Conquistas desbloqueadas" aria-valuemin={0} aria-valuemax={achievements.length} aria-valuenow={unlockedCount}><span style={{ width: `${progressPercent}%` }} /></div>
              <div className="achievement-progress-label"><span>{lockedCount} ainda por descobrir</span><strong>{numberFormat.format(progressPercent)}%</strong></div>
            </div>
            <div className="achievement-points"><strong>{numberFormat.format(points)}</strong><span>pontos conquistados</span></div>
          </section>

          <div className="achievement-list-heading">
            <div><p className="card-kicker">MARCOS DE HIDRATAÇÃO</p><h2>Suas medalhas</h2></div>
            <div className="achievement-filters" aria-label="Filtrar conquistas">
              <button type="button" className={filter === 'all' ? 'achievement-filter active' : 'achievement-filter'} onClick={() => setFilter('all')}>Todas <span>{achievements.length}</span></button>
              <button type="button" className={filter === 'unlocked' ? 'achievement-filter active' : 'achievement-filter'} onClick={() => setFilter('unlocked')}>Conquistadas <span>{unlockedCount}</span></button>
              <button type="button" className={filter === 'locked' ? 'achievement-filter active' : 'achievement-filter'} onClick={() => setFilter('locked')}>Por conquistar <span>{lockedCount}</span></button>
            </div>
          </div>

          {visibleAchievements.length ? (
            <section className="achievement-grid" aria-label="Lista de conquistas">
              {visibleAchievements.map((achievement) => {
                const isUnlocked = achievement.unlockedAt !== null
                const criterion = criteriaLabels[achievement.criterio] ?? achievement.descricao
                return (
                  <article key={achievement.id} className={isUnlocked ? 'achievement-card unlocked' : 'achievement-card locked'}>
                    <div className="achievement-card-top">
                      <span className="achievement-emblem" aria-hidden="true">{criteriaIcons[achievement.criterio] ?? '✦'}</span>
                      <span className={isUnlocked ? 'achievement-status earned' : 'achievement-status'}>{isUnlocked ? 'Conquistada' : 'Por conquistar'}</span>
                    </div>
                    <h3>{achievement.nome}</h3>
                    <p className="achievement-description">{achievement.descricao}</p>
                    <p className="achievement-criterion"><span>{isUnlocked ? 'MARCO ALCANÇADO' : 'COMO CONQUISTAR'}</span>{criterion}</p>
                    <div className="achievement-card-footer"><span>✦ {numberFormat.format(achievement.pontos)} pontos</span>{achievement.unlockedAt && <time dateTime={achievement.unlockedAt}>Em {formatDate(achievement.unlockedAt)}</time>}</div>
                  </article>
                )
              })}
            </section>
          ) : (
            <div className="achievement-empty"><span aria-hidden="true">✧</span><h3>{achievements.length ? 'Nada por aqui ainda' : 'Nenhuma conquista disponível'}</h3><p>{achievements.length ? 'Mude o filtro para ver outros marcos da sua jornada.' : 'As conquistas aparecerão aqui quando estiverem disponíveis.'}</p></div>
          )}
          <p className="achievement-note">As conquistas são desbloqueadas automaticamente quando você cumpre os critérios.</p>
        </>
      )}
    </div>
  )
}
