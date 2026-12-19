// DOSTAN 200 — complete 200 LPH ice cream production system.
//
// Source: "DOSTAN 200 Master Brochure" (17 pages). Values are copied exactly
// as printed; don't reword or "fix" them without the client's confirmation.
// This is separate from the general catalogue in ./machines.js, whose
// specifications cover the wider range and are intentionally different.
//
// Withheld until the client confirms the correct values (the brochure
// contradicts itself) — add the row back once confirmed:
//   - Homogenizer, process data: "Operating pressure" (p.5)
//   - Plate heat exchanger: "Flow design" (p.7)
//   - Cooling tower, process data: "Water flow" (p.12)
//   - Utilities: "PHE inlet pressure" (p.16)
// Also left out: the cover's "9 core systems" (only 8 machines are listed).

const IMAGES = "/images/dostan-200";

export const DOSTAN_200 = {
  name: "DOSTAN 200",
  title: "Complete Ice Cream Production System",
  output: "200 Litres Per Hour",
  tagline: "From Mix to Market-Ready Ice Cream",
  description:
    "One coordinated 200 LPH ice-cream processing system from pasteurization to continuous freezing.",
  image: `${IMAGES}/dostan-200-plant.webp`,
  keyFigures: [
    { label: "Rated system", value: "200 LPH" },
    { label: "Product contact", value: "SS 304" },
    { label: "Industrial platform", value: "3 Phase" },
  ],
  brochure: {
    href: "/brochures/dostan-200-brochure.pdf",
    size: "2.9 MB",
  },
};

// `machine` is the id of the matching entry in DOSTAN_200_MACHINES.
export const DOSTAN_200_PROCESS = [
  { label: "Pasteurization", value: "200 L", machine: "pasteurizer-tank" },
  { label: "Transfer + filtration", value: "1 HP", machine: "milk-transfer-pump" },
  { label: "Homogenization", value: "200 LPH", machine: "homogenizer" },
  { label: "PHE pre-cooling", value: "200 LPH", machine: "plate-heat-exchanger" },
  { label: "Ageing", value: "200 L", machine: "ageing-tank" },
  { label: "Flavour preparation", value: "100 L", machine: "flavour-tank" },
  { label: "Continuous freezing", value: "200 LPH", machine: "continuous-freezer" },
];

export const DOSTAN_200_COOLING = {
  label: "Process cooling",
  name: "20 TR Cooling Tower",
  description: "Induced-draft counter-flow utility.",
  machine: "cooling-tower",
};

