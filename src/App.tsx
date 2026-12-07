/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { APIProvider } from '@vis.gl/react-google-maps';
import { MapPin, RotateCcw } from 'lucide-react';
import { Header } from './components/Header';
import { Navbar, ActiveTab } from './components/Navbar';
import { HayatabadMapModule, ResolvedZonePlace } from './components/HayatabadMapModule';
import { ExistingConditionModule } from './components/ExistingConditionModule';
import { DemandModule } from './components/DemandModule';
import { ServiceStationsModule } from './components/ServiceStationsModule';
import { PopulationModule } from './components/PopulationModule';
import { PlantModule } from './components/PlantModule';
import { PumpModule } from './components/PumpModule';
import { PipeModule } from './components/PipeModule';
import { BillingModule } from './components/BillingModule';
import { EngineeringReferenceModule } from './components/EngineeringReferenceModule';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { BiometricModal } from './components/BiometricModal';
import { PresetManagerModal } from './components/PresetManagerModal';
import { ProjectSyncModal } from './components/ProjectSyncModal';
import { ExportReportModal } from './components/ExportReportModal';
import { GeminiChatDrawer, ChatMessage } from './components/GeminiChatDrawer';
import { OfflineIndicator } from './components/OfflineIndicator';

import {
  ProjectState,
  SyncStatus,
  DemandCategory,
  PresetStandard,
  PlantAssumptions,
  PumpAssumptions,
  PipeAssumptions,
  PopulationAssumptions,
  HospitalShiftConfig,
  ServiceStationAssumptions,
  ExistingSupplyAssumptions,
  DisinfectionConfig,
  TariffAssumptions,
  GroundwaterAssumptions
} from './types/engineering';
import {
  loadSavedProject,
  saveActiveProject,
  INITIAL_PROJECT
} from './utils/storageSync';
import {
  calculateDemandTotals,
  calculateDisinfection,
  calculateExistingCondition,
  calculateGroundwaterDepletion,
  calculateHospitalShifts,
  calculatePlant,
  calculatePump,
  calculatePipe,
  calculatePopulationForecast,
  calculateServiceStations,
  calculateTariffBilling,
  PRESET_STANDARDS,
  DEFAULT_CATEGORIES
} from './utils/engineeringMath';
import { buildSectorDesignPatch, HAYATABAD_ZONES } from './utils/hayatabadSectors';
import { getBiometricSettings } from './utils/webAuthn';

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

