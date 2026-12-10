"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export default function LeafletMap({ lat, lng, zoom, label }: { lat: number; lng: number; zoom: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !ref.current) return;
      map = L.map(ref.current, { scrollWheelZoom: false }).setView([lat, lng], zoom);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      const pin = `<svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg"><path d="M16 0C7.2 0 0 7 0 15.7 0 27 16 42 16 42s16-15 16-26.300C32 7 24.800 0 16 0z" fill="#0b5d46"/><circle cx="16" cy="15.500" r="6" fill="#fff"/></svg>`;
      const marker = L.marker([lat, lng], {
        icon: L.divIcon({ className: "br-pin", html: pin, iconSize: [32, 42], iconAnchor: [16, 42], popupAnchor: [0, -38] }),
        title: label,
      }).addTo(map);
      const el = document.createElement("strong");
      el.textContent = label;
      marker.bindPopup(el);
    })();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [lat, lng, zoom, label]);

  return <div ref={ref} role="region" aria-label={label} className="h-80 w-full rounded-2xl border border-line sm:h-96" />;
}
