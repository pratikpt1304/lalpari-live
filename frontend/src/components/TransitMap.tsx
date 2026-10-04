"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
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
  height = "460px",
  zoomLevel = 13,
}: TransitMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker | L.CircleMarker }>({});
  const routeLineRef = useRef<L.Polyline | null>(null);
  const boundsFittedRef = useRef<boolean>(false);

  // 1. Initialize Map Instance (Only ONCE on mount)
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Sangamner corridor default center
    const defaultCenter: [number, number] = [19.598, 74.195];

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      attributionControl: false,
      center: defaultCenter,
      zoom: zoomLevel,
    });

    // High-performance OpenStreetMap tile layer with subdomains
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      subdomains: ["a", "b", "c"],
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    mapInstanceRef.current = map;

    // Critical Leaflet Fix: Invalidate size multiple times to ensure proper tile loading
    const timer1 = setTimeout(() => map.invalidateSize(), 100);
    const timer2 = setTimeout(() => map.invalidateSize(), 400);
    const timer3 = setTimeout(() => map.invalidateSize(), 1000);

    // ResizeObserver ensures map adjusts to dynamic layout / flexbox container changes
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && mapContainerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize();
        }
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    const handleWindowResize = () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    };
    window.addEventListener("resize", handleWindowResize);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      window.removeEventListener("resize", handleWindowResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      map.remove();
      mapInstanceRef.current = null;
      markersRef.current = {};
      routeLineRef.current = null;
      boundsFittedRef.current = false;
    };
  }, [zoomLevel]);

  // 2. Update Route Polyline & Auto-Fit Bounds when stops are available
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || stops.length === 0) return;

    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
    }

    const latlngs: [number, number][] = stops.map((s) => [s.lat, s.lng]);
    const polyline = L.polyline(latlngs, {
      color: "#E11D2A",
      weight: 5,
      opacity: 0.9,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(map);

    routeLineRef.current = polyline;

    // Auto-fit corridor bounds on first stop load
    if (!boundsFittedRef.current && stops.length > 1) {
      const bounds = L.latLngBounds(latlngs);
      map.fitBounds(bounds, { padding: [40, 40] });
      boundsFittedRef.current = true;
    }
  }, [stops]);

  // 3. Update Stops & Live Buses
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Render or update Stops
    stops.forEach((stop) => {
      const markerKey = `stop-${stop.id}`;
      const isSelected = selectedStopId === stop.id;

      if (!markersRef.current[markerKey]) {
        const marker = L.circleMarker([stop.lat, stop.lng], {
          radius: isSelected ? 11 : 8,
          fillColor: isSelected ? "#E11D2A" : "#FFFFFF",
          color: isSelected ? "#991B1B" : "#1E293B",
          weight: isSelected ? 3.5 : 2.5,
          opacity: 1,
          fillOpacity: 1,
        }).addTo(map);

        marker.bindTooltip(
          `<strong>${stop.sequence}. ${stop.name}</strong>${isSelected ? " (निवडलेला थांबा)" : ""}`,
          { direction: "top", offset: [0, -8] }
        );

        marker.on("click", () => {
          if (onSelectStop) onSelectStop(stop.id);
        });

        markersRef.current[markerKey] = marker;
      } else {
        const marker = markersRef.current[markerKey] as L.CircleMarker;
        marker.setLatLng([stop.lat, stop.lng]);
        marker.setStyle({
          radius: isSelected ? 11 : 8,
          fillColor: isSelected ? "#E11D2A" : "#FFFFFF",
          color: isSelected ? "#991B1B" : "#1E293B",
          weight: isSelected ? 3.5 : 2.5,
        });
        marker.setTooltipContent(
          `<strong>${stop.sequence}. ${stop.name}</strong>${isSelected ? " (निवडलेला थांबा)" : ""}`
        );
      }
    });

    // Render or update Live Buses
    Object.values(buses).forEach((bus) => {
      const busKey = `bus-${bus.bus_id}`;
      const crowdColor =
        bus.crowd_level === "GREEN"
          ? "#10B981"
          : bus.crowd_level === "YELLOW"
          ? "#F59E0B"
          : "#EF4444";

      const occPct = Math.round(bus.occupancy_pct || 0);
      const isTripActive = Boolean(bus.trip_active);

      const html = `
        <div style="transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; cursor: pointer;">
          <div style="background-color: #E11D2A; color: white; padding: 3px 8px; border-radius: 9999px; font-size: 11px; font-weight: 800; box-shadow: 0 4px 10px rgba(0,0,0,0.35); border: 2px solid white; display: flex; align-items: center; gap: 5px; white-space: nowrap;">
            <span>🚌 ${bus.bus_id}</span>
            <span style="background: ${crowdColor}; color: white; padding: 1px 5px; border-radius: 6px; font-size: 10px;">${occPct}%</span>
          </div>
          <div style="width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent; border-top: 7px solid #E11D2A; margin-top: -1px;"></div>
        </div>
      `;

      const customIcon = L.divIcon({
        className: "bus-marker-icon",
        html: html,
        iconSize: [90, 42],
        iconAnchor: [45, 21],
      });

      if (!markersRef.current[busKey]) {
        const marker = L.marker([bus.lat, bus.lng], { icon: customIcon, zIndexOffset: 1000 }).addTo(map);

        marker.bindPopup(`
          <div style="font-family: inherit; padding: 6px; font-size: 12px; color: #1E293B; min-width: 170px;">
            <div style="font-weight: 800; font-size: 14px; margin-bottom: 4px; color: #E11D2A;">${bus.bus_id}</div>
            <div style="margin-bottom: 2px;">मार्ग: <strong>${bus.route_short_name || "संगमनेर ➔ अमृतवाहिनी"}</strong></div>
            <div style="margin-bottom: 2px;">पुढील थांबा: <strong>${bus.next_stop || "स्थानक"}</strong></div>
            <div style="margin-bottom: 4px;">वेग: <strong>${bus.speed || 0} km/h</strong></div>
            <div style="padding: 2px 6px; border-radius: 6px; font-weight: 700; color: white; background: ${crowdColor}; display: inline-block;">
              गर्दी: ${occPct}% (${bus.crowd_level || "GREEN"})
            </div>
          </div>
        `);

        markersRef.current[busKey] = marker;
      } else {
        const marker = markersRef.current[busKey] as L.Marker;
        marker.setLatLng([bus.lat, bus.lng]);
        marker.setIcon(customIcon);
        marker.setPopupContent(`
          <div style="font-family: inherit; padding: 6px; font-size: 12px; color: #1E293B; min-width: 170px;">
            <div style="font-weight: 800; font-size: 14px; margin-bottom: 4px; color: #E11D2A;">${bus.bus_id}</div>
            <div style="margin-bottom: 2px;">मार्ग: <strong>${bus.route_short_name || "संगमनेर ➔ अमृतवाहिनी"}</strong></div>
            <div style="margin-bottom: 2px;">पुढील थांबा: <strong>${bus.next_stop || "स्थानक"}</strong></div>
            <div style="margin-bottom: 4px;">वेग: <strong>${bus.speed || 0} km/h</strong></div>
            <div style="padding: 2px 6px; border-radius: 6px; font-weight: 700; color: white; background: ${crowdColor}; display: inline-block;">
              गर्दी: ${occPct}% (${bus.crowd_level || "GREEN"})
            </div>
          </div>
        `);
      }
    });
  }, [stops, buses, selectedStopId, onSelectStop]);

  return (
    <div
      ref={mapContainerRef}
      style={{
        height: height || "460px",
        minHeight: "380px",
        width: "100%",
      }}
      className="w-full h-full min-h-[380px] relative rounded-2xl overflow-hidden z-10"
    />
  );
}
