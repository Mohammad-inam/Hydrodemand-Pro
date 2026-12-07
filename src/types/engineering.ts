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

export interface HospitalShiftConfig {
  totalBeds: number;
  dayShiftHours: number;
  dayOutpatientPerBedRate: number;
  outpatientVisitsPerDay: number;
  outpatientRateLPerVisit: number;
  nightShiftHours: number;
  nightInpatientPerBedRate: number;
  emergencyRetentionHours: number;
}

export interface HospitalShiftResults {
  dayShiftLiters: number;
  dayShiftM3: number;
  dayPeakHourlyM3h: number;
  nightShiftLiters: number;
  nightShiftM3: number;
  nightHourlyM3h: number;
  totalDailyLiters: number;
  totalDailyM3: number;
  compositeRatePerBed: number;
  daySharePercent: number;
  nightSharePercent: number;
  peakToNightFlowRatio: number;
  recommendedRetentionTankM3: number;
}

export interface ServiceStationAssumptions {
  stationCount: number;
  carsPerStationPerDay: number;
  heavyVehiclesPerStationPerDay: number;
  carWashLitersPerVehicle: number;
  heavyWashLitersPerVehicle: number;
  reclamationPercent: number;
  operatingHoursPerDay: number;
  storageAutonomyHours: number;
  boosterHeadM: number;
  pumpEfficiencyPercent: number;
  includeInMunicipalDemand: boolean;
}

export interface ServiceStationResults {
  grossWashLitersDay: number;
  grossWashM3Day: number;
  reclaimedLitersDay: number;
  reclaimedM3Day: number;
  netFreshWaterLitersDay: number;
  netFreshWaterM3Day: number;
  perStationNetM3Day: number;
  dedicatedStorageM3: number;
  reclaimedSumpM3: number;
  freshStorageM3: number;
  highPressureFeedFlowM3h: number;
  freshMakeupFlowM3h: number;
  boosterHydraulicKw: number;
  boosterMotorKw: number;
  boosterMotorHp: number;
  recommendedFeedPipeMm: number;
}

export interface ExistingSupplyAssumptions {
  activeTubewells: number;
  standbyTubewells: number;
  avgTubewellYieldM3h: number;
  currentSupplyHours: number;
  ohrCount: number;
  ohrCapacityM3: number;
  residualPressureBar: number;
  staticWaterTableM: number;
  distributionZoneCode: string;
  supplyTierLabel: string;
}

export interface ExistingConditionResults {
  currentSupplyM3d: number;
  currentDemandM3d: number;
  deficitM3d: number;
  deficitPercent: number;
  supplyCoveragePercent: number;
  installedCapacityM3h: number;
  storageCoverageHours: number;
  status: 'surplus' | 'balanced' | 'moderate-deficit' | 'critical-deficit';
  hourlyProfile: { hourLabel: string; supplyM3h: number; demandM3h: number }[];
}

export type TreatmentDesignMode = 'without_treatment' | 'optimized_design';

export interface RawWaterQualityParams {
  turbidityNtu: number;
  tdsMgL: number;
  hardnessMgL: number;
  ironMgL: number;
  ph: number;
  nitrateMgL: number;
  fecalColiformCfu100ml: number;
}

export interface WaterQualityEvaluationRow {
  parameter: string;
  value: number;
  unit: string;
  whoLimitLabel: string;
  compliant: boolean;
  severity: 'ok' | 'aesthetic-warning' | 'unsafe';
  note: string;
}

export interface TreatmentProcessUnit {
  id: string;
  name: string;
  required: boolean;
  statusLabel: string;
  sizingMetric: string;
  chemicalOrSpec: string;
  reason: string;
}

export interface TreatmentAnalysisResults {
  mode: TreatmentDesignMode;
  directSupplyViable: boolean;
  failedSafetyCount: number;
  warningCount: number;
  summaryVerdict: string;
  qualityRows: WaterQualityEvaluationRow[];
  unitProcesses: TreatmentProcessUnit[];
  chemicalNotes: string[];
}