export const DOSTAN_200_MACHINES = [
  {
    id: "pasteurizer-tank",
    name: "200 L Pasteurizer Tank",
    category: "Heat Treatment",
    description: "For ice cream and dairy applications.",
    image: `${IMAGES}/pasteurizer-tank.webp`,
    applications: [
      "Ice-cream mix pasteurization",
      "milk boiling",
      "rabdi / flavoured milk / kheer",
      "yogurt / cheese mix",
    ],
    features: [
      "Even heating through full-length SS jacket",
      "optional mobility",
      "easy-clean finish",
    ],
    specGroups: [
      {
        title: "Technical Specification",
        specs: [
          { label: "Capacity", value: "200 Litres net" },
          { label: "Tank type", value: "Jacketed - triple layer SS304 / PUF / SS304" },
          { label: "Inner tank", value: "SS 304, 2 mm thickness" },
          { label: "Outer body", value: "SS 304, 1.5 mm thickness" },
          { label: "Insulation", value: "CFC-free PUF, 50 mm" },
          { label: "Agitator", value: "Top-mounted SS304 shaft with scraper" },
          { label: "Agitator motor", value: "0.5 HP Crompton / CG / ABB" },
          { label: "Heating mode", value: "Electric heater or steam - optional" },
          { label: "Heater rating", value: "9 kW - 3 x 3 kW SS U-type" },
          { label: "Temperature range", value: "Ambient to 95°C" },
          { label: "Temperature control", value: "Digital PID with auto cut-off" },
          { label: "Inlet / outlet", value: "SS304 butterfly / ball valve, 1.5 in" },
          { label: "Drain valve", value: "Bottom-side drain provided" },
          { label: "Lid", value: "SS hinged lid with easy-lift handle" },
          { label: "Support", value: "SS pipe frame with anti-vibration pads" },
          { label: "CIP spray ball", value: "Optional" },
          { label: "Level indicator", value: "Optional glass tube / digital sensor" },
        ],
      },
    ],
  },
  {
    id: "milk-transfer-pump",
    name: "Milk Transfer Pump + Inline Filter",
    category: "Sanitary Transfer",
    description: "For milk, ice-cream mix and flavoured-milk circulation.",
    // The site's own pump + filter photo: the nameplate in the brochure's
    // photo (3 HP, 2900 RPM) contradicts the printed specification below.
    image: "/images/machines/Machines/GALLERY-06.webp",
    imageFit: "contain",
    applications: [
      "Pasteurized mix transfer",
      "dump tank to PHE / homogenizer",
      "flavour tank to freezer",
      "syrup / juice / thin liquids",
    ],
    features: [
      "Washable SS mesh filter",
      "SS304 sanitary construction",
      "CIP-compatible assembly",
    ],
    specGroups: [
      {
        title: "Technical Specification",
        specs: [
          { label: "Motor rating", value: "1 HP, 1440 RPM, 3 phase" },
          { label: "Pump type", value: "Centrifugal sanitary pump - open impeller" },
          { label: "Capacity", value: "Approx. 5,000-6,000 LPH at 1.5-2 bar head" },
          { label: "Motor make", value: "Crompton / ABB / Kirloskar / CG" },
          { label: "Impeller", value: "SS 304; SS 316 optional" },
          { label: "Pump casing", value: "SS 304, TIG welded, polished inside" },
          { label: "Seal", value: "Carbon / ceramic mechanical seal with spring" },
          { label: "Filter housing", value: "SS 304 inline type" },
          { label: "Filter element", value: "Removable, washable SS mesh" },
          { label: "Filter rating", value: "Approx. 200 micron; 100-300 micron customizable" },
          { label: "Connections", value: "1.5 in TC / SMS standard fittings" },
          { label: "Mounting", value: "SS frame with anti-vibration rubber feet" },
          { label: "Design", value: "CIP compatible, leak-proof assembly" },
          { label: "Flow adjustment", value: "Manual valve; VFD optional" },
          { label: "Temperature handling", value: "Up to 90°C mix" },
          { label: "Electrical", value: "3 phase, 415 V, 50 Hz; 1 phase optional" },
        ],
      },
    ],
  },
  {
    id: "homogenizer",
    name: "200 LPH Homogenizer",
    category: "High Pressure Processing",
    description: "Dostan-H25 double-stage homogenizer.",
    image: `${IMAGES}/homogenizer.webp`,
    applications: [
      "Ice-cream mix",
      "milk",
      "dairy blends / beverages",
      "cream and ghee processing",
    ],
    features: [
      "Double-stage high pressure",
      "compact floor-mounted design",
      "low vibration",
      "long-life construction",
    ],
    specGroups: [
      {
        title: "Process Data",
        specs: [
          { label: "Model", value: "Dostan-H25" },
          { label: "Rated capacity", value: "200 LPH" },
          { label: "Application", value: "Ice cream mix homogenization" },
          { label: "Operation", value: "Manual" },
          { label: "Stages", value: "Double stage" },
          { label: "Plungers", value: "3 - triplex design" },
          { label: "Plunger diameter", value: "16 mm" },
          { label: "Stroke length", value: "25 mm" },
          { label: "Speed", value: "250 SPM" },
          { label: "Design pressure", value: "Up to 3000 PSI" },
          { label: "Feed pressure", value: "2-3 bar required" },
          { label: "Drive motor", value: "3 HP, 3 phase, 720 RPM - Kirloskar / equivalent" },
          { label: "Starter", value: "Siemens DOL starter" },
          { label: "Drive mechanism", value: "Direct V-belt drive, dynamically balanced" },
          { label: "Pressure gauge", value: "Flat diaphragm, 0-400 bar" },
        ],
      },
      {
        title: "Construction",
        specs: [
          { label: "Crankcase", value: "Cast iron with oil-bath lubrication" },
          { label: "Oil level", value: "Built-in sight glass" },
          { label: "Plunger material", value: "Special alloy with anti-friction coating" },
          { label: "Valve / seat", value: "Imported Stellate" },
          { label: "Suction / discharge", value: "SS 304 with Stellate seating" },
          { label: "Product contact", value: "SS 304 - AISI 304" },
          { label: "Cladding", value: "Teflon-coated SS 304 sheet" },
          { label: "Connections", value: "25 x 25 mm SMS dairy fittings" },
          { label: "Legs", value: "4 adjustable SS ball feet with floor plate" },
          { label: "Accessory", value: "Instruction manual included" },
          { label: "Accessory", value: "Tool kit provided" },
          { label: "Accessory", value: "01 set complimentary working spares" },
        ],
      },
    ],
  },
  {
    id: "plate-heat-exchanger",
    name: "200 LPH Plate Heat Exchanger",
    category: "Rapid Pre-Cooling",
    description: "2-section PHE using normal cooling-tower water.",
    image: `${IMAGES}/plate-heat-exchanger.webp`,
    applications: [
      "Post-pasteurization ice-cream mix cooling",
      "milk cooling before ageing",
      "200-300 LPH plants",
    ],
    features: [
      "Economical pre-cooling where chilled water / glycol is unavailable",
    ],
    specGroups: [
      {
        title: "Technical Specification",
        specs: [
          { label: "Capacity", value: "200 LPH" },
          { label: "Type", value: "2-section PHE - heating & cooling" },
          { label: "Application", value: "Pre-cooling after pasteurization" },
          { label: "Number of plates", value: "17-20" },
          { label: "Plate material", value: "SS 316 food grade, corrugated, 0.5 mm" },
          { label: "Gasket", value: "EPDM / nitrile food-grade, heat resistant" },
          { label: "Frame", value: "MS powder coated; SS cladding optional" },
          { label: "Product contact", value: "SS316 plates + SS304 headers" },
          { label: "Temperature reduction", value: "80-90°C to approx. 35-38°C" },
          { label: "Utility water", value: "Cooling tower water, approx. 28-32°C" },
          { label: "Connections", value: "SS304 SMS / Tri-clover, 1.5 in" },
          { label: "Working pressure", value: "Up to 6-8 bar" },
          { label: "Pressure gauge", value: "Optional" },
          { label: "Cleaning", value: "CIP compatible or manual" },
          { label: "Mounting", value: "Wall supported or MS skid frame" },
        ],
      },
    ],
  },
  {
    id: "ageing-tank",
    name: "200 L Ageing Tank",
    category: "Mix Maturation",
    description: "For ice-cream mix maturation and chilled holding.",
    image: `${IMAGES}/ageing-tank.webp`,
    applications: [
      "Ice-cream mix ageing / cold holding",
      "milk storage before freezing",
      "flavoured base maturation",
    ],
    features: [
      "Supports fat crystallization and viscosity",
      "uniform slow-speed agitation",
      "chilled holding at 4-5°C",
    ],
    specGroups: [
      {
        title: "Technical Specification",
        specs: [
          { label: "Capacity", value: "200 Litres net" },
          { label: "Tank type", value: "Insulated storage with top-mounted agitator" },
          { label: "Inner tank", value: "SS 304, 2 mm" },
          { label: "Outer body", value: "SS 304, 1.5 mm" },
          { label: "Insulation", value: "CFC-free PUF, 50 mm" },
          { label: "Agitator", value: "SS304 shaft with scraper blades" },
          { label: "Agitator motor", value: "0.5 HP Crompton / CG / ABB - single phase" },
          { label: "Cooling mode", value: "Inbuilt jacket cooling via outdoor condensing unit" },
          { label: "Compressor", value: "Emerson / Tecumseh air-cooled hermetic" },
          { label: "Refrigerant", value: "R407 / R404A" },
          { label: "Temperature", value: "4-5°C holding zone" },
          { label: "Controller", value: "Digital display with auto cut-off" },
          { label: "Inlet / outlet", value: "SS304 butterfly / ball valve, 1.5 in" },
          { label: "Drain", value: "Bottom-side drain" },
          { label: "Lid", value: "SS hinged cover with easy-lift handle" },
          { label: "Support", value: "SS frame with anti-vibration feet" },
          { label: "CIP port", value: "Optional SS spray ball" },
          { label: "Level indicator", value: "Optional glass tube / sensor" },
        ],
      },
    ],
  },
  {
    id: "flavour-tank",
    name: "100 L Flavour Tank",
    category: "Recipe Preparation",
    description: "For ice-cream flavouring and ingredient blending.",
    image: `${IMAGES}/flavour-tank.webp`,
    applications: [
      "Flavour mixing",
      "liquid chocolate",
      "fruit puree",
      "sugar syrup",
      "dry ingredient pre-mix",
      "kulfi / falooda base",
    ],
    features: [
      "Compact hygienic design",
      "optional agitation / insulation / wheels",
      "easy cleaning",
    ],
    specGroups: [
      {
        title: "Technical Specification",
        specs: [
          { label: "Capacity", value: "100 Litres net" },
          { label: "Tank type", value: "Vertical cylindrical; flat / conical bottom" },
          { label: "Inner tank", value: "SS 304, 2 mm" },
          { label: "Outer cladding", value: "SS 304; optional PPGI cover" },
          { label: "Insulation", value: "Optional CFC-free PUF, 25-40 mm" },
          { label: "Agitator", value: "SS304 shaft with paddles / scraper - optional" },
          { label: "Agitator motor", value: "0.25 / 0.5 HP single phase - optional" },
          { label: "Lid", value: "Hinged SS304 lid with handle" },
          { label: "Outlet", value: "SS304 butterfly / ball valve, 1.5 in" },
          { label: "Drain", value: "Optional bottom drain" },
          { label: "Manhole", value: "Optional small top manhole" },
          { label: "Support", value: "SS tubular stand with adjustable feet" },
          { label: "Cleaning", value: "Manual or optional CIP spray ball" },
          { label: "Surface finish", value: "Matt exterior; TIG welded; polished inner" },
          { label: "Product contact", value: "SS304 food grade" },
        ],
      },
    ],
  },
  {
    id: "continuous-freezer",
    name: "CF-200 Continuous Freezer",
    category: "Continuous Freezing",
    description: "200 LPH continuous ice-cream freezing with adjustable overrun.",
    image: `${IMAGES}/continuous-freezer.webp`,
    applications: [
      "Continuous production of smooth, aerated ice cream with adjustable overrun",
    ],
    features: [
      "Integrated refrigeration",
      "hard-chrome plated cylinder",
      "SS304 construction",
    ],
    specGroups: [
      {
        title: "Process Data",
        specs: [
          { label: "Model", value: "CF-200" },
          { label: "Capacity", value: "200 Litres/hour" },
          { label: "Application", value: "Continuous smooth, aerated ice-cream production" },
          { label: "Dasher motor", value: "1.5 kW" },
          { label: "Mix pump motor", value: "0.75 kW" },
          { label: "Compressor power", value: "2.6 kW hermetic" },
          { label: "Refrigerant", value: "R-404A" },
          { label: "Cooling medium", value: "Water at 30°C" },
          { label: "Water flow", value: "2000 LPH" },
          { label: "Refrigeration", value: "Inbuilt air / water-cooled condensing unit - Danfoss compressor & fittings" },
          { label: "Cylinder", value: "Food-grade SS, hard-chrome plated" },
          { label: "Control panel", value: "Auto / manual push-button operated" },
        ],
      },
      {
        title: "Construction",
        specs: [
          { label: "Construction", value: "SS 304 - Jindal make" },
          { label: "Sheet thickness", value: "1.5 mm" },
          { label: "Legs", value: "SS adjustable ball feet" },
          { label: "Frame", value: "SS angle & channel support" },
          { label: "Air pressure gauge", value: "0-10 kg/cm²" },
          { label: "Cooling tower", value: "Minimum 20 TR if water-cooled" },
          { label: "Electrical", value: "3 phase, 240-415 V AC, 50 Hz" },
          { label: "Connected load", value: "4.85 kW" },
          { label: "Overrun control", value: "Adjustable - mix / pump-speed dependent" },
          { label: "Length", value: "1165 mm" },
          { label: "Width", value: "680 mm" },
          { label: "Height", value: "1260 mm" },
          { label: "Gross weight", value: "380-400 kg" },
          { label: "Refrigeration components", value: "Danfoss compressor & fittings" },
        ],
      },
    ],
  },
  {
    id: "cooling-tower",
    name: "20 TR Cooling Tower",
    category: "Process Cooling",
    description: "Induced-draft counter-flow process cooling tower.",
    image: `${IMAGES}/cooling-tower.webp`,
    applications: [
      "PHE / jacket / condenser cooling circuits",
      "200-500 LPH ice-cream plants",
    ],
    features: [
      "UV-stabilized FRP body",
      "PVC fill",
      "service access",
      "brochure reference up to 48°C ambient",
    ],
    specGroups: [
      {
        title: "Process Data",
        specs: [
          { label: "Capacity", value: "20 TR" },
          { label: "Type", value: "Induced draft - counter flow" },
          { label: "Cooling medium", value: "Recirculated water via PHE / jacket / condenser" },
          { label: "Tower body", value: "FRP, UV-stabilized, weatherproof" },
          { label: "Fill media", value: "PVC honeycomb" },
          { label: "Air flow", value: "Vertical induced draft" },
          { label: "Fan", value: "Axial-flow aluminium / FRP blades" },
          { label: "Fan motor", value: "1 HP, 1440 RPM, IP55, TEFC" },
          { label: "Motor make", value: "CG / Kirloskar / ABB / equivalent" },
          { label: "Fan drive", value: "Direct coupled or belt-driven" },
          { label: "Cooling range", value: "Approx. 36-38°C inlet to 28-30°C outlet" },
        ],
      },
      {
        title: "Construction",
        specs: [
          { label: "Drift losses", value: "< 0.02%" },
          { label: "Noise", value: "< 70 dB at 1 m" },
          { label: "Basin", value: "FRP molded / MS powder-coated" },
          { label: "Connections", value: "PVC / SS, 1.5 or 2 in TC / SMS" },
          { label: "Support", value: "Hot-dip galvanized MS frame + vibration pads" },
          { label: "Access", value: "Fan guard, service hatch, level indicator" },
          { label: "Electrical", value: "3 phase, 415 V, 50 Hz" },
          { label: "Water make-up", value: "Float valve or manual" },
          { label: "Drainage", value: "Proper base slope for water exit" },
          { label: "Foundation", value: "Level concrete base or MS stand" },
          { label: "Ambient capability", value: "Up to 48°C - brochure reference" },
        ],
      },
    ],
  },
];

