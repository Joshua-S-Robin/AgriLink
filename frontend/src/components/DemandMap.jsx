import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export const DemandMap = ({ records }) => {
  const data = records.filter((d) => d.lat).map((d) => ({
    x: d.lon, y: d.lat, z: d.demand_quintal, city: d.city, crop: d.crop,
    price: d.offer_price, trend: d.trend, distance: d.distance_km,
  }));

  return (
    <div className="h-72" data-testid="demand-map">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
          <CartesianGrid stroke="hsl(45 21% 82%)" strokeDasharray="3 3" />
          <XAxis type="number" dataKey="x" domain={[74, 81]} tick={{ fontSize: 10 }}
            tickFormatter={(v) => `${v}°E`} />
          <YAxis type="number" dataKey="y" domain={[8, 16]} tick={{ fontSize: 10 }}
            tickFormatter={(v) => `${v}°N`} />
          <ZAxis type="number" dataKey="z" range={[80, 700]} />
          <Tooltip content={({ payload }) => {
            const p = payload?.[0]?.payload;
            if (!p) return null;
            return (
              <div className="bg-card border border-border rounded-lg p-3 text-sm">
                <p className="font-semibold">{p.crop} · {p.city}</p>
                <p className="text-muted-foreground">{p.z.toLocaleString("en-IN")} qtl wanted · {p.distance} km</p>
                <p className="text-primary font-semibold">₹{p.price}/qtl · {p.trend}</p>
              </div>
            );
          }} />
          <Scatter data={data} fill="hsl(14 68% 63%)" fillOpacity={0.75} stroke="hsl(158 44% 15%)" />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
};
