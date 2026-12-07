import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  Rectangle,
  MapControl,
  ControlPosition,
  ColorScheme,
  useMap,
  useMapsLibrary,
  useApiLoadingStatus,
  APILoadingStatus,
  type MapMouseEvent
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  Search,
  CheckCircle2,
  ArrowRight,
  Layers,
  Crosshair,
  Building2,
  Droplets,
  Gauge,
  GitBranch,
  Users,
  ExternalLink,
  Loader2,
  RotateCcw,
  AlertCircle,
  X
} from 'lucide-react';
import {
  HAYATABAD_ZONES,
  HayatabadZoneProfile,
  buildSectorDesignPatch,
  detectHayatabadZoneFromPlaceText,
  getHayatabadZoneById,
  getZoneExistingVsDemandSnapshot,
  type ZoneExistingDemandSnapshot
} from '../utils/hayatabadSectors';
import {
  calculateDemandTotals,
  calculatePipe,
  calculatePump,
  DEFAULT_CATEGORIES
} from '../utils/engineeringMath';
import {
  useAutocompleteSuggestions,
  checkAndNotifyMapsQuotaError
} from './useAutocompleteSuggestions';
import { ActiveTab } from './Navbar';

export type MapOverlayLayer = 'sectors' | 'distribution' | 'demand_supply';

export interface ResolvedZonePlace {
  zoneId: string;
  placeId: string;
  displayName: string;
  formattedAddress: string;
  location: google.maps.LatLngLiteral;
  viewportBounds?: google.maps.LatLngBoundsLiteral;
  googleMapsURI?: string;
}

export interface InspectedPlacePin {
  placeId: string;
  displayName: string;
  formattedAddress: string;
  location: google.maps.LatLngLiteral;
  viewportBounds?: google.maps.LatLngBoundsLiteral;
  googleMapsURI?: string;
  matchedZoneId: string;
  subSectorLabel: string | null;
}

