import {
  CityGrowthProfile,
  DemandCategory,
  ExistingConditionResults,
  ExistingSupplyAssumptions,
  HospitalShiftConfig,
  PipeAssumptions,
  PlantAssumptions,
  PopulationAssumptions,
  PopulationMethodId,
  ProjectState,
  PumpAssumptions,
  ServiceStationAssumptions,
  DisinfectionConfig,
  TariffAssumptions,
  GroundwaterAssumptions,
  RawWaterQualityParams
} from '../types/engineering';
import {
  calculateDemandTotals,
  calculateExistingCondition,
  calculateHospitalShifts,
  calculateServiceStations,
  DEFAULT_CATEGORIES,
  DEFAULT_DISINFECTION_CONFIG,
  DEFAULT_EXISTING_SUPPLY_ASSUMPTIONS,
  DEFAULT_GROUNDWATER_ASSUMPTIONS,
  DEFAULT_HOSPITAL_SHIFT_CONFIG,
  DEFAULT_PLANT_ASSUMPTIONS,
  DEFAULT_POPULATION_ASSUMPTIONS,
  DEFAULT_RAW_WATER_QUALITY,
  DEFAULT_SERVICE_STATION_ASSUMPTIONS,
  DEFAULT_TARIFF_ASSUMPTIONS,
  STANDARD_PIPE_DIAMETERS
} from './engineeringMath';

export interface HayatabadZoneProfile {
  id: string;
  code: string;
  name: string;
  shortName: string;
  sectorsIncluded: string[];
  unionCouncil: string;
  landUseFocus: string;
  searchQuery: string;
  accentColor: string;
  cityProfile: CityGrowthProfile;
  recommendedMethod: PopulationMethodId;
  saturationPopulation: number;
  census2017: number;
  census2026: number;
  categoryQuantities: Record<string, number>;
  hospitalOutpatientVisits: number;
  serviceStationsCount: number;
  existingSupply: ExistingSupplyAssumptions;
  plantDefaults: Pick<PlantAssumptions, 'operatingHours' | 'allowancePercent' | 'recoveryPercent'>;
  pumpDefaults: PumpAssumptions;
  pipeLengthM: number;
  targetVelocity: number;
  hazenWilliamsC: number;
  lossPercentage: number;
}

