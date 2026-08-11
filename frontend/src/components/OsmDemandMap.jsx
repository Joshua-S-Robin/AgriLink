import { useEffect, useRef } from "react";

const CSS_URL = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const JS_URL = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

const loadLeaflet = () => {
  if (window.L) return Promise.resolve(window.L);
  if (!window.__leafletPromise) {
    window.__leafletPromise = new Promise((resolve, reject) => {
      if (!document.querySelector(`link[href="${CSS_URL}"]`)) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = CSS_URL;
        document.head.appendChild(link);
      }
      const s = document.createElement("script");
      s.src = JS_URL;
      s.async = true;
      s.onload = () => resolve(window.L);
      s.onerror = () => reject(new Error("Leaflet failed to load"));
      document.head.appendChild(s);
    });
  }
  return window.__leafletPromise;
};

export const OsmDemandMap = ({ records }) => {
  const ref = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    loadLeaflet().then((L) => {
      if (cancelled || !ref.current) return;
      if (!mapRef.current) {
        mapRef.current = L.map(ref.current, { scrollWheelZoom: false }).setView([11.5, 77.5], 6);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "© OpenStreetMap",
          maxZoom: 18,
        }).addTo(mapRef.current);
      }
      mapRef.current.eachLayer((l) => { if (l instanceof L.CircleMarker) mapRef.current.removeLayer(l); });
      const points = records.filter((d) => d.lat);
      points.forEach((d) => {
        L.circleMarker([d.lat, d.lon], {
          radius: Math.max(8, Math.min(26, Math.sqrt(d.demand_quintal) / 4)),
          color: "#1B4332",
          weight: 1.5,
          fillColor: "#E07A5F",
          fillOpacity: 0.8,
        })
          .bindPopup(
            `<strong>${d.crop} · ${d.city}</strong><br/>${d.demand_quintal.toLocaleString("en-IN")} qtl wanted · ${d.distance_km} km<br/><span style="color:#1B4332;font-weight:600">₹${d.offer_price}/qtl · ${d.trend}</span>`
          )
          .addTo(mapRef.current);
      });
      if (points.length > 1) {
        mapRef.current.fitBounds(points.map((p) => [p.lat, p.lon]), { padding: [40, 40] });
      } else if (points.length === 1) {
        mapRef.current.setView([points[0].lat, points[0].lon], 9);
      }
      setTimeout(() => mapRef.current && mapRef.current.invalidateSize(), 200);
    });
    return () => { cancelled = true; };
  }, [records]);

  return <div ref={ref} className="h-72 w-full rounded-lg z-0" data-testid="demand-map" />;
};
