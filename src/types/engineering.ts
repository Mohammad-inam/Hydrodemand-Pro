export interface DemandCategory {
  id: string;
  name: string;
  unit: string;
  defaultRate: number;
  qty: number;
  rate: number;
  icon: string;
  color: string;
  subtotalLiters?: number;
  subtotalM3?: number;
}

export interface PresetStandard {
  id: string;
  name: string;
  description: string;
  authority: string;
  rates: Record<string, number>;
}

export interface PlantAssumptions {
  operatingHours: number;
  allowancePercent: number;
  recoveryPercent: number;
}

export interface PlantResults {
  netProdM3h: number;
  designCapM3h: number;
  rawIntakeM3h: number;
  dailyProdM3d: number;
}

export interface PumpAssumptions {
  pumpHours: number;
  flowAllowancePercent: number;
  tdh: number;
  efficiencyPercent: number;
}

export interface PumpResults {
  designFlowM3h: number;
  flowLs: number;
  flowM3s: number;
  tdh: number;
  hydraulicPowerKw: number;
  motorRatingKw: number;
  motorRatingHp: number;
}

export type PipeFlowBasis = 'peak' | 'average' | 'custom';

export interface PipeAssumptions {
  flowBasis: PipeFlowBasis;
  customFlowLs: number;
  targetVelocity: number;
  pipeLengthM: number;
  hazenWilliamsC: number;
  selectedDiameterMm: number;
  peakFactor: number;
}

export interface PipeResults {
  designFlowM3s: number;
  flowLs: number;
  reqDiameterMm: number;
  selectedDiameterMm: number;
  actualVelocity: number;
  headLossM: number;
  headLossBar: number;
  hydraulicGradient: number; // m/km
  status: 'optimal' | 'warning-high' | 'warning-low';
  warningMessage?: string;
}

export type PopulationMethodId =
  | 'arithmetic'
  | 'geometric'
  | 'incremental'
  | 'decreasing'
  | 'logistic'
  | 'exponential';

export type GeometricRateBasis = 'cagr' | 'geomean' | 'arithmean' | 'manual';

export type CityGrowthProfile =
  | 'young_fast'
  | 'medium'
  | 'old_stable'
  | 'metro_saturated';

export interface CensusRecord {
  id: string;
  year: number;
  population: number;
}

export interface PopulationAssumptions {
  presetId: string;
  cityName: string;
  cityProfile: CityGrowthProfile;
  censusRecords: CensusRecord[];
  targetYear: number;
  intermediateYear: number;
  selectedMethod: PopulationMethodId;
  geometricBasis: GeometricRateBasis;
  manualAnnualRatePercent: number;
  exponentialKg: number;
  saturationPopulation: number;
  perCapitaDemandLpcd: number;
  applyWcGrowth: boolean;
  wcGrowthRatioPercent: number;
  fireDurationHours: number;
  normalizeUnevenYears: boolean;
}

export interface CensusIntervalRow {
  id: string;
  year: number;
  population: number;
  deltaYears: number | null;
  increaseTotal: number | null;
  increasePerPeriod: number | null;
  incrementalIncrease: number | null;
  growthRateDecimal: number | null;
  annualGrowthRateDecimal: number | null;
}

export interface MethodForecastResult {
  method: PopulationMethodId;
  label: string;
  shortLabel: string;
  formula: string;
  substitutedFormula: string;
  bestFor: string;
  forecastedPopulation: number;
  intermediatePopulation: number;
  timeline: { year: number; population: number }[];
  avgDemandLitersDay: number;
  avgDemandM3d: number;
  avgDemandMld: number;
  avgDemandM3s: number;
  maxMonthlyM3d: number;
  maxDailyM3d: number;
  maxDailyM3s: number;
  maxHourlyM3d: number;
  fireDemandM3Min: number;
  fireDemandM3d: number;
  fireDemandM3s: number;
  firePlusMaxDailyM3s: number;
}

export interface PopulationForecastResults {
  baseYear: number;
  basePopulation: number;
  firstYear: number;
  firstPopulation: number;
  targetYear: number;
  intermediateYear: number;
  horizonYears: number;
  horizonPeriods: number;
  periodUnit: 'years' | 'decades';
  avgIntervalYears: number;
  isUnevenIntervals: boolean;
  avgIncreaseX: number;
  avgIncrementalY: number;
  effectiveGeometricPeriodRate: number;
  effectiveAnnualRatePercent: number;
  avgRateDecreaseD: number;
  logisticParams: {
    ps: number;
    m: number;
    k: number;
    autoFitted: boolean;
    note: string;
  };
  futurePerCapitaLpcd: number;
  rows: CensusIntervalRow[];
  methods: Record<PopulationMethodId, MethodForecastResult>;
  recommendedMethod: PopulationMethodId;
  recommendationReason: string;
  selectedResult: MethodForecastResult;
}

export interface ProjectState {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  engineerName: string;
  categories: DemandCategory[];
  lossPercentage: number;
  plantAssumptions: PlantAssumptions;
  pumpAssumptions: PumpAssumptions;
  pipeAssumptions: PipeAssumptions;
  populationAssumptions: PopulationAssumptions;
  activePresetId: string;
  unitPreference: 'metric' | 'us';
}

export interface SyncStatus {
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  pendingChanges: number;
  cloudSyncEnabled: boolean;
}