export const HAYATABAD_ZONES: HayatabadZoneProfile[] = [
  {
    id: 'all_hayatabad',
    code: 'ALL',
    name: 'Overall Hayatabad Township (Phases 1–7 + HIE)',
    shortName: 'All Hayatabad',
    sectorsIncluded: ['Phases 1–7', 'Sectors A–Z', 'Industrial Estate'],
    unionCouncil: 'UC-55 & UC-56 Combined',
    landUseFocus: 'Full township survey: residential, HMC/RMI medical cluster, KMU/CUSIT campuses & HIE',
    searchQuery: 'Hayatabad, Peshawar, Pakistan',
    accentColor: '#0284c7',
    cityProfile: 'medium',
    recommendedMethod: 'incremental',
    saturationPopulation: 450000,
    census2017: 159129,
    census2026: 212500,
    categoryQuantities: {
      residential: 194500,
      highrises: 18000,
      offices: 8500,
      commercial: 28000,
      education: 42000,
      hospitals: 2850,
      mosques: 45000,
      parks: 48,
      industrial: 351
    },
    hospitalOutpatientVisits: 6500,
    serviceStationsCount: 38,
    existingSupply: { ...DEFAULT_EXISTING_SUPPLY_ASSUMPTIONS },
    plantDefaults: { operatingHours: 12, allowancePercent: 10, recoveryPercent: 96 },
    pumpDefaults: { pumpHours: 12, flowAllowancePercent: 10, tdh: 75, efficiencyPercent: 72 },
    pipeLengthM: 4500,
    targetVelocity: 1.5,
    hazenWilliamsC: 140,
    lossPercentage: 22
  },
  {
    id: 'phase_1',
    code: 'P1',
    name: 'Phase 1 · Sectors A, B, C',
    shortName: 'Phase 1 (A–C)',
    sectorsIncluded: ['Sector A-1..A-4', 'Sector B-1..B-3', 'Sector C-1..C-4'],
    unionCouncil: 'UC-55 (Hayatabad-I)',
    landUseFocus: 'Established eastern residential core, Bagh-e-Naran edge, commercial markaz & mosques',
    searchQuery: 'Phase 1 Hayatabad, Peshawar, Pakistan',
    accentColor: '#0ea5e9',
    cityProfile: 'old_stable',
    recommendedMethod: 'arithmetic',
    saturationPopulation: 41000,
    census2017: 23400,
    census2026: 28400,
    categoryQuantities: {
      residential: 26800,
      highrises: 1600,
      offices: 1200,
      commercial: 4200,
      education: 4200,
      hospitals: 120,
      mosques: 6000,
      parks: 5,
      industrial: 0
    },
    hospitalOutpatientVisits: 250,
    serviceStationsCount: 3,
    existingSupply: {
      activeTubewells: 9,
      standbyTubewells: 1,
      avgTubewellYieldM3h: 68,
      currentSupplyHours: 8.5,
      ohrCount: 2,
      ohrCapacityM3: 1800,
      residualPressureBar: 1.85,
      staticWaterTableM: 56,
      distributionZoneCode: 'DZ-E1',
      supplyTierLabel: 'Eastern Gravity & Tube-Well Zone'
    },
    plantDefaults: { operatingHours: 12, allowancePercent: 10, recoveryPercent: 96 },
    pumpDefaults: { pumpHours: 12, flowAllowancePercent: 10, tdh: 62, efficiencyPercent: 73 },
    pipeLengthM: 1800,
    targetVelocity: 1.35,
    hazenWilliamsC: 135,
    lossPercentage: 23
  },
  {
    id: 'phase_2',
    code: 'P2',
    name: 'Phase 2 · Sectors D, E, F',
    shortName: 'Phase 2 (D–F)',
    sectorsIncluded: ['Sector D-1..D-5', 'Sector E-1..E-5', 'Sector F-1..F-4'],
    unionCouncil: 'UC-55 (Hayatabad-I)',
    landUseFocus: 'Mature residential plots, Shalman Park green belt (14 Ha), schools & sector mosques',
    searchQuery: 'Phase 2 Hayatabad, Peshawar, Pakistan',
    accentColor: '#0d9488',
    cityProfile: 'old_stable',
    recommendedMethod: 'arithmetic',
    saturationPopulation: 45000,
    census2017: 25600,
    census2026: 31200,
    categoryQuantities: {
      residential: 29400,
      highrises: 1800,
      offices: 600,
      commercial: 3200,
      education: 4800,
      hospitals: 80,
      mosques: 6500,
      parks: 14,
      industrial: 0
    },
    hospitalOutpatientVisits: 180,
    serviceStationsCount: 4,
    existingSupply: {
      activeTubewells: 10,
      standbyTubewells: 2,
      avgTubewellYieldM3h: 68,
      currentSupplyHours: 8.0,
      ohrCount: 2,
      ohrCapacityM3: 2000,
      residualPressureBar: 1.72,
      staticWaterTableM: 60,
      distributionZoneCode: 'DZ-E2',
      supplyTierLabel: 'Shalman Park & Sector D–F Loop'
    },
    plantDefaults: { operatingHours: 12, allowancePercent: 10, recoveryPercent: 96 },
    pumpDefaults: { pumpHours: 12, flowAllowancePercent: 10, tdh: 65, efficiencyPercent: 73 },
    pipeLengthM: 2100,
    targetVelocity: 1.35,
    hazenWilliamsC: 135,
    lossPercentage: 22
  },
  {
    id: 'phase_3',
    code: 'P3',
    name: 'Phase 3 · Sectors G, H, J, K',
    shortName: 'Phase 3 (G–K)',
    sectorsIncluded: ['Sector G-1..G-4', 'Sector H-1..H-4', 'Sector J-1..J-5', 'Sector K-1..K-5'],
    unionCouncil: 'UC-55 (Hayatabad-I)',
    landUseFocus: 'High-density residential & Phase 3 Chowk commercial hub, plazas, banks & markets',
    searchQuery: 'Phase 3 Hayatabad, Peshawar, Pakistan',
    accentColor: '#6366f1',
    cityProfile: 'medium',
    recommendedMethod: 'incremental',
    saturationPopulation: 52000,
    census2017: 27900,
    census2026: 34500,
    categoryQuantities: {
      residential: 32000,
      highrises: 2500,
      offices: 900,
      commercial: 6800,
      education: 5200,
      hospitals: 150,
      mosques: 7500,
      parks: 4,
      industrial: 0
    },
    hospitalOutpatientVisits: 320,
    serviceStationsCount: 7,
    existingSupply: {
      activeTubewells: 11,
      standbyTubewells: 2,
      avgTubewellYieldM3h: 66,
      currentSupplyHours: 7.5,
      ohrCount: 2,
      ohrCapacityM3: 2200,
      residualPressureBar: 1.48,
      staticWaterTableM: 65,
      distributionZoneCode: 'DZ-C3',
      supplyTierLabel: 'Central Commercial & Phase 3 Ring'
    },
    plantDefaults: { operatingHours: 12, allowancePercent: 10, recoveryPercent: 96 },
    pumpDefaults: { pumpHours: 12, flowAllowancePercent: 10, tdh: 68, efficiencyPercent: 72 },
    pipeLengthM: 2200,
    targetVelocity: 1.4,
    hazenWilliamsC: 140,
    lossPercentage: 22
  },
  {
    id: 'phase_4',
    code: 'P4',
    name: 'Phase 4 · Sectors L, M, N (Medical & KMU)',
    shortName: 'Phase 4 (L–N)',
    sectorsIncluded: ['Sector L-1..L-4', 'Sector M-1..M-4', 'Sector N-1..N-5'],
    unionCouncil: 'UC-55 (Hayatabad-I)',
    landUseFocus: 'Tertiary healthcare cluster (HMC, NWGH, RMI, IKD — 2,150 beds) & KMU medical campuses',
    searchQuery: 'Phase 4 Hayatabad, Peshawar, Pakistan',
    accentColor: '#e11d48',
    cityProfile: 'medium',
    recommendedMethod: 'incremental',
    saturationPopulation: 44000,
    census2017: 21148,
    census2026: 26900,
    categoryQuantities: {
      residential: 25200,
      highrises: 1700,
      offices: 1100,
      commercial: 4100,
      education: 10500,
      hospitals: 2150,
      mosques: 6000,
      parks: 4,
      industrial: 0
    },
    hospitalOutpatientVisits: 5000,
    serviceStationsCount: 3,
    existingSupply: {
      activeTubewells: 12,
      standbyTubewells: 1,
      avgTubewellYieldM3h: 70,
      currentSupplyHours: 10.0,
      ohrCount: 3,
      ohrCapacityM3: 3200,
      residualPressureBar: 2.05,
      staticWaterTableM: 70,
      distributionZoneCode: 'DZ-M4',
      supplyTierLabel: 'Medical Priority Corridor (HMC/NWGH/RMI)'
    },
    plantDefaults: { operatingHours: 14, allowancePercent: 12, recoveryPercent: 96 },
    pumpDefaults: { pumpHours: 14, flowAllowancePercent: 12, tdh: 72, efficiencyPercent: 72 },
    pipeLengthM: 2400,
    targetVelocity: 1.45,
    hazenWilliamsC: 140,
    lossPercentage: 21
  },
  {
    id: 'phase_5',
    code: 'P5',
    name: 'Phase 5 · Sectors P, Q, R, S (PDA Admin)',
    shortName: 'Phase 5 (P–S)',
    sectorsIncluded: ['Sector P-1..P-4', 'Sector Q-1..Q-4', 'Sector R-1..R-4', 'Sector S-1..S-4'],
    unionCouncil: 'UC-56 (Hayatabad-II)',
    landUseFocus: 'PDA Civic & Govt Admin Zone, Tatara Park (13 Ha), high-rise apartments & schools',
    searchQuery: 'Phase 5 Hayatabad, Peshawar, Pakistan',
    accentColor: '#8b5cf6',
    cityProfile: 'medium',
    recommendedMethod: 'incremental',
    saturationPopulation: 54000,
    census2017: 20400,
    census2026: 28600,
    categoryQuantities: {
      residential: 25600,
      highrises: 3000,
      offices: 3400,
      commercial: 3600,
      education: 6500,
      hospitals: 180,
      mosques: 6800,
      parks: 13,
      industrial: 0
    },
    hospitalOutpatientVisits: 380,
    serviceStationsCount: 5,
    existingSupply: {
      activeTubewells: 10,
      standbyTubewells: 2,
      avgTubewellYieldM3h: 65,
      currentSupplyHours: 7.0,
      ohrCount: 2,
      ohrCapacityM3: 2400,
      residualPressureBar: 1.55,
      staticWaterTableM: 76,
      distributionZoneCode: 'DZ-A5',
      supplyTierLabel: 'PDA Admin & Tatara Zone'
    },
    plantDefaults: { operatingHours: 12, allowancePercent: 10, recoveryPercent: 96 },
    pumpDefaults: { pumpHours: 12, flowAllowancePercent: 10, tdh: 74, efficiencyPercent: 72 },
    pipeLengthM: 2500,
    targetVelocity: 1.4,
    hazenWilliamsC: 145,
    lossPercentage: 20
  },
  {
    id: 'phase_6',
    code: 'P6',
    name: 'Phase 6 · Sectors T, U, V, W (Universities)',
    shortName: 'Phase 6 (T–W)',
    sectorsIncluded: ['Sector T-1..T-4', 'Sector U-1..U-4', 'Sector V-1..V-4', 'Sector W-1..W-4'],
    unionCouncil: 'UC-56 (Hayatabad-II)',
    landUseFocus: 'Fast-growing university & hostel corridor (CUSIT/INU), high-rise flats & new residential plots',
    searchQuery: 'Phase 6 Hayatabad, Peshawar, Pakistan',
    accentColor: '#f59e0b',
    cityProfile: 'young_fast',
    recommendedMethod: 'geometric',
    saturationPopulation: 78000,
    census2017: 22100,
    census2026: 33800,
    categoryQuantities: {
      residential: 29500,
      highrises: 4300,
      offices: 500,
      commercial: 3200,
      education: 7800,
      hospitals: 120,
      mosques: 6200,
      parks: 4,
      industrial: 0
    },
    hospitalOutpatientVisits: 270,
    serviceStationsCount: 6,
    existingSupply: {
      activeTubewells: 10,
      standbyTubewells: 2,
      avgTubewellYieldM3h: 62,
      currentSupplyHours: 5.5,
      ohrCount: 2,
      ohrCapacityM3: 1800,
      residualPressureBar: 1.22,
      staticWaterTableM: 84,
      distributionZoneCode: 'DZ-U6',
      supplyTierLabel: 'University Corridor High-Growth Zone'
    },
    plantDefaults: { operatingHours: 12, allowancePercent: 12, recoveryPercent: 96 },
    pumpDefaults: { pumpHours: 12, flowAllowancePercent: 10, tdh: 78, efficiencyPercent: 71 },
    pipeLengthM: 2800,
    targetVelocity: 1.45,
    hazenWilliamsC: 145,
    lossPercentage: 20
  },
  {
    id: 'phase_7',
    code: 'P7',
    name: 'Phase 7 · Sectors X, Y, Z (Western Expansion)',
    shortName: 'Phase 7 (X–Z)',
    sectorsIncluded: ['Sector X-1..X-4', 'Sector Y-1..Y-4', 'Sector Z-1..Z-4'],
    unionCouncil: 'UC-56 (Hayatabad-II)',
    landUseFocus: 'Western residential expansion near Ring Road, deeper aquifer pumping head (85 m TDH)',
    searchQuery: 'Phase 7 Hayatabad, Peshawar, Pakistan',
    accentColor: '#10b981',
    cityProfile: 'young_fast',
    recommendedMethod: 'geometric',
    saturationPopulation: 72000,
    census2017: 18581,
    census2026: 29100,
    categoryQuantities: {
      residential: 26000,
      highrises: 3100,
      offices: 300,
      commercial: 1900,
      education: 3000,
      hospitals: 50,
      mosques: 4500,
      parks: 4,
      industrial: 0
    },
    hospitalOutpatientVisits: 100,
    serviceStationsCount: 5,
    existingSupply: {
      activeTubewells: 8,
      standbyTubewells: 2,
      avgTubewellYieldM3h: 58,
      currentSupplyHours: 5.0,
      ohrCount: 1,
      ohrCapacityM3: 1200,
      residualPressureBar: 1.08,
      staticWaterTableM: 92,
      distributionZoneCode: 'DZ-W7',
      supplyTierLabel: 'Western Deep-Aquifer Expansion Zone'
    },
    plantDefaults: { operatingHours: 12, allowancePercent: 12, recoveryPercent: 96 },
    pumpDefaults: { pumpHours: 12, flowAllowancePercent: 10, tdh: 85, efficiencyPercent: 70 },
    pipeLengthM: 3100,
    targetVelocity: 1.4,
    hazenWilliamsC: 150,
    lossPercentage: 19
  },
  {
    id: 'hie',
    code: 'HIE',
    name: 'Hayatabad Industrial Estate (HIE · 351 Ha)',
    shortName: 'Industrial Estate',
    sectorsIncluded: ['Plots 1–351 Ha', 'Marble & Pharma Zones', 'HIE Main Spine'],
    unionCouncil: 'HIE Industrial Zone',
    landUseFocus: '351 Hectares industrial processing units, marble/pharma plants & labor shift demand',
    searchQuery: 'Hayatabad Industrial Estate, Peshawar, Pakistan',
    accentColor: '#14b8a6',
    cityProfile: 'old_stable',
    recommendedMethod: 'arithmetic',
    saturationPopulation: 12000,
    census2017: 5800,
    census2026: 7200,
    categoryQuantities: {
      residential: 0,
      highrises: 0,
      offices: 500,
      commercial: 1000,
      education: 0,
      hospitals: 0,
      mosques: 1500,
      parks: 0,
      industrial: 351
    },
    hospitalOutpatientVisits: 0,
    serviceStationsCount: 5,
    existingSupply: {
      activeTubewells: 6,
      standbyTubewells: 1,
      avgTubewellYieldM3h: 64,
      currentSupplyHours: 9.0,
      ohrCount: 2,
      ohrCapacityM3: 2400,
      residualPressureBar: 1.68,
      staticWaterTableM: 88,
      distributionZoneCode: 'DZ-IND',
      supplyTierLabel: 'HIE Dedicated Industrial Spine'
    },
    plantDefaults: { operatingHours: 16, allowancePercent: 10, recoveryPercent: 95 },
    pumpDefaults: { pumpHours: 16, flowAllowancePercent: 10, tdh: 70, efficiencyPercent: 72 },
    pipeLengthM: 2200,
    targetVelocity: 1.45,
    hazenWilliamsC: 140,
    lossPercentage: 18
  }
];