export default function App() {
  // 1. Project State
  const [project, setProject] = useState<ProjectState>(() => loadSavedProject());

  // 2. Dark Mode State
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('hydrodemand_dark_mode');
    if (saved !== null) return saved === 'true';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // 3. Layout Device View Mode: 'responsive' (full width desktop/tablet/mobile) or 'mobile' (phone frame)
  const [deviceViewMode, setDeviceViewMode] = useState<'responsive' | 'mobile'>('responsive');

  // 4. Navigation Tab
  const [activeTab, setActiveTab] = useState<ActiveTab>('population');

  // 5. Cloud Sync Status
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    isSyncing: false,
    lastSyncedAt: new Date().toISOString(),
    pendingChanges: 0,
    cloudSyncEnabled: true
  });

  // 6. Biometric State
  const [isBiometricLocked, setIsBiometricLocked] = useState<boolean>(() => {
    const settings = getBiometricSettings();
    return settings.isEnabled;
  });

  // 7. Modals
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isBiometricOpen, setIsBiometricOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // 8. Google Maps Quota & Sector Discovery Cache
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [resolvedZones, setResolvedZones] = useState<Record<string, ResolvedZonePlace>>({});
  const [hasRunInitialDiscovery, setHasRunInitialDiscovery] = useState(false);
  const [syncPhaseToMap, setSyncPhaseToMap] = useState<boolean>(true);
  const [mapSelectedZoneId, setMapSelectedZoneId] = useState<string>(
    () => project.activeSectorId || 'all_hayatabad'
  );
  const [mapSelectedScope, setMapSelectedScope] = useState<'township' | 'phase' | 'subsector'>(
    () => project.activeSectorScope || 'township'
  );
  const [mapSyncTick, setMapSyncTick] = useState<number>(0);

  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // Sync dark mode with document root
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('hydrodemand_dark_mode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('hydrodemand_dark_mode', 'false');
    }
  }, [isDarkMode]);

  // Network listeners for offline/online synchronization
  useEffect(() => {
    const handleOnline = () => {
      setSyncStatus(prev => ({ ...prev, isOnline: true }));
      triggerSync();
    };
    const handleOffline = () => {
      setSyncStatus(prev => ({ ...prev, isOnline: false }));
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Keyboard shortcut for search (Ctrl+K or Cmd+K or /)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Auto-save project whenever it changes
  useEffect(() => {
    saveActiveProject(project);
    setSyncStatus(prev => ({
      ...prev,
      pendingChanges: prev.pendingChanges + 1
    }));
  }, [project]);

  // Synchronize with simulated cloud service
  const triggerSync = useCallback(() => {
    setSyncStatus(prev => ({ ...prev, isSyncing: true }));
    setTimeout(() => {
      setSyncStatus(prev => ({
        ...prev,
        isSyncing: false,
        pendingChanges: 0,
        lastSyncedAt: new Date().toISOString()
      }));
    }, 900);
  }, []);

  // Calculations derived with memoization
  const hospitalResults = useMemo(() => {
    return calculateHospitalShifts(project.hospitalShiftConfig);
  }, [project.hospitalShiftConfig]);

  const serviceStationResults = useMemo(() => {
    return calculateServiceStations(project.serviceStationAssumptions);
  }, [project.serviceStationAssumptions]);

  const demandTotals = useMemo(() => {
    const stationExtraLiters = project.serviceStationAssumptions.includeInMunicipalDemand
      ? serviceStationResults.netFreshWaterLitersDay
      : 0;
    return calculateDemandTotals(project.categories, project.lossPercentage, stationExtraLiters);
  }, [
    project.categories,
    project.lossPercentage,
    project.serviceStationAssumptions.includeInMunicipalDemand,
    serviceStationResults.netFreshWaterLitersDay
  ]);

  const existingResults = useMemo(() => {
    return calculateExistingCondition(
      project.existingSupplyAssumptions,
      demandTotals.totalDailyM3
    );
  }, [project.existingSupplyAssumptions, demandTotals.totalDailyM3]);

  const plantResults = useMemo(() => {
    return calculatePlant(demandTotals.totalDailyM3, project.plantAssumptions);
  }, [demandTotals.totalDailyM3, project.plantAssumptions]);

  const disinfectionResults = useMemo(() => {
    return calculateDisinfection(
      plantResults.designCapM3h,
      plantResults.dailyProdM3d,
      project.disinfectionConfig
    );
  }, [plantResults.designCapM3h, plantResults.dailyProdM3d, project.disinfectionConfig]);

  const tariffResults = useMemo(() => {
    return calculateTariffBilling(
      demandTotals.categories,
      project.lossPercentage,
      serviceStationResults.netFreshWaterM3Day,
      project.serviceStationAssumptions.includeInMunicipalDemand,
      project.tariffAssumptions
    );
  }, [
    demandTotals.categories,
    project.lossPercentage,
    serviceStationResults.netFreshWaterM3Day,
    project.serviceStationAssumptions.includeInMunicipalDemand,
    project.tariffAssumptions
  ]);

  const pumpResults = useMemo(() => {
    return calculatePump(demandTotals.totalDailyM3, project.pumpAssumptions);
  }, [demandTotals.totalDailyM3, project.pumpAssumptions]);

  const pipeResults = useMemo(() => {
    return calculatePipe(demandTotals.totalDailyM3, project.pipeAssumptions);
  }, [demandTotals.totalDailyM3, project.pipeAssumptions]);

  const populationResults = useMemo(() => {
    return calculatePopulationForecast(project.populationAssumptions);
  }, [project.populationAssumptions]);

  const groundwaterResults = useMemo(() => {
    return calculateGroundwaterDepletion(
      project.groundwaterAssumptions,
      existingResults.currentSupplyM3d,
      populationResults
    );
  }, [project.groundwaterAssumptions, existingResults.currentSupplyM3d, populationResults]);

  // Active preset name lookup
  const activePresetName = useMemo(() => {
    const standard = PRESET_STANDARDS.find(s => s.id === project.activePresetId);
    return standard ? standard.name : project.activePresetId;
  }, [project.activePresetId]);

  const projectContextSummary = useMemo(() => {
    const sel = populationResults.selectedResult;
    const maxDailyWithFireMld = (sel.maxDailyM3d + sel.fireDemandM3d) / 1000;
    return [
      `Project: ${project.name} (Preset: ${activePresetName})`,
      `Selected Hayatabad Zone/Sector: ${project.activeSectorPlaceName || 'Overall Hayatabad Township (Phases 1–7 + HIE)'} (${project.activeSectorScope || 'township'})`,
      `Existing Condition (${project.existingSupplyAssumptions.distributionZoneCode}): ${project.existingSupplyAssumptions.activeTubewells} wells (${project.existingSupplyAssumptions.currentSupplyHours}h/d) yielding ${existingResults.currentSupplyM3d.toFixed(0)} m³/d vs ${demandTotals.totalDailyM3.toFixed(0)} m³/d demand (${existingResults.deficitPercent.toFixed(1)}% deficit)`,
      `Forecast Area: ${project.populationAssumptions.cityName}, Target Year: ${project.populationAssumptions.targetYear}, Method: ${sel.label}`,
      `Forecasted Population: ${Math.round(sel.forecastedPopulation).toLocaleString()} | Per-Capita: ${project.populationAssumptions.perCapitaDemandLpcd} L/c/d`,
      `Groundwater Sustainability: Current Depth ${project.groundwaterAssumptions.currentWaterTableDepthM}m -> ${groundwaterResults.targetYearDepthM}m (${populationResults.targetYear}) @ ${groundwaterResults.projectedAnnualDeclineMYear.toFixed(2)} m/yr (Safe Yield: ${Math.round(groundwaterResults.safeSustainableYieldM3d)} m³/d)`,
      `Avg Forecast Demand: ${sel.avgDemandMld.toFixed(2)} MLD | Max Daily + Fire: ${maxDailyWithFireMld.toFixed(2)} MLD`,
      `Demand Breakdown Total: ${demandTotals.totalDailyM3.toFixed(1)} m³/d (${demandTotals.totalDailyMGD.toFixed(3)} MGD) with ${project.lossPercentage}% NRW loss`,
      `Hospital 9-5 vs After-Hours Split: Day ${hospitalResults.dayShiftM3.toFixed(1)} m³/d (${hospitalResults.dayPeakHourlyM3h.toFixed(1)} m³/h) | Night ${hospitalResults.nightShiftM3.toFixed(1)} m³/d | Reserve ${hospitalResults.recommendedRetentionTankM3.toFixed(0)} m³`,
      `Service Stations (${project.serviceStationAssumptions.stationCount} bays): Gross ${serviceStationResults.grossWashM3Day.toFixed(1)} m³/d, ${project.serviceStationAssumptions.reclamationPercent}% reclaimed, Net Fresh ${serviceStationResults.netFreshWaterM3Day.toFixed(1)} m³/d (Included in grid: ${project.serviceStationAssumptions.includeInMunicipalDemand ? 'Yes' : 'No'})`,
      `WTP Mode & Design: ${project.plantAssumptions.treatmentMode} | Design ${plantResults.designCapM3h.toFixed(1)} m³/h | CT ${disinfectionResults.actualCtMgMinL.toFixed(1)} mg·min/L (${disinfectionResults.ctCompliant ? 'PASS' : 'FAIL'}), Tail Cl2 ${disinfectionResults.tailEndResidualMgL.toFixed(2)} mg/L`,
      `Pump Duty: TDH ${pumpResults.tdh.toFixed(1)} m, Hydraulic Power ${pumpResults.hydraulicPowerKw.toFixed(2)} kW, Motor ${pumpResults.motorRatingKw.toFixed(2)} kW`,
      `Pipe Reach: ID ${pipeResults.selectedDiameterMm} mm, Velocity ${pipeResults.actualVelocity.toFixed(2)} m/s (${pipeResults.status}), Head Loss ${pipeResults.headLossM.toFixed(2)} m`,
      `Tariff & Billing (PKR): Collected ${(tariffResults.monthlyCollectedPkr / 1_000_000).toFixed(2)}M/mo, Cost Recovery ${tariffResults.costRecoveryPercent.toFixed(1)}%`
    ].join('\n');
  }, [
    project.name,
    project.activeSectorPlaceName,
    project.activeSectorScope,
    project.existingSupplyAssumptions,
    project.populationAssumptions,
    project.groundwaterAssumptions,
    project.lossPercentage,
    project.serviceStationAssumptions,
    project.plantAssumptions.treatmentMode,
    activePresetName,
    existingResults,
    groundwaterResults,
    hospitalResults,
    serviceStationResults,
    disinfectionResults,
    tariffResults,
    populationResults,
    demandTotals,
    plantResults,
    pumpResults,
    pipeResults
  ]);

  // Category modification handlers
  const handleUpdateCategoryQty = (index: number, val: number) => {
    setProject(prev => {
      const updated = [...prev.categories];
      const target = updated[index];
      if (!target) return prev;
      updated[index] = { ...target, qty: val };
      if (target.id === 'hospitals') {
        const nextHospitalConfig = { ...prev.hospitalShiftConfig, totalBeds: Math.max(0, val) };
        const nextHospitalRes = calculateHospitalShifts(nextHospitalConfig);
        updated[index] = {
          ...updated[index],
          rate: Number(nextHospitalRes.compositeRatePerBed.toFixed(1))
        };
        return {
          ...prev,
          categories: updated,
          hospitalShiftConfig: nextHospitalConfig
        };
      }
      return { ...prev, categories: updated };
    });
  };

  const handleUpdateCategoryRate = (index: number, val: number) => {
    setProject(prev => {
      const updated = [...prev.categories];
      if (updated[index]) {
        updated[index] = { ...updated[index], rate: val };
      }
      return { ...prev, categories: updated };
    });
  };

  const handleUpdateLossPercentage = (val: number) => {
    setProject(prev => ({ ...prev, lossPercentage: val }));
  };

  const handleAddCategory = (category: DemandCategory) => {
    setProject(prev => ({
      ...prev,
      categories: [...prev.categories, category]
    }));
  };

  const handleDeleteCategory = (id: string) => {
    setProject(prev => ({
      ...prev,
      categories: prev.categories.filter(c => c.id !== id)
    }));
  };

  const handleResetDefaults = () => {
    setProject(prev => ({
      ...prev,
      categories: DEFAULT_CATEGORIES,
      activePresetId: 'hayatabad_survey_2026'
    }));
  };

  const handleSelectPreset = (preset: PresetStandard) => {
    setProject(prev => {
      const updated = prev.categories.map(cat => {
        if (preset.rates[cat.id] !== undefined) {
          return { ...cat, rate: preset.rates[cat.id] };
        }
        return cat;
      });
      return {
        ...prev,
        categories: updated,
        activePresetId: preset.id
      };
    });
  };

  const handleSaveCustomPreset = (name: string) => {
    setProject(prev => ({
      ...prev,
      activePresetId: name
    }));
  };

  const handleSaveProject = () => {
    saveActiveProject(project);
    triggerSync();
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.85 }
      });
    } catch {
      // safe fallback
    }
  };

  const handleUpdatePlantAssumptions = (newAssumptions: PlantAssumptions) => {
    setProject(prev => ({ ...prev, plantAssumptions: newAssumptions }));
  };

  const handleUpdatePumpAssumptions = (newAssumptions: PumpAssumptions) => {
    setProject(prev => ({ ...prev, pumpAssumptions: newAssumptions }));
  };

  const handleUpdatePipeAssumptions = (newAssumptions: PipeAssumptions) => {
    setProject(prev => ({ ...prev, pipeAssumptions: newAssumptions }));
  };

  const handleUpdatePopulationAssumptions = (newAssumptions: PopulationAssumptions) => {
    setProject(prev => ({ ...prev, populationAssumptions: newAssumptions }));
  };

  const handleUpdateHospitalShiftConfig = (nextConfig: HospitalShiftConfig) => {
    const res = calculateHospitalShifts(nextConfig);
    setProject(prev => ({
      ...prev,
      hospitalShiftConfig: nextConfig,
      categories: prev.categories.map(cat =>
        cat.id === 'hospitals'
          ? {
              ...cat,
              qty: nextConfig.totalBeds,
              rate: Number(res.compositeRatePerBed.toFixed(1))
            }
          : cat
      )
    }));
  };

  const handleUpdateServiceStationAssumptions = (next: ServiceStationAssumptions) => {
    setProject(prev => ({ ...prev, serviceStationAssumptions: next }));
  };

  const handleUpdateExistingSupplyAssumptions = (next: ExistingSupplyAssumptions) => {
    setProject(prev => ({
      ...prev,
      existingSupplyAssumptions: next,
      groundwaterAssumptions: {
        ...prev.groundwaterAssumptions,
        currentWaterTableDepthM: next.staticWaterTableM
      }
    }));
  };

  const handleUpdateDisinfectionConfig = (next: DisinfectionConfig) => {
    setProject(prev => ({ ...prev, disinfectionConfig: next }));
  };

  const handleUpdateTariffAssumptions = (next: TariffAssumptions) => {
    setProject(prev => ({ ...prev, tariffAssumptions: next }));
  };

  const handleUpdateGroundwaterAssumptions = (next: GroundwaterAssumptions) => {
    setProject(prev => ({ ...prev, groundwaterAssumptions: next }));
  };

  const handleCacheResolvedZones = useCallback((updates: Record<string, ResolvedZonePlace>) => {
    setResolvedZones(prev => ({ ...prev, ...updates }));
  }, []);

  const handleMarkInitialDiscoveryDone = useCallback(() => {
    setHasRunInitialDiscovery(true);
  }, []);

  const handleApplySectorDesign = useCallback(
    (
      zoneId: string,
      scope: 'township' | 'phase' | 'subsector',
      customSubSectorLabel?: string
    ) => {
      const patch = buildSectorDesignPatch(zoneId, scope, customSubSectorLabel);
      setProject(prev => ({
        ...prev,
        ...patch
      }));
      setMapSelectedZoneId(zoneId);
      setMapSelectedScope(scope);
    },
    []
  );

  const handleSelectPhaseForTextBars = useCallback(
    (zoneId: string, scopeOverride?: 'township' | 'phase' | 'subsector') => {
      const nextScope: 'township' | 'phase' | 'subsector' =
        zoneId === 'all_hayatabad'
          ? 'township'
          : zoneId === 'hie'
            ? 'phase'
            : scopeOverride || 'phase';
      const patch = buildSectorDesignPatch(zoneId, nextScope);
      setProject(prev => ({
        ...prev,
        ...patch
      }));
      if (syncPhaseToMap) {
        setMapSelectedZoneId(zoneId);
        setMapSelectedScope(nextScope);
        setMapSyncTick(t => t + 1);
      }
    },
    [syncPhaseToMap]
  );

  const handleToggleSyncPhaseToMap = useCallback(
    (enabled: boolean) => {
      setSyncPhaseToMap(enabled);
      if (enabled) {
        const currentZoneId = project.activeSectorId || 'all_hayatabad';
        const currentScope = project.activeSectorScope || 'township';
        setMapSelectedZoneId(currentZoneId);
        setMapSelectedScope(currentScope);
        setMapSyncTick(t => t + 1);
      }
    },
    [project.activeSectorId, project.activeSectorScope]
  );

  const handleApplyPopulationToDemand = (
    forecastedPopulation: number,
    perCapitaLpcd: number,
    syncRate: boolean
  ) => {
    setProject(prev => {
      const hasResidential = prev.categories.some(c => c.id === 'residential');
      const updatedCategories = hasResidential
        ? prev.categories.map(cat =>
            cat.id === 'residential'
              ? {
                  ...cat,
                  qty: forecastedPopulation,
                  rate: syncRate ? perCapitaLpcd : cat.rate
                }
              : cat
          )
        : [
            {
              id: 'residential',
              name: 'Residential Plots & Houses (Phases 1–7)',
              unit: 'CAPITA',
              defaultRate: 200,
              qty: forecastedPopulation,
              rate: syncRate ? perCapitaLpcd : 200,
              icon: 'Home',
              color: '#0284c7'
            },
            ...prev.categories
          ];
      return {
        ...prev,
        categories: updatedCategories
      };
    });
  };

  const toggleDarkMode = () => {
    setIsDarkMode(prev => !prev);
  };

  const toggleDeviceViewMode = () => {
    setDeviceViewMode(prev => (prev === 'responsive' ? 'mobile' : 'responsive'));
  };

  const appShell = (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200 flex flex-col font-sans">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* Container wrapper: switches between responsive fluid view and mobile simulator view */}
      <div
        className={`mx-auto w-full transition-all duration-300 flex flex-col min-h-screen ${
          deviceViewMode === 'mobile'
            ? 'max-w-[480px] my-0 sm:my-6 rounded-none sm:rounded-3xl shadow-2xl sm:border border-slate-300 dark:border-slate-800 bg-[#F4F6FB] dark:bg-slate-950 overflow-hidden'
            : 'max-w-7xl'
        }`}
      >
        {/* Navigation & Header */}
        <Header
          isDarkMode={isDarkMode}
          toggleDarkMode={toggleDarkMode}
          syncStatus={syncStatus}
          triggerSync={triggerSync}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenChat={() => setIsChatOpen(true)}
          chatMessageCount={chatMessages.length}
          onOpenPresets={() => setIsPresetsOpen(true)}
          onOpenProjects={() => setIsProjectsOpen(true)}
          onOpenBiometric={() => setIsBiometricOpen(true)}
          isBiometricLocked={isBiometricLocked}
          deviceViewMode={deviceViewMode}
          toggleDeviceViewMode={toggleDeviceViewMode}
          activePresetName={activePresetName}
        />

        {/* Tab Switcher */}
        <Navbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          pipeAlertCount={pipeResults.status === 'warning-high' ? 1 : 0}
        />

        {/* Active Hayatabad Phase Selector for Text Bars & Map Sync */}
        {activeTab !== 'map' && activeTab !== 'ref' && (
          <div className="px-3 sm:px-6 pt-3">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs shadow-xs">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <div className="flex items-center gap-1.5 text-cyan-700 dark:text-cyan-400 font-bold shrink-0">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                  <span>Phase for Text Bars:</span>
                </div>
                <select
                  aria-label="Select Hayatabad Phase for calculation text bars"
                  value={project.activeSectorId || 'all_hayatabad'}
                  onChange={e => handleSelectPhaseForTextBars(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-extrabold text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500/40 max-w-full sm:max-w-[300px] cursor-pointer"
                >
                  {HAYATABAD_ZONES.map(zone => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name}
                    </option>
                  ))}
                </select>
                {project.activeSectorId &&
                  project.activeSectorId !== 'all_hayatabad' &&
                  project.activeSectorId !== 'hie' && (
                    <select
                      aria-label="Select Phase design granularity"
                      value={project.activeSectorScope === 'subsector' ? 'subsector' : 'phase'}
                      onChange={e =>
                        handleSelectPhaseForTextBars(
                          project.activeSectorId || 'all_hayatabad',
                          e.target.value as 'phase' | 'subsector'
                        )
                      }
                      className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 focus:outline-hidden cursor-pointer"
                    >
                      <option value="phase">Full Phase (100%)</option>
                      <option value="subsector">Sub-Sector Loop (~30%)</option>
                    </select>
                  )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none"
                  title="Automatically select and highlight this Phase area on the Sector Map"
                >
                  <input
                    type="checkbox"
                    checked={syncPhaseToMap}
                    onChange={e => handleToggleSyncPhaseToMap(e.target.checked)}
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                  />
                  <span>Select area in Map</span>
                  {syncPhaseToMap && (
                    <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      ON
                    </span>
                  )}
                </label>

                {project.activeSectorId && project.activeSectorId !== 'all_hayatabad' && (
                  <button
                    type="button"
                    onClick={() => handleSelectPhaseForTextBars('all_hayatabad', 'township')}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>All Hayatabad</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const targetZoneId = project.activeSectorId || 'all_hayatabad';
                    const targetScope = project.activeSectorScope || 'township';
                    setMapSelectedZoneId(targetZoneId);
                    setMapSelectedScope(targetScope);
                    setMapSyncTick(t => t + 1);
                    setActiveTab('map');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                >
                  View Area on Map
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Application Area */}
        <main className="flex-1 p-3 sm:p-6 space-y-6">
          {activeTab === 'map' && (
            <HayatabadMapModule
              hasMapsKey={Boolean(GOOGLE_MAPS_API_KEY)}
              isDarkMode={isDarkMode}
              activeSectorId={project.activeSectorId || 'all_hayatabad'}
              activeSectorScope={project.activeSectorScope || 'township'}
              activeSectorPlaceName={
                project.activeSectorPlaceName || 'Overall Hayatabad Township (Phases 1–7 + HIE)'
              }
              mapSelectedZoneId={mapSelectedZoneId}
              mapSelectedScope={mapSelectedScope}
              mapSyncTick={mapSyncTick}
              syncPhaseToMap={syncPhaseToMap}
              onToggleSyncPhaseToMap={handleToggleSyncPhaseToMap}
              resolvedZones={resolvedZones}
              onCacheResolvedZones={handleCacheResolvedZones}
              hasRunInitialDiscovery={hasRunInitialDiscovery}
              onMarkInitialDiscoveryDone={handleMarkInitialDiscoveryDone}
              onApplySectorDesign={handleApplySectorDesign}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'existing' && (
            <ExistingConditionModule
              activeSectorId={project.activeSectorId || 'all_hayatabad'}
              activeSectorPlaceName={
                project.activeSectorPlaceName || 'Overall Hayatabad Township (Phases 1–7 + HIE)'
              }
              supplyAssumptions={project.existingSupplyAssumptions}
              existingResults={existingResults}
              currentDemandM3d={demandTotals.totalDailyM3}
              onUpdateSupplyAssumptions={handleUpdateExistingSupplyAssumptions}
              onSelectPhase={zoneId => handleSelectPhaseForTextBars(zoneId)}
              onNavigateTab={setActiveTab}
              isDarkMode={isDarkMode}
            />
          )}

          {activeTab === 'population' && (
            <PopulationModule
              assumptions={project.populationAssumptions}
              results={populationResults}
              groundwaterAssumptions={project.groundwaterAssumptions}
              groundwaterResults={groundwaterResults}
              onUpdateAssumptions={handleUpdatePopulationAssumptions}
              onUpdateGroundwaterAssumptions={handleUpdateGroundwaterAssumptions}
              onApplyToDemand={handleApplyPopulationToDemand}
              isDarkMode={isDarkMode}
            />
          )}

          {activeTab === 'demand' && (
            <DemandModule
              categories={demandTotals.categories}
              lossPercentage={project.lossPercentage}
              hospitalShiftConfig={project.hospitalShiftConfig}
              hospitalResults={hospitalResults}
              onUpdateHospitalShiftConfig={handleUpdateHospitalShiftConfig}
              serviceStationAssumptions={project.serviceStationAssumptions}
              serviceStationResults={serviceStationResults}
              onNavigateTab={setActiveTab}
              onUpdateCategoryQty={handleUpdateCategoryQty}
              onUpdateCategoryRate={handleUpdateCategoryRate}
              onUpdateLossPercentage={handleUpdateLossPercentage}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
              onOpenPresets={() => setIsPresetsOpen(true)}
              onExportReport={() => setIsExportOpen(true)}
              onSaveProject={handleSaveProject}
              onResetDefaults={handleResetDefaults}
              activePresetName={activePresetName}
              totalDailyLiters={demandTotals.totalDailyLiters}
              totalDailyM3={demandTotals.totalDailyM3}
              totalDailyMGD={demandTotals.totalDailyMGD}
              lossLiters={demandTotals.lossLiters}
              isDarkMode={isDarkMode}
            />
          )}

          {activeTab === 'stations' && (
            <ServiceStationsModule
              assumptions={project.serviceStationAssumptions}
              results={serviceStationResults}
              activeSectorPlaceName={
                project.activeSectorPlaceName || 'Overall Hayatabad Township (Phases 1–7 + HIE)'
              }
              onUpdateAssumptions={handleUpdateServiceStationAssumptions}
              onNavigateTab={setActiveTab}
              isDarkMode={isDarkMode}
            />
          )}

          {activeTab === 'plant' && (
            <PlantModule
              plantAssumptions={project.plantAssumptions}
              onUpdatePlantAssumptions={handleUpdatePlantAssumptions}
              plantResults={plantResults}
              disinfectionConfig={project.disinfectionConfig}
              disinfectionResults={disinfectionResults}
              onUpdateDisinfectionConfig={handleUpdateDisinfectionConfig}
              activeSectorPlaceName={
                project.activeSectorPlaceName || 'Overall Hayatabad Township (Phases 1–7 + HIE)'
              }
              totalDailyM3={demandTotals.totalDailyM3}
            />
          )}

          {activeTab === 'pump' && (
            <PumpModule
              pumpAssumptions={project.pumpAssumptions}
              onUpdatePumpAssumptions={handleUpdatePumpAssumptions}
              pumpResults={pumpResults}
              totalDailyM3={demandTotals.totalDailyM3}
            />
          )}

          {activeTab === 'pipe' && (
            <PipeModule
              pipeAssumptions={project.pipeAssumptions}
              onUpdatePipeAssumptions={handleUpdatePipeAssumptions}
              pipeResults={pipeResults}
              totalDailyM3={demandTotals.totalDailyM3}
            />
          )}

          {activeTab === 'billing' && (
            <BillingModule
              assumptions={project.tariffAssumptions}
              results={tariffResults}
              activeSectorPlaceName={
                project.activeSectorPlaceName || 'Overall Hayatabad Township (Phases 1–7 + HIE)'
              }
              onUpdateAssumptions={handleUpdateTariffAssumptions}
              onNavigateTab={setActiveTab}
              isDarkMode={isDarkMode}
            />
          )}

          {activeTab === 'ref' && <EngineeringReferenceModule />}
        </main>

        {/* Footer Credit & Status */}
        <footer className="mt-auto py-4 px-6 border-t border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 text-center text-xs space-y-1">
          <p className="font-extrabold text-slate-900 dark:text-white flex items-center justify-center space-x-1.5">
            <span>Hydrodemand Pro</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-mono">
              v2.6
            </span>
          </p>
          <p className="text-sky-600 dark:text-sky-400 font-semibold flex items-center justify-center space-x-1">
            <span>Made by M. Inam &amp; Group</span>
            <span className="text-slate-400 dark:text-slate-600">•</span>
            <span className="text-slate-500 dark:text-slate-400 font-normal">
              Hayatabad, Peshawar Water Supply Survey &amp; Hydraulics
            </span>
          </p>
        </footer>
      </div>

      {/* Global Modals */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectTab={tab => setActiveTab(tab)}
        categories={project.categories}
      />

      <PresetManagerModal
        isOpen={isPresetsOpen}
        onClose={() => setIsPresetsOpen(false)}
        activePresetId={project.activePresetId}
        onSelectPreset={handleSelectPreset}
        onSaveCustomPreset={handleSaveCustomPreset}
        currentCategories={project.categories}
      />

      <ProjectSyncModal
        isOpen={isProjectsOpen}
        onClose={() => setIsProjectsOpen(false)}
        currentProject={project}
        onLoadProject={proj => setProject(proj)}
        onSaveCurrentProject={handleSaveProject}
        syncStatus={syncStatus}
        triggerSync={triggerSync}
      />

      <BiometricModal
        isOpen={isBiometricOpen}
        onClose={() => setIsBiometricOpen(false)}
        isLocked={isBiometricLocked}
        onUnlockSuccess={() => setIsBiometricLocked(false)}
        onLockApp={() => {
          setIsBiometricLocked(true);
          setIsBiometricOpen(true);
        }}
      />

      <ExportReportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        project={project}
        categories={demandTotals.categories}
        totalDailyLiters={demandTotals.totalDailyLiters}
        totalDailyM3={demandTotals.totalDailyM3}
        totalDailyMGD={demandTotals.totalDailyMGD}
        lossLiters={demandTotals.lossLiters}
        lossPercentage={project.lossPercentage}
        existingResults={existingResults}
        hospitalResults={hospitalResults}
        serviceStationResults={serviceStationResults}
        plantResults={plantResults}
        disinfectionResults={disinfectionResults}
        tariffResults={tariffResults}
        groundwaterResults={groundwaterResults}
        pumpResults={pumpResults}
        pipeResults={pipeResults}
        populationResults={populationResults}
        activePresetName={activePresetName}
      />

      <GeminiChatDrawer
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        messages={chatMessages}
        onAddMessage={msg => setChatMessages(prev => [...prev, msg])}
        onClearHistory={() => setChatMessages([])}
        projectContextSummary={projectContextSummary}
      />

      <OfflineIndicator />
    </div>
  );

  if (GOOGLE_MAPS_API_KEY) {
    return (
      <APIProvider
        apiKey={GOOGLE_MAPS_API_KEY}
        language="en"
        region="PK"
        libraries={['places', 'marker']}
      >
        {appShell}
      </APIProvider>
    );
  }

  return appShell;
}
