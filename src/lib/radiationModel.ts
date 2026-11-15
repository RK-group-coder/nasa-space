import type { Env, Level } from '../types/health'
import { RADIATION_LIMIT_MSV } from './engine'

export interface SpectrumComponent {
  id: 'neutron' | 'gcr' | 'protons'
  nameZh: string
  nameEn: string
  sourceZh: string
  sourceEn: string
  fractionPct: number
  currentRateUsvH: number
  cumulativeMsv: number
  color: string
}

export interface ClinicalLimitRow {
  id: string
  metricZh: string
  metricEn: string
  standardRef: string
  currentValueText: string
  limitValueText: string
  usagePct: number
  level: Level
  noteZh: string
  noteEn: string
}

export interface CurrentRadiationTelemetry {
  sol: number
  doseRateUsvH: number
  dailyRateMsv: number
  meanMissionDailyMsv: number
  cumulativeMsv: number
  careerLimitMsv: number
  careerUsagePct: number
  remainingCareerMsv: number
  daysToCareerLimit: number
  neutronRateUsvH: number
  neutronCumulativeMsv: number
  components: SpectrumComponent[]
  limitRows: ClinicalLimitRow[]
}

/**
 * Real-time CANS (Canadian Active Neutron Spectrometer) & NASA STD-3001 Dosimetry Calculation
 * Strictly computes current telemetry values without fictional mission stages.
 *
 * Scientific & Regulatory References:
 * - CSA / NASA CANS (Bubble Technology Industries) & ISS Radi-N / Radi-N2 / EVARM / MOSFET:
 *   Secondary neutrons contribute ~30% of total spacecraft radiation dose equivalent.
 * - NASA-STD-3001 Vol. 1: Space Flight Human-System Standard
 *   Career Permissible Exposure Limit (PEL): 600 mSv
 *   Blood-Forming Organs (BFO) 30-Day Limit: 250 mSv | Annual Limit: 500 mSv
 */
