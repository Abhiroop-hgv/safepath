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

    // Only add script if it doesn't exist
    let script = document.querySelector(`script[src*="maps.googleapis"]`) as HTMLScriptElement;
    
    const initMap = () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const google = (window as any).google;
      if (!google || !google.maps) return;

      const map = new google.maps.Map(mapRef.current!, {
        center: { lat: userLocation.lat, lng: userLocation.lng },
        zoom: 14,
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

      // 1. User Location Marker (Red Pulsing Dot)
      new google.maps.Marker({
        map,
        position: { lat: userLocation.lat, lng: userLocation.lng },
        title: `Your Location`,
        icon: {
          url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'%3E%3Ccircle cx='18' cy='18' r='12' fill='%23ef4444' stroke='white' stroke-width='3'/%3E%3C/svg%3E",
          scaledSize: new google.maps.Size(36, 36),
          anchor: new google.maps.Point(18, 18)
        },
      });

      // 2. Google Places API - Find Nearby Hospitals/Police
      const request = {
        location: { lat: userLocation.lat, lng: userLocation.lng },
        radius: 3000, // 3km radius
        keyword: 'emergency hospital police'
      };

      const service = new google.maps.places.PlacesService(map);
      
      service.nearbySearch(request, (results: any[], status: string) => {
        if (status === google.maps.places.PlacesServiceStatus.OK && results) {
          // Take top 4 results to not clutter the map
          results.slice(0, 4).forEach((place) => {
            if (!place.geometry || !place.geometry.location) return;
            
            // Render map marker for emergency service
            new google.maps.Marker({
              map,
              position: place.geometry.location,
              title: place.name,
              icon: {
                // Blue medical cross / shield icon
                url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%233b82f6' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'/%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cpath d='M8 12h8M12 8v8'/%3E%3C/svg%3E",
                scaledSize: new google.maps.Size(28, 28),
                anchor: new google.maps.Point(14, 14)
              }
            });
          });
        }
      });
    };

    if (!script) {
      script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
      script.async = true;
      script.onload = initMap;
      document.head.appendChild(script);
    } else {
      initMap();
    }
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
