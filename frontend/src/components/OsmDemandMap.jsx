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

const popupDemand = (d) =>
  `<strong>${d.crop} · ${d.city}</strong><br/>${d.demand_quintal.toLocaleString("en-IN")} qtl wanted · ${d.distance_km} km<br/><span style="color:#1B4332;font-weight:600">₹${d.offer_price}/qtl · ${d.trend}</span>`;

const popupBuyer = (b) =>
  `<strong>Buyer · ${b.name}</strong><br/>${b.district || ""}, ${b.state || ""}${b.distance_km != null ? ` · ${b.distance_km} km` : ""}<br/>${b.offers} offer(s) sent`;

const popupListing = (l) =>
  `<strong>${l.crop} · ${l.quantity_quintal} qtl</strong><br/>${l.farmer_name} · ${l.district}${l.distance_km != null ? ` · ${l.distance_km} km` : ""}${l.expected_price ? `<br/><span style="color:#1B4332;font-weight:600">₹${l.expected_price}/qtl asked</span>` : ""}`;

export const OsmDemandMap = ({ demand = [], buyers = [], listings = [], farm, pinMode, onPin }) => {
  const ref = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const pinModeRef = useRef(pinMode);
  const onPinRef = useRef(onPin);
  pinModeRef.current = pinMode;
  onPinRef.current = onPin;

  useEffect(() => {
    let cancelled = false;
    loadLeaflet().then((L) => {
      if (cancelled || !ref.current) return;
      if (!mapRef.current) {
        mapRef.current = L.map(ref.current, { scrollWheelZoom: false }).setView([11.5, 77.5], 6);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "© OpenStreetMap", maxZoom: 18,
        }).addTo(mapRef.current);
        mapRef.current.on("click", (e) => {
          if (pinModeRef.current && onPinRef.current) onPinRef.current(e.latlng.lat, e.latlng.lng);
        });
      }
      if (layerRef.current) layerRef.current.clearLayers();
      else layerRef.current = L.layerGroup().addTo(mapRef.current);

      const pts = [];
      const circle = (lat, lon, radius, fill, popup) => {
        L.circleMarker([lat, lon], { radius, color: "#1B4332", weight: 1.5, fillColor: fill, fillOpacity: 0.8 })
          .bindPopup(popup).addTo(layerRef.current);
        pts.push([lat, lon]);
      };

      demand.filter((d) => d.lat).forEach((d) =>
        circle(d.lat, d.lon, Math.max(8, Math.min(24, Math.sqrt(d.demand_quintal) / 4)), "#E07A5F", popupDemand(d)));
      buyers.filter((b) => b.lat).forEach((b) => circle(b.lat, b.lon, 9, "#3D5A80", popupBuyer(b)));
      listings.filter((l) => l.lat).forEach((l) => circle(l.lat, l.lon, 9, "#86B049", popupListing(l)));

      if (farm?.lat) {
        L.marker([farm.lat, farm.lon], {
          icon: L.divIcon({
            className: "",
            html: `<div style="background:#1B4332;color:#fff;font:600 11px Figtree,sans-serif;padding:3px 7px;border-radius:999px;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.3)">${farm.approx ? "My area" : "My farm"}</div>`,
            iconSize: [70, 22], iconAnchor: [35, 11],
          }),
        }).addTo(layerRef.current);
        pts.push([farm.lat, farm.lon]);
      }

      if (pts.length > 1) mapRef.current.fitBounds(pts, { padding: [40, 40] });
      else if (pts.length === 1) mapRef.current.setView(pts[0], 9);
      setTimeout(() => mapRef.current && mapRef.current.invalidateSize(), 200);
    });
    return () => { cancelled = true; };
  }, [demand, buyers, listings, farm]);

  useEffect(() => {
    if (ref.current) ref.current.style.cursor = pinMode ? "crosshair" : "";
  }, [pinMode]);

  return <div ref={ref} className="h-80 w-full rounded-lg z-0" data-testid="demand-map" />;
};
