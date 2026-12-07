import { ProjectState } from '../types/engineering';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_DISINFECTION_CONFIG,
  DEFAULT_EXISTING_SUPPLY_ASSUMPTIONS,
  DEFAULT_GROUNDWATER_ASSUMPTIONS,
  DEFAULT_HOSPITAL_SHIFT_CONFIG,
  DEFAULT_PLANT_ASSUMPTIONS,
  DEFAULT_POPULATION_ASSUMPTIONS,
  DEFAULT_RAW_WATER_QUALITY,
  DEFAULT_SERVICE_STATION_ASSUMPTIONS,
  DEFAULT_TARIFF_ASSUMPTIONS
} from './engineeringMath';

const STORAGE_KEY = 'hydrodemand_active_project';
const PROJECTS_LIST_KEY = 'hydrodemand_saved_projects';

export const INITIAL_PROJECT: ProjectState = {
  id: 'proj_hayatabad_peshawar_survey',
  name: 'Hayatabad, Peshawar Water Distribution Survey',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  engineerName: 'M. Inam & Group',
  categories: DEFAULT_CATEGORIES,
  lossPercentage: 22,
  hospitalShiftConfig: DEFAULT_HOSPITAL_SHIFT_CONFIG,
  serviceStationAssumptions: DEFAULT_SERVICE_STATION_ASSUMPTIONS,
  existingSupplyAssumptions: DEFAULT_EXISTING_SUPPLY_ASSUMPTIONS,
  plantAssumptions: DEFAULT_PLANT_ASSUMPTIONS,
  disinfectionConfig: DEFAULT_DISINFECTION_CONFIG,
  tariffAssumptions: DEFAULT_TARIFF_ASSUMPTIONS,
  groundwaterAssumptions: DEFAULT_GROUNDWATER_ASSUMPTIONS,
  pumpAssumptions: {
    pumpHours: 12,
    flowAllowancePercent: 10,
    tdh: 75,
    efficiencyPercent: 72
  },
  pipeAssumptions: {
    flowBasis: 'peak',
    customFlowLs: 1425.35,
    targetVelocity: 1.5,
    pipeLengthM: 4500,
    hazenWilliamsC: 140,
    selectedDiameterMm: 1000,
    peakFactor: 1.8
  },
  populationAssumptions: DEFAULT_POPULATION_ASSUMPTIONS,
  activePresetId: 'hayatabad_survey_2026',
  activeSectorId: 'all_hayatabad',
  activeSectorScope: 'township',
  activeSectorPlaceName: 'Overall Hayatabad Township (Phases 1–7 + HIE)',
  unitPreference: 'metric'
};

const LEGACY_NON_HAYATABAD_PRESETS = new Set([
  'kp_example_town',
  'textbook_1945',
  'incremental_simple',
  'pakistan_un_consensus',
  'pakistan_macrotrends',
  'pakistan_pbs_census',
  'peshawar_district'
]);

const LEGACY_DEFAULT_PROJECT_IDS = new Set(['proj_kp_urban_standard']);

export function loadSavedProject(): ProjectState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const savedPop = parsed.populationAssumptions;
      const isLegacyDefaultProject =
        LEGACY_DEFAULT_PROJECT_IDS.has(parsed.id) ||
        parsed.activePresetId === 'kp_urban' ||
        !savedPop ||
        LEGACY_NON_HAYATABAD_PRESETS.has(savedPop.presetId);

      if (isLegacyDefaultProject) {
        return INITIAL_PROJECT;
      }

      return {
        ...INITIAL_PROJECT,
        ...parsed,
        engineerName:
          !parsed.engineerName || parsed.engineerName === 'Mohammad Inam'
            ? 'M. Inam & Group'
            : parsed.engineerName,
        categories: parsed.categories?.length ? parsed.categories : DEFAULT_CATEGORIES,
        hospitalShiftConfig: {
          ...DEFAULT_HOSPITAL_SHIFT_CONFIG,
          ...(parsed.hospitalShiftConfig || {})
        },
        serviceStationAssumptions: {
          ...DEFAULT_SERVICE_STATION_ASSUMPTIONS,
          ...(parsed.serviceStationAssumptions || {})
        },
        existingSupplyAssumptions: {
          ...DEFAULT_EXISTING_SUPPLY_ASSUMPTIONS,
          ...(parsed.existingSupplyAssumptions || {})
        },
        plantAssumptions: {
          ...DEFAULT_PLANT_ASSUMPTIONS,
          ...(parsed.plantAssumptions || {}),
          rawWaterQuality: {
            ...DEFAULT_RAW_WATER_QUALITY,
            ...(parsed.plantAssumptions?.rawWaterQuality || {})
          }
        },
        disinfectionConfig: {
          ...DEFAULT_DISINFECTION_CONFIG,
          ...(parsed.disinfectionConfig || {})
        },
        tariffAssumptions: {
          ...DEFAULT_TARIFF_ASSUMPTIONS,
          ...(parsed.tariffAssumptions || {})
        },
        groundwaterAssumptions: {
          ...DEFAULT_GROUNDWATER_ASSUMPTIONS,
          ...(parsed.groundwaterAssumptions || {})
        },
        populationAssumptions: {
          ...DEFAULT_POPULATION_ASSUMPTIONS,
          ...savedPop
        }
      };
    }
  } catch (err) {
    console.error('Failed to load project from localStorage:', err);
  }
  return INITIAL_PROJECT;
}

