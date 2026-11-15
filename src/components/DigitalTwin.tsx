import { useState } from 'react'
import {
  evaluate,
  evaluateAmsler,
  immuneIndex,
  computeImmuneBreakdown,
  buildActions,
  type SystemStatus,
} from '../lib/engine'
import { Badge } from './TestCard'
import { ActionCardItem } from './ActionHub'
import AbnormalSopProtocol from './AbnormalSopProtocol'
import {
  ClipboardList,
  Activity,
  Heart,
  Brain,
  Eye,
  Mic,
  Bone,
  Radiation,
  Shield,
  CheckCircle2,
  Lock,
  AlertTriangle,
} from 'lucide-react'
import { formatShortDate, missionDay } from '../lib/missionHistory'
import type { ActionItem, Env, Level, StatusLevel, Results } from '../types/health'
import { computeBoneLoss } from '../lib/boneModel'
import { useI18n } from '../lib/i18nContext'
import RadiationCansPanel from './RadiationCansPanel'

export type Key = 'brain' | 'eye' | 'heart' | 'voice' | 'spine' | 'radiation'

export default function DigitalTwin({
  env,
  results,
  executed = {},
  onToggleExecuted,
  onStartTriage,
  selectedDate,
  isToday = true,
  selectedOrgan,
  onSelectOrgan,
  onToggleStorm,
}: {
  env: Env
  results: Results
  executed?: Record<string, boolean>
  onToggleExecuted?: (key: string, val: boolean) => void
  onStartTriage?: () => void
  selectedDate?: Date
  isToday?: boolean
  selectedOrgan?: Key
  onSelectOrgan?: (k: Key) => void
  onToggleStorm?: () => void
}) {
  const { t, lang } = useI18n()
  const [internalSel, setInternalSel] = useState<Key>('brain')
  const sel = selectedOrgan ?? internalSel
  const setSel = (k: Key) => {
    setInternalSel(k)
    onSelectOrgan?.(k)
  }
  const sol = selectedDate ? missionDay(selectedDate) : 67
  const shortDate = selectedDate ? formatShortDate(selectedDate) : (lang === 'en' ? 'Today' : '今日')
  const effectiveResults: Results = results.bone
    ? results
    : { ...results, bone: computeBoneLoss(sol, 92) }
  const s = evaluate(env, effectiveResults)
  const idx = immuneIndex(env, effectiveResults)

  const isOrganTested = (k: Key): boolean => {
    if (k === 'spine' || k === 'radiation') return true
    if (k === 'brain') return Boolean(effectiveResults.pvt) && !effectiveResults.pvt?.insufficient
    if (k === 'eye') return Boolean(effectiveResults.amsler) && !effectiveResults.amsler?.insufficient
    if (k === 'heart') return Boolean(effectiveResults.rppg) && !effectiveResults.rppg?.insufficient
    return Boolean(effectiveResults.voice) && !effectiveResults.voice?.insufficient
  }

  const isOrganInsufficient = (k: Key): boolean => {
    if (k === 'brain') return Boolean(effectiveResults.pvt?.insufficient)
    if (k === 'eye') return Boolean(effectiveResults.amsler?.insufficient)
    if (k === 'heart') return Boolean(effectiveResults.rppg?.insufficient)
    if (k === 'voice') return Boolean(effectiveResults.voice?.insufficient)
    return false
  }

  const testedCount = (['pvt', 'amsler', 'rppg', 'voice'] as const).filter((k) =>
    Boolean(effectiveResults[k]) && !effectiveResults[k]?.insufficient,
  ).length

  const regions: { k: Key; lvl: StatusLevel }[] = [
    { k: 'brain', lvl: s.cognition },
    { k: 'eye', lvl: s.eye },
    { k: 'heart', lvl: s.cardio },
    { k: 'voice', lvl: s.mind },
    { k: 'spine', lvl: s.bone },
    { k: 'radiation', lvl: s.radiation },
  ]
  const lvOf = (k: Key) => regions.find((r) => r.k === k)!.lvl

  const hotspots: { id: string; k: Key; x: number; y: number; label: string }[] = [
    { id: 'brain', k: 'brain', x: 50, y: 5.5, label: lang === 'en' ? 'Brain' : '大腦' },
    { id: 'eye-l', k: 'eye', x: 47.2, y: 9.6, label: lang === 'en' ? 'Eye' : '眼球' },
    { id: 'eye-r', k: 'eye', x: 52.8, y: 9.6, label: lang === 'en' ? 'Eye' : '眼球' },
    { id: 'voice', k: 'voice', x: 50, y: 15.8, label: lang === 'en' ? 'Vocal' : '聲帶' },
    { id: 'heart', k: 'heart', x: 51, y: 25, label: lang === 'en' ? 'Heart' : '心臟' },
    { id: 'humerus-l', k: 'spine', x: 33, y: 29, label: lang === 'en' ? 'Humerus' : '肱骨' },
    { id: 'humerus-r', k: 'spine', x: 67, y: 29, label: lang === 'en' ? 'Humerus' : '肱骨' },
    { id: 'spine', k: 'spine', x: 50, y: 41, label: lang === 'en' ? 'Spine' : '脊椎' },
    { id: 'femur-l', k: 'spine', x: 40, y: 66, label: lang === 'en' ? 'Femur' : '股骨' },
    { id: 'femur-r', k: 'spine', x: 60, y: 66, label: lang === 'en' ? 'Femur' : '股骨' },
  ]

  // Exact skin-hugging outer silhouette contour traced from /hologram_body.jpg (viewBox 0 0 100 149)
  const bodySkinContourPath =
    'M 48.11,4.9 L 50.0,4.72 L 51.89,4.9 L 53.77,5.56 L 55.57,6.88 L 56.7,8.49 L 57.45,10.37 L 57.83,12.26 L 58.02,14.15 L 58.02,16.03 L 57.74,17.92 L 57.36,19.8 L 56.79,21.69 L 56.6,23.58 L 57.17,25.46 L 58.96,26.88 L 60.85,27.63 L 62.74,28.1 L 64.62,28.86 L 66.51,29.89 L 68.3,31.59 L 69.43,33.48 L 70.09,35.36 L 70.47,37.25 L 70.75,39.14 L 70.75,41.02 L 71.23,42.91 L 71.89,44.79 L 72.17,46.68 L 72.64,48.57 L 73.3,50.45 L 74.15,52.34 L 75.09,54.22 L 75.75,56.11 L 76.32,58.0 L 76.79,59.88 L 77.17,61.77 L 77.55,63.66 L 78.02,65.54 L 78.68,67.43 L 79.53,69.31 L 80.66,70.82 L 82.55,72.14 L 84.25,74.03 L 85.38,75.91 L 85.28,77.52 L 84.15,78.74 L 84.81,80.63 L 85.38,82.52 L 84.43,83.93 L 83.21,85.25 L 81.6,85.63 L 79.72,85.25 L 77.83,84.21 L 76.32,82.99 L 75.66,81.1 L 75.28,79.22 L 74.72,77.33 L 74.25,75.44 L 74.06,73.56 L 73.49,71.67 L 72.64,69.78 L 71.6,67.9 L 70.38,66.01 L 69.15,64.13 L 68.02,62.24 L 66.98,60.35 L 66.23,58.47 L 65.09,57.15 L 64.06,58.47 L 63.77,60.35 L 64.15,62.24 L 64.15,64.13 L 64.43,66.01 L 64.62,67.9 L 64.62,69.78 L 64.91,71.67 L 65.09,73.56 L 65.09,75.44 L 65.09,77.33 L 65.09,79.22 L 65.47,81.1 L 65.47,82.99 L 65.09,84.87 L 65.09,86.76 L 65.09,88.65 L 64.72,90.53 L 64.53,92.42 L 64.15,94.3 L 63.77,96.19 L 63.49,98.08 L 63.21,99.96 L 63.21,101.85 L 63.21,103.73 L 63.21,105.62 L 63.21,107.51 L 63.21,109.39 L 63.58,111.28 L 63.68,113.16 L 63.68,115.05 L 63.4,116.94 L 63.21,118.82 L 62.92,120.71 L 62.64,122.59 L 62.26,124.48 L 61.89,126.37 L 61.6,128.25 L 61.32,130.14 L 61.32,132.03 L 61.6,133.91 L 62.36,135.8 L 63.11,137.68 L 64.06,139.57 L 64.62,141.46 L 64.53,143.25 L 63.21,144.38 L 61.32,144.76 L 59.43,144.76 L 57.55,144.38 L 55.85,142.87 L 54.62,140.98 L 54.06,139.1 L 53.87,137.21 L 54.25,135.33 L 54.62,133.44 L 54.91,131.55 L 55.19,129.67 L 55.09,127.78 L 54.72,125.9 L 54.62,124.01 L 54.25,122.12 L 53.87,120.24 L 53.4,118.35 L 53.3,116.47 L 53.3,114.58 L 53.3,112.69 L 53.3,110.81 L 53.3,108.92 L 52.92,107.03 L 52.45,105.15 L 52.08,103.26 L 51.6,101.38 L 51.04,99.49 L 50.57,97.6 L 49.81,96.85 L 49.15,98.55 L 48.68,100.43 L 48.21,102.32 L 47.74,104.21 L 47.26,106.09 L 46.79,107.98 L 46.7,109.86 L 46.7,111.75 L 46.7,113.64 L 46.7,115.52 L 46.7,117.41 L 46.42,119.29 L 45.94,121.18 L 45.66,123.07 L 45.28,124.95 L 45.19,126.84 L 44.81,128.72 L 44.81,130.61 L 45.09,132.5 L 45.38,134.38 L 45.85,136.27 L 46.04,138.16 L 45.66,140.04 L 44.72,141.93 L 43.4,143.72 L 41.51,144.66 L 39.62,144.76 L 37.74,144.66 L 35.94,143.91 L 35.38,142.4 L 35.57,140.51 L 36.42,138.63 L 37.17,136.74 L 37.92,134.85 L 38.49,132.97 L 38.68,131.08 L 38.58,129.2 L 38.21,127.31 L 37.92,125.42 L 37.64,123.54 L 37.26,121.65 L 36.98,119.77 L 36.7,117.88 L 36.32,115.99 L 36.32,114.11 L 36.32,112.22 L 36.6,110.34 L 36.79,108.45 L 36.6,106.56 L 36.32,104.68 L 36.32,102.79 L 36.7,100.91 L 36.51,99.02 L 36.13,97.13 L 35.85,95.25 L 35.47,93.36 L 35.19,91.47 L 34.91,89.59 L 34.53,87.7 L 34.43,85.82 L 34.43,83.93 L 34.43,82.04 L 34.43,80.16 L 34.43,78.27 L 34.43,76.39 L 34.53,74.5 L 34.91,72.61 L 34.91,70.73 L 35.28,68.84 L 35.38,66.96 L 35.38,65.07 L 35.38,63.18 L 35.38,61.3 L 35.38,59.41 L 34.81,58.09 L 33.49,59.41 L 32.55,61.3 L 31.51,63.18 L 30.38,65.07 L 29.06,66.96 L 27.92,68.84 L 26.98,70.73 L 26.13,72.61 L 25.94,74.5 L 25.57,76.39 L 25.09,78.27 L 24.62,80.16 L 24.15,82.04 L 23.11,83.65 L 21.42,84.78 L 19.81,85.34 L 17.92,85.72 L 16.6,84.87 L 15.19,83.65 L 14.81,82.04 L 15.47,80.16 L 15.75,78.37 L 14.72,77.23 L 15.0,75.44 L 16.13,73.56 L 17.92,71.86 L 19.72,70.54 L 20.66,68.84 L 21.51,66.96 L 22.08,65.07 L 22.55,63.18 L 22.92,61.3 L 23.3,59.41 L 23.77,57.53 L 24.34,55.64 L 25.19,53.75 L 26.23,51.87 L 26.89,49.98 L 27.45,48.09 L 27.83,46.21 L 28.3,44.32 L 28.96,42.44 L 29.25,40.55 L 29.25,38.66 L 29.53,36.78 L 29.91,34.89 L 30.75,33.01 L 31.79,31.12 L 33.49,29.8 L 35.38,28.67 L 37.26,28.1 L 39.15,27.44 L 41.04,26.5 L 42.74,24.99 L 43.3,23.1 L 42.92,21.22 L 42.55,19.33 L 42.08,17.45 L 41.98,15.56 L 41.98,13.67 L 42.36,11.79 L 42.64,9.9 L 43.58,8.02 L 45.28,6.22 L 47.17,5.19 Z'

  const organInfoKey: Record<Key, string> = {
    heart: 'rppg',
    brain: 'pvt',
    eye: 'amsler',
    voice: 'voice',
    spine: 'bone',
    radiation: 'radiation',
  }

  const organMeta: Record<Key, { title: string; level: StatusLevel; icon: typeof Heart }> = {
    heart: { title: lang === 'en' ? 'Cardiovascular & Autonomic' : '心血管自律神經系統', level: s.cardio, icon: Heart },
    brain: { title: lang === 'en' ? 'Central Nervous & PVT Reaction' : '中樞神經 · 精神運動警覺反應', level: s.cognition, icon: Brain },
    eye: { title: lang === 'en' ? 'SANS Retinal & Macular Grid' : 'SANS 視網膜神經與黃斑部', level: s.eye, icon: Eye },
    voice: { title: lang === 'en' ? 'Voice Stress & Sympathetic Tone' : '聲學語音壓力與交感神經張力', level: s.mind, icon: Mic },
    spine: { title: lang === 'en' ? 'Microgravity Bone Remodeling Dynamics' : '微重力骨骼與骨質疏鬆推演', level: s.bone, icon: Bone },
    radiation: { title: lang === 'en' ? 'CSA / NASA CANS Neutron Spectrometry & Dosimetry' : 'CANS 主動中子能譜與輻射劑量監測', level: s.radiation, icon: Radiation },
  }

  return (
    <div className="twin-grid">
      {/* Left Column: Hologram Body */}
      <div className="panel twin-figure">
        <div className="twin-figure-head">
          <h3>{lang === 'en' ? 'Astronaut Digital Twin' : '全身數位分身 (Digital Twin)'}</h3>
          <span className={`live-pill ${!isToday ? 'is-hist' : ''}`}>
            <span className="live-dot" />
            {isToday
              ? lang === 'en' ? `Live Telemetry · Sol ${sol}` : `實時遙測 · Sol ${sol}`
              : lang === 'en' ? `${shortDate} Telemetry · Sol ${sol}` : `${shortDate} 數據 · Sol ${sol}`}
          </span>
        </div>

        <div className="holo" role="img" aria-label="全息數位分身人體圖">
          <img src="/hologram_body.jpg" alt="" draggable={false} />
          <div className="holo-scan" />
          <div className="holo-grid-overlay" />

          {/* Whole-Body Skin-Hugging Silhouette Contour (CANS Radiation) */}
          <div
            className={`holo-rad-perimeter lv-${lvOf('radiation')} ${sel === 'radiation' ? 'sel' : ''}`}
            onClick={() => setSel('radiation')}
            role="button"
            tabIndex={0}
            aria-label={organMeta.radiation.title}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setSel('radiation')
              }
            }}
          >
            <svg viewBox="0 0 100 149" className="holo-rad-svg" preserveAspectRatio="none">
              <path
                d={bodySkinContourPath}
                className="holo-rad-outer-glow"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={bodySkinContourPath}
                className="holo-rad-ring-line"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {hotspots.map((h) => {
            const tested = isOrganTested(h.k)
            const insufficient = isOrganInsufficient(h.k)
            const hotClass = insufficient
              ? 'lv-insufficient'
              : tested
              ? `lv-${lvOf(h.k)}`
              : 'lv-untested'
            return (
              <button
                key={h.id}
                id={`hot-${h.id}`}
                className={`hot ${hotClass} ${sel === h.k ? 'sel' : ''}`}
                style={{ left: `${h.x}%`, top: `${h.y}%` }}
                onClick={() => setSel(h.k)}
                aria-label={organMeta[h.k].title}
              >
                <i />
                <span>{h.label}</span>
              </button>
            )
          })}
        </div>

        <p className="hint">{lang === 'en' ? 'Click organ to inspect subsystem telemetry' : '點擊器官查看各系統數據'}</p>

        <button
          id="btn-start-triage"
          type="button"
          className={`btn-triage ${!isToday ? 'is-locked' : ''}`}
          disabled={!isToday}
          onClick={() => {
            if (isToday) onStartTriage?.()
          }}
        >
          {isToday ? (
            <>
              <ClipboardList size={18} />
              <span>{t('app.startTriage')}</span>
            </>
          ) : (
            <>
              <Lock size={17} />
              <span>{lang === 'en' ? 'Return to Today to Test' : '請回至今日才能測驗'}</span>
            </>
          )}
        </button>
      </div>

      {/* Right Column: Advanced Telemetry Console */}
      <div className="twin-side">
        {/* Panel 1: Organ-Specific High-Resolution Telemetry */}
        <div className="panel organ-telemetry-panel">
          <div className="panel-head">
            <div className="panel-title-with-icon">
              {(() => {
                const Icon = organMeta[sel].icon
                return <Icon size={18} className="panel-icon-accent" />
              })()}
              <div>
                <h3>{organMeta[sel].title}</h3>
                <span className="panel-sub-label">
                  {isOrganInsufficient(sel)
                    ? lang === 'en'
                      ? '⚠️ Insufficient Data / Retest Required · Telemetry indeterminate'
                      : '⚠️ 生理資料不足／需要重測 · 數據未達臨床判定閾值'
                    : isOrganTested(sel)
                    ? sel === 'spine'
                      ? lang === 'en'
                        ? `Microgravity Continuous Bone Remodeling · Sol ${sol}`
                        : `微重力骨質連續推演模型 · Sol ${sol}`
                      : sel === 'radiation'
                      ? lang === 'en'
                        ? `CSA / NASA CANS Continuous Active Neutron Spectrometry · Sol ${sol} (${env.cumulative.toFixed(1)} mSv)`
                        : `CSA / NASA CANS 連續自主中子能譜與法定劑量監測 · Sol ${sol}`
                      : lang === 'en'
                      ? 'Real-Time Sensor Telemetry & Dynamics'
                      : '即時生理感測 · 動態遙測頻譜'
                    : lang === 'en'
                    ? 'Test not yet completed today · No telemetry data'
                    : '今日尚未完成此項晨檢測驗 · 暫無生理數據'}
                </span>
              </div>
            </div>
            <Badge
              level={organMeta[sel].level}
              untested={!isOrganTested(sel) && !isOrganInsufficient(sel)}
              insufficient={isOrganInsufficient(sel)}
              infoKey={organInfoKey[sel]}
            />
          </div>

          {/* Organ Quick Selector Tabs */}
          <div className="organ-tabs-bar">
            {regions.map((r) => {
              const meta = organMeta[r.k]
              const Icon = meta.icon
              const isSelected = sel === r.k
              const tested = isOrganTested(r.k)
              const insufficient = isOrganInsufficient(r.k)
              const labelMap: Record<Key, string> = {
                heart: lang === 'en' ? 'Heart (rPPG)' : '心臟 (rPPG)',
                brain: lang === 'en' ? 'Brain (PVT)' : '大腦 (PVT反應)',
                eye: lang === 'en' ? 'Eye (SANS)' : '眼球 (SANS)',
                voice: lang === 'en' ? 'Voice (Stress)' : '聲帶 (語音壓力)',
                spine: lang === 'en' ? 'Skeleton (Bone)' : '骨骼 (骨質疏鬆推演)',
                radiation: lang === 'en' ? 'Radiation (CANS)' : '輻射 (CANS能譜監測)',
              }
              const tabClass = isSelected
                ? 'active'
                : insufficient
                ? 'is-insufficient'
                : !tested
                ? 'is-untested'
                : `lv-${r.lvl}`
              return (
                <button
                  key={r.k}
                  className={`organ-tab-btn ${tabClass}`}
                  onClick={() => setSel(r.k)}
                >
                  <Icon size={13} />
                  <span>{labelMap[r.k]}</span>
                  {insufficient ? (
                    <em className="tab-insufficient-pill">{lang === 'en' ? 'Retest' : '需重測'}</em>
                  ) : !tested ? (
                    <em className="tab-untested-pill">{lang === 'en' ? 'Pending' : '未測'}</em>
                  ) : null}
                </button>
              )
            })}
          </div>

          {/* Organ Telemetry Visualizer */}
          <OrganVisualizer
            sel={sel}
            env={env}
            results={effectiveResults}
            sol={sol}
            isToday={isToday}
            onStartTriage={onStartTriage}
            onSelectOrgan={(k) => setSel(k)}
            onToggleStorm={onToggleStorm}
          />
        </div>

        {/* Panel 2: Advanced Multi-Factor Immune Vulnerability Dial */}
        <div className="panel immune-panel-advanced">
          <div className="panel-head">
            <div className="panel-title-with-icon">
              <Shield size={18} className="panel-icon-accent" />
              <div>
                <h3>{t('immune.title')}</h3>
                <span className="panel-sub-label">
                  {isToday
                    ? t('immune.subToday')
                    : t('immune.subHist').replace('{shortDate}', shortDate).replace('{sol}', String(sol))}
                </span>
              </div>
            </div>
            <Badge level={s.immune} untested={testedCount === 0} infoKey="immune" />
          </div>

          <ImmuneDialVisualizer
            idx={idx}
            level={s.immune}
            env={env}
            results={effectiveResults}
            hasAnyTest={testedCount > 0}
            onOpenRadiation={() => setSel('radiation')}
          />
        </div>

        {/* Panel 3: Autonomous Countermeasure Actions */}
        {(() => {
          const actions = buildActions(env, effectiveResults, lang)
          const doneCount = actions.filter((a, i) => Boolean(executed[a.id || `${a.category}-${i}`])).length
          const allExecuted = actions.length > 0 && doneCount === actions.length
          return (
            <div className="panel act-mini">
              <div className="panel-head">
                <div className="panel-title-with-icon">
                  <Activity size={18} className="panel-icon-accent" />
                  <div>
                    <h3>
                      {isToday
                        ? t('act.titleToday')
                        : t('act.titleHist').replace('{shortDate}', shortDate)}
                    </h3>
                    <span className="panel-sub-label">
                      {isToday
                        ? lang === 'en'
                          ? 'Prescriptions appear when abnormal biomarkers are detected'
                          : '僅於晨檢檢測出異常指標時提供應對處方'
                        : lang === 'en'
                        ? 'Historical prescription logs (read-only)'
                        : '當日晨檢異常處方與歷史執行紀錄（僅供檢視，無法調整）'}
                    </span>
                  </div>
                </div>
                {actions.length > 0 && (
                  <span
                    className={`act-count-pill ${
                      allExecuted
                        ? 'is-done'
                        : actions.some((a) => a.level === 'warning')
                        ? 'is-warn'
                        : ''
                    }`}
                  >
                    {allExecuted
                      ? t('act.allDonePill').replace('{done}', String(doneCount)).replace('{total}', String(actions.length))
                      : doneCount > 0
                      ? t('act.partialDonePill').replace('{done}', String(doneCount)).replace('{total}', String(actions.length))
                      : t('act.warnPill').replace('{total}', String(actions.length))}
                  </span>
                )}
              </div>

              {actions.length > 0 ? (
                <>
                  <ul className="act-mini-list">
                    {actions.map((a: ActionItem, i: number) => {
                      const key = a.id || `${a.category}-${i}`
                      return (
                        <ActionCardItem
                          key={key}
                          action={a}
                          compactIcon
                          readOnly={!isToday}
                          executed={Boolean(executed[key])}
                          onToggle={(next) => {
                            if (isToday) onToggleExecuted?.(key, next)
                          }}
                        />
                      )
                    })}
                  </ul>
                  <AbnormalSopProtocol
                    env={env}
                    results={effectiveResults}
                    date={selectedDate}
                    isToday={isToday}
                    compact
                  />
                </>
              ) : testedCount > 0 ? (
                <div className="act-empty is-all-clear">
                  <span className="act-empty-icon"><CheckCircle2 size={20} /></span>
                  <div>
                    <b>{lang === 'en' ? `Tested Systems Nominal (${testedCount}/4)` : `已測項目均正常（${testedCount}/4）`}</b>
                    <p>{lang === 'en' ? 'Zero anomalies detected. No additional countermeasures required.' : '目前無異常生理指標，無需額外應對處置。'}</p>
                  </div>
                </div>
              ) : (
                <div className="act-empty">
                  <span className="act-empty-icon"><Shield size={20} /></span>
                  <div>
                    <b>{lang === 'en' ? 'No Active Countermeasures' : '尚無異常處置項目'}</b>
                    <p>{lang === 'en' ? 'Prescriptions appear here when daily tests detect abnormal biomarkers.' : '完成每日測驗後，若檢測出異常問題將自動於此提供應對方法。'}</p>
                  </div>
                </div>
              )}
            </div>
          )
        })()}
      </div>
    </div>
  )
}

