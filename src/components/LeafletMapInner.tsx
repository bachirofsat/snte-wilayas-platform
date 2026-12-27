'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface LeafletMapInnerProps {
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number;
  onSelect: (lat: number, lng: number) => void;
}

const DEFAULT_CENTER: [number, number] = [36.7538, 3.0588]; // الجزائر العاصمة

export default function LeafletMapInner({
  latitude,
  longitude,
  radiusMeters,
  onSelect,
}: LeafletMapInnerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      latitude != null && longitude != null
        ? [latitude, longitude]
        : DEFAULT_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: latitude != null ? 16 : 6,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      onSelect(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6))
      );
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || latitude == null || longitude == null) return;

    const pinIcon = L.divIcon({
      className: 'custom-hq-pin',
      html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#0b4f32;border:3px solid #e5c158;transform:rotate(-45deg);box-shadow:0 4px 12px rgba(0,0,0,0.35);"></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
    });

    if (!markerRef.current) {
      markerRef.current = L.marker([latitude, longitude], {
        icon: pinIcon,
      }).addTo(map);
    } else {
      markerRef.current.setLatLng([latitude, longitude]);
    }

    if (!circleRef.current) {
      circleRef.current = L.circle([latitude, longitude], {
        radius: radiusMeters,
        color: '#0b4f32',
        fillColor: '#146c43',
        fillOpacity: 0.22,
        weight: 2,
      }).addTo(map);
    } else {
      circleRef.current.setLatLng([latitude, longitude]);
      circleRef.current.setRadius(radiusMeters);
    }

    map.setView([latitude, longitude], Math.max(map.getZoom(), 15), {
      animate: true,
    });
  }, [latitude, longitude, radiusMeters]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[340px] sm:h-[400px] rounded-2xl overflow-hidden border border-emerald-950/15 shadow-inner"
    />
  );
}