interface HayatabadMapModuleProps {
  hasMapsKey: boolean;
  isDarkMode: boolean;
  activeSectorId: string;
  activeSectorScope: 'township' | 'phase' | 'subsector';
  activeSectorPlaceName: string;
  mapSelectedZoneId: string;
  mapSelectedScope: 'township' | 'phase' | 'subsector';
  mapSyncTick: number;
  syncPhaseToMap: boolean;
  onToggleSyncPhaseToMap: (enabled: boolean) => void;
  resolvedZones: Record<string, ResolvedZonePlace>;
  onCacheResolvedZones: (updates: Record<string, ResolvedZonePlace>) => void;
  hasRunInitialDiscovery: boolean;
  onMarkInitialDiscoveryDone: () => void;
  onApplySectorDesign: (
    zoneId: string,
    scope: 'township' | 'phase' | 'subsector',
    customSubSectorLabel?: string
  ) => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

// Broad Peshawar Valley initialization coordinates before Google Places fits Hayatabad bounds
const INITIAL_VIEW_CENTER: google.maps.LatLngLiteral = { lat: 33.99, lng: 71.44 };

function extractBoundsLiteral(
  viewport: google.maps.LatLngBounds | null | undefined
): google.maps.LatLngBoundsLiteral | undefined {
  if (!viewport) return undefined;
  try {
    return viewport.toJSON();
  } catch {
    return undefined;
  }
}

interface HayatabadMapCanvasProps {
  isDarkMode: boolean;
  mapTypeId: 'roadmap' | 'hybrid' | 'satellite';
  layerMode: MapOverlayLayer;
  showZoneBounds: boolean;
  showZoneMarkers: boolean;
  activeSectorId: string;
  candidateZoneId: string;
  resolvedZones: Record<string, ResolvedZonePlace>;
  zoneSnapshotsById: Record<string, ZoneExistingDemandSnapshot>;
  onCacheResolvedZones: (updates: Record<string, ResolvedZonePlace>) => void;
  hasRunInitialDiscovery: boolean;
  onMarkInitialDiscoveryDone: () => void;
  inspectedPin: InspectedPlacePin | null;
  onSetInspectedPin: (pin: InspectedPlacePin | null) => void;
  onSelectCandidateFromMap: (
    zoneId: string,
    scope: 'township' | 'phase' | 'subsector',
    subSectorLabel: string | null
  ) => void;
  requestedLocateZone: HayatabadZoneProfile | null;
  onClearRequestedLocate: () => void;
  fitAllSignal: number;
  resolveAllSignal: number;
  onLocatingChange: (loading: boolean) => void;
  onError: (msg: string | null) => void;
}

const HayatabadMapCanvas: React.FC<HayatabadMapCanvasProps> = ({
  isDarkMode,
  mapTypeId,
  layerMode,
  showZoneBounds,
  showZoneMarkers,
  activeSectorId,
  candidateZoneId,
  resolvedZones,
  zoneSnapshotsById,
  onCacheResolvedZones,
  hasRunInitialDiscovery,
  onMarkInitialDiscoveryDone,
  inspectedPin,
  onSetInspectedPin,
  onSelectCandidateFromMap,
  requestedLocateZone,
  onClearRequestedLocate,
  fitAllSignal,
  resolveAllSignal,
  onLocatingChange,
  onError
}) => {
  const map = useMap('hayatabad-gis-map');
  const placesLib = useMapsLibrary('places');
  const apiStatus = useApiLoadingStatus();

  const [activeInfoMarkerId, setActiveInfoMarkerId] = useState<string | null>(null);
  const [markerElements, setMarkerElements] = useState<
    Record<string, google.maps.marker.AdvancedMarkerElement | null>
  >({});
  const [searchInput, setSearchInput] = useState('');

  const discoveryInFlightRef = useRef(false);
  const zoneLookupAttemptedRef = useRef<Record<string, boolean>>({});
  const nearbyInFlightRef = useRef(false);
  const mountedFitRef = useRef(false);

  const hayatabadBias = useMemo<google.maps.LatLngBoundsLiteral | undefined>(() => {
    return resolvedZones.all_hayatabad?.viewportBounds;
  }, [resolvedZones.all_hayatabad?.viewportBounds]);

  const autocompleteOptions = useMemo<Partial<google.maps.places.AutocompleteRequest>>(
    () => ({
      includedRegionCodes: ['pk'],
      language: 'en',
      region: 'pk',
      ...(hayatabadBias ? { locationBias: hayatabadBias } : {})
    }),
    [hayatabadBias]
  );

  const {
    suggestions,
    isLoading: isSearchingAutocomplete,
    error: autocompleteError,
    retry: retryAutocomplete,
    resetSession
  } = useAutocompleteSuggestions(searchInput, autocompleteOptions);

  const markerRefCallbacksRef = useRef<
    Record<string, (el: google.maps.marker.AdvancedMarkerElement | null) => void>
  >({});

  const getMarkerRef = useCallback((id: string) => {
    if (!markerRefCallbacksRef.current[id]) {
      markerRefCallbacksRef.current[id] = (
        el: google.maps.marker.AdvancedMarkerElement | null
      ) => {
        setMarkerElements((prev) => {
          if (prev[id] === el) return prev;
          return { ...prev, [id]: el };
        });
      };
    }
    return markerRefCallbacksRef.current[id];
  }, []);

  const fitMapToResolvedPlace = useCallback(
    (
      resolved: {
        location: google.maps.LatLngLiteral;
        viewportBounds?: google.maps.LatLngBoundsLiteral;
      },
      zoomFallback = 15
    ) => {
      if (!map) return;
      if (resolved.viewportBounds) {
        map.fitBounds(resolved.viewportBounds, 40);
      } else {
        map.panTo(resolved.location);
        map.setZoom(zoomFallback);
      }
    },
    [map]
  );

  // Single-batch discovery of Hayatabad Township & Phases via Places API (New)
  useEffect(() => {
    if (!placesLib || !map) return;
    if (hasRunInitialDiscovery || discoveryInFlightRef.current) return;

    discoveryInFlightRef.current = true;
    let cancelled = false;

    const runInitialDiscovery = async () => {
      try {
        onLocatingChange(true);
        onError(null);

        const { places } = await placesLib.Place.searchByText({
          textQuery: 'Hayatabad Phase Peshawar Pakistan',
          fields: ['id', 'displayName', 'formattedAddress', 'location', 'viewport', 'googleMapsURI'],
          maxResultCount: 20,
          region: 'pk',
          language: 'en'
        });

        if (cancelled) return;

        const updates: Record<string, ResolvedZonePlace> = {};

        for (const p of places || []) {
          if (!p.location) continue;
          const loc = { lat: p.location.lat(), lng: p.location.lng() };
          const dName = p.displayName || 'Hayatabad, Peshawar';
          const addr = p.formattedAddress || 'Hayatabad, Peshawar, Pakistan';
          const { zoneId } = detectHayatabadZoneFromPlaceText(dName, addr);

          if (!updates[zoneId]) {
            updates[zoneId] = {
              zoneId,
              placeId: p.id,
              displayName: dName,
              formattedAddress: addr,
              location: loc,
              viewportBounds: extractBoundsLiteral(p.viewport),
              googleMapsURI: p.googleMapsURI ?? undefined
            };
          }
        }

        const first = places[0];
        if (!updates.all_hayatabad && first?.location) {
          const firstLoc = first.location;
          updates.all_hayatabad = {
            zoneId: 'all_hayatabad',
            placeId: first.id,
            displayName: 'Hayatabad, Peshawar',
            formattedAddress: first.formattedAddress || 'Hayatabad, Peshawar, Pakistan',
            location: { lat: firstLoc.lat(), lng: firstLoc.lng() },
            viewportBounds: extractBoundsLiteral(first.viewport),
            googleMapsURI: first.googleMapsURI ?? undefined
          };
        }

        if (Object.keys(updates).length > 0) {
          onCacheResolvedZones(updates);
          const target =
            updates[candidateZoneId] ||
            updates[activeSectorId] ||
            updates.all_hayatabad ||
            Object.values(updates)[0];
          if (target) {
            fitMapToResolvedPlace(target, target.zoneId === 'all_hayatabad' ? 13 : 15);
            if (target.zoneId !== 'all_hayatabad') {
              setActiveInfoMarkerId(target.zoneId);
            }
          }
        }
        onMarkInitialDiscoveryDone();
      } catch (err) {
        if (!cancelled) {
          checkAndNotifyMapsQuotaError(err);
          onError(
            err instanceof Error
              ? err.message
              : 'Unable to load Hayatabad zones from Google Maps.'
          );
          onMarkInitialDiscoveryDone();
        }
      } finally {
        discoveryInFlightRef.current = false;
        if (!cancelled) {
          onLocatingChange(false);
        }
      }
    };

    void runInitialDiscovery();

    return () => {
      cancelled = true;
    };
  }, [
    placesLib,
    map,
    hasRunInitialDiscovery,
    activeSectorId,
    candidateZoneId,
    onCacheResolvedZones,
    onMarkInitialDiscoveryDone,
    fitMapToResolvedPlace,
    onLocatingChange,
    onError
  ]);

  // Fit map when returning to Map tab with cached zones
  useEffect(() => {
    if (!map || mountedFitRef.current) return;
    const cached = resolvedZones[candidateZoneId] || resolvedZones.all_hayatabad;
    if (cached) {
      mountedFitRef.current = true;
      fitMapToResolvedPlace(cached, cached.zoneId === 'all_hayatabad' ? 13 : 15);
      if (cached.zoneId !== 'all_hayatabad') {
        setActiveInfoMarkerId(cached.zoneId);
      }
    }
  }, [map, candidateZoneId, resolvedZones, fitMapToResolvedPlace]);

  // Respond to Fit All button click
  useEffect(() => {
    if (fitAllSignal === 0) return;
    const allZone = resolvedZones.all_hayatabad;
    if (allZone) {
      fitMapToResolvedPlace(allZone, 13);
    }
  }, [fitAllSignal, resolvedZones.all_hayatabad, fitMapToResolvedPlace]);

  // Respond to directory zone click or synced text-bar Phase selection (locate via Place.searchByText if not cached)
  useEffect(() => {
    if (!requestedLocateZone) return;
    if (!map || !placesLib || !hasRunInitialDiscovery) return;
    const zone = requestedLocateZone;

    const existing = resolvedZones[zone.id];
    if (existing) {
      fitMapToResolvedPlace(existing, zone.id === 'all_hayatabad' ? 13 : 15);
      setActiveInfoMarkerId(zone.id === 'all_hayatabad' ? null : zone.id);
      onClearRequestedLocate();
      return;
    }

    if (zoneLookupAttemptedRef.current[zone.id]) {
      onClearRequestedLocate();
      return;
    }
    zoneLookupAttemptedRef.current[zone.id] = true;

    let cancelled = false;
    const locateZone = async () => {
      try {
        onLocatingChange(true);
        onError(null);
        const { places } = await placesLib.Place.searchByText({
          textQuery: zone.searchQuery,
          fields: ['id', 'displayName', 'formattedAddress', 'location', 'viewport', 'googleMapsURI'],
          maxResultCount: 1,
          region: 'pk',
          language: 'en'
        });
        if (cancelled) return;

        const found = places?.[0];
        if (found?.location) {
          const resolved: ResolvedZonePlace = {
            zoneId: zone.id,
            placeId: found.id,
            displayName: found.displayName || zone.shortName,
            formattedAddress: found.formattedAddress || zone.searchQuery,
            location: { lat: found.location.lat(), lng: found.location.lng() },
            viewportBounds: extractBoundsLiteral(found.viewport),
            googleMapsURI: found.googleMapsURI ?? undefined
          };
          onCacheResolvedZones({ [zone.id]: resolved });
          fitMapToResolvedPlace(resolved, zone.id === 'all_hayatabad' ? 13 : 15);
          if (zone.id !== 'all_hayatabad') {
            setActiveInfoMarkerId(zone.id);
          }
        }
      } catch (err) {
        if (!cancelled) {
          checkAndNotifyMapsQuotaError(err);
          onError(
            err instanceof Error ? err.message : `Could not locate ${zone.shortName} on Google Maps.`
          );
        }
      } finally {
        if (!cancelled) {
          onLocatingChange(false);
          onClearRequestedLocate();
        }
      }
    };

    void locateZone();
    return () => {
      cancelled = true;
    };
  }, [
    requestedLocateZone,
    map,
    placesLib,
    hasRunInitialDiscovery,
    resolvedZones,
    onCacheResolvedZones,
    fitMapToResolvedPlace,
    onClearRequestedLocate,
    onLocatingChange,
    onError
  ]);

  const lastResolveAllSignalRef = useRef(0);

  // Resolve all remaining Hayatabad phases + HIE sequentially when "Plot All 8 Zones" is clicked
  useEffect(() => {
    if (resolveAllSignal === 0 || resolveAllSignal === lastResolveAllSignalRef.current) return;
    if (!map || !placesLib) return;
    lastResolveAllSignalRef.current = resolveAllSignal;

    const missingZones = HAYATABAD_ZONES.filter(
      (z) => z.id !== 'all_hayatabad' && !resolvedZones[z.id] && !zoneLookupAttemptedRef.current[z.id]
    );
    if (missingZones.length === 0) return;

    let cancelled = false;

    const resolveRemaining = async () => {
      try {
        onLocatingChange(true);
        onError(null);
        const batchUpdates: Record<string, ResolvedZonePlace> = {};

        for (const zone of missingZones) {
          if (cancelled) break;
          zoneLookupAttemptedRef.current[zone.id] = true;
          try {
            const { places } = await placesLib.Place.searchByText({
              textQuery: zone.searchQuery,
              fields: ['id', 'displayName', 'formattedAddress', 'location', 'viewport', 'googleMapsURI'],
              maxResultCount: 1,
              region: 'pk',
              language: 'en'
            });
            const found = places?.[0];
            if (found?.location) {
              batchUpdates[zone.id] = {
                zoneId: zone.id,
                placeId: found.id,
                displayName: found.displayName || zone.shortName,
                formattedAddress: found.formattedAddress || zone.searchQuery,
                location: { lat: found.location.lat(), lng: found.location.lng() },
                viewportBounds: extractBoundsLiteral(found.viewport),
                googleMapsURI: found.googleMapsURI ?? undefined
              };
            }
          } catch (innerErr) {
            checkAndNotifyMapsQuotaError(innerErr);
          }
        }

        if (!cancelled && Object.keys(batchUpdates).length > 0) {
          onCacheResolvedZones(batchUpdates);
          const allZone = resolvedZones.all_hayatabad;
          if (allZone) {
            fitMapToResolvedPlace(allZone, 13);
          }
        }
      } finally {
        if (!cancelled) {
          onLocatingChange(false);
        }
      }
    };

    void resolveRemaining();
    return () => {
      cancelled = true;
    };
  }, [
    resolveAllSignal,
    map,
    placesLib,
    resolvedZones,
    onCacheResolvedZones,
    fitMapToResolvedPlace,
    onLocatingChange,
    onError
  ]);

  const handleSelectAutocomplete = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const place = suggestion.placePrediction.toPlace();
      onLocatingChange(true);
      onError(null);

      try {
        await place.fetchFields({
          fields: ['id', 'displayName', 'formattedAddress', 'location', 'viewport', 'googleMapsURI']
        });

        if (place.location) {
          const dName = place.displayName || suggestion.placePrediction.text.text;
          const addr = place.formattedAddress || 'Hayatabad, Peshawar';
          const { zoneId, subSectorLabel } = detectHayatabadZoneFromPlaceText(dName, addr);
          const loc = { lat: place.location.lat(), lng: place.location.lng() };
          const bounds = extractBoundsLiteral(place.viewport);

          const pin: InspectedPlacePin = {
            placeId: place.id,
            displayName: dName,
            formattedAddress: addr,
            location: loc,
            viewportBounds: bounds,
            googleMapsURI: place.googleMapsURI ?? undefined,
            matchedZoneId: zoneId,
            subSectorLabel: subSectorLabel || dName
          };

          onSetInspectedPin(pin);
          onSelectCandidateFromMap(
            zoneId,
            zoneId === 'all_hayatabad' ? 'township' : 'subsector',
            pin.subSectorLabel
          );
          setActiveInfoMarkerId('inspected_pin');

          if (!resolvedZones[zoneId]) {
            onCacheResolvedZones({
              [zoneId]: {
                zoneId,
                placeId: place.id,
                displayName: dName,
                formattedAddress: addr,
                location: loc,
                viewportBounds: bounds,
                googleMapsURI: place.googleMapsURI ?? undefined
              }
            });
          }

          fitMapToResolvedPlace({ location: loc, viewportBounds: bounds }, 16);
        }
        setSearchInput('');
        resetSession();
      } catch (err) {
        checkAndNotifyMapsQuotaError(err);
        onError(
          err instanceof Error ? err.message : 'Failed to fetch sector details from Google Maps.'
        );
      } finally {
        onLocatingChange(false);
      }
    },
    [
      placesLib,
      resolvedZones,
      onCacheResolvedZones,
      fitMapToResolvedPlace,
      resetSession,
      onSetInspectedPin,
      onSelectCandidateFromMap,
      onLocatingChange,
      onError
    ]
  );

  const handleMapClick = useCallback(
    async (ev: MapMouseEvent) => {
      const latLng = ev.detail.latLng;
      if (!latLng || !placesLib || nearbyInFlightRef.current) return;

      nearbyInFlightRef.current = true;
      onLocatingChange(true);
      onError(null);

      try {
        const { places } = await placesLib.Place.searchNearby({
          fields: ['id', 'displayName', 'formattedAddress', 'location', 'viewport', 'googleMapsURI'],
          locationRestriction: {
            center: latLng,
            radius: 650
          },
          maxResultCount: 5,
          language: 'en',
          region: 'pk'
        });

        let bestMatch: {
          place: google.maps.places.Place;
          zoneId: string;
          subSectorLabel: string | null;
        } | null = null;

        for (const p of places || []) {
          const dName = p.displayName || '';
          const addr = p.formattedAddress || '';
          const detected = detectHayatabadZoneFromPlaceText(dName, addr);
          if (detected.zoneId !== 'all_hayatabad' || detected.subSectorLabel) {
            bestMatch = { place: p, ...detected };
            break;
          }
        }

        const chosen = bestMatch?.place || places?.[0];
        if (chosen && chosen.location) {
          const dName = chosen.displayName || 'Selected Hayatabad Point';
          const addr = chosen.formattedAddress || 'Hayatabad, Peshawar';
          const detected = bestMatch || detectHayatabadZoneFromPlaceText(dName, addr);
          const loc = { lat: chosen.location.lat(), lng: chosen.location.lng() };
          const bounds = extractBoundsLiteral(chosen.viewport);

          const pin: InspectedPlacePin = {
            placeId: chosen.id,
            displayName: dName,
            formattedAddress: addr,
            location: loc,
            viewportBounds: bounds,
            googleMapsURI: chosen.googleMapsURI ?? undefined,
            matchedZoneId: detected.zoneId,
            subSectorLabel: detected.subSectorLabel || dName
          };

          onSetInspectedPin(pin);
          onSelectCandidateFromMap(
            detected.zoneId,
            detected.zoneId === 'all_hayatabad' ? 'township' : 'subsector',
            pin.subSectorLabel
          );
          setActiveInfoMarkerId('inspected_pin');
        }
      } catch (err) {
        checkAndNotifyMapsQuotaError(err);
        onError(
          err instanceof Error ? err.message : 'Unable to identify sector at that map point.'
        );
      } finally {
        nearbyInFlightRef.current = false;
        onLocatingChange(false);
      }
    },
    [placesLib, onSetInspectedPin, onSelectCandidateFromMap, onLocatingChange, onError]
  );

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-2">
        <AlertCircle className="w-9 h-9 text-amber-500" />
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
          Google Maps failed to initialize
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
          Verify your API key restrictions or quota status. You can still pick any Hayatabad Phase or Sector from the directory panel to generate full hydraulic designs.
        </p>
      </div>
    );
  }

  const resolvedList = Object.values(resolvedZones);

  return (
    <GoogleMap
      id="hayatabad-gis-map"
      mapId="DEMO_MAP_ID"
      defaultCenter={INITIAL_VIEW_CENTER}
      defaultZoom={13}
      mapTypeId={mapTypeId}
      colorScheme={isDarkMode ? ColorScheme.DARK : ColorScheme.LIGHT}
      gestureHandling="greedy"
      disableDefaultUI={false}
      streetViewControl={false}
      mapTypeControl={false}
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      onClick={handleMapClick}
      style={{ width: '100%', height: '100%' }}
    >
      {/* Places API (New) Autocomplete Search Box */}
      <MapControl position={ControlPosition.TOP_LEFT}>
        <div className="m-2.5 w-[270px] sm:w-[340px] relative">
          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg flex items-center px-3 py-2 gap-2">
            <Search className="w-4 h-4 text-sky-500 flex-shrink-0" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Hayatabad Phase or Sector (e.g. Phase 4, Sector E-1)..."
              className="w-full bg-transparent text-xs font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden"
            />
            {isSearchingAutocomplete && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500 flex-shrink-0" />
            )}
            {searchInput && !isSearchingAutocomplete && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  resetSession();
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {autocompleteError && (
            <div className="mt-1 bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-800 rounded-lg px-3 py-2 text-[11px] text-rose-700 dark:text-rose-200 flex items-center justify-between">
              <span className="truncate">{autocompleteError}</span>
              <button
                type="button"
                onClick={retryAutocomplete}
                className="ml-2 font-bold underline flex-shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {suggestions.length > 0 && (
            <ul className="mt-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
              {suggestions.map((suggestion) => {
                const pred = suggestion.placePrediction;
                if (!pred) return null;
                return (
                  <li key={pred.placeId || pred.text.text}>
                    <button
                      type="button"
                      onClick={() => void handleSelectAutocomplete(suggestion)}
                      className="w-full text-left px-3 py-2 hover:bg-sky-50 dark:hover:bg-sky-950/60 transition flex items-start gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-sky-500 mt-0.5 flex-shrink-0" />
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-snug">
                        {pred.text.text}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </MapControl>

      {/* Clickable Sector / Distribution / Demand-vs-Supply Boundary Rectangles */}
      {showZoneBounds &&
        resolvedList
          .filter((r) => r.zoneId !== 'all_hayatabad' && r.viewportBounds)
          .map((r) => {
            const zone = getHayatabadZoneById(r.zoneId);
            const snap = zoneSnapshotsById[r.zoneId];
            const isSelected = candidateZoneId === r.zoneId;

            let layerColor = zone.accentColor;
            let fillOpacity = isSelected ? 0.28 : 0.12;

            if (layerMode === 'distribution') {
              const p = zone.existingSupply.residualPressureBar;
              if (zone.id === 'hie') {
                layerColor = '#6366f1';
              } else if (p >= 1.8) {
                layerColor = '#0284c7';
              } else if (p >= 1.45) {
                layerColor = '#14b8a6';
              } else {
                layerColor = '#f59e0b';
              }
              fillOpacity = isSelected ? 0.36 : 0.22;
            } else if (layerMode === 'demand_supply' && snap) {
              const pct = snap.existing.deficitPercent;
              if (pct <= 10) {
                layerColor = '#10b981';
              } else if (pct <= 32) {
                layerColor = '#f59e0b';
              } else if (pct <= 45) {
                layerColor = '#f97316';
              } else {
                layerColor = '#ef4444';
              }
              fillOpacity = isSelected ? 0.42 : 0.28;
            }

            return (
              <Rectangle
                key={`rect_${layerMode}_${r.zoneId}`}
                bounds={r.viewportBounds}
                strokeColor={layerColor}
                strokeOpacity={isSelected ? 0.98 : 0.72}
                strokeWeight={isSelected ? 3.5 : 1.75}
                fillColor={layerColor}
                fillOpacity={fillOpacity}
                clickable={true}
                onClick={() => {
                  onSetInspectedPin(null);
                  onSelectCandidateFromMap(r.zoneId, 'phase', null);
                  setActiveInfoMarkerId(r.zoneId);
                }}
              />
            );
          })}

      {/* AdvancedMarkers for resolved Hayatabad Phases / HIE */}
      {showZoneMarkers &&
        resolvedList
          .filter((r) => r.zoneId !== 'all_hayatabad')
          .map((r) => {
            const zone = getHayatabadZoneById(r.zoneId);
            const snap = zoneSnapshotsById[r.zoneId];
            const isSelected = candidateZoneId === r.zoneId;

            let badgeDotColor = zone.accentColor;
            let markerLabel = zone.code;

            if (layerMode === 'distribution') {
              const p = zone.existingSupply.residualPressureBar;
              badgeDotColor =
                zone.id === 'hie'
                  ? '#6366f1'
                  : p >= 1.8
                    ? '#0284c7'
                    : p >= 1.45
                      ? '#14b8a6'
                      : '#f59e0b';
              markerLabel = `${zone.existingSupply.distributionZoneCode} · ${p.toFixed(1)}b`;
            } else if (layerMode === 'demand_supply' && snap) {
              const pct = snap.existing.deficitPercent;
              badgeDotColor =
                pct <= 10
                  ? '#10b981'
                  : pct <= 32
                    ? '#f59e0b'
                    : pct <= 45
                      ? '#f97316'
                      : '#ef4444';
              markerLabel = `${zone.code} · ${pct > 0 ? `-${pct.toFixed(0)}%` : `+${Math.abs(pct).toFixed(0)}%`}`;
            }

            return (
              <AdvancedMarker
                key={`marker_${r.zoneId}`}
                ref={getMarkerRef(r.zoneId)}
                position={r.location}
                title={zone.name}
                zIndex={isSelected ? 900 : 100}
                onClick={() => {
                  onSetInspectedPin(null);
                  onSelectCandidateFromMap(r.zoneId, 'phase', null);
                  setActiveInfoMarkerId(r.zoneId);
                }}
              >
                <div
                  className={`px-2 py-1 rounded-lg text-[11px] font-extrabold shadow-md border transition-transform cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-900 text-white border-white scale-110'
                      : 'bg-white/95 text-slate-900 border-slate-300 hover:scale-105'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: badgeDotColor }}
                  />
                  <span>{markerLabel}</span>
                </div>
              </AdvancedMarker>
            );
          })}

      {/* Floating Legend Control for Active GIS Layer */}
      {layerMode !== 'sectors' && (
        <MapControl position={ControlPosition.BOTTOM_LEFT}>
          <div className="m-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 shadow-lg text-[11px] text-slate-800 dark:text-slate-100 max-w-[290px]">
            {layerMode === 'distribution' ? (
              <div className="space-y-1">
                <div className="font-extrabold text-slate-900 dark:text-white">
                  Distribution Pressure Zones
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#0284c7] flex-shrink-0" />
                    <span>Priority (≥1.8 bar)</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#14b8a6] flex-shrink-0" />
                    <span>Adequate (1.45–1.8)</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#f59e0b] flex-shrink-0" />
                    <span>Low Head (&lt;1.45 bar)</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#6366f1] flex-shrink-0" />
                    <span>Industrial Spine</span>
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="font-extrabold text-slate-900 dark:text-white">
                  Demand vs. Supply Balance
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#10b981] flex-shrink-0" />
                    <span>Balanced (≤10% gap)</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#f59e0b] flex-shrink-0" />
                    <span>Moderate (10–32%)</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#f97316] flex-shrink-0" />
                    <span>High Deficit (32–45%)</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#ef4444] flex-shrink-0" />
                    <span>Critical (&gt;45% gap)</span>
                  </span>
                </div>
              </div>
            )}
          </div>
        </MapControl>
      )}

      {/* Pin for clicked/searched specific Sector or Sub-Sector */}
      {inspectedPin && (
        <AdvancedMarker
          ref={getMarkerRef('inspected_pin')}
          position={inspectedPin.location}
          title={inspectedPin.displayName}
          zIndex={1000}
          onClick={() => setActiveInfoMarkerId('inspected_pin')}
        >
          <Pin background="#0284c7" borderColor="#0c4a6e" glyphColor="#ffffff" />
        </AdvancedMarker>
      )}

      {/* InfoWindow for selected Zone Marker */}
      {activeInfoMarkerId &&
        activeInfoMarkerId !== 'inspected_pin' &&
        resolvedZones[activeInfoMarkerId] &&
        markerElements[activeInfoMarkerId] && (
          <InfoWindow
            anchor={markerElements[activeInfoMarkerId]}
            onCloseClick={() => setActiveInfoMarkerId(null)}
          >
            {(() => {
              const infoZone = getHayatabadZoneById(activeInfoMarkerId);
              const snap = zoneSnapshotsById[activeInfoMarkerId];
              return (
                <div className="p-1 max-w-[260px] text-slate-900 space-y-1.5">
                  <div className="font-extrabold text-xs">{infoZone.name}</div>
                  <div className="text-[11px] text-slate-600">
                    {resolvedZones[activeInfoMarkerId].formattedAddress}
                  </div>
                  <div className="text-[11px] font-mono text-sky-700 font-bold">
                    {infoZone.existingSupply.distributionZoneCode} · 2026 Pop:{' '}
                    {infoZone.census2026.toLocaleString()}
                  </div>
                  {snap && (
                    <div className="text-[11px] font-mono bg-slate-100 rounded p-1.5 space-y-0.5 text-slate-800">
                      <div>
                        Supply: {Math.round(snap.existing.currentSupplyM3d).toLocaleString()} m³/d (
                        {infoZone.existingSupply.currentSupplyHours}h)
                      </div>
                      <div>Demand: {Math.round(snap.demandM3d).toLocaleString()} m³/d</div>
                      <div className="font-bold text-rose-700">
                        Deficit:{' '}
                        {snap.existing.deficitM3d > 0
                          ? `-${Math.round(snap.existing.deficitM3d).toLocaleString()} m³/d (${snap.existing.deficitPercent.toFixed(0)}%)`
                          : 'Balanced'}
                      </div>
                      <div>
                        Pressure: {infoZone.existingSupply.residualPressureBar.toFixed(2)} bar ·{' '}
                        {infoZone.existingSupply.activeTubewells} wells
                      </div>
                    </div>
                  )}
                  {resolvedZones[activeInfoMarkerId].googleMapsURI && (
                    <a
                      href={resolvedZones[activeInfoMarkerId].googleMapsURI}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 hover:underline"
                    >
                      <span>View on Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              );
            })()}
          </InfoWindow>
        )}

      {/* InfoWindow for searched/clicked Sub-Sector */}
      {activeInfoMarkerId === 'inspected_pin' &&
        inspectedPin &&
        markerElements.inspected_pin && (
          <InfoWindow
            anchor={markerElements.inspected_pin}
            onCloseClick={() => setActiveInfoMarkerId(null)}
          >
            <div className="p-1 max-w-[240px] text-slate-900 space-y-1.5">
              <div className="font-extrabold text-xs">{inspectedPin.displayName}</div>
              <div className="text-[11px] text-slate-600">{inspectedPin.formattedAddress}</div>
              <div className="text-[11px] font-semibold text-teal-700">
                Mapped to: {getHayatabadZoneById(inspectedPin.matchedZoneId).shortName}
              </div>
              {inspectedPin.googleMapsURI && (
                <a
                  href={inspectedPin.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 hover:underline"
                >
                  <span>View on Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </InfoWindow>
        )}
    </GoogleMap>
  );
};

export const HayatabadMapModule: React.FC<HayatabadMapModuleProps> = ({
  hasMapsKey,
  isDarkMode,
  activeSectorId,
  activeSectorScope,
  activeSectorPlaceName,
  mapSelectedZoneId,
  mapSelectedScope,
  mapSyncTick,
  syncPhaseToMap,
  onToggleSyncPhaseToMap,
  resolvedZones,
  onCacheResolvedZones,
  hasRunInitialDiscovery,
  onMarkInitialDiscoveryDone,
  onApplySectorDesign,
  onNavigateTab
}) => {
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid' | 'satellite'>('hybrid');
  const [layerMode, setLayerMode] = useState<MapOverlayLayer>('sectors');
  const [showZoneBounds, setShowZoneBounds] = useState(true);
  const [showZoneMarkers, setShowZoneMarkers] = useState(true);
  const [candidateZoneId, setCandidateZoneId] = useState<string>(
    (syncPhaseToMap ? mapSelectedZoneId : activeSectorId) || 'all_hayatabad'
  );
  const [candidateScope, setCandidateScope] = useState<'township' | 'phase' | 'subsector'>(
    (syncPhaseToMap ? mapSelectedScope : activeSectorScope) || 'phase'
  );
  const [candidateSubSectorLabel, setCandidateSubSectorLabel] = useState<string | null>(
    activeSectorScope === 'subsector' ? activeSectorPlaceName : null
  );

  const [inspectedPin, setInspectedPin] = useState<InspectedPlacePin | null>(null);
  const [requestedLocateZone, setRequestedLocateZone] = useState<HayatabadZoneProfile | null>(() =>
    hasMapsKey && mapSelectedZoneId && mapSelectedZoneId !== 'all_hayatabad'
      ? getHayatabadZoneById(mapSelectedZoneId)
      : null
  );
  const [fitAllSignal, setFitAllSignal] = useState(0);
  const [resolveAllSignal, setResolveAllSignal] = useState(0);
  const [isLocating, setIsLocating] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [appliedFlash, setAppliedFlash] = useState<string | null>(null);

  const zoneSnapshotsById = useMemo(() => {
    const map: Record<string, ZoneExistingDemandSnapshot> = {};
    for (const z of HAYATABAD_ZONES) {
      map[z.id] = getZoneExistingVsDemandSnapshot(z);
    }
    return map;
  }, []);

  const resolvedPhaseCount = useMemo(
    () =>
      HAYATABAD_ZONES.filter(z => z.id !== 'all_hayatabad' && Boolean(resolvedZones[z.id])).length,
    [resolvedZones]
  );

  // Sync map selection whenever a Phase is chosen for the text bars (or View Area on Map is clicked)
  useEffect(() => {
    if (!syncPhaseToMap && mapSyncTick === 0) return;
    if (!mapSelectedZoneId) return;
    setCandidateZoneId(mapSelectedZoneId);
    setCandidateScope(mapSelectedScope);
    if (mapSelectedScope !== 'subsector') {
      setCandidateSubSectorLabel(null);
      setInspectedPin(null);
    }
    if (hasMapsKey) {
      setRequestedLocateZone(getHayatabadZoneById(mapSelectedZoneId));
    }
  }, [mapSelectedZoneId, mapSelectedScope, mapSyncTick, syncPhaseToMap, hasMapsKey]);

  const handleSelectCandidateFromMap = useCallback(
    (
      zoneId: string,
      scope: 'township' | 'phase' | 'subsector',
      subSectorLabel: string | null
    ) => {
      setCandidateZoneId(zoneId);
      setCandidateScope(scope);
      setCandidateSubSectorLabel(subSectorLabel);
    },
    []
  );

  const handleClearRequestedLocate = useCallback(() => {
    setRequestedLocateZone(null);
  }, []);

  const handleDirectoryZoneClick = (zone: HayatabadZoneProfile) => {
    setCandidateZoneId(zone.id);
    setCandidateSubSectorLabel(null);
    setCandidateScope(zone.id === 'all_hayatabad' ? 'township' : 'phase');
    setInspectedPin(null);
    setLookupError(null);
    if (hasMapsKey) {
      setRequestedLocateZone(zone);
    }
  };

  // Live engineering preview for the currently highlighted sector/scope
  const candidateZone = useMemo(() => getHayatabadZoneById(candidateZoneId), [candidateZoneId]);
  const previewPatch = useMemo(
    () =>
      buildSectorDesignPatch(
        candidateZoneId,
        candidateScope,
        candidateSubSectorLabel || undefined
      ),
    [candidateZoneId, candidateScope, candidateSubSectorLabel]
  );

  const previewDemand = useMemo(
    () =>
      calculateDemandTotals(
        previewPatch.categories || DEFAULT_CATEGORIES,
        previewPatch.lossPercentage ?? 22
      ),
    [previewPatch]
  );

  const previewPump = useMemo(
    () =>
      calculatePump(
        previewDemand.totalDailyM3,
        previewPatch.pumpAssumptions || candidateZone.pumpDefaults
      ),
    [previewDemand.totalDailyM3, previewPatch.pumpAssumptions, candidateZone.pumpDefaults]
  );

  const previewPipe = useMemo(
    () =>
      calculatePipe(
        previewDemand.totalDailyM3,
        previewPatch.pipeAssumptions || {
          flowBasis: 'peak',
          customFlowLs: 250,
          targetVelocity: candidateZone.targetVelocity,
          pipeLengthM: candidateZone.pipeLengthM,
          hazenWilliamsC: candidateZone.hazenWilliamsC,
          selectedDiameterMm: 400,
          peakFactor: 1.8
        }
      ),
    [previewDemand.totalDailyM3, previewPatch.pipeAssumptions, candidateZone]
  );

  const handleApplySelectedDesign = () => {
    onApplySectorDesign(
      candidateZoneId,
      candidateScope,
      candidateScope === 'subsector' ? candidateSubSectorLabel || undefined : undefined
    );
    const appliedName =
      candidateScope === 'subsector' && candidateSubSectorLabel
        ? `${candidateSubSectorLabel} (${candidateZone.shortName})`
        : candidateZone.name;
    setAppliedFlash(appliedName);
    setTimeout(() => setAppliedFlash(null), 4500);
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-cyan-950 via-slate-900 to-sky-950 rounded-2xl p-4 sm:p-5 text-white shadow-xl border border-cyan-800/40 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center flex-shrink-0 border border-cyan-500/30">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold tracking-wider text-cyan-300 uppercase px-2 py-0.5 rounded bg-cyan-500/20">
                Hayatabad GIS Sector Designer
              </span>
              <h2 className="text-lg sm:text-xl font-extrabold text-white mt-1">
                Interactive Hayatabad, Peshawar Sector Map
              </h2>
              <p className="text-xs text-slate-300 max-w-2xl mt-0.5">
                Search any sector (e.g. Phase 4, Sector E-1, Sector N-2, HIE), click a zone marker, or click directly on the map to scope population forecasting, water demand, treatment sizing, pump duty, and distribution pipe design.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <label
              className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs flex items-center gap-2 cursor-pointer select-none"
              title="When enabled, selecting any Hayatabad Phase for the text bars automatically selects and zooms that area on the Map"
            >
              <input
                type="checkbox"
                checked={syncPhaseToMap}
                onChange={e => onToggleSyncPhaseToMap(e.target.checked)}
                className="rounded border-cyan-400 text-cyan-500 focus:ring-cyan-400 cursor-pointer"
              />
              <span className="font-semibold text-cyan-100">Sync Text Bars → Map</span>
            </label>
            <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-cyan-300 block font-semibold">
                Active Design Scope
              </span>
              <span className="font-bold text-white truncate max-w-[240px] block">
                {activeSectorPlaceName}
              </span>
            </div>
            {activeSectorId !== 'all_hayatabad' && (
              <button
                type="button"
                onClick={() => {
                  handleDirectoryZoneClick(getHayatabadZoneById('all_hayatabad'));
                  onApplySectorDesign('all_hayatabad', 'township');
                }}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 cursor-pointer whitespace-nowrap"
                title="Reset entire app back to Overall Hayatabad Township"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>All Hayatabad</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Google Map Canvas */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          {/* Map Toolbar */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50/70 dark:bg-slate-900/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                <Crosshair className="w-4 h-4 text-sky-500" />
                <span>Click any Hayatabad Sector / Phase or toggle GIS layers</span>
                {isLocating && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Locating...
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['roadmap', 'hybrid', 'satellite'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setMapTypeId(mode)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition cursor-pointer ${
                      mapTypeId === mode
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
                {resolvedZones.all_hayatabad && (
                  <button
                    type="button"
                    onClick={() => setFitAllSignal((n) => n + 1)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer flex items-center gap-1"
                  >
                    <Layers className="w-3 h-3 text-sky-500" />
                    <span>Fit All</span>
                  </button>
                )}
              </div>
            </div>

            {/* Interactive GIS Overlay Layer Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-slate-500 dark:text-slate-400 mr-1">
                  Map Layer:
                </span>
                {[
                  { id: 'sectors' as const, label: 'Sector Boundaries' },
                  { id: 'distribution' as const, label: 'Distribution Zones' },
                  { id: 'demand_supply' as const, label: 'Demand vs. Supply Heat' }
                ].map((layer) => (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => setLayerMode(layer.id)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer whitespace-nowrap ${
                      layerMode === layer.id
                        ? 'bg-slate-900 dark:bg-sky-500 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {layer.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showZoneBounds}
                    onChange={e => setShowZoneBounds(e.target.checked)}
                    className="rounded border-slate-300 text-sky-600 cursor-pointer"
                  />
                  <span>Zones</span>
                </label>
                <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showZoneMarkers}
                    onChange={e => setShowZoneMarkers(e.target.checked)}
                    className="rounded border-slate-300 text-sky-600 cursor-pointer"
                  />
                  <span>Labels</span>
                </label>
                {hasMapsKey && resolvedPhaseCount < 8 && (
                  <button
                    type="button"
                    disabled={isLocating}
                    onClick={() => setResolveAllSignal((n) => n + 1)}
                    className="px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 font-bold hover:bg-cyan-100 dark:hover:bg-cyan-900/50 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    title="Locate all remaining Hayatabad Phases & HIE on Google Maps for full layer coverage"
                  >
                    Plot All 8 Zones ({resolvedPhaseCount}/8)
                  </button>
                )}
              </div>
            </div>
          </div>

          {lookupError && (
            <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/50 border-b border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{lookupError}</span>
              </div>
              <button
                type="button"
                onClick={() => setLookupError(null)}
                className="p-0.5 hover:opacity-75 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Explicit CSS height wrapper (prevents CF2 0x0 collapse) */}
          <div className="relative w-full h-[460px] sm:h-[540px] lg:h-[600px] bg-slate-100 dark:bg-slate-950">
            {!hasMapsKey ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <MapPin className="w-10 h-10 text-sky-500" />
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Google Maps API Key Pending Reload
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md">
                  Google Maps Platform is configured for this app. Reload once secrets sync or use the Hayatabad Phase &amp; Sector Directory on the right to scope your hydraulic design immediately.
                </p>
              </div>
            ) : (
              <HayatabadMapCanvas
                isDarkMode={isDarkMode}
                mapTypeId={mapTypeId}
                layerMode={layerMode}
                showZoneBounds={showZoneBounds}
                showZoneMarkers={showZoneMarkers}
                activeSectorId={activeSectorId}
                candidateZoneId={candidateZoneId}
                resolvedZones={resolvedZones}
                zoneSnapshotsById={zoneSnapshotsById}
                onCacheResolvedZones={onCacheResolvedZones}
                hasRunInitialDiscovery={hasRunInitialDiscovery}
                onMarkInitialDiscoveryDone={onMarkInitialDiscoveryDone}
                inspectedPin={inspectedPin}
                onSetInspectedPin={setInspectedPin}
                onSelectCandidateFromMap={handleSelectCandidateFromMap}
                requestedLocateZone={requestedLocateZone}
                onClearRequestedLocate={handleClearRequestedLocate}
                fitAllSignal={fitAllSignal}
                resolveAllSignal={resolveAllSignal}
                onLocatingChange={setIsLocating}
                onError={setLookupError}
              />
            )}
          </div>
        </div>

        {/* Right: Sector Directory & Hydraulic Design Preview */}
        <div className="lg:col-span-4 space-y-4">
          {/* Selected Sector Engineering Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3.5">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="px-2 py-0.5 rounded text-[10px] font-black text-white uppercase"
                    style={{ backgroundColor: candidateZone.accentColor }}
                  >
                    {candidateZone.code}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {candidateZone.unionCouncil}
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mt-1">
                  {candidateScope === 'subsector' && candidateSubSectorLabel
                    ? `${candidateSubSectorLabel} · ${candidateZone.shortName}`
                    : candidateZone.name}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {candidateZone.landUseFocus}
                </p>
              </div>
            </div>

            {/* Scope Toggle (Full Phase vs Single Sub-Sector Loop) */}
            {candidateZone.id !== 'all_hayatabad' && candidateZone.id !== 'hie' && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">
                  Design Granularity
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCandidateScope('phase')}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      candidateScope === 'phase'
                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    Full {candidateZone.code} Phase
                  </button>
                  <button
                    type="button"
                    onClick={() => setCandidateScope('subsector')}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      candidateScope === 'subsector'
                        ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    Single Sector Loop (~30%)
                  </button>
                </div>
              </div>
            )}

            {/* Quick Hydraulic Preview Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1">
                  <Users className="w-3 h-3 text-sky-500" />
                  2026 Base Pop
                </span>
                <span className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 block">
                  {Math.round(
                    candidateZone.census2026 * (candidateScope === 'subsector' ? 0.3 : 1)
                  ).toLocaleString()}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1">
                  <Droplets className="w-3 h-3 text-cyan-500" />
                  Total Demand
                </span>
                <span className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 block">
                  {previewDemand.totalDailyM3.toLocaleString(undefined, {
                    maximumFractionDigits: 0
                  })}{' '}
                  m³/d
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1">
                  <Gauge className="w-3 h-3 text-indigo-500" />
                  Pump Duty
                </span>
                <span className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 block">
                  {previewPump.motorRatingKw.toFixed(1)} kW @ {previewPump.tdh}m
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1">
                  <GitBranch className="w-3 h-3 text-purple-500" />
                  Pipe Main
                </span>
                <span className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 block">
                  DN {previewPipe.selectedDiameterMm}mm · {previewPipe.actualVelocity.toFixed(2)} m/s
                </span>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-1">
              {candidateZone.sectorsIncluded.map((sec) => (
                <span
                  key={sec}
                  className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px]"
                >
                  {sec}
                </span>
              ))}
            </div>

            {/* Apply Design CTA */}
            <button
              type="button"
              onClick={handleApplySelectedDesign}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Design Full Hydraulic System for {candidateZone.shortName}</span>
            </button>

            {appliedFlash && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs space-y-2">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  <span>Loaded design parameters for {appliedFlash}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['population', 'demand', 'plant', 'pump', 'pipe'] as ActiveTab[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onNavigateTab(t)}
                      className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 flex items-center gap-1 cursor-pointer capitalize"
                    >
                      <span>{t}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Hayatabad Phases & Sectors Directory */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-sky-500" />
                <span>Hayatabad Phases &amp; Sectors</span>
              </h4>
              <span className="text-[10px] font-mono text-slate-400">9 Zones</span>
            </div>

            <div className="space-y-1.5 max-h-[290px] overflow-y-auto pr-1">
              {HAYATABAD_ZONES.map((zone) => {
                const isSelected = candidateZoneId === zone.id;
                const isActive = activeSectorId === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => handleDirectoryZoneClick(zone)}
                    className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 dark:border-sky-600'
                        : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg text-[10px] font-black text-white flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: zone.accentColor }}
                      >
                        {zone.code}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                          <span className="truncate">{zone.shortName}</span>
                          {isActive && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-extrabold uppercase flex-shrink-0">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {zone.sectorsIncluded[0]} · {zone.unionCouncil}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums font-bold text-slate-600 dark:text-slate-300 flex-shrink-0">
                      {(zone.census2026 / 1000).toFixed(1)}k
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