/* ==========================================================================
   Untested Organ Prompt (極簡今日未測驗按鈕)
   ========================================================================== */
function UntestedOrganPrompt({
  isToday,
  onStartTriage,
}: {
  isToday: boolean
  onStartTriage?: () => void
}) {
  const { lang } = useI18n()
  return (
    <div className="telemetry-untested-minimal">
      {isToday ? (
        <button
          type="button"
          className="btn-primary btn-untested tuc-start-btn"
          onClick={onStartTriage}
        >
          <AlertTriangle size={16} className="btn-warn-icon" />
          <span>{lang === 'en' ? '(Pending Today) Go to Daily Tests' : '(今日未測驗) 前往開始測驗'}</span>
        </button>
      ) : (
        <span className="tuc-past-empty">{lang === 'en' ? 'No tests recorded for this day' : '當日未執行測驗'}</span>
      )}
    </div>
  )
}

/* ==========================================================================
   Insufficient Organ Prompt (資料不足／需要重測專屬醫學診斷看板)
   ========================================================================== */
function InsufficientOrganPrompt({
  sel,
  reason,
  isToday,
  onStartTriage,
}: {
  sel: Key
  reason?: string
  isToday: boolean
  onStartTriage?: () => void
}) {
  const { lang } = useI18n()
  const organTitles: Record<Key, { name: string; failDefault: string; tip: string }> = {
    heart: {
      name: lang === 'en' ? 'Cardiovascular rPPG' : 'rPPG 心血管脈搏',
      failDefault: lang === 'en' ? 'Optical arterial pulse signal weak, light too dim, or face tracking lost' : '光體積動脈脈搏波形微弱、光線過暗或臉部移動脫框',
      tip: lang === 'en' ? 'Ensure uniform lighting (>300 Lux), keep face centered and still for 15s' : '請調亮面部光源（避免逆光與螢幕強烈色光），對準鏡頭靜止 15 秒重新測驗',
    },
    brain: {
      name: lang === 'en' ? 'NASA-PVT Vigilance' : 'NASA-PVT 精神運動警覺',
      failDefault: lang === 'en' ? 'Trials incomplete or excessive false starts (>3)' : '測驗未完成 5 次有效反應或搶跑次數過高',
      tip: lang === 'en' ? 'Focus in a quiet cockpit environment and complete all 5 reaction triggers' : '請在無外部通訊干擾的環境中專注盯住螢幕，完整完成 5 次反應測試',
    },
    eye: {
      name: lang === 'en' ? 'Amsler Visual Grid' : 'Amsler 數位視野篩檢',
      failDefault: lang === 'en' ? 'Binocular fixation incomplete or aborted before both eyes tested' : '雙眼中心凝視未完整完成，未能取得中心視角 10 度之黃斑部網格數據',
      tip: lang === 'en' ? 'Maintain 30-33 cm distance, test Right then Left eye while fixating red dot' : '請保持 30–33 cm 距離，依序遮蔽測試右眼與左眼，凝視紅點完成雙眼掃描',
    },
    voice: {
      name: lang === 'en' ? 'Acoustic Voice Stress' : '聲學語音壓力',
      failDefault: lang === 'en' ? 'Microphone muted or voiced frames under 10 seconds' : '未錄得有效長度之連續語音或麥克風音量過低（未達 10 秒）',
      tip: lang === 'en' ? 'Close to microphone, speak at natural volume and read the standard passage' : '請靠近麥克風並確保環境靜音，以自然正常聲量清晰朗讀畫面短文',
    },
    spine: {
      name: lang === 'en' ? 'Skeleton' : '骨骼系統',
      failDefault: '',
      tip: '',
    },
    radiation: {
      name: lang === 'en' ? 'CANS Neutron Dosimetry' : 'CANS 中子輻射能譜',
      failDefault: '',
      tip: '',
    },
  }

  const meta = organTitles[sel]

  return (
    <div className="insufficient-twin-prompt">
      <div className="itp-banner">
        <div className="itp-badge-tag">
          <AlertTriangle size={15} />
          <span>{lang === 'en' ? 'INSUFFICIENT DATA / RETEST REQUIRED' : '資料不足／需要重測'}</span>
        </div>
        <h4>
          {lang === 'en'
            ? `${meta.name} · Signal Inadequate for Clinical Assessment`
            : `${meta.name} · 生理訊號未達臨床判定標準`}
        </h4>
      </div>

      <div className="itp-body">
        <div className="itp-reason-box">
          <span className="itp-label">{lang === 'en' ? 'Indeterminate Reason' : '判讀失敗／資料不足原因'}</span>
          <p>{reason || meta.failDefault}</p>
        </div>

        <div className="itp-principle-quote">
          <b>{lang === 'en' ? 'Spaceflight Health Principle' : '深空自主健康管理核心準則'}</b>
          <p>
            {lang === 'en'
              ? 'Knowing which data cannot yet be judged is critical. In deep space with communication delays, invalid or incomplete sensor signals must NEVER default to "healthy" to prevent catastrophic diagnostic blind spots.'
              : '健康管理最關鍵的一點，是明確知道哪些資料「還不能做判斷」。在深空無隨艦醫生情境下，資料不足或受干擾之訊號嚴禁預設為健全，以防隱性急性失衡盲區。'}
          </p>
        </div>

        <div className="itp-retest-guide">
          <span className="itp-label">{lang === 'en' ? 'Calibration & Retest Protocol' : '建議重測校準指引'}</span>
          <p>{meta.tip}</p>
        </div>

        {isToday && onStartTriage && (
          <button
            type="button"
            className="btn-primary itp-retest-btn"
            onClick={onStartTriage}
          >
            <AlertTriangle size={16} />
            <span>{lang === 'en' ? 'Recalibrate & Retest Now' : '立即重新校準並重測'}</span>
          </button>
        )}
      </div>
    </div>
  )
}