export function saveActiveProject(project: ProjectState): void {
  try {
    const updated = {
      ...project,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    
    // Also save in projects list for slot management
    const savedList = getSavedProjectsList();
    const existingIdx = savedList.findIndex(p => p.id === project.id);
    if (existingIdx >= 0) {
      savedList[existingIdx] = updated;
    } else {
      savedList.unshift(updated);
    }
    localStorage.setItem(PROJECTS_LIST_KEY, JSON.stringify(savedList.slice(0, 10)));
  } catch (err) {
    console.error('Failed to save project:', err);
  }
}

export function getSavedProjectsList(): ProjectState[] {
  try {
    const raw = localStorage.getItem(PROJECTS_LIST_KEY);
    if (raw) {
      const list = JSON.parse(raw) as ProjectState[];
      const filtered = list.filter(p => !LEGACY_DEFAULT_PROJECT_IDS.has(p.id));
      return filtered.length > 0 ? filtered : [INITIAL_PROJECT];
    }
  } catch (err) {
    console.error('Failed to read saved projects list:', err);
  }
  return [INITIAL_PROJECT];
}

export function exportProjectAsJSON(project: ProjectState): void {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(project, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `${project.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_hydrodemand.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export function parseProjectFromJSON(jsonString: string): ProjectState {
  const data = JSON.parse(jsonString);
  if (!data.categories || !Array.isArray(data.categories)) {
    throw new Error('Invalid project file format: missing categories');
  }
  return {
    ...INITIAL_PROJECT,
    ...data,
    hospitalShiftConfig: {
      ...DEFAULT_HOSPITAL_SHIFT_CONFIG,
      ...(data.hospitalShiftConfig || {})
    },
    serviceStationAssumptions: {
      ...DEFAULT_SERVICE_STATION_ASSUMPTIONS,
      ...(data.serviceStationAssumptions || {})
    },
    existingSupplyAssumptions: {
      ...DEFAULT_EXISTING_SUPPLY_ASSUMPTIONS,
      ...(data.existingSupplyAssumptions || {})
    },
    plantAssumptions: {
      ...DEFAULT_PLANT_ASSUMPTIONS,
      ...(data.plantAssumptions || {}),
      rawWaterQuality: {
        ...DEFAULT_RAW_WATER_QUALITY,
        ...(data.plantAssumptions?.rawWaterQuality || {})
      }
    },
    disinfectionConfig: {
      ...DEFAULT_DISINFECTION_CONFIG,
      ...(data.disinfectionConfig || {})
    },
    tariffAssumptions: {
      ...DEFAULT_TARIFF_ASSUMPTIONS,
      ...(data.tariffAssumptions || {})
    },
    groundwaterAssumptions: {
      ...DEFAULT_GROUNDWATER_ASSUMPTIONS,
      ...(data.groundwaterAssumptions || {})
    },
    populationAssumptions: {
      ...DEFAULT_POPULATION_ASSUMPTIONS,
      ...(data.populationAssumptions || {})
    },
    id: data.id || `proj_${Date.now()}`,
    updatedAt: new Date().toISOString()
  };
}