export const DOSTAN_200_UTILITIES = [
  { label: "Main plant output", value: "200 LPH" },
  { label: "Pasteurizer heater", value: "9 kW electric; steam optional" },
  { label: "PHE utility water", value: "Approx. 28-32°C" },
  { label: "Freezer water", value: "30°C; 2000 LPH" },
  { label: "Cooling tower", value: "20 TR minimum reference for water-cooled freezer" },
  { label: "Ageing holding", value: "4-5°C" },
  { label: "Drainage", value: "Required near tanks and filter-cleaning area" },
  { label: "Cleaning", value: "Manual / CIP-compatible / optional CIP points by machine" },
  { label: "Electrical", value: "Machine-specific supply as stated on equipment pages" },
  { label: "Product connections", value: "Sanitary TC / SMS connections" },
  { label: "Final layout", value: "Confirm room size, entry width, service clearance and utility points" },
];

export const DOSTAN_200_PROJECT_INFO = [
  "Country & electrical standard",
  "Products / pack sizes",
  "Daily production target",
  "Factory room dimensions & entry width",
  "Water, drainage & cooling-tower position",
  "Filling / hardening / cold-storage requirement",
];

export const DOSTAN_200_SUPPORT = {
  note: "Final machine configuration is confirmed in the approved technical offer / quotation.",
  steps: [
    { label: "Project Definition", value: "Products • capacity • site • utilities" },
    { label: "Technical Configuration", value: "Equipment • layout • interconnection" },
    { label: "Manufacturing", value: "Build • coordination • quality checks" },
    { label: "Pre-Dispatch", value: "Testing • packing • documentation" },
    { label: "Installation", value: "Guidance • commissioning • operator support" },
    { label: "After-Sales", value: "Service coordination • spares support" },
  ],
};