export function getHayatabadZoneById(zoneId?: string): HayatabadZoneProfile {
  return HAYATABAD_ZONES.find(z => z.id === zoneId) || HAYATABAD_ZONES[0];
}

export function pickOptimalPipeDiameterMm(totalDailyM3: number, targetVelocity: number, peakFactor: number): number {
  const peakFlowM3s = (totalDailyM3 * peakFactor) / 86400;
  if (peakFlowM3s <= 0) return 160;
  const reqDiaMm = Math.sqrt((4 * peakFlowM3s) / (Math.PI * Math.max(0.4, targetVelocity))) * 1000;
  const found = STANDARD_PIPE_DIAMETERS.find(d => d >= reqDiaMm);
  return found ?? STANDARD_PIPE_DIAMETERS[STANDARD_PIPE_DIAMETERS.length - 1];
}

/**
 * Extracts a specific Hayatabad zone & sub-sector label from Google Maps Places text.
 */
export function detectHayatabadZoneFromPlaceText(
  displayName: string,
  formattedAddress: string
): { zoneId: string; subSectorLabel: string | null } {
  const combined = `${displayName} ${formattedAddress}`.toLowerCase();

  // Detect explicit sector code e.g. "Sector E-2", "Sector N 1", "Sector K-3"
  const sectorMatch = `${displayName} ${formattedAddress}`.match(/\bsector\s+([a-z](?:[\s-]?\d+)?)/i);
  const subSectorLabel = sectorMatch
    ? `Sector ${sectorMatch[1].toUpperCase().replace(/\s+/g, '-')}`
    : null;

  if (combined.includes('industrial estate') || combined.includes('hie')) {
    return { zoneId: 'hie', subSectorLabel: subSectorLabel || displayName || null };
  }
  if (combined.includes('phase 1') || combined.includes('phase-1') || combined.includes('phase i ') || /\bsector\s+[abc](?:[\s-]?\d+)?\b/i.test(combined)) {
    return { zoneId: 'phase_1', subSectorLabel };
  }
  if (combined.includes('phase 2') || combined.includes('phase-2') || combined.includes('phase ii') || combined.includes('shalman') || /\bsector\s+[def](?:[\s-]?\d+)?\b/i.test(combined)) {
    return { zoneId: 'phase_2', subSectorLabel };
  }
  if (combined.includes('phase 3') || combined.includes('phase-3') || combined.includes('phase iii') || /\bsector\s+[ghjk](?:[\s-]?\d+)?\b/i.test(combined)) {
    return { zoneId: 'phase_3', subSectorLabel };
  }
  if (
    combined.includes('phase 4') ||
    combined.includes('phase-4') ||
    combined.includes('phase iv') ||
    combined.includes('hayatabad medical complex') ||
    combined.includes('khyber medical university') ||
    combined.includes('northwest general') ||
    combined.includes('rehman medical') ||
    /\bsector\s+[lmn](?:[\s-]?\d+)?\b/i.test(combined)
  ) {
    return { zoneId: 'phase_4', subSectorLabel };
  }
  if (
    combined.includes('phase 5') ||
    combined.includes('phase-5') ||
    combined.includes('phase v') ||
    combined.includes('tatara park') ||
    combined.includes('pda') ||
    /\bsector\s+[pqrs](?:[\s-]?\d+)?\b/i.test(combined)
  ) {
    return { zoneId: 'phase_5', subSectorLabel };
  }
  if (
    combined.includes('phase 6') ||
    combined.includes('phase-6') ||
    combined.includes('phase vi') ||
    combined.includes('sarhad') ||
    combined.includes('cecos') ||
    combined.includes('iqra') ||
    /\bsector\s+[tuvw](?:[\s-]?\d+)?\b/i.test(combined)
  ) {
    return { zoneId: 'phase_6', subSectorLabel };
  }
  if (
    combined.includes('phase 7') ||
    combined.includes('phase-7') ||
    combined.includes('phase vii') ||
    /\bsector\s+[xyz](?:[\s-]?\d+)?\b/i.test(combined)
  ) {
    return { zoneId: 'phase_7', subSectorLabel };
  }

  return { zoneId: 'all_hayatabad', subSectorLabel: null };
}

