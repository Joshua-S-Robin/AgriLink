import { useEffect, useRef, useState } from "react";

const KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

const loadGoogleMaps = () => {
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (!window.__gmapsPromise) {
    window.__gmapsPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `https://maps.googleapis.com/maps/api/js?key=${KEY}&libraries=marker`;
      s.async = true;
      s.onload = () => resolve(window.google.maps);
      s.onerror = () => reject(new Error("Google Maps failed to load"));
      document.head.appendChild(s);
    });
  }
  return window.__gmapsPromise;
};

export const GoogleDemandMap = ({ records, center }) => {
  const ref = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const [error, setError] = useState(!KEY ? "missing-key" : null);

  useEffect(() => {
    if (!KEY) return;
    let cancelled = false;
    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !ref.current) return;
        if (!mapRef.current) {
          mapRef.current = new maps.Map(ref.current, {
            center: center || { lat: 11.5, lng: 77.5 },
            zoom: 6,
            mapTypeControl: false,
            streetViewControl: false,
            styles: [{ featureType: "poi", stylers: [{ visibility: "off" }] }],
          });
        }
        markersRef.current.forEach((m) => m.setMap(null));
        markersRef.current = [];
        const info = new maps.InfoWindow();
        const bounds = new maps.LatLngBounds();
        records.filter((d) => d.lat).forEach((d) => {
          const marker = new maps.Marker({
            position: { lat: d.lat, lng: d.lon },
            map: mapRef.current,
            title: `${d.crop} · ${d.city}`,
            icon: {
              path: maps.SymbolPath.CIRCLE,
              scale: Math.max(8, Math.min(26, Math.sqrt(d.demand_quintal) / 4)),
              fillColor: "#E07A5F",
              fillOpacity: 0.8,
              strokeColor: "#1B4332",
              strokeWeight: 1.5,
            },
          });
          marker.addListener("click", () => {
            info.setContent(
              `<div style="font-family:Figtree,sans-serif;font-size:13px">
                 <strong>${d.crop} · ${d.city}</strong><br/>
                 ${d.demand_quintal.toLocaleString("en-IN")} qtl wanted · ${d.distance_km} km<br/>
                 <span style="color:#1B4332;font-weight:600">₹${d.offer_price}/qtl · ${d.trend}</span>
               </div>`
            );
            info.open({ anchor: marker, map: mapRef.current });
          });
          markersRef.current.push(marker);
          bounds.extend(marker.getPosition());
        });
        if (markersRef.current.length > 1) mapRef.current.fitBounds(bounds, 60);
        else if (markersRef.current.length === 1) {
          mapRef.current.setCenter(markersRef.current[0].getPosition());
          mapRef.current.setZoom(9);
        }
      })
      .catch(() => !cancelled && setError("load-failed"));
    return () => { cancelled = true; };
  }, [records, center]);

  if (error) {
    return (
      <div className="h-72 rounded-lg border border-dashed border-border flex items-center justify-center px-6 text-center"
        data-testid="demand-map-error">
        <p className="text-sm text-muted-foreground">
          {error === "missing-key"
            ? "Add REACT_APP_GOOGLE_MAPS_API_KEY to show the Google map of nearby demand."
            : "Google Maps could not load. Check that the API key allows this domain and Maps JavaScript API is enabled."}
        </p>
      </div>
    );
  }

  return <div ref={ref} className="h-72 w-full rounded-lg" data-testid="demand-map" />;
};
