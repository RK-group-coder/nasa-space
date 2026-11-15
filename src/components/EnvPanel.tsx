import { useState } from 'react'
import { Wind, Gauge, Radiation, Languages } from 'lucide-react'
import { RADIATION_LIMIT_MSV, evaluate } from '../lib/engine'
import type { Env, Results } from '../types/health'
import { useI18n } from '../lib/i18nContext'

export default function EnvPanel({
  env,
  results,
  onOpenRadiation,
}: {
  env: Env
  results: Results
  onOpenRadiation?: () => void
}) {
  const { lang, setLang, t } = useI18n()
  const [showCansTip, setShowCansTip] = useState(false)
  const s = evaluate(env, results)
  const pct = Math.min(100, (env.cumulative / RADIATION_LIMIT_MSV) * 100)
  const neutronMsv = (env.cumulative * 0.3).toFixed(1)

  return (
    <aside id="env-panel" className="env-panel">
      <div className={`env-item lv-${s.environment}`}>
        <Wind size={18} />
        <div>
          <b>{env.co2.toFixed(1)}<small> mmHg</small></b>
          <span>{t('env.co2')}</span>
        </div>
      </div>

      <div className="env-item lv-nominal">
        <Gauge size={18} />
        <div>
          <b>{env.pressure.toFixed(1)}<small> psi</small></b>
          <span>{t('env.pressure')}</span>
        </div>
      </div>

      <div
        className={`env-item env-rad-clickable lv-${env.storm ? 'warning' : s.radiation === 'advisory' ? 'advisory' : 'nominal'}`}
        onClick={onOpenRadiation}
        title={lang === 'en' ? 'Click to view CANS Radiation Telemetry' : '點擊檢視 CANS 輻射實測數據'}
      >
        <Radiation size={18} />
        <div>
          <b>{env.doseRate.toFixed(0)}<small> μSv/h</small></b>
          <span>{t('env.doseRate')}</span>
        </div>
      </div>

      <div
        className="env-item env-cum env-rad-clickable"
        onMouseEnter={() => setShowCansTip(true)}
        onMouseLeave={() => setShowCansTip(false)}
        onClick={onOpenRadiation}
      >
        <div className="cum-head">
          <div className="cum-title-group">
            <span>{t('env.radiation')}</span>
            <span className="env-cans-tag">
              {lang === 'en' ? 'CANS Neutron Spectrometer' : 'CANS 中子光譜儀監控中'}
            </span>
          </div>
          <b>{env.cumulative.toFixed(1)} / {RADIATION_LIMIT_MSV} mSv</b>
        </div>
        <div className="progress thick">
          <i className={`lv-${s.radiation}`} style={{ width: `${pct}%` }} />
        </div>

        {showCansTip && (
          <div className="env-cans-popover" role="tooltip" onClick={(e) => e.stopPropagation()}>
            <div className="ecp-head">
              <strong>
                {lang === 'en'
                  ? 'CSA / NASA CANS Active Neutron Spectrometer'
                  : 'CSA / NASA CANS 連續自主中子光譜儀'}
              </strong>
            </div>
            <p className="ecp-body">
              {lang === 'en'
                ? `Per NASA / CSA standards, secondary neutron radiation accounts for ~30% of station dose (${neutronMsv} mSv). CANS telemetry weights cumulative neutron exposure into the Immune Vulnerability Index (IVI).`
                : `依據 NASA / CSA 規範，高致傷性次級中子輻射佔總劑量約 30%（目前實測 ${neutronMsv} mSv）。本系統整合 CANS 連續自主能譜儀，實時將累積中子劑量加權計入綜合免疫脆弱度（IVI）。`}
            </p>
          </div>
        )}
      </div>

      {/* 網站多語言切換按鈕（位於此條最右側） */}
      <div className="env-lang-toggle-wrap">
        <button
          type="button"
          className="env-lang-btn"
          onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
          title={t('env.langToggle')}
          aria-label={t('env.langToggle')}
        >
          <Languages size={17} className="lang-icon" />
          <span className="lang-labels">
            <span className={`lang-opt ${lang === 'zh' ? 'active' : ''}`}>繁中</span>
            <span className="lang-sep">/</span>
            <span className={`lang-opt ${lang === 'en' ? 'active' : ''}`}>EN</span>
          </span>
        </button>
      </div>
    </aside>
  )
}