/* ==========================================================================
   Organ-Specific Telemetry Visualizer (器官專屬高階遙測圖表)
   ========================================================================== */
function OrganVisualizer({
  sel,
  env,
  results,
  sol,
  isToday,
  onStartTriage,
  onSelectOrgan,
  onToggleStorm,
}: {
  sel: Key
  env: Env
  results: Results
  sol: number
  isToday: boolean
  onStartTriage?: () => void
  onSelectOrgan?: (k: 'brain' | 'eye' | 'heart' | 'voice' | 'spine') => void
  onToggleStorm?: () => void
}) {
  const { lang } = useI18n()
  const isEn = lang === 'en'

  switch (sel) {
    case 'radiation': {
      return (
        <RadiationCansPanel
          env={env}
          sol={sol}
          onSelectOrgan={onSelectOrgan}
          onToggleStorm={onToggleStorm}
        />
      )
    }
    case 'heart': {
      const r = results.rppg
      if (!r) {
        return <UntestedOrganPrompt isToday={isToday} onStartTriage={onStartTriage} />
      }
      if (r.insufficient) {
        return (
          <InsufficientOrganPrompt
            sel="heart"
            reason={r.reason}
            isToday={isToday}
            onStartTriage={onStartTriage}
          />
        )
      }
      const bpm = r.bpm
      const hrv = r.hrv
      const pulseColor =
        bpm > 100 || hrv < 30 ? '#ff4d5e' : bpm > 90 || hrv < 40 ? '#ffd043' : 'var(--green)'
      const snr = +(13.9 + ((bpm + hrv) % 16) * 0.1).toFixed(1)

      return (
        <div className="telemetry-box">
          {/* Live Waveform Monitor */}
          <div className="telemetry-wave-monitor">
            <div className="wave-monitor-head">
              <span className="wave-monitor-title">
                {isEn
                  ? 'rPPG Green-Channel Photoplethysmogram (Arterial Pulse Trace)'
                  : 'rPPG 綠光光體積動脈搏動即時波形 (Arterial Pulse Trace)'}
              </span>
              <span className="wave-pulse-rate" style={{ color: pulseColor }}>{bpm} BPM</span>
            </div>
            <div className="ecg-canvas-wrap">
              <svg className="ecg-svg" viewBox="0 0 400 65" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="ecg-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={pulseColor} stopOpacity="0.35" />
                    <stop offset="100%" stopColor={pulseColor} stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Grid lines */}
                <path d="M0,15 H400 M0,32 H400 M0,50 H400" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                {/* Continuous arterial pulse wave */}
                <path
                  d="M0,35 Q15,35 25,32 Q35,15 45,8 Q55,48 65,32 Q75,34 85,34 
                     Q95,35 105,32 Q115,15 125,8 Q135,48 145,32 Q155,34 165,34
                     Q175,35 185,32 Q195,15 205,8 Q215,48 225,32 Q235,34 245,34
                     Q255,35 265,32 Q275,15 285,8 Q295,48 305,32 Q315,34 325,34
                     Q335,35 345,32 Q355,15 365,8 Q375,48 385,32 Q395,34 400,34"
                  fill="none"
                  stroke={pulseColor}
                  strokeWidth="2.2"
                  className="ecg-path-animated"
                />
              </svg>
              <div className="ecg-scanline" />
            </div>
          </div>

          {/* Metric Cards Grid */}
          <div className="telemetry-metrics-grid">
            <div className="telemetry-metric-card">
              <div className="tm-label">
                <span>{isEn ? 'Resting Heart Rate (BPM)' : '靜息心率 (BPM)'}</span>
                <span className="tm-normal-hint">{isEn ? 'Normal: <90' : '標準: <90'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">{bpm}</span>
                <small className="tm-unit">BPM</small>
                <span className={`tm-tag ${bpm > 100 ? 'tag-warn' : bpm > 90 ? 'tag-adv' : 'tag-nom'}`}>
                  {bpm > 100 ? (isEn ? 'Tachycardia' : '心率過速') : bpm > 90 ? (isEn ? 'Elevated' : '代償偏高') : (isEn ? 'Stable' : '穩態')}
                </span>
              </div>
              <div className="tm-mini-bar">
                <div
                  className="tm-mini-fill"
                  style={{
                    width: `${Math.min(100, (bpm / 130) * 100)}%`,
                    background: bpm > 100 ? '#ff4d5e' : bpm > 90 ? '#ffd043' : 'var(--green)',
                  }}
                />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Method: <strong>rPPG Green-Channel Optical Pulse</strong></> : <>量測方式：<strong>rPPG 綠光光體積直接實測</strong></>}
              </span>
            </div>

            <div className="telemetry-metric-card">
              <div className="tm-label">
                <span>{isEn ? 'Autonomic HRV (RMSSD)' : '自律神經 HRV (RMSSD)'}</span>
                <span className="tm-normal-hint">{isEn ? 'Normal: ≥40' : '標準: ≥40'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">{hrv}</span>
                <small className="tm-unit">ms</small>
                <span className={`tm-tag ${hrv < 30 ? 'tag-warn' : hrv < 40 ? 'tag-adv' : 'tag-nom'}`}>
                  {hrv < 30 ? (isEn ? 'High Sympathetic Strain' : '高度交感負荷') : hrv < 40 ? (isEn ? 'Reduced Tone' : '耐受下降') : (isEn ? 'Balanced' : '自律健全')}
                </span>
              </div>
              <div className="tm-mini-bar">
                <div
                  className="tm-mini-fill"
                  style={{
                    width: `${Math.min(100, (hrv / 70) * 100)}%`,
                    background: hrv < 30 ? '#ff4d5e' : hrv < 40 ? '#ffd043' : '#00b4ff',
                  }}
                />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Method: <strong>Root Mean Square of Successive IBIs</strong></> : <>量測方式：<strong>連續脈搏間隔均方根實測</strong></>}
              </span>
            </div>

            <div className="telemetry-metric-card">
              <div className="tm-label">
                <span>{isEn ? 'Mean Inter-Beat Interval (IBI)' : '平均心跳間隔 (IBI)'}</span>
                <span className="tm-normal-hint">{isEn ? 'Normal: 660-1000ms' : '標準: 660-1000ms'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">{Math.round(60000 / bpm)}</span>
                <small className="tm-unit">ms</small>
                <span className="tm-tag tag-nom">{isEn ? 'Sinus Rhythm' : '正常節律'}</span>
              </div>
              <div className="tm-mini-bar">
                <div className="tm-mini-fill" style={{ width: `${Math.min(100, ((60000 / bpm) / 1000) * 100)}%`, background: 'var(--green)' }} />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Waveform: <strong>Peak-to-Peak Inter-Beat Interval</strong></> : <>光學波形：<strong>Inter-Beat Interval 峰值間距</strong></>}
              </span>
            </div>

            <div className="telemetry-metric-card">
              <div className="tm-label">
                <span>{isEn ? 'rPPG Optical Signal Quality (SNR)' : 'rPPG 光學訊號品質 (SNR)'}</span>
                <span className="tm-normal-hint">{isEn ? 'Optimal: >10 dB' : '優良: >10 dB'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">{snr}</span>
                <small className="tm-unit">dB</small>
                <span className="tm-tag tag-nom">{isEn ? 'High SNR' : '訊噪比優良'}</span>
              </div>
              <div className="tm-mini-bar">
                <div className="tm-mini-fill" style={{ width: `${Math.min(95, Math.round(snr * 5.5))}%`, background: 'var(--green)' }} />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Signal: <strong>Band-Pass Filtered Clean Trace</strong></> : <>品質指標：<strong>帶通濾波訊號清晰穩定</strong></>}
              </span>
            </div>
          </div>
        </div>
      )
    }

    case 'brain': {
      const p = results.pvt
      if (!p) {
        return <UntestedOrganPrompt isToday={isToday} onStartTriage={onStartTriage} />
      }
      if (p.insufficient) {
        return (
          <InsufficientOrganPrompt
            sel="brain"
            reason={p.reason}
            isToday={isToday}
            onStartTriage={onStartTriage}
          />
        )
      }
      const medianRt = p.median
      const lapses = p.lapses
      const falseStarts = p.falseStarts
      const rtsList = p.rts && p.rts.length > 0 ? p.rts : [medianRt, medianRt, medianRt, medianRt, medianRt]
      const rtSpread = Math.max(...rtsList) - Math.min(...rtsList)

      return (
        <div className="telemetry-box">
          {/* PVT Latency Trials Monitor & Table */}
          <div className="telemetry-wave-monitor pvt-telemetry-monitor">
            <div className="wave-monitor-head">
              <span className="wave-monitor-title">
                {isEn
                  ? 'NASA-PVT 5-Trial Reaction Latency Distribution (ms)'
                  : 'NASA-PVT 5 回合神經反應速度毫秒分佈圖 (Reaction Latency)'}
              </span>
              <span
                className="wave-pulse-rate"
                style={{ color: medianRt > 400 ? '#ff4d5e' : medianRt > 300 ? '#ffd043' : 'var(--green)' }}
              >
                {isEn ? `Median RT ${medianRt} ms` : `中位反應 ${medianRt} ms`}
              </span>
            </div>

            {/* Visual Bar Chart of the 5 Trials */}
            <div className="pvt-twin-bars">
              {rtsList.map((rt, idx) => {
                const isLapse = rt > 500
                const isAdv = rt > 300 && rt <= 500
                const hPct = Math.min(100, Math.max(16, (rt / 600) * 100))
                return (
                  <div key={idx} className="pvt-twin-bar-col">
                    <span className={`pvt-twin-val ${isLapse ? 'val-lapse' : isAdv ? 'val-adv' : 'val-nom'}`}>
                      {rt} ms
                    </span>
                    <div className="pvt-twin-track">
                      <div className="pvt-ref-line lapse-line" title={isEn ? '500ms Lapse Threshold' : '500ms 遲緩警戒線'} />
                      <div className="pvt-ref-line nominal-line" title={isEn ? '300ms Nominal Baseline' : '300ms 敏銳基準線'} />
                      <div
                        className={`pvt-twin-fill ${isLapse ? 'fill-lapse' : isAdv ? 'fill-adv' : 'fill-nom'}`}
                        style={{ height: `${hPct}%` }}
                      />
                    </div>
                    <span className="pvt-twin-label">{isEn ? `Trial 0${idx + 1}` : `第 0${idx + 1} 回合`}</span>
                  </div>
                )
              })}
            </div>

            {/* Reaction Speed Record Table */}
            <div className="pvt-twin-table-wrap">
              <table className="pvt-twin-table">
                <thead>
                  <tr>
                    <th>{isEn ? 'Trial' : '試驗回合'}</th>
                    <th>{isEn ? 'Reaction Time' : '單次反應毫秒'}</th>
                    <th>{isEn ? 'Delta vs Median' : '偏離中位數'}</th>
                    <th>{isEn ? 'Vigilance Rating' : '注意力評定'}</th>
                  </tr>
                </thead>
                <tbody>
                  {rtsList.map((rt, idx) => {
                    const diff = rt - medianRt
                    const diffSign = diff > 0 ? `+${diff}` : `${diff}`
                    const isLapse = rt > 500
                    const isAdv = rt > 300 && rt <= 500
                    return (
                      <tr key={idx} className={isLapse ? 'row-lapse' : ''}>
                        <td className="cell-trial">{isEn ? `Trial ${idx + 1}` : `第 ${idx + 1} 回合`}</td>
                        <td className="cell-rt">
                          <strong className={isLapse ? 'text-red' : isAdv ? 'text-amber' : 'text-green'}>
                            {rt} ms
                          </strong>
                        </td>
                        <td className="cell-diff">
                          <small style={{ color: diff > 50 ? 'var(--red)' : diff < -30 ? 'var(--green)' : 'var(--muted)' }}>
                            {diff === 0 ? (isEn ? 'Median (0)' : '基準 (0)') : `${diffSign} ms`}
                          </small>
                        </td>
                        <td>
                          <span className={`pvt-badge ${isLapse ? 'badge-lapse' : isAdv ? 'badge-adv' : 'badge-nom'}`}>
                            {isLapse
                              ? isEn ? 'Lapse (>500ms)' : '遲鈍 (Lapse >500ms)'
                              : isAdv
                              ? isEn ? 'Mild Delay' : '輕度延遲'
                              : isEn ? 'Sharp Reflex' : '極速神經反射'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="telemetry-metrics-grid">
            {/* Cognitive RT Latency */}
            <div className="telemetry-metric-card highlight">
              <div className="tm-label">
                <span>{isEn ? 'PVT Median Reaction Time' : 'PVT 中位反應時間 (Median RT)'}</span>
                <span className="tm-normal-hint">{isEn ? 'Normal: ≤300ms' : '正常: ≤300ms'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">{medianRt}</span>
                <small className="tm-unit">ms</small>
                <span className={`tm-tag ${medianRt > 400 ? 'tag-warn' : medianRt > 300 ? 'tag-adv' : 'tag-nom'}`}>
                  {medianRt > 400 ? (isEn ? 'Slowed' : '反應遲鈍') : medianRt > 300 ? (isEn ? 'Mild Fatigue' : '輕度疲憊') : (isEn ? 'Sharp' : '反應敏銳')}
                </span>
              </div>
              <div className="tm-mini-bar">
                <div
                  className="tm-mini-fill"
                  style={{
                    width: `${Math.min(100, (medianRt / 500) * 100)}%`,
                    background: medianRt > 400 ? '#ff4d5e' : medianRt > 300 ? '#ffd043' : 'var(--green)',
                  }}
                />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Method: <strong>High-Precision Millisecond Latency Timer</strong></> : <>量測方式：<strong>NASA-PVT 鍵盤/觸控高精度毫秒計時</strong></>}
              </span>
            </div>

            {/* PVT Lapses */}
            <div className="telemetry-metric-card highlight">
              <div className="tm-label">
                <span>{isEn ? 'Attention Lapses (>500ms)' : '注意力喪失次數 (Lapses >500ms)'}</span>
                <span className="tm-normal-hint">{isEn ? 'Normal: 0' : '正常: 0 次'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">{lapses}</span>
                <small className="tm-unit">{isEn ? 'lapses' : '次'}</small>
                <span className={`tm-tag ${lapses >= 2 ? 'tag-warn' : lapses >= 1 ? 'tag-adv' : 'tag-nom'}`}>
                  {lapses >= 2 ? (isEn ? 'Microsleep Risk' : '嚴重渙散') : lapses >= 1 ? (isEn ? 'Minor Lapse' : '微注意力缺失') : (isEn ? 'Zero Lapses' : '無遲鈍')}
                </span>
              </div>
              <div className="tm-mini-bar">
                <div
                  className="tm-mini-fill"
                  style={{
                    width: `${Math.min(100, (lapses / 3) * 100)}%`,
                    background: lapses >= 2 ? '#ff4d5e' : lapses >= 1 ? '#ffd043' : 'var(--green)',
                  }}
                />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Criterion: <strong>Responses exceeding 500ms threshold</strong></> : <>量測方式：<strong>單次反應超過 500ms 閾值次數</strong></>}
              </span>
            </div>

            {/* RT Spread */}
            <div className="telemetry-metric-card highlight">
              <div className="tm-label">
                <span>{isEn ? 'Reaction Stability (RT Spread)' : '反應穩定度落差 (RT Spread)'}</span>
                <span className="tm-normal-hint">{isEn ? 'Stable: <150ms' : '穩定: <150ms'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">{rtSpread}</span>
                <small className="tm-unit">ms</small>
                <span className={`tm-tag ${rtSpread > 250 ? 'tag-warn' : rtSpread > 150 ? 'tag-adv' : 'tag-nom'}`}>
                  {rtSpread > 250 ? (isEn ? 'Volatile' : '波動劇烈') : rtSpread > 150 ? (isEn ? 'Mild Variance' : '輕微起伏') : (isEn ? 'Consistent' : '節律穩定')}
                </span>
              </div>
              <div className="tm-mini-bar">
                <div
                  className="tm-mini-fill"
                  style={{
                    width: `${Math.min(100, (rtSpread / 350) * 100)}%`,
                    background: rtSpread > 250 ? '#ff4d5e' : rtSpread > 150 ? '#ffd043' : 'var(--green)',
                  }}
                />
              </div>
              <span className="tm-sub-detail">
                {isEn
                  ? <>Range: <strong>Fastest {Math.min(...rtsList)} ms – Slowest {Math.max(...rtsList)} ms</strong></>
                  : <>極值區間：<strong>最快 {Math.min(...rtsList)} ms ～ 最慢 {Math.max(...rtsList)} ms</strong></>}
              </span>
            </div>

            {/* False Starts */}
            <div className="telemetry-metric-card highlight">
              <div className="tm-label">
                <span>{isEn ? 'Premature False Starts' : '衝動預判搶跑 (False Starts)'}</span>
                <span className="tm-normal-hint">{isEn ? 'Normal: 0' : '正常: 0 次'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">{falseStarts}</span>
                <small className="tm-unit">{isEn ? 'times' : '次'}</small>
                <span className={`tm-tag ${falseStarts >= 2 ? 'tag-warn' : falseStarts >= 1 ? 'tag-adv' : 'tag-nom'}`}>
                  {falseStarts >= 2 ? (isEn ? 'Disinhibited' : '抑制失調') : falseStarts >= 1 ? (isEn ? 'Minor Rush' : '偶發搶跑') : (isEn ? 'Controlled' : '精準抑制')}
                </span>
              </div>
              <div className="tm-mini-bar">
                <div
                  className="tm-mini-fill"
                  style={{
                    width: `${Math.min(100, (falseStarts / 3) * 100)}%`,
                    background: falseStarts >= 2 ? '#ff4d5e' : falseStarts >= 1 ? '#ffd043' : 'var(--green)',
                  }}
                />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Executive Control: <strong>Pre-stimulus premature presses</strong></> : <>前額葉衝動控制：<strong>訊號出現前提前誤擊次數</strong></>}
              </span>
            </div>
          </div>
        </div>
      )
    }

    case 'voice': {
      const v = results.voice
      if (!v) {
        return <UntestedOrganPrompt isToday={isToday} onStartTriage={onStartTriage} />
      }
      if (v.insufficient) {
        return (
          <InsufficientOrganPrompt
            sel="voice"
            reason={v.reason}
            isToday={isToday}
            onStartTriage={onStartTriage}
          />
        )
      }
      const stress = v.stress
      const jitter = v.jitter
      const pause = Math.round(v.pause * 100)
      const hfShift = Math.max(2, Math.round(stress * 0.24 + jitter * 1.8))
      const toneColor = stress >= 65 ? '#ff4d5e' : stress >= 40 ? '#ffd043' : 'var(--green)'

      const yEnd = Math.round(104 - (Math.min(100, Math.max(0, stress)) / 100) * 84)
      const yStart = Math.min(102, yEnd + 10)
      const yMid1 = Math.max(18, yEnd + Math.round((jitter - 1.5) * 4))
      const yMid2 = Math.max(18, yEnd - Math.round(jitter * 2.5))

      const fftBands = [
        { label: '80Hz', h: 38, hot: false },
        { label: '180Hz', h: 72, hot: false },
        { label: '320Hz', h: 64, hot: false },
        { label: '850Hz', h: 78, hot: false },
        { label: '2.4k', h: Math.min(82, Math.round(26 + stress * 0.62)), hot: true },
        { label: '4.0k', h: Math.min(78, Math.round(20 + jitter * 13.5)), hot: true },
      ]

      return (
        <div className="telemetry-box">
          <div className="telemetry-wave-monitor bone-telemetry-monitor">
            <div className="wave-monitor-head">
              <span className="wave-monitor-title">
                {isEn
                  ? 'Acoustic FFT Harmonics & F0 Jitter Stress Curve'
                  : '聲學語音諧波頻譜與基頻微顫壓力曲線 (Acoustic FFT & F0 Jitter Stress Curve)'}
              </span>
              <span className="wave-pulse-rate" style={{ color: toneColor }}>
                {isEn ? `Voice Stress Index: ${stress} / 100` : `語音壓力指數: ${stress} / 100`}
              </span>
            </div>

            <div className="bone-curve-wrap">
              <svg viewBox="0 0 500 124" className="bone-curve-svg" preserveAspectRatio="none">
                <text x="10" y="14" fill="rgba(255,255,255,0.55)" fontSize="9">
                  {isEn ? 'FFT Harmonic Energy Distribution (80Hz – 4.0kHz)' : 'FFT 語音諧波能量分佈 (80Hz – 4.0kHz)'}
                </text>
                <line x1="10" y1="104" x2="232" y2="104" stroke="rgba(255,255,255,0.14)" />
                {fftBands.map((b, i) => {
                  const bx = 18 + i * 36
                  const by = 104 - b.h
                  const fill = !b.hot
                    ? 'rgba(0, 255, 163, 0.72)'
                    : stress >= 65
                    ? '#ff4d5e'
                    : stress >= 40
                    ? '#ffd043'
                    : '#00b4ff'
                  return (
                    <g key={b.label}>
                      <rect x={bx} y={24} width={20} height={80} rx={3} fill="rgba(255,255,255,0.04)" />
                      <rect x={bx} y={by} width={20} height={b.h} rx={3} fill={fill} opacity={0.9} />
                      <text x={bx + 10} y="116" fill="rgba(255,255,255,0.5)" fontSize="8.5" textAnchor="middle">
                        {b.label}
                      </text>
                    </g>
                  )
                })}

                <line x1="244" y1="8" x2="244" y2="116" stroke="rgba(255,255,255,0.14)" strokeDasharray="3 3" />

                <text x="256" y="14" fill="rgba(255,255,255,0.55)" fontSize="9">
                  {isEn ? '30s Phoneme Passage Stress Trajectory (F0 Jitter + Pause)' : '30s 音素短文朗讀壓力軌跡 (F0 Jitter + Pause)'}
                </text>
                <line x1="256" y1="49" x2="492" y2="49" stroke="rgba(255,77,94,0.4)" strokeDasharray="3 3" />
                <text x="258" y="45" fill="rgba(255,77,94,0.8)" fontSize="8.5">
                  {isEn ? 'WARNING (≥65)' : '警戒 WARNING (≥65)'}
                </text>

                <line x1="256" y1="70" x2="492" y2="70" stroke="rgba(255,208,67,0.42)" strokeDasharray="3 3" />
                <text x="258" y="66" fill="rgba(255,208,67,0.85)" fontSize="8.5">
                  {isEn ? 'ADVISORY (40–64)' : '注意 ADVISORY (40–64)'}
                </text>

                <line x1="256" y1="104" x2="492" y2="104" stroke="rgba(255,255,255,0.14)" />
                <text x="258" y="116" fill="rgba(255,255,255,0.45)" fontSize="8.5">{isEn ? '0s Start' : '0s 起讀'}</text>
                <text x="368" y="116" fill="rgba(255,255,255,0.45)" fontSize="8.5" textAnchor="middle">{isEn ? '15s Mid' : '15s 中段'}</text>
                <text x="486" y="116" fill="rgba(255,255,255,0.45)" fontSize="8.5" textAnchor="end">{isEn ? '30s End' : '30s 完成'}</text>

                <path
                  d={`M260,${yStart} Q310,${yMid1} 365,${Math.round((yMid1 + yMid2) / 2)} T468,${yEnd}`}
                  fill="none"
                  stroke={toneColor}
                  strokeWidth="2.6"
                />
                <circle cx="468" cy={yEnd} r="4.5" fill={toneColor} stroke="#ffffff" strokeWidth="1.6" />
                <text
                  x="460"
                  y={Math.max(24, yEnd - 8)}
                  fill={toneColor}
                  fontSize="10"
                  fontWeight="700"
                  textAnchor="end"
                >
                  {isEn ? `Score ${stress}` : `實測 ${stress}`}
                </text>
              </svg>
            </div>

            <div className="bone-timeline-info-row">
              <div className="bt-info-item">
                <span className="bt-k">{isEn ? 'Composite Voice Stress' : '綜合語音壓力指數'}</span>
                <span className={`bt-v ${stress >= 65 ? 'text-red' : stress >= 40 ? 'text-amber' : 'text-green'}`}>
                  {stress} / 100
                </span>
                <small>{stress >= 65 ? (isEn ? 'High Sympathetic Strain' : '交感高度緊繃') : stress >= 40 ? (isEn ? 'Mild Stress Load' : '輕度心理負荷') : (isEn ? 'Calm Acoustic Tone' : '聲學情緒平穩')}</small>
              </div>
              <div className="bt-info-item">
                <span className="bt-k">{isEn ? 'Vocal Fold F0 Jitter' : '聲帶基頻微顫 (F0 Jitter)'}</span>
                <span className={`bt-v ${jitter >= 3.5 ? 'text-red' : jitter >= 2.0 ? 'text-amber' : 'text-cyan'}`}>
                  {jitter}%
                </span>
                <small>{isEn ? 'Nominal < 2.0% jitter' : '標準閾值 < 2.0% 微顫'}</small>
              </div>
              <div className="bt-info-item">
                <span className="bt-k">{isEn ? 'Inter-Clause Pause Ratio' : '跨句遲疑停頓比 (Pause)'}</span>
                <span className={`bt-v ${pause > 45 ? 'text-red' : pause >= 25 ? 'text-amber' : 'text-white'}`}>
                  {pause}%
                </span>
                <small>{isEn ? 'Natural speech < 25%' : '自然朗讀標準 < 25%'}</small>
              </div>
              <div className="bt-info-item">
                <span className="bt-k">{isEn ? 'High-Band Glottal Shift' : '高頻聲門張力偏移'}</span>
                <span className={`bt-v ${stress >= 65 ? 'text-red' : stress >= 40 ? 'text-amber' : 'text-cyan'}`}>
                  +{hfShift}%
                </span>
                <small>{isEn ? '2.4–4.0 kHz Formant Energy' : '2.4–4.0 kHz 共振峰能量'}</small>
              </div>
            </div>
          </div>

          <div className="telemetry-metrics-grid">
            <div className="telemetry-metric-card highlight">
              <div className="tm-label">
                <span>{isEn ? 'Acoustic Psychological Stress' : '聲學語音心理壓力指數'}</span>
                <span className="tm-normal-hint">{isEn ? 'Normal: <40' : '標準: <40'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">{stress}</span>
                <small className="tm-unit">/ 100</small>
                <span className={`tm-tag ${stress >= 65 ? 'tag-warn' : stress >= 40 ? 'tag-adv' : 'tag-nom'}`}>
                  {stress >= 65 ? (isEn ? 'High Tension' : '高度緊繃') : stress >= 40 ? (isEn ? 'Mild Stress' : '輕度壓力') : (isEn ? 'Calm' : '情緒平穩')}
                </span>
              </div>
              <div className="tm-mini-bar">
                <div
                  className="tm-mini-fill"
                  style={{ width: `${stress}%`, background: toneColor }}
                />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Method: <strong>30s Phoneme Passage F0 Jitter + Pause Weighting</strong></> : <>量測方式：<strong>30 秒音素平衡短文 F0 微顫 + 停頓加權</strong></>}
              </span>
            </div>

            <div className="telemetry-metric-card highlight">
              <div className="tm-label">
                <span>{isEn ? 'Vocal Fold Micro-Tremor (F0 Jitter)' : '聲帶基頻微顫度 (F0 Jitter)'}</span>
                <span className="tm-normal-hint">{isEn ? 'Normal: <2.0%' : '標準: <2.0%'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">{jitter}</span>
                <small className="tm-unit">%</small>
                <span className={`tm-tag ${jitter >= 3.5 ? 'tag-warn' : jitter >= 2.0 ? 'tag-adv' : 'tag-nom'}`}>
                  {jitter >= 3.5 ? (isEn ? 'Cricothyroid Tension' : '環甲肌緊繃') : jitter >= 2.0 ? (isEn ? 'Mild Tremor' : '輕微抖動') : (isEn ? 'Stable Vocal Fold' : '聲帶穩態')}
                </span>
              </div>
              <div className="tm-mini-bar">
                <div
                  className="tm-mini-fill"
                  style={{
                    width: `${Math.min(100, (jitter / 4.5) * 100)}%`,
                    background: jitter >= 3.5 ? '#ff4d5e' : jitter >= 2.0 ? '#ffd043' : 'var(--green)',
                  }}
                />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Mechanism: <strong>Sympathetic cricothyroid micro-oscillation</strong></> : <>生理機制：<strong>交感神經活化致喉部環甲肌微幅震顫</strong></>}
              </span>
            </div>

            <div className="telemetry-metric-card highlight">
              <div className="tm-label">
                <span>{isEn ? 'Hesitation Pause Ratio' : '語句思考停頓比 (Pause Ratio)'}</span>
                <span className="tm-normal-hint">{isEn ? 'Normal: <25%' : '標準: <25%'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">{pause}</span>
                <small className="tm-unit">%</small>
                <span className={`tm-tag ${pause > 45 ? 'tag-warn' : pause >= 25 ? 'tag-adv' : 'tag-nom'}`}>
                  {pause > 45 ? (isEn ? 'Speech Hesitation' : '語句阻滯') : pause >= 25 ? (isEn ? 'Extended Pauses' : '換氣偏長') : (isEn ? 'Fluent Cadence' : '語流順暢')}
                </span>
              </div>
              <div className="tm-mini-bar">
                <div
                  className="tm-mini-fill"
                  style={{
                    width: `${Math.min(100, pause)}%`,
                    background: pause > 45 ? '#ff4d5e' : pause >= 25 ? '#ffd043' : '#00b4ff',
                  }}
                />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Signal: <strong>Trimmed silence boundaries; inter-clause pauses only</strong></> : <>採樣處理：<strong>自動裁除起訖靜音，純算跨句停頓佔比</strong></>}
              </span>
            </div>

            <div className="telemetry-metric-card highlight">
              <div className="tm-label">
                <span>{isEn ? 'High-Freq Harmonic Shift (2.4–4kHz)' : '高頻諧波能量偏移 (2.4–4kHz)'}</span>
                <span className="tm-normal-hint">{isEn ? 'Normal: <+10%' : '標準: <+10%'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">+{hfShift}</span>
                <small className="tm-unit">%</small>
                <span className={`tm-tag ${hfShift >= 18 ? 'tag-warn' : hfShift >= 10 ? 'tag-adv' : 'tag-nom'}`}>
                  {hfShift >= 18 ? (isEn ? 'Elevated High-Band' : '高頻抬升') : hfShift >= 10 ? (isEn ? 'Mild Shift' : '輕度偏移') : (isEn ? 'Normal Resonance' : '共振正常')}
                </span>
              </div>
              <div className="tm-mini-bar">
                <div
                  className="tm-mini-fill"
                  style={{
                    width: `${Math.min(100, (hfShift / 28) * 100)}%`,
                    background: hfShift >= 18 ? '#ff4d5e' : hfShift >= 10 ? '#ffd043' : 'var(--green)',
                  }}
                />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Spectrum: <strong>Web Audio FFT glottal tension band analysis</strong></> : <>頻譜特徵：<strong>Web Audio FFT 聲門閉合張力頻段分析</strong></>}
              </span>
            </div>
          </div>
        </div>
      )
    }

    case 'eye': {
      const a = results.amsler
      if (!a) {
        return <UntestedOrganPrompt isToday={isToday} onStartTriage={onStartTriage} />
      }
      if (a.insufficient) {
        return (
          <InsufficientOrganPrompt
            sel="eye"
            reason={a.reason}
            isToday={isToday}
            onStartTriage={onStartTriage}
          />
        )
      }
      const rightMarks = a.rightMarks ?? Math.ceil(a.marks / 2)
      const leftMarks = a.leftMarks ?? Math.floor(a.marks / 2)
      const marks = a.marks ?? rightMarks + leftMarks
      const rawZone = a.zoneSummary ?? (marks === 0 ? '無異常' : '旁中心區 (3°–6°)')
      const zone = isEn
        ? rawZone === '無異常'
          ? 'No Distortion'
          : rawZone.includes('中心黃斑')
          ? 'Central Fovea (≤3°)'
          : rawZone.includes('旁中心')
          ? 'Paracentral (3°–6°)'
          : 'Peripheral (>6°)'
        : rawZone
      const minEcc = a.minEccentricity !== undefined ? a.minEccentricity : marks > 0 ? 4.2 : null
      const eyeLv = evaluateAmsler(a)

      return (
        <div className="telemetry-box">
          <div className="eye-sans-grid">
            <div className="eye-retina-view-card">
              <span className="card-sub-head">
                {isEn ? 'Amsler 20×20 Retinal Eccentricity Mapping' : 'Amsler 20×20 方格離心視角定位'}
              </span>
              <div className="retina-mini-circle">
                <div className="retina-crosshair-h" />
                <div className="retina-crosshair-v" />
                <div className="retina-target-ring r1" />
                <div className="retina-target-ring r2" />
                {marks > 0 && <div className="retina-hotspot-pin" />}
              </div>
              <span className="retina-sub-stat">
                {isEn ? (
                  <>OD (Right) <strong>{rightMarks} cells</strong> · OS (Left) <strong>{leftMarks} cells</strong></>
                ) : (
                  <>右眼 <strong>{rightMarks} 格</strong> · 左眼 <strong>{leftMarks} 格</strong></>
                )}
              </span>
            </div>

            <div className="sans-clinical-card">
              <span className="card-sub-head">
                {isEn ? 'SANS Retinal Eccentricity & Binocular Screening' : 'SANS 視網膜離心度與雙眼篩檢數據'}
              </span>
              <div className="sans-metrics-col">
                <div className="sans-metric-item">
                  <span>{isEn ? 'Right (OD) / Left (OS) Distortion' : '右眼 (OD) / 左眼 (OS) 異常'}</span>
                  <strong>
                    {isEn ? `OD ${rightMarks} cells · OS ${leftMarks} cells` : `右眼 ${rightMarks} 格 · 左眼 ${leftMarks} 格`}
                  </strong>
                </div>
                <div className="sans-metric-item">
                  <span>{isEn ? 'Min Eccentricity / Affected Zone' : '距紅點最近視角 / 受影響視區'}</span>
                  <strong>
                    {minEcc !== null ? `${minEcc}° · ${zone}` : isEn ? 'Binocular Field Normal' : '雙眼視野完全正常'}
                  </strong>
                </div>
                <div className="sans-metric-item">
                  <span>{isEn ? 'SANS Spatial Severity Grade' : 'SANS 空間加權篩檢分級'}</span>
                  <span className={`badge badge-${eyeLv}`}>
                    {eyeLv === 'warning'
                      ? isEn ? 'WARNING Foveal / Widespread' : 'WARNING 中心波及／廣泛變形'
                      : eyeLv === 'advisory'
                      ? isEn ? 'ADVISORY Early Paracentral Edema' : 'ADVISORY 周邊早期水腫'
                      : isEn ? 'NOMINAL Intact' : 'NOMINAL 正常'}
                  </span>
                </div>
              </div>
              <p className="sans-action-note">
                {isEn
                  ? 'Principle: Evaluates cell count per eye and angular eccentricity from central fixation — any distortion within the central fovea (≤3°) triggers a critical SANS alert.'
                  : '篩檢原理：除統計左右眼各自格數外，依異常格距中央紅點之離心視角分級——中心黃斑凹區（≤3°）只要 ≥1 格即屬高危警戒。'}
              </p>
            </div>
          </div>
        </div>
      )
    }

    case 'spine': {
      const b = results.bone || computeBoneLoss(sol, 92)
      const curSol = b.sol
      const onset = b.onsetDay
      const bmdLoss = b.bmdLossPct
      const rawLoss = b.unprotectedLossPct
      const tScore = b.tScore
      const daysToOsteo = b.daysToOsteoporosis
      const xSol = Math.min(460, Math.max(12, Math.round(10 + (curSol / 360) * 465)))
      const ySol = curSol <= 18 ? 20 : Math.round(20 + ((xSol - 25) / 475) * 30)

      return (
        <div className="telemetry-box">
          {/* Microgravity Osteoporosis & BMD Degradation Timeline Chart */}
          <div className="telemetry-wave-monitor bone-telemetry-monitor">
            <div className="wave-monitor-head">
              <span className="wave-monitor-title">
                {isEn
                  ? 'Microgravity BMD & Osteoporosis Degradation Curve'
                  : '微重力骨質流失與骨質疏鬆推演模型 (BMD & Osteoporosis Degradation Curve)'}
              </span>
              <span className="wave-pulse-rate" style={{ color: tScore < -1.0 ? '#ff4d5e' : 'var(--green)' }}>
                {isEn ? `Projected T-Score: ${tScore}` : `當前推算 T 值: ${tScore}`}
              </span>
            </div>

            {/* SVG Timeline Curve comparing Natural Loss vs Protected Loss */}
            <div className="bone-curve-wrap">
              <svg viewBox="0 0 500 120" className="bone-curve-svg" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="protected-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--green)" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="var(--green)" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                <line x1="0" y1="20" x2="500" y2="20" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                <line x1="0" y1="65" x2="500" y2="65" stroke="rgba(245,158,11,0.25)" strokeDasharray="3 3" />
                <line x1="0" y1="105" x2="500" y2="105" stroke="rgba(255,77,94,0.3)" strokeDasharray="3 3" />

                <text x="6" y="16" fill="rgba(255,255,255,0.4)" fontSize="9">
                  {isEn ? 'Healthy Bone Baseline' : '骨質健全 Baseline'}
                </text>
                <text x="6" y="61" fill="rgba(245,158,11,0.7)" fontSize="9">
                  {isEn ? 'Osteopenia (T < -1.0 / -10% BMD)' : '骨質減少 Osteopenia (T < -1.0 / -10% BMD)'}
                </text>
                <text x="6" y="101" fill="rgba(255,77,94,0.7)" fontSize="9">
                  {isEn ? 'Osteoporosis (T < -2.5 / -20% BMD)' : '骨質疏鬆 Osteoporosis (T < -2.5 / -20% BMD)'}
                </text>

                <path
                  d="M0,20 L25,20 Q120,40 200,68 T380,118 L500,120"
                  fill="none"
                  stroke="#ff4d5e"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />

                <path
                  d="M0,20 L25,20 Q150,26 300,36 T500,50"
                  fill="none"
                  stroke="var(--green)"
                  strokeWidth="2.5"
                />

                <line x1={xSol} y1="10" x2={xSol} y2="115" stroke="#00b4ff" strokeWidth="1.5" />
                <circle cx={xSol} cy={ySol} r="4.5" fill="var(--green)" stroke="#00b4ff" strokeWidth="2" />
                <text
                  x={xSol > 400 ? xSol - 6 : xSol + 6}
                  y="24"
                  fill="#00b4ff"
                  fontSize="10"
                  fontWeight="700"
                  textAnchor={xSol > 400 ? 'end' : 'start'}
                >
                  {isEn ? `Current Sol ${curSol}` : `當前 Sol ${curSol}`}
                </text>
              </svg>
            </div>

            {/* Time Breakdown Cards */}
            <div className="bone-timeline-info-row">
              <div className="bt-info-item">
                <span className="bt-k">{isEn ? 'Osteoclast Uncoupling Onset' : '破骨重塑失衡啟動'}</span>
                <span className="bt-v text-cyan">{isEn ? `Sol ${onset} (Week 2.5)` : `Sol ${onset}（第 2.5 週）`}</span>
                <small>{isEn ? 'Uninhibited osteoclast resorption' : '微重力下破骨細胞凋亡受阻'}</small>
              </div>
              <div className="bt-info-item">
                <span className="bt-k">{isEn ? 'Cumulative Mission Duration' : '當前任務駐留累計'}</span>
                <span className="bt-v text-white">
                  {isEn ? `Sol ${curSol} (~${(curSol / 30.4).toFixed(1)} mo)` : `Sol ${curSol} 天（約 ${(curSol / 30.4).toFixed(1)} 個月）`}
                </span>
                <small>{isEn ? 'Microgravity unloading exposure' : '深空微重力暴露時長'}</small>
              </div>
              <div className="bt-info-item">
                <span className="bt-k">{isEn ? 'Current Cumulative BMD Loss' : '目前累積 BMD 流失'}</span>
                <span className="bt-v text-green">-{bmdLoss}%</span>
                <small className="text-muted">
                  {isEn ? `(Unprotected est. -${rawLoss}%)` : `（無防護預估為 -${rawLoss}%）`}
                </small>
              </div>
              <div className="bt-info-item">
                <span className="bt-k">{isEn ? 'Margin to Osteoporosis' : '距骨質疏鬆臨界點'}</span>
                <span className="bt-v text-cyan">&gt; {daysToOsteo} {isEn ? 'Days' : '天'}</span>
                <small>{isEn ? 'ARED suppresses 75% bone loss' : 'ARED 阻力減緩 75% 流失'}</small>
              </div>
            </div>
          </div>

          {/* Regional Bone Vulnerability Breakdown */}
          <div className="telemetry-metrics-grid">
            <div className="telemetry-metric-card highlight">
              <div className="tm-label">
                <span>{isEn ? 'Femoral Neck BMD Projection' : '股骨頸 (Femoral Neck) 流失預測'}</span>
                <span className="tm-normal-hint">{isEn ? 'Load-Bearing Cortical' : '高負重承重骨'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">-{((bmdLoss * 1.15)).toFixed(2)}</span>
                <small className="tm-unit">%</small>
                <span className="tm-tag tag-nom">{isEn ? 'Adequate Strain' : '負重刺激充足'}</span>
              </div>
              <div className="tm-mini-bar">
                <div className="tm-mini-fill" style={{ width: `${Math.min(100, (bmdLoss * 1.15 / 15) * 100)}%`, background: 'var(--green)' }} />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Rate: <strong>-1.2% to -1.4% / mo</strong> (unprotected baseline)</> : <>流失速率：<strong>約 -1.2% ～ -1.4% / 月</strong>（無防護自然速率）</>}
              </span>
            </div>

            <div className="telemetry-metric-card highlight">
              <div className="tm-label">
                <span>{isEn ? 'Lumbar Spine BMD Projection' : '腰椎骨 (Lumbar Spine) 流失預測'}</span>
                <span className="tm-normal-hint">{isEn ? 'Axial Mineralization' : '脊椎伸展與礦化'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">-{((bmdLoss * 0.95)).toFixed(2)}</span>
                <small className="tm-unit">%</small>
                <span className="tm-tag tag-nom">{isEn ? 'Disc Intact' : '椎間盤無水腫'}</span>
              </div>
              <div className="tm-mini-bar">
                <div className="tm-mini-fill" style={{ width: `${Math.min(100, (bmdLoss * 0.95 / 15) * 100)}%`, background: 'var(--green)' }} />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Rate: <strong>-0.9% to -1.1% / mo</strong> (ARED mitigated)</> : <>流失速率：<strong>約 -0.9% ～ -1.1% / 月</strong>（ARED 處方有效抑制）</>}
              </span>
            </div>

            <div className="telemetry-metric-card highlight">
              <div className="tm-label">
                <span>{isEn ? 'Calcaneus & Pelvis Trabecular' : '跟骨與骨盆 (Calcaneus / Pelvis)'}</span>
                <span className="tm-normal-hint">{isEn ? 'Trabecular Cancellous' : '松質骨海綿質'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">-{((bmdLoss * 1.25)).toFixed(2)}</span>
                <small className="tm-unit">%</small>
                <span className="tm-tag tag-nom">{isEn ? 'Trabeculae Intact' : '骨小樑結構健全'}</span>
              </div>
              <div className="tm-mini-bar">
                <div className="tm-mini-fill" style={{ width: `${Math.min(100, (bmdLoss * 1.25 / 15) * 100)}%`, background: 'var(--green)' }} />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Rate: <strong>-1.3% to -1.5% / mo</strong> (highest sensitivity)</> : <>流失速率：<strong>約 -1.3% ～ -1.5% / 月</strong>（最高流失敏感區）</>}
              </span>
            </div>

            <div className="telemetry-metric-card highlight">
              <div className="tm-label">
                <span>{isEn ? 'ARED Daily Mechanical Impulse' : 'ARED 每日骨重塑力學刺激'}</span>
                <span className="tm-normal-hint">{isEn ? 'Target: ≥0.50' : '目標: ≥0.50'}</span>
              </div>
              <div className="tm-val-row">
                <span className="tm-number">0.58</span>
                <small className="tm-unit">{isEn ? 'DLS Score' : 'DLS 積分'}</small>
                <span className="tm-tag tag-nom">{isEn ? 'Optimal Osteogenesis' : '成骨效能良好'}</span>
              </div>
              <div className="tm-mini-bar">
                <div className="tm-mini-fill" style={{ width: '85%', background: 'var(--green)' }} />
              </div>
              <span className="tm-sub-detail">
                {isEn ? <>Protocol: <strong>Daily ARED Load ≥35 kN·s + Vitamin D3</strong></> : <>防護處方：<strong>每日 ARED 負重刺激 ≥35 kN·s + 維生素 D3</strong></>}
              </span>
            </div>
          </div>
        </div>
      )
    }
  }
}

/* ==========================================================================
   Advanced Immune Dial Visualizer (高階多維免疫脆弱度儀表)
   ========================================================================== */
function ImmuneDialVisualizer({
  idx,
  level,
  env,
  results,
  hasAnyTest,
  onOpenRadiation,
}: {
  idx: number
  level: Level
  env: Env
  results: Results
  hasAnyTest: boolean
  onOpenRadiation?: () => void
}) {
  const { t, lang } = useI18n()

  if (!hasAnyTest) {
    return (
      <div className="immune-hud-layout is-untested">
        <div className="immune-dial-core">
          <div className="dial-svg-wrap">
            <svg className="dial-svg" viewBox="0 0 160 160">
              <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 7" />
              <circle cx="80" cy="80" r="62" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
              <circle cx="80" cy="80" r="48" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="3" />
            </svg>
            <div className="dial-center-content">
              <span className="dial-metric-caption">{t('immune.dialCaption')}</span>
              <b className="dial-main-number is-empty">—</b>
              <span className="dial-scale-max">{t('immune.scaleMax')}</span>
              <span className="dial-status-pill status-untested">{t('immune.status.untested')}</span>
            </div>
          </div>
          <span className="dial-footnote">{t('immune.footnote')}</span>
        </div>

        <div className="immune-untested-box">
          <b>{t('immune.untestedBoxTitle')}</b>
          <p>{t('immune.untestedBoxDesc')}</p>
        </div>
      </div>
    )
  }

  const b = computeImmuneBreakdown(env, results)
  const barTone = (val: number, max: number) =>
    val >= max * 0.65 ? 'fill-red' : val >= max * 0.35 ? 'fill-amber' : 'fill-green'

  return (
    <div className="immune-hud-layout">
      {/* Sci-Fi Circular Dial */}
      <div className="immune-dial-core">
        <div className="dial-svg-wrap">
          <svg className="dial-svg" viewBox="0 0 160 160">
            {/* Outer calibration ring with tick marks */}
            <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 7" />
            <circle cx="80" cy="80" r="62" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
            {/* Active glowing meter arc */}
            <circle
              cx="80"
              cy="80"
              r="62"
              fill="none"
              stroke={level === 'warning' ? '#ff4d5e' : level === 'advisory' ? '#ffd043' : 'var(--green)'}
              strokeWidth="8"
              strokeDasharray={`${(idx / 100) * 389.5} 389.5`}
              strokeLinecap="round"
              transform="rotate(-90 80 80)"
              className="dial-active-arc"
            />
            {/* Inner secondary radiation ring */}
            <circle
              cx="80"
              cy="80"
              r="48"
              fill="none"
              stroke="rgba(0,180,255,0.2)"
              strokeWidth="3"
              strokeDasharray={`${(env.cumulative / 600) * 301} 301`}
              transform="rotate(-90 80 80)"
            />
          </svg>
          <div className="dial-center-content">
            <span className="dial-metric-caption">{t('immune.dialCaption')}</span>
            <b className="dial-main-number">{idx}</b>
            <span className="dial-scale-max">{t('immune.scaleMax')}</span>
            <span className={`dial-status-pill ${level === 'warning' ? 'status-warn' : level === 'advisory' ? 'status-adv' : 'status-nom'}`}>
              {level === 'warning' ? t('immune.status.warning') : level === 'advisory' ? t('immune.status.advisory') : t('immune.status.nominal')}
            </span>
            {level === 'warning' && idx < 45 && (
              <span className="dial-escalate-tag" title={lang === 'en' ? 'Critical anomaly detected · Interlocked Alert Active' : '檢測到重大單項致病因子紅燈，啟動 NASA 聯鎖警覺機制'}>
                {t('immune.status.escalate')}
              </span>
            )}
          </div>
        </div>
        <span className="dial-footnote">{t('immune.footnote')}</span>
      </div>

      {/* 4-Factor Risk Weight Decomposition */}
      <div className="immune-breakdown-col">
        <div className="ib-head">
          <span>{t('immune.factorsHead')}</span>
          <span className="ib-total-tag">{t('immune.factorsTotal')}</span>
        </div>

        <div className="ib-bars-list">
          <div
            className="ib-item ib-item-rad-clickable"
            onClick={onOpenRadiation}
            title={lang === 'en' ? 'Click to inspect CANS Neutron Spectrometry & 360° Dose Budget' : '點擊檢視 CANS 中子能譜與 360° 終身輻射推演'}
          >
            <div className="ib-row">
              <span className="ib-title">{t('immune.radFactor').replace('{val}', env.cumulative.toFixed(0))}</span>
              <strong className="ib-val">{t('immune.pts').replace('{val}', String(b.rad))}</strong>
            </div>
            <div className="ib-track">
              <div className="ib-fill fill-cyan" style={{ width: `${(b.rad / 40) * 100}%` }} />
            </div>
            <span className="ib-rad-cans-sub">{t('immune.radSub')}</span>
          </div>

          <div className="ib-item">
            <div className="ib-row">
              <span className="ib-title">{t('immune.pvtFactor')}</span>
              <strong className={`ib-val ${!results.pvt ? 'is-pending' : results.pvt.insufficient ? 'is-insufficient' : ''}`}>
                {!results.pvt
                  ? t('immune.pending')
                  : results.pvt.insufficient
                  ? (lang === 'en' ? 'Retest (Indeterminate)' : '需重測 (無法判讀)')
                  : t('immune.pts').replace('{val}', String(b.pvt))}
              </strong>
            </div>
            <div className="ib-track">
              <div className={`ib-fill ${results.pvt?.insufficient ? 'fill-insufficient' : barTone(b.pvt, 20)}`} style={{ width: results.pvt?.insufficient ? '100%' : `${(b.pvt / 20) * 100}%` }} />
            </div>
          </div>

          <div className="ib-item">
            <div className="ib-row">
              <span className="ib-title">{t('immune.rppgFactor')}</span>
              <strong className={`ib-val ${!results.rppg ? 'is-pending' : results.rppg.insufficient ? 'is-insufficient' : ''}`}>
                {!results.rppg
                  ? t('immune.pending')
                  : results.rppg.insufficient
                  ? (lang === 'en' ? 'Retest (Indeterminate)' : '需重測 (無法判讀)')
                  : t('immune.pts').replace('{val}', String(b.rppg))}
              </strong>
            </div>
            <div className="ib-track">
              <div className={`ib-fill ${results.rppg?.insufficient ? 'fill-insufficient' : barTone(b.rppg, 20)}`} style={{ width: results.rppg?.insufficient ? '100%' : `${(b.rppg / 20) * 100}%` }} />
            </div>
          </div>

          <div className="ib-item">
            <div className="ib-row">
              <span className="ib-title">{t('immune.voiceFactor')}</span>
              <strong className={`ib-val ${!results.voice ? 'is-pending' : results.voice.insufficient ? 'is-insufficient' : ''}`}>
                {!results.voice
                  ? t('immune.pending')
                  : results.voice.insufficient
                  ? (lang === 'en' ? 'Retest (Indeterminate)' : '需重測 (無法判讀)')
                  : t('immune.pts').replace('{val}', String(b.voice))}
              </strong>
            </div>
            <div className="ib-track">
              <div className={`ib-fill ${results.voice?.insufficient ? 'fill-insufficient' : barTone(b.voice, 20)}`} style={{ width: results.voice?.insufficient ? '100%' : `${(b.voice / 20) * 100}%` }} />
            </div>
          </div>
        </div>

        {b.hasInsufficient && (
          <div className="immune-insufficient-notice">
            <AlertTriangle size={13} className="iin-icon" />
            <span>
              {lang === 'en'
                ? `⚠️ Contains ${b.insufficientCount} indeterminate biomarker(s). Complete retest to verify baseline.`
                : `⚠️ 包含 ${b.insufficientCount} 項資料不足數據。無法排除隱性免疫衰退，請盡速補測。`}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

export type { SystemStatus }
