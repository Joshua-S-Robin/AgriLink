import { Shell } from "@/components/Shell";
import { ExternalLink, Sprout, Droplets, FlaskConical, Bug, ShieldAlert, Scissors, Leaf, BookOpen } from "lucide-react";

const SECTIONS = [
  {
    icon: Sprout, title: "Plant growth & crop production",
    links: [
      { label: "ICAR – Crop production guides", url: "https://icar.org.in/technology" },
      { label: "TNAU Agritech Portal – Crop production", url: "https://agritech.tnau.ac.in/agriculture/agri_agriculture.html" },
      { label: "FAO – Plant production and protection", url: "https://www.fao.org/plant-production-protection/en" },
    ],
  },
  {
    icon: BookOpen, title: "Planting & sowing",
    links: [
      { label: "Kerala Agricultural University – Package of practices", url: "https://kau.in/basic-page/package-practices-recommendations" },
      { label: "TNAU – Sowing and seed treatment", url: "https://agritech.tnau.ac.in/agriculture/agri_seed_seedtreatment.html" },
      { label: "farmer.gov.in – Crop advisories", url: "https://farmer.gov.in/cropstaticmedia.aspx" },
    ],
  },
  {
    icon: Droplets, title: "Watering & irrigation",
    links: [
      { label: "TNAU – Irrigation management", url: "https://agritech.tnau.ac.in/agriculture/agri_irrigationmgt_index.html" },
      { label: "FAO – Crop water information", url: "https://www.fao.org/land-water/databases-and-software/crop-information/en/" },
      { label: "PMKSY – Micro irrigation (drip/sprinkler)", url: "https://pmksy.gov.in/microirrigation/Index.aspx" },
    ],
  },
  {
    icon: FlaskConical, title: "Fertilization & soil health",
    links: [
      { label: "Soil Health Card – Nutrient recommendations", url: "https://soilhealth.dac.gov.in/" },
      { label: "TNAU – Nutrient management", url: "https://agritech.tnau.ac.in/agriculture/agri_nutrientmgt_index.html" },
      { label: "ICAR-IISS – Soil science research", url: "https://iiss.icar.gov.in/" },
    ],
  },
  {
    icon: Bug, title: "Pest control",
    links: [
      { label: "NIPHM – Integrated Pest Management", url: "https://niphm.gov.in/" },
      { label: "ppqs.gov.in – IPM packages by crop", url: "https://ppqs.gov.in/ipm-packages" },
      { label: "TNAU – Crop protection", url: "https://agritech.tnau.ac.in/crop_protection/crop_prot_crop%20insect-index.html" },
    ],
  },
  {
    icon: ShieldAlert, title: "Disease management",
    links: [
      { label: "ICAR – Plant pathology advisories", url: "https://icar.org.in/" },
      { label: "CABI Plantwise – Diagnose crop problems", url: "https://plantwiseplusknowledgebank.org/" },
      { label: "TNAU – Crop diseases", url: "https://agritech.tnau.ac.in/crop_protection/crop_prot_crop%20diseases.html" },
    ],
  },
  {
    icon: Scissors, title: "Harvesting & post-harvest",
    links: [
      { label: "ICAR-CIPHET – Post-harvest engineering", url: "https://ciphet.icar.gov.in/" },
      { label: "FAO – Post-harvest loss reduction", url: "https://www.fao.org/food-loss-reduction/en/" },
      { label: "NHB – Post-harvest management", url: "https://nhb.gov.in/" },
    ],
  },
  {
    icon: Leaf, title: "General plant care",
    links: [
      { label: "Kisan Call Centre & advisories (mKisan)", url: "https://mkisan.gov.in/" },
      { label: "Krishi Vigyan Kendra network", url: "https://kvk.icar.gov.in/" },
      { label: "IIHR – Horticulture crop care", url: "https://iihr.res.in/" },
    ],
  },
];

export default function Guide() {
  return (
    <Shell>
      <h1 className="text-3xl md:text-4xl font-extrabold tracking-tighter text-primary">Plant Growth & Care Guide</h1>
      <p className="mt-2 text-muted-foreground">Trusted agricultural resources — each link opens the official site.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8" data-testid="guide-sections">
        {SECTIONS.map((s, i) => (
          <div key={s.title} className="bg-card border border-border rounded-xl p-6" data-testid={`guide-section-${i}`}>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <s.icon className="w-5 h-5 text-accent" /> {s.title}
            </h2>
            <ul className="mt-4 space-y-2">
              {s.links.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer"
                    data-testid={`guide-link-${l.url}`}
                    className="text-sm flex items-start gap-2 text-foreground/90 hover:text-primary transition-colors">
                    <ExternalLink className="w-3.5 h-3.5 mt-0.5 shrink-0 text-muted-foreground" />
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Shell>
  );
}
