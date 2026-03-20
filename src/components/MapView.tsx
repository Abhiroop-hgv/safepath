"use client";

import { useEffect, useRef } from "react";

interface Props {
  userLocation: { lat: number; lng: number } | null;
  emergencyCondition: string;
}

/** Renders a Google Map centered on the user's location with an emergency marker. */
export function MapView({ userLocation, emergencyCondition }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    if (!apiKey || !userLocation || !mapRef.current) return;

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}`;
    script.async = true;
    script.onload = () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const google = (window as any).google;
      const map = new google.maps.Map(mapRef.current!, {
        center: { lat: userLocation.lat, lng: userLocation.lng },
        zoom: 15,
        mapTypeId: "roadmap",
        disableDefaultUI: true,
        zoomControl: true,
        styles: [
          { elementType: "geometry", stylers: [{ color: "#1d2531" }] },
          { elementType: "labels.text.stroke", stylers: [{ color: "#1d2531" }] },
          { elementType: "labels.text.fill", stylers: [{ color: "#8496b0" }] },
          { featureType: "road", elementType: "geometry", stylers: [{ color: "#2c3e55" }] },
          { featureType: "water", elementType: "geometry", stylers: [{ color: "#0e1724" }] },
        ],
      });

      // Emergency marker
      new google.maps.Marker({
        map,
        position: { lat: userLocation.lat, lng: userLocation.lng },
        title: `Emergency: ${emergencyCondition}`,
        icon: {
          url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'%3E%3Ccircle cx='18' cy='18' r='16' fill='%23ef4444' stroke='white' stroke-width='3'/%3E%3Ctext x='18' y='23' text-anchor='middle' fill='white' font-size='16'%3E%F0%9F%86%98%3C/text%3E%3C/svg%3E",
          scaledSize: new google.maps.Size(36, 36),
        },
      });
    };
    document.head.appendChild(script);
    return () => {
      const existing = document.querySelector(`script[src*="maps.googleapis"]`);
      if (existing) document.head.removeChild(existing);
    };
  }, [userLocation, apiKey, emergencyCondition]);

  if (!apiKey) {
    return (
      <div className="rounded-xl border border-gray-700 bg-gray-900/60 p-4 h-48 flex flex-col items-center justify-center gap-2 text-center">
        <span className="text-3xl" aria-hidden="true">🗺️</span>
        <p className="text-gray-400 text-xs">Add <code className="text-yellow-400">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> to <code>.env.local</code> to enable maps.</p>
      </div>
    );
  }

  return (
    <div
      ref={mapRef}
      className="w-full h-56 md:h-full min-h-48 rounded-xl overflow-hidden border border-gray-700"
      role="img"
      aria-label={`Map showing your location during a ${emergencyCondition} emergency`}
    />
  );
}
