import type { Env } from '../types/health'
import { computeCurrentRadiation } from '../lib/radiationModel'
import { useI18n } from '../lib/i18nContext'

export default function RadiationCansPanel({
  env,
  sol,
}: {
  env: Env
  sol: number
  onSelectOrgan?: (k: 'brain' | 'eye' | 'heart' | 'voice' | 'spine') => void
  onToggleStorm?: () => void
}) {
  const { lang } = useI18n()
  const data = computeCurrentRadiation(sol, env)

  // Semi-circular / 240-deg arc gauge geometry (r = 68, arc = 240 deg)
  const r = 68
  const fullCircumference = 2 * Math.PI * r // 427.26
  const arcSpan = fullCircumference * (240 / 360) // 284.84
  const filledArc = (data.careerUsagePct / 100) * arcSpan

  const statusTone =
    data.careerUsagePct >= 75 || env.storm
      ? '#ff4d5e'
      : data.careerUsagePct >= 25
      ? '#ffd043'
      : 'var(--green)'

  const rateTone =
    env.storm || data.doseRateUsvH > 45
      ? '#ff4d5e'
      : data.doseRateUsvH > 28
      ? '#ffd043'
      : '#eef6ff'

  return (
    <div className="telemetry-box">
      {/* Top Split: Left (NASA-STD-3001 600 mSv Dosimeter) | Right (CSA CANS 30% Neutron Breakdown) */}
      <div className="rad-instrument-grid">
        {/* Left Instrument: Current Career Dose Limit Meter */}
        <div className="rad-meter-box">
          <div className="rad-box-header">
            <span className="rad-box-title">
              {lang === 'en'
                ? 'NASA-STD-3001 Career Exposure Meter'
                : 'NASA-STD-3001 任務累積輻射量表'}
            </span>
            <span className="rad-box-sub">
              {lang === 'en' ? `Sol ${sol} Live Telemetry` : `Sol ${sol} 實時遙測`}
            </span>
          </div>

          <div className="rad-gauge-layout">
            <div className="rad-arc-wrap">
              <svg viewBox="0 0 180 155" className="rad-arc-svg">
                {/* Background 240-deg Arc Track */}
                <circle
                  cx="90"
                  cy="88"
                  r={r}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.08)"
                  strokeWidth="10"
                  strokeDasharray={`${arcSpan} ${fullCircumference}`}
                  strokeLinecap="round"
                  transform="rotate(150 90 88)"
                />
                {/* Active Current Cumulative Dose Arc */}
                <circle
                  cx="90"
                  cy="88"
                  r={r}
                  fill="none"
                  stroke={statusTone}
                  strokeWidth="10"
                  strokeDasharray={`${filledArc} ${fullCircumference}`}
                  strokeLinecap="round"
                  transform="rotate(150 90 88)"
                />
                {/* Scale Labels */}
                <text x="26" y="138" fill="rgba(255,255,255,0.45)" fontSize="9" fontFamily="var(--font-hud)">
                  0 mSv
                </text>
                <text x="90" y="12" fill="rgba(255,255,255,0.45)" fontSize="9" fontFamily="var(--font-hud)" textAnchor="middle">
                  300 mSv
                </text>
                <text x="154" y="138" fill="rgba(255,255,255,0.45)" fontSize="9" fontFamily="var(--font-hud)" textAnchor="end">
                  600 mSv
                </text>
              </svg>

              <div className="rad-arc-center">
                <span className="rad-arc-label">{lang === 'en' ? 'CURRENT DOSE' : '當前累積劑量'}</span>
                <strong className="rad-arc-value" style={{ color: statusTone }}>
                  {data.cumulativeMsv}
                </strong>
                <small className="rad-arc-unit">/ {data.careerLimitMsv} mSv</small>
              </div>
            </div>

            <div className="rad-current-stats">
              <div className="rad-stat-row">
                <span>{lang === 'en' ? 'Instant Dose Rate' : '即時環境劑量率'}</span>
                <strong style={{ color: rateTone }}>{data.doseRateUsvH} μSv/h</strong>
              </div>
              <div className="rad-stat-row">
                <span>{lang === 'en' ? 'Current Daily Rate' : '當前換算日劑量'}</span>
                <strong>{data.dailyRateMsv} mSv/d</strong>
              </div>
              <div className="rad-stat-row">
                <span>{lang === 'en' ? 'Career Limit Used' : '終身安全限值佔比'}</span>
                <strong style={{ color: statusTone }}>{data.careerUsagePct}%</strong>
              </div>
              <div className="rad-stat-row">
                <span>{lang === 'en' ? 'Remaining Margin' : '剩餘可用劑量裕度'}</span>
                <strong>{data.remainingCareerMsv} mSv</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Right Instrument: CSA / NASA CANS Radiation Component Spectrum */}
        <div className="rad-spectrum-box">
          <div className="rad-box-header">
            <span className="rad-box-title">
              {lang === 'en'
                ? 'CSA / NASA CANS Radiation Component Breakdown'
                : 'CSA / NASA CANS 實時輻射成分定性分解'}
            </span>
            <span className="rad-box-sub">
              {lang === 'en' ? 'ISS Radi-N2 / EVARM / MOSFET Baseline' : '依據 ISS 實測能譜比例'}
            </span>
          </div>

          {/* Stacked Proportion Bar */}
          <div className="rad-stacked-bar-wrap">
            <div className="rad-stacked-bar">
              {data.components.map((c) => (
                <div
                  key={c.id}
                  className="rad-stacked-seg"
                  style={{ width: `${c.fractionPct}%`, background: c.color }}
                  title={`${lang === 'en' ? c.nameEn : c.nameZh}: ${c.fractionPct}% (${c.cumulativeMsv} mSv)`}
                />
              ))}
            </div>
            <div className="rad-stacked-scale">
              <span>
                {lang === 'en'
                  ? `30% Neutrons (${data.neutronCumulativeMsv} mSv)`
                  : `30% 次級中子 (${data.neutronCumulativeMsv} mSv)`}
              </span>
              <span>
                {lang === 'en'
                  ? `55% GCR (${data.components[1].cumulativeMsv} mSv)`
                  : `55% GCR 宇宙射線 (${data.components[1].cumulativeMsv} mSv)`}
              </span>
              <span>
                {lang === 'en'
                  ? `15% Protons (${data.components[2].cumulativeMsv} mSv)`
                  : `15% 質子 (${data.components[2].cumulativeMsv} mSv)`}
              </span>
            </div>
          </div>

          {/* 3 Real Component Rows */}
          <div className="rad-comp-list">
            {data.components.map((c) => (
              <div key={c.id} className="rad-comp-row">
                <div className="rad-comp-head">
                  <span className="rad-comp-dot" style={{ background: c.color }} />
                  <strong className="rad-comp-name">{lang === 'en' ? c.nameEn : c.nameZh}</strong>
                  <span className="rad-comp-vals">
                    <b>{c.cumulativeMsv} mSv</b>
                    <small>({c.currentRateUsvH} μSv/h · {c.fractionPct}%)</small>
                  </span>
                </div>
                <p className="rad-comp-source">{lang === 'en' ? c.sourceEn : c.sourceZh}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Section: Clinical Dose Limits & Physiological Target Specification Table */}
      <div className="rad-table-card">
        <div className="rad-box-header">
          <span className="rad-box-title">
            {lang === 'en'
              ? 'NASA-STD-3001 Regulatory Dose Limits & Current Telemetry'
              : 'NASA-STD-3001 法定輻射限值與當前實測數據對照表'}
          </span>
          <span className="rad-box-sub">
            {lang === 'en' ? `Current Mission Sol ${sol}` : `當前任務第 ${sol} 天累計實測`}
          </span>
        </div>

        <div className="rad-table-wrap">
          <table className="rad-clinical-table">
            <thead>
              <tr>
                <th>{lang === 'en' ? 'Dosimetry Metric' : '監測指標項目'}</th>
                <th>{lang === 'en' ? 'Standard' : '規範依據'}</th>
                <th>{lang === 'en' ? 'Current / Limit' : '當前實測 / 法定限值'}</th>
                <th>{lang === 'en' ? 'Limit Ratio' : '限值消耗比例'}</th>
                <th>{lang === 'en' ? 'Clinical Significance' : '生理監控意義'}</th>
              </tr>
            </thead>
            <tbody>
              {data.limitRows.map((row) => {
                const barColor =
                  row.level === 'warning'
                    ? '#ff4d5e'
                    : row.level === 'advisory'
                    ? '#ffd043'
                    : 'var(--green)'
                return (
                  <tr key={row.id}>
                    <td className="rad-td-name">
                      <strong>{lang === 'en' ? row.metricEn : row.metricZh}</strong>
                    </td>
                    <td className="rad-td-std">
                      <span>{row.standardRef}</span>
                    </td>
                    <td className="rad-td-val">
                      <b>{row.currentValueText}</b>
                      <small> / {row.limitValueText}</small>
                    </td>
                    <td className="rad-td-bar">
                      <div className="rad-inline-progress">
                        <div className="rad-inline-track">
                          <div
                            className="rad-inline-fill"
                            style={{ width: `${row.usagePct}%`, background: barColor }}
                          />
                        </div>
                        <span style={{ color: barColor }}>{row.usagePct}%</span>
                      </div>
                    </td>
                    <td className="rad-td-note">
                      <span>{lang === 'en' ? row.noteEn : row.noteZh}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