export function computeCurrentRadiation(sol: number, env: Env): CurrentRadiationTelemetry {
  const careerLimitMsv = RADIATION_LIMIT_MSV // 600 mSv (NASA-STD-3001)
  const doseRateUsvH = +env.doseRate.toFixed(1)
  const cumulativeMsv = +env.cumulative.toFixed(1)

  // Convert current uSv/h to mSv/day (24h)
  const dailyRateMsv = +((doseRateUsvH * 24) / 1000).toFixed(2)
  const meanMissionDailyMsv = +(cumulativeMsv / Math.max(1, sol)).toFixed(2)

  const careerUsagePct = +Math.min(100, (cumulativeMsv / careerLimitMsv) * 100).toFixed(1)
  const remainingCareerMsv = +Math.max(0, careerLimitMsv - cumulativeMsv).toFixed(1)
  const daysToCareerLimit = Math.max(
    0,
    Math.round(remainingCareerMsv / Math.max(0.1, dailyRateMsv)),
  )

  // CSA / NASA CANS measured 30% neutron fraction on station
  const neutronFraction = 0.30
  const gcrFraction = 0.55
  const protonFraction = 0.15

  const neutronRateUsvH = +(doseRateUsvH * neutronFraction).toFixed(1)
  const neutronCumulativeMsv = +(cumulativeMsv * neutronFraction).toFixed(1)

  const components: SpectrumComponent[] = [
    {
      id: 'neutron',
      nameZh: '次級中子輻射 (Secondary Neutrons)',
      nameEn: 'Secondary Neutrons (CANS Target)',
      sourceZh: 'CSA CANS / Radi-N2 實測：宇宙射線撞擊艙壁核散裂產生，佔總劑量 30%',
      sourceEn: 'CSA CANS / Radi-N2: Spacecraft hull spallation neutrons (30% of total dose)',
      fractionPct: 30,
      currentRateUsvH: neutronRateUsvH,
      cumulativeMsv: neutronCumulativeMsv,
      color: '#f59e0b',
    },
    {
      id: 'gcr',
      nameZh: '銀河宇宙射線 (GCR Heavy Ions & Protons)',
      nameEn: 'Galactic Cosmic Rays (GCR)',
      sourceZh: 'EVARM / MOSFET 實測：高能質子與重離子背景通量，佔總劑量 55%',
      sourceEn: 'EVARM / MOSFET: Background high-energy protons & HZE ions (55% of total dose)',
      fractionPct: 55,
      currentRateUsvH: +(doseRateUsvH * gcrFraction).toFixed(1),
      cumulativeMsv: +(cumulativeMsv * gcrFraction).toFixed(1),
      color: '#00b4ff',
    },
    {
      id: 'protons',
      nameZh: '太陽與捕獲帶質子 (Solar & Trapped Protons)',
      nameEn: 'Solar & Trapped Belt Protons',
      sourceZh: '背景太陽質子流與地磁異常區捕獲質子，佔總劑量 15%',
      sourceEn: 'Ambient solar proton flux & trapped belt protons (15% of total dose)',
      fractionPct: 15,
      currentRateUsvH: +(doseRateUsvH * protonFraction).toFixed(1),
      cumulativeMsv: +(cumulativeMsv * protonFraction).toFixed(1),
      color: '#10e6a0',
    },
  ]

  // Organ / Tissue Effective Doses based on current cumulative mSv
  const bfoDoseMsv = +(cumulativeMsv * 0.86).toFixed(1)
  const lensDoseMsv = +(cumulativeMsv * 0.94).toFixed(1)

  const limitRows: ClinicalLimitRow[] = [
    {
      id: 'career-pel',
      metricZh: '太空人終身有效劑量 (Career Effective Dose)',
      metricEn: 'Astronaut Career Effective Dose',
      standardRef: 'NASA-STD-3001 PEL',
      currentValueText: `${cumulativeMsv} mSv`,
      limitValueText: '600.0 mSv',
      usagePct: careerUsagePct,
      level: careerUsagePct >= 80 ? 'warning' : careerUsagePct >= 25 ? 'advisory' : 'nominal',
      noteZh: `剩餘可用安全裕度 ${remainingCareerMsv} mSv`,
      noteEn: `Remaining career margin: ${remainingCareerMsv} mSv`,
    },
    {
      id: 'cans-neutron',
      metricZh: 'CANS 次級中子累積劑量 (30% Neutron Dose)',
      metricEn: 'CANS Secondary Neutron Cumulative Dose',
      standardRef: 'CSA CANS / Radi-N2',
      currentValueText: `${neutronCumulativeMsv} mSv`,
      limitValueText: '180.0 mSv',
      usagePct: +Math.min(100, (neutronCumulativeMsv / 180) * 100).toFixed(1),
      level:
        neutronCumulativeMsv >= 135 || doseRateUsvH > 45
          ? 'warning'
          : neutronCumulativeMsv >= 45 || doseRateUsvH > 28
          ? 'advisory'
          : 'nominal',
      noteZh: `當前中子通量率 ${neutronRateUsvH} μSv/h · 納入 IVI 免疫加權 (40%)`,
      noteEn: `Current neutron rate ${neutronRateUsvH} μSv/h · Weighted in IVI (40%)`,
    },
    {
      id: 'bfo-annual',
      metricZh: '造血器官年度當量劑量 (Blood-Forming Organs)',
      metricEn: 'Blood-Forming Organs (BFO) Annual Dose',
      standardRef: 'NASA BFO 1-Yr Limit',
      currentValueText: `${bfoDoseMsv} mSv`,
      limitValueText: '500.0 mSv',
      usagePct: +Math.min(100, (bfoDoseMsv / 500) * 100).toFixed(1),
      level: bfoDoseMsv >= 400 ? 'warning' : bfoDoseMsv >= 150 ? 'advisory' : 'nominal',
      noteZh: '監控骨髓造血幹細胞與淋巴球活性，連動綜合免疫脆弱度',
      noteEn: 'Monitors bone marrow hematopoietic stem cells & lymphocyte activity',
    },
    {
      id: 'ocular-lens',
      metricZh: '眼球晶狀體累積當量劑量 (Ocular Lens Dose)',
      metricEn: 'Ocular Lens Cumulative Equivalent Dose',
      standardRef: 'ICRP / NASA Eye Limit',
      currentValueText: `${lensDoseMsv} mSv`,
      limitValueText: '1000.0 mSv',
      usagePct: +Math.min(100, (lensDoseMsv / 1000) * 100).toFixed(1),
      level: lensDoseMsv >= 800 ? 'warning' : lensDoseMsv >= 200 ? 'advisory' : 'nominal',
      noteZh: '監控晶狀體上皮與視網膜微血管輻射負荷，輔助 SANS 判讀',
      noteEn: 'Tracks lens epithelium & retinal microvascular radiation load',
    },
  ]

  return {
    sol,
    doseRateUsvH,
    dailyRateMsv,
    meanMissionDailyMsv,
    cumulativeMsv,
    careerLimitMsv,
    careerUsagePct,
    remainingCareerMsv,
    daysToCareerLimit,
    neutronRateUsvH,
    neutronCumulativeMsv,
    components,
    limitRows,
  }
}