export interface DisinfectionConfig {
  chlorineDoseMgL: number;
  chlorineDemandMgL: number;
  networkDecayMgL: number;
  contactTimeMin: number;
  bafflingFactor: number;
  waterTempC: number;
  ph: number;
  targetMinResidualMgL: number;
  targetMaxResidualMgL: number;
}

export interface DisinfectionResults {
  freeResidualPlantMgL: number;
  tailEndResidualMgL: number;
  effectiveT10Min: number;
  actualCtMgMinL: number;
  requiredCtMgMinL: number;
  ctCompliant: boolean;
  tailEndStatus: 'under-dosed' | 'compliant' | 'over-chlorinated';
  contactBasinVolumeM3: number;
  chlorineGasKgDay: number;
  naocl125LitersDay: number;
}

export type TariffEstimatorClass =
  | 'domestic_5marla'
  | 'domestic_10marla'
  | 'domestic_1kanal'
  | 'domestic_2kanal'
  | 'commercial'
  | 'hospital'
  | 'service_station'
  | 'industrial';

export interface TariffAssumptions {
  marla5Pct: number;
  marla10Pct: number;
  kanal1Pct: number;
  kanal2HighRisePct: number;
  marla5MonthlyPkr: number;
  marla10MonthlyPkr: number;
  kanal1MonthlyPkr: number;
  kanal2HighRiseMonthlyPkr: number;
  commercialRatePkrM3: number;
  hospitalRatePkrM3: number;
  serviceStationRatePkrM3: number;
  industrialRatePkrM3: number;
  collectionEfficiencyPercent: number;
  opexPkrPerM3: number;
  estimatorClass: TariffEstimatorClass;
  estimatorMonthlyM3: number;
}

export interface TariffBreakdownRow {
  label: string;
  volumeM3Month: number;
  billedPkrMonth: number;
  collectedPkrMonth: number;
  effectiveRatePkrM3: number;
}

export interface TariffResults {
  monthlyBilledPkr: number;
  monthlyCollectedPkr: number;
  annualCollectedMillionPkr: number;
  monthlySupplyCostPkr: number;
  costRecoveryPercent: number;
  netMonthlyBalancePkr: number;
  estimatedConsumerBillPkr: number;
  estimatedConsumerBreakdown: string;
  breakdownRows: TariffBreakdownRow[];
}

export interface GroundwaterAssumptions {
  currentWaterTableDepthM: number;
  historicalDeclineRateMYear: number;
  naturalRechargeM3d: number;
  pumpCutoffDepthM: number;
  artificialRechargeBoostPercent: number;
}

export interface GroundwaterProjectionPoint {
  year: number;
  projectedDepthM: number;
  safeDepthM: number;
  extractionM3d: number;
  safeYieldM3d: number;
  population: number;
}

export interface GroundwaterResults {
  currentExtractionM3d: number;
  safeSustainableYieldM3d: number;
  overdraftM3d: number;
  overdraftRatio: number;
  projectedAnnualDeclineMYear: number;
  targetYearDepthM: number;
  yearsUntilCutoff: number | null;
  sustainabilityStatus: 'sustainable' | 'stressed' | 'critical-mining';
  timeline: GroundwaterProjectionPoint[];
}

export interface PlantAssumptions {
  operatingHours: number;
  allowancePercent: number;
  recoveryPercent: number;
  treatmentMode: TreatmentDesignMode;
  rawWaterQuality: RawWaterQualityParams;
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
  hospitalShiftConfig: HospitalShiftConfig;
  serviceStationAssumptions: ServiceStationAssumptions;
  existingSupplyAssumptions: ExistingSupplyAssumptions;
  plantAssumptions: PlantAssumptions;
  disinfectionConfig: DisinfectionConfig;
  tariffAssumptions: TariffAssumptions;
  groundwaterAssumptions: GroundwaterAssumptions;
  pumpAssumptions: PumpAssumptions;
  pipeAssumptions: PipeAssumptions;
  populationAssumptions: PopulationAssumptions;
  activePresetId: string;
  activeSectorId?: string;
  activeSectorScope?: 'township' | 'phase' | 'subsector';
  activeSectorPlaceName?: string;
  unitPreference: 'metric' | 'us';
}

export interface SyncStatus {
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  pendingChanges: number;
  cloudSyncEnabled: boolean;
}
