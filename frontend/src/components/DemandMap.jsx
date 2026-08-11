import { useEffect, useRef, useState } from "react";
import { OsmDemandMap } from "@/components/OsmDemandMap";

const KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

const loadGoogleMaps = () => {
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (!window.__gmapsPromise) {
    window.__gmapsPromise = new Promise((resolve, reject) => {
      window.gm_authFailure = () => {
        window.__gmapsAuthFailed = true;
        reject(new Error("google-auth-failure"));
      };
      const s = document.createElement("script");
      s.src = `https://maps.googleapis.com/maps/api/js?key=${KEY}&loading=async`;
      s.async = true;
      s.onload = () => resolve(window.google.maps);
      s.onerror = () => reject(new Error("google-load-failed"));
      document.head.appendChild(s);
    });
  }
  return window.__gmapsPromise;
};

const dot = (maps, scale, fill) => ({
  path: maps.SymbolPath.CIRCLE, scale, fillColor: fill, fillOpacity: 0.8,
  strokeColor: "#1B4332", strokeWeight: 1.5,
});

export const DemandMap = ({ demand = [], buyers = [], listings = [], farm, pinMode, onPin }) => {
  const ref = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const pinModeRef = useRef(pinMode);
  const onPinRef = useRef(onPin);
  pinModeRef.current = pinMode;
  onPinRef.current = onPin;
  const [fallback, setFallback] = useState(!KEY || window.__gmapsAuthFailed === true);

  useEffect(() => {
    if (!KEY || fallback) return;
    let cancelled = false;
    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !ref.current) return;
        if (!mapRef.current) {
          mapRef.current = new maps.Map(ref.current, {
            center: { lat: 11.5, lng: 77.5 }, zoom: 6,
            mapTypeControl: false, streetViewControl: false,
          });
          mapRef.current.addListener("click", (e) => {
            if (pinModeRef.current && onPinRef.current) onPinRef.current(e.latLng.lat(), e.latLng.lng());
          });
        }
        markersRef.current.forEach((m) => m.setMap(null));
        markersRef.current = [];
        const info = new maps.InfoWindow();
        const bounds = new maps.LatLngBounds();
        const add = (lat, lon, icon, title, html) => {
          const marker = new maps.Marker({ position: { lat, lng: lon }, map: mapRef.current, icon, title });
          marker.addListener("click", () => {
            info.setContent(`<div style="font-family:Figtree,sans-serif;font-size:13px">${html}</div>`);
            info.open({ anchor: marker, map: mapRef.current });
          });
          markersRef.current.push(marker);
          bounds.extend(marker.getPosition());
        };

        demand.filter((d) => d.lat).forEach((d) => add(
          d.lat, d.lon, dot(maps, Math.max(8, Math.min(24, Math.sqrt(d.demand_quintal) / 4)), "#E07A5F"),
          `${d.crop} · ${d.city}`,
          `<strong>${d.crop} · ${d.city}</strong><br/>${d.demand_quintal.toLocaleString("en-IN")} qtl wanted · ${d.distance_km} km<br/><span style="color:#1B4332;font-weight:600">₹${d.offer_price}/qtl · ${d.trend}</span>`));

        buyers.filter((b) => b.lat).forEach((b) => add(
          b.lat, b.lon, dot(maps, 9, "#3D5A80"), `Buyer · ${b.name}`,
          `<strong>Buyer · ${b.name}</strong><br/>${b.district || ""}, ${b.state || ""}${b.distance_km != null ? ` · ${b.distance_km} km` : ""}<br/>${b.offers} offer(s) sent`));

        listings.filter((l) => l.lat).forEach((l) => add(
          l.lat, l.lon, dot(maps, 9, "#86B049"), `${l.crop} · ${l.district}`,
          `<strong>${l.crop} · ${l.quantity_quintal} qtl</strong><br/>${l.farmer_name} · ${l.district}${l.distance_km != null ? ` · ${l.distance_km} km` : ""}${l.expected_price ? `<br/><span style="color:#1B4332;font-weight:600">₹${l.expected_price}/qtl asked</span>` : ""}`));

        if (farm?.lat) {
          const marker = new maps.Marker({
            position: { lat: farm.lat, lng: farm.lon }, map: mapRef.current,
            label: { text: farm.approx ? "My area" : "My farm", className: "gm-farm-label" },
            icon: dot(maps, 11, "#1B4332"),
          });
          markersRef.current.push(marker);
          bounds.extend(marker.getPosition());
        }

        if (markersRef.current.length > 1) mapRef.current.fitBounds(bounds, 60);
        else if (markersRef.current.length === 1) {
          mapRef.current.setCenter(markersRef.current[0].getPosition());
          mapRef.current.setZoom(9);
        }
        setTimeout(() => {
          if (!cancelled && window.__gmapsAuthFailed) setFallback(true);
        }, 2500);
      })
      .catch(() => !cancelled && setFallback(true));
    return () => { cancelled = true; };
  }, [demand, buyers, listings, farm, fallback]);

  useEffect(() => {
    if (ref.current) ref.current.style.cursor = pinMode ? "crosshair" : "";
  }, [pinMode]);

  if (fallback) {
    return (
      <div data-testid="demand-map-fallback">
        <OsmDemandMap demand={demand} buyers={buyers} listings={listings} farm={farm} pinMode={pinMode} onPin={onPin} />
        <p className="mt-2 text-xs text-muted-foreground">
          Showing OpenStreetMap — enable billing on your Google Cloud project to switch to Google Maps.
        </p>
      </div>
    );
  }

  return <div ref={ref} className="h-80 w-full rounded-lg" data-testid="demand-map" />;
};