/**
 * Generates a complete hydraulic & population design configuration for a chosen
 * Hayatabad zone (or single sub-sector within a phase).
 */
export function buildSectorDesignPatch(
  zoneId: string,
  scope: 'township' | 'phase' | 'subsector',
  customSubSectorLabel?: string
): Partial<ProjectState> {
  const zone = getHayatabadZoneById(zoneId);
  const effectiveScope: 'township' | 'phase' | 'subsector' =
    zone.id === 'all_hayatabad'
      ? 'township'
      : zone.id === 'hie'
        ? 'phase'
        : scope;

  // Sub-sector scale represents ~1 sector out of ~3-4 sectors in a Phase (30% share)
  const scaleFactor = effectiveScope === 'subsector' ? 0.3 : 1;

  const categories: DemandCategory[] = DEFAULT_CATEGORIES.map(baseCat => {
    const rawQty = zone.categoryQuantities[baseCat.id] ?? 0;
    const scaledQty =
      rawQty === 0
        ? 0
        : baseCat.id === 'parks'
          ? Math.max(1, Math.round(rawQty * scaleFactor * 10) / 10)
          : Math.max(1, Math.round(rawQty * scaleFactor));
    return {
      ...baseCat,
      qty: scaledQty
    };
  });

  const scaledBeds = categories.find(c => c.id === 'hospitals')?.qty ?? 0;
  const hospitalShiftConfig: HospitalShiftConfig = {
    ...DEFAULT_HOSPITAL_SHIFT_CONFIG,
    totalBeds: scaledBeds,
    outpatientVisitsPerDay: Math.round(zone.hospitalOutpatientVisits * scaleFactor)
  };
  const hospitalResults = calculateHospitalShifts(hospitalShiftConfig);
  const syncedCategories = categories.map(cat =>
    cat.id === 'hospitals' && scaledBeds > 0
      ? {
          ...cat,
          rate: Math.round(hospitalResults.compositeRatePerBed * 10) / 10
        }
      : cat
  );

  const serviceStationAssumptions: ServiceStationAssumptions = {
    ...DEFAULT_SERVICE_STATION_ASSUMPTIONS,
    stationCount:
      zone.serviceStationsCount === 0
        ? 0
        : Math.max(1, Math.round(zone.serviceStationsCount * scaleFactor))
  };
  const serviceStationResults = calculateServiceStations(serviceStationAssumptions);

  const existingSupplyAssumptions: ExistingSupplyAssumptions = {
    ...zone.existingSupply,
    activeTubewells:
      effectiveScope === 'subsector'
        ? Math.max(1, Math.round(zone.existingSupply.activeTubewells * scaleFactor))
        : zone.existingSupply.activeTubewells,
    standbyTubewells:
      effectiveScope === 'subsector'
        ? Math.max(0, Math.round(zone.existingSupply.standbyTubewells * scaleFactor))
        : zone.existingSupply.standbyTubewells,
    ohrCapacityM3:
      effectiveScope === 'subsector'
        ? Math.max(250, Math.round(zone.existingSupply.ohrCapacityM3 * scaleFactor))
        : zone.existingSupply.ohrCapacityM3
  };

  const demandTotals = calculateDemandTotals(
    syncedCategories,
    zone.lossPercentage,
    serviceStationAssumptions.includeInMunicipalDemand
      ? serviceStationResults.netFreshWaterLitersDay
      : 0
  );

  // Build proportional census trajectory anchored to Hayatabad 1981-2026 curve
  const totalBase2026 = 212500;
  const popShare = Math.max(0.015, (zone.census2026 * scaleFactor) / totalBase2026);
  const overallRecords = DEFAULT_POPULATION_ASSUMPTIONS.censusRecords;

  const censusRecords =
    zone.id === 'all_hayatabad'
      ? overallRecords.map(r => ({ ...r }))
      : overallRecords.map(r => {
          if (r.year === 2017) {
            return {
              id: `${zone.id}_2017`,
              year: 2017,
              population: Math.max(400, Math.round(zone.census2017 * scaleFactor))
            };
          }
          if (r.year === 2026) {
            return {
              id: `${zone.id}_2026`,
              year: 2026,
              population: Math.max(500, Math.round(zone.census2026 * scaleFactor))
            };
          }
          return {
            id: `${zone.id}_${r.year}`,
            year: r.year,
            population: Math.max(250, Math.round(r.population * popShare))
          };
        });

  const displayTitle =
    effectiveScope === 'subsector' && customSubSectorLabel
      ? `${customSubSectorLabel} (${zone.shortName})`
      : effectiveScope === 'subsector'
        ? `Sub-Sector Loop · ${zone.shortName}`
        : zone.name;

  const populationAssumptions: PopulationAssumptions = {
    ...DEFAULT_POPULATION_ASSUMPTIONS,
    presetId:
      zone.id === 'all_hayatabad'
        ? 'hayatabad_overall_survey'
        : `${zone.id}_${effectiveScope}`,
    cityName:
      zone.id === 'all_hayatabad'
        ? 'Hayatabad, Peshawar (Phases 1–7)'
        : `${displayTitle}, Hayatabad`,
    cityProfile: zone.cityProfile,
    censusRecords,
    selectedMethod: zone.recommendedMethod,
    saturationPopulation: Math.max(
      Math.round(zone.census2026 * scaleFactor * 1.6),
      Math.round(zone.saturationPopulation * scaleFactor)
    )
  };

  const peakFactor = 1.8;
  const pipeLengthM =
    effectiveScope === 'subsector'
      ? Math.round(zone.pipeLengthM * 0.45)
      : zone.pipeLengthM;

  const selectedDiameterMm = pickOptimalPipeDiameterMm(
    demandTotals.totalDailyM3,
    zone.targetVelocity,
    peakFactor
  );

  const pipeAssumptions: PipeAssumptions = {
    flowBasis: 'peak',
    customFlowLs: Number(((demandTotals.totalDailyM3 * peakFactor) / 86.4).toFixed(2)),
    targetVelocity: zone.targetVelocity,
    pipeLengthM,
    hazenWilliamsC: zone.hazenWilliamsC,
    selectedDiameterMm,
    peakFactor
  };

  const pumpAssumptions: PumpAssumptions = {
    ...zone.pumpDefaults,
    tdh:
      effectiveScope === 'subsector'
        ? Math.max(45, zone.pumpDefaults.tdh - 10)
        : zone.pumpDefaults.tdh
  };

  // Calibrate zone-specific raw borehole water quality (Peshawar piedmont limestone aquifer gradient)
  const rawWaterQuality: RawWaterQualityParams = {
    ...DEFAULT_RAW_WATER_QUALITY,
    turbidityNtu:
      zone.id === 'hie'
        ? 9.2
        : zone.id === 'phase_6' || zone.id === 'phase_7'
          ? 7.5
          : zone.id === 'phase_1' || zone.id === 'phase_2'
            ? 4.6
            : 6.4,
    tdsMgL:
      zone.id === 'hie'
        ? 790
        : zone.id === 'phase_7'
          ? 670
          : zone.id === 'phase_1'
            ? 490
            : 580,
    hardnessMgL:
      zone.id === 'phase_6' || zone.id === 'phase_7'
        ? 390
        : zone.id === 'hie'
          ? 410
          : 335,
    ironMgL: zone.id === 'hie' ? 0.44 : zone.id === 'phase_7' ? 0.38 : 0.28,
    fecalColiformCfu100ml:
      zone.id === 'phase_3' || zone.id === 'phase_1' ? 4 : zone.id === 'all_hayatabad' ? 3 : 2
  };

  const plantAssumptions: PlantAssumptions = {
    ...DEFAULT_PLANT_ASSUMPTIONS,
    ...zone.plantDefaults,
    treatmentMode: 'optimized_design',
    rawWaterQuality
  };

  const disinfectionConfig: DisinfectionConfig = {
    ...DEFAULT_DISINFECTION_CONFIG,
    ph: rawWaterQuality.ph,
    networkDecayMgL: Number(Math.min(1.2, Math.max(0.45, pipeLengthM / 6000)).toFixed(2))
  };

  const tariffAssumptions: TariffAssumptions = {
    ...DEFAULT_TARIFF_ASSUMPTIONS,
    marla5Pct: zone.id === 'phase_6' || zone.id === 'phase_7' ? 38 : zone.id === 'phase_1' ? 20 : 28,
    marla10Pct: zone.id === 'phase_4' || zone.id === 'phase_5' ? 40 : 36,
    kanal1Pct: zone.id === 'phase_1' || zone.id === 'phase_2' ? 34 : 24,
    kanal2HighRisePct: zone.id === 'phase_5' || zone.id === 'phase_6' ? 16 : 12
  };

  const zoneRechargeShare =
    zone.id === 'all_hayatabad'
      ? 1
      : Math.max(0.04, (zone.existingSupply.activeTubewells * scaleFactor) / 76);
  const groundwaterAssumptions: GroundwaterAssumptions = {
    ...DEFAULT_GROUNDWATER_ASSUMPTIONS,
    currentWaterTableDepthM: zone.existingSupply.staticWaterTableM,
    historicalDeclineRateMYear:
      zone.id === 'phase_6' || zone.id === 'phase_7'
        ? 1.75
        : zone.id === 'hie'
          ? 1.65
          : zone.id === 'phase_1' || zone.id === 'phase_2'
            ? 1.15
            : 1.45,
    naturalRechargeM3d: Math.round(34500 * zoneRechargeShare),
    pumpCutoffDepthM: zone.id === 'phase_7' || zone.id === 'hie' ? 135 : 125
  };

  return {
    name:
      zone.id === 'all_hayatabad'
        ? 'Hayatabad, Peshawar Water Distribution Survey'
        : `Hayatabad Design · ${displayTitle}`,
    categories: syncedCategories,
    lossPercentage: zone.lossPercentage,
    hospitalShiftConfig,
    serviceStationAssumptions,
    existingSupplyAssumptions,
    plantAssumptions,
    disinfectionConfig,
    tariffAssumptions,
    groundwaterAssumptions,
    pumpAssumptions,
    pipeAssumptions,
    populationAssumptions,
    activeSectorId: zone.id,
    activeSectorScope: effectiveScope,
    activeSectorPlaceName: displayTitle
  };
}

export interface ZoneExistingDemandSnapshot {
  zone: HayatabadZoneProfile;
  demandM3d: number;
  existing: ExistingConditionResults;
}

export function getZoneExistingVsDemandSnapshot(
  zone: HayatabadZoneProfile
): ZoneExistingDemandSnapshot {
  const patch = buildSectorDesignPatch(zone.id, zone.id === 'all_hayatabad' ? 'township' : 'phase');
  const cats = patch.categories || DEFAULT_CATEGORIES;
  const ssAssumptions = patch.serviceStationAssumptions || DEFAULT_SERVICE_STATION_ASSUMPTIONS;
  const ssResults = calculateServiceStations(ssAssumptions);
  const totals = calculateDemandTotals(
    cats,
    zone.lossPercentage,
    ssAssumptions.includeInMunicipalDemand ? ssResults.netFreshWaterLitersDay : 0
  );
  const existing = calculateExistingCondition(zone.existingSupply, totals.totalDailyM3);
  return {
    zone,
    demandM3d: totals.totalDailyM3,
    existing
  };
}

