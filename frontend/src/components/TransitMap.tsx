"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import { Stop, BusState } from "../config";

interface TransitMapProps {
  stops: Stop[];
  buses: Record<string, BusState>;
  selectedStopId: string | null;
  onSelectStop?: (stopId: string) => void;
  height?: string;
  zoomLevel?: number;
}

export default function TransitMap({
  stops,
  buses,
  selectedStopId,
  onSelectStop,
  height = "420px",
  zoomLevel = 13,
}: TransitMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker | L.CircleMarker }>({});
  const routeLineRef = useRef<L.Polyline | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    // Initialize Leaflet Map centered around Sangamner
    const initialCenter: [number, number] = stops.length > 0 ? [stops[0].lat, stops[0].lng] : [19.585, 74.20];

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      attributionControl: false,
    }).setView(initialCenter, zoomLevel);

    // OpenStreetMap tile layer
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [stops, zoomLevel]);

  // Update Route Polyline
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || stops.length === 0) return;

    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
    }

    const latlngs: [number, number][] = stops.map((s) => [s.lat, s.lng]);
    const polyline = L.polyline(latlngs, {
      color: "#2563EB",
      weight: 5,
      opacity: 0.85,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(map);

    routeLineRef.current = polyline;
  }, [stops]);

  // Update Stops and Bus Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Render or update Stops
    stops.forEach((stop) => {
      const markerKey = `stop-${stop.id}`;
      const isSelected = selectedStopId === stop.id;

      if (!markersRef.current[markerKey]) {
        const marker = L.circleMarker([stop.lat, stop.lng], {
          radius: isSelected ? 10 : 7,
          fillColor: isSelected ? "#2563EB" : "#ffffff",
          color: isSelected ? "#1E40AF" : "#334155",
          weight: isSelected ? 3 : 2,
          opacity: 1,
          fillOpacity: 1,
        }).addTo(map);

        marker.bindTooltip(
          `<strong>${stop.sequence}. ${stop.name}</strong>${isSelected ? " (Selected)" : ""}`,
          { direction: "top", offset: [0, -6] }
        );

        marker.on("click", () => {
          if (onSelectStop) onSelectStop(stop.id);
        });

        markersRef.current[markerKey] = marker;
      } else {
        const marker = markersRef.current[markerKey] as L.CircleMarker;
        marker.setStyle({
          radius: isSelected ? 10 : 7,
          fillColor: isSelected ? "#2563EB" : "#ffffff",
          color: isSelected ? "#1E40AF" : "#334155",
          weight: isSelected ? 3 : 2,
        });
        marker.setTooltipContent(
          `<strong>${stop.sequence}. ${stop.name}</strong>${isSelected ? " (Selected)" : ""}`
        );
      }
    });

    // Render or update Buses
    Object.values(buses).forEach((bus) => {
      const busKey = `bus-${bus.bus_id}`;
      const crowdColor =
        bus.crowd_level === "GREEN"
          ? "#10B981"
          : bus.crowd_level === "YELLOW"
          ? "#F59E0B"
          : "#EF4444";

      const badgeBg =
        bus.crowd_level === "GREEN"
          ? "bg-emerald-500"
          : bus.crowd_level === "YELLOW"
          ? "bg-amber-500"
          : "bg-red-500";

      const html = `
        <div style="transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; cursor: pointer;">
          <div style="background-color: ${crowdColor}; color: white; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 700; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3); border: 2px solid white; display: flex; align-items: center; gap: 4px; white-space: nowrap;">
            <span>🚌 ${bus.bus_id}</span>
            <span style="background: rgba(0,0,0,0.25); padding: 1px 4px; border-radius: 4px;">${Math.round(bus.occupancy_pct || 0)}%</span>
          </div>
          <div style="width: 0; height: 0; border-left: 5px solid transparent; border-right: 5px solid transparent; border-top: 6px solid ${crowdColor}; margin-top: -1px;"></div>
        </div>
      `;

      const customIcon = L.divIcon({
        className: "bus-marker-icon",
        html: html,
        iconSize: [80, 40],
        iconAnchor: [40, 20],
      });

      if (!markersRef.current[busKey]) {
        const marker = L.marker([bus.lat, bus.lng], { icon: customIcon }).addTo(map);

        marker.bindPopup(`
          <div style="font-family: inherit; padding: 4px;">
            <div style="font-weight: bold; font-size: 14px; margin-bottom: 4px;">${bus.bus_id}</div>
            <div style="font-size: 12px; color: #475569;">Route: ${bus.route_short_name}</div>
            <div style="font-size: 12px; color: #475569;">Next Stop: <strong>${bus.next_stop}</strong></div>
            <div style="font-size: 12px; color: #475569;">Speed: ${bus.speed} km/h</div>
            <div style="font-size: 12px; margin-top: 4px; font-weight: 600; color: ${crowdColor};">
              Occupancy: ${Math.round(bus.occupancy_pct || 0)}% (${bus.crowd_level})
            </div>
          </div>
        `);

        markersRef.current[busKey] = marker;
      } else {
        const marker = markersRef.current[busKey] as L.Marker;
        marker.setLatLng([bus.lat, bus.lng]);
        marker.setIcon(customIcon);
        marker.setPopupContent(`
          <div style="font-family: inherit; padding: 4px;">
            <div style="font-weight: bold; font-size: 14px; margin-bottom: 4px;">${bus.bus_id}</div>
            <div style="font-size: 12px; color: #475569;">Route: ${bus.route_short_name}</div>
            <div style="font-size: 12px; color: #475569;">Next Stop: <strong>${bus.next_stop}</strong></div>
            <div style="font-size: 12px; color: #475569;">Speed: ${bus.speed} km/h</div>
            <div style="font-size: 12px; margin-top: 4px; font-weight: 600; color: ${crowdColor};">
              Occupancy: ${Math.round(bus.occupancy_pct)}% (${bus.crowd_level})
            </div>
          </div>
        `);
      }
    });
  }, [stops, buses, selectedStopId, onSelectStop]);

  return (
    <div
      ref={mapContainerRef}
      style={{ height, width: "100%", borderRadius: "0.75rem", overflow: "hidden", zIndex: 1 }}
    />
  );
}
