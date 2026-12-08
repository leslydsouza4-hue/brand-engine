import { useState } from "react";
import { Download, Search, ChevronRight } from "lucide-react";

const BASE = import.meta.env.BASE_URL;

interface AssetItem {
  name: string;
  file: string;
  preview: string;
}

interface AssetCategory {
  id: string;
  title: string;
  description: string;
  color: string;
  items: AssetItem[];
}

const BRAND_COLORS = [
  { name: "Deep Navy", hex: "#060B16", usage: "Primary background" },
  { name: "Brand Teal", hex: "#00B2A9", usage: "Primary accent" },
  { name: "Electric Blue", hex: "#2896FB", usage: "Secondary accent" },
  { name: "Royal Blue", hex: "#095DC3", usage: "Gradients, CTAs" },
  { name: "Cyan Glow", hex: "#20EDF1", usage: "Highlights, neon text" },
  { name: "Arrow Yellow", hex: "#FBBF24", usage: "Logo arrow (left)" },
  { name: "Arrow Blue", hex: "#3B82F6", usage: "Logo arrow (center)" },
  { name: "Arrow Green", hex: "#22C55E", usage: "Logo arrow (right)" },
];

const CATEGORIES: AssetCategory[] = [
  {
    id: "logos",
    title: "Logos & Lockups",
    description: "Official HighLevel logo variations for all use cases",
    color: "#00B2A9",
    items: [
      { name: "Full Horizontal — Light", file: "logos/Lockup=Full Horizontal, Color=Light.png", preview: `${BASE}assets/logos/Lockup=Full Horizontal, Color=Light.png` },
      { name: "Full Horizontal — Dark", file: "logos/Lockup=Full Horizontal, Color=Dark.png", preview: `${BASE}assets/logos/Lockup=Full Horizontal, Color=Dark.png` },
      { name: "Full Horizontal — All White", file: "logos/Lockup=Full Horizontal, Color=AllWhite.png", preview: `${BASE}assets/logos/Lockup=Full Horizontal, Color=AllWhite.png` },
      { name: "Full Horizontal — All Dark Blue", file: "logos/Lockup=Full Horizontal, Color=AllDarkBlue.png", preview: `${BASE}assets/logos/Lockup=Full Horizontal, Color=AllDarkBlue.png` },
      { name: "Icon — Full Color", file: "logos/Lockup=Icon, Color=Full.png", preview: `${BASE}assets/logos/Lockup=Icon, Color=Full.png` },
      { name: "Icon — Dark", file: "logos/Lockup=Icon, Color=Dark.png", preview: `${BASE}assets/logos/Lockup=Icon, Color=Dark.png` },
      { name: "Icon — Light", file: "logos/Lockup=Icon, Color=Light.png", preview: `${BASE}assets/logos/Lockup=Icon, Color=Light.png` },
      { name: "Wordmark — Dark", file: "logos/Lockup=Wordmark, Color=Dark.png", preview: `${BASE}assets/logos/Lockup=Wordmark, Color=Dark.png` },
      { name: "Wordmark — Light", file: "logos/Lockup=Wordmark, Color=Light.png", preview: `${BASE}assets/logos/Lockup=Wordmark, Color=Light.png` },
      { name: "Circle — On Dark Blue", file: "logos/Shape=Circle, Color=OnDarkBlue.png", preview: `${BASE}assets/logos/Shape=Circle, Color=OnDarkBlue.png` },
      { name: "Circle — On White", file: "logos/Shape=Circle, Color=OnWhite.png", preview: `${BASE}assets/logos/Shape=Circle, Color=OnWhite.png` },
      { name: "Rounded Square — On Dark Blue", file: "logos/Shape=Light Mode Rounded Square, Color=OnDarkBlue.png", preview: `${BASE}assets/logos/Shape=Light Mode Rounded Square, Color=OnDarkBlue.png` },
      { name: "Rounded Square — On White", file: "logos/Shape=RoundedSquare, Color=OnWhite.png", preview: `${BASE}assets/logos/Shape=RoundedSquare, Color=OnWhite.png` },
      { name: "Square — On Dark Blue", file: "logos/Shape=Square, Color=OnDarkBlue.png", preview: `${BASE}assets/logos/Shape=Square, Color=OnDarkBlue.png` },
      { name: "Square — On White", file: "logos/Shape=Square, Color=OnWhite.png", preview: `${BASE}assets/logos/Shape=Square, Color=OnWhite.png` },
    ],
  },
  {
    id: "highly",
    title: "Highly Mascot",
    description: "Official HighLevel AI mascot poses — transparent PNG",
    color: "#2896FB",
    items: [
      { name: "Waving Hi", file: "highly/highly-waving.png", preview: `${BASE}assets/highly/highly-waving.png` },
      { name: "Happy Hover", file: "highly/highly-happy-hover.png", preview: `${BASE}assets/highly/highly-happy-hover.png` },
      { name: "Pointing Up", file: "highly/highly-pointing-up.png", preview: `${BASE}assets/highly/highly-pointing-up.png` },
      { name: "Pointing Left", file: "highly/highly-pointing-left.png", preview: `${BASE}assets/highly/highly-pointing-left.png` },
      { name: "Happy Pointing", file: "highly/highly-happy-pointing.png", preview: `${BASE}assets/highly/highly-happy-pointing.png` },
      { name: "Professor", file: "highly/highly-professor.png", preview: `${BASE}assets/highly/highly-professor.png` },
      { name: "Tablet", file: "highly/highly-tablet.png", preview: `${BASE}assets/highly/highly-tablet.png` },
      { name: "Happy Laptop", file: "highly/highly-happy-laptop.png", preview: `${BASE}assets/highly/highly-happy-laptop.png` },
      { name: "Heart Laptop", file: "highly/highly-heart-laptop.png", preview: `${BASE}assets/highly/highly-heart-laptop.png` },
      { name: "Heart Eyes Hover", file: "highly/highly-heart-eyes-hover.png", preview: `${BASE}assets/highly/highly-heart-eyes-hover.png` },
      { name: "Heart Eyes Pointing", file: "highly/highly-heart-eyes-pointing.png", preview: `${BASE}assets/highly/highly-heart-eyes-pointing.png` },
      { name: "Money Eyes", file: "highly/highly-money-eyes.png", preview: `${BASE}assets/highly/highly-money-eyes.png` },
      { name: "Thinking", file: "highly/highly-thinking.png", preview: `${BASE}assets/highly/highly-thinking.png` },
      { name: "Working", file: "highly/highly-working.png", preview: `${BASE}assets/highly/highly-working.png` },
      { name: "Flying", file: "highly/Highly_Flying 1.png", preview: `${BASE}assets/highly/Highly_Flying 1.png` },
      { name: "Hi Pose", file: "highly/Highly_Hi 1.png", preview: `${BASE}assets/highly/Highly_Hi 1.png` },
      { name: "Grab Right", file: "highly/Highly_Pose_GrabRight 1.png", preview: `${BASE}assets/highly/Highly_Pose_GrabRight 1.png` },
    ],
  },
  {
    id: "backgrounds-dark",
    title: "Backgrounds — Dark",
    description: "Dark brand backgrounds for presentations and social",
    color: "#095DC3",
    items: [
      { name: "Core Gradient", file: "backgrounds-dark/Type=Core Gradient.png", preview: `${BASE}assets/backgrounds-dark/Type=Core Gradient.png` },
      { name: "Centered Planet", file: "backgrounds-dark/Type=Centered Planet.png", preview: `${BASE}assets/backgrounds-dark/Type=Centered Planet.png` },
      { name: "Large Planet Bottom Right", file: "backgrounds-dark/Type=Large Planet Bottom Right.png", preview: `${BASE}assets/backgrounds-dark/Type=Large Planet Bottom Right.png` },
      { name: "Planet Bottom Right", file: "backgrounds-dark/Type=Planet Bottom Right.png", preview: `${BASE}assets/backgrounds-dark/Type=Planet Bottom Right.png` },
      { name: "Planet Ray Bottom Right", file: "backgrounds-dark/Type=Planet Ray Bottom Right.png", preview: `${BASE}assets/backgrounds-dark/Type=Planet Ray Bottom Right.png` },
      { name: "Small Planet Bottom Right", file: "backgrounds-dark/Type=Small Planet Bottom Right.png", preview: `${BASE}assets/backgrounds-dark/Type=Small Planet Bottom Right.png` },
      { name: "Radial Shine Bottom Left", file: "backgrounds-dark/Type=Radial Shine Bottom Left.png", preview: `${BASE}assets/backgrounds-dark/Type=Radial Shine Bottom Left.png` },
      { name: "Radial Shine Bottom Right", file: "backgrounds-dark/Type=Radial Shine Bottom RIght.png", preview: `${BASE}assets/backgrounds-dark/Type=Radial Shine Bottom RIght.png` },
      { name: "Small Radial Shine Right", file: "backgrounds-dark/Type=Small Radial Shine Right.png", preview: `${BASE}assets/backgrounds-dark/Type=Small Radial Shine Right.png` },
    ],
  },
  {
    id: "backgrounds-light",
    title: "Backgrounds — Light",
    description: "Light brand backgrounds",
    color: "#20EDF1",
    items: [
      { name: "Centered Horizon", file: "backgrounds-light/Property 1=Centered Horizon.png", preview: `${BASE}assets/backgrounds-light/Property 1=Centered Horizon.png` },
      { name: "Neutral", file: "backgrounds-light/Property 1=Neutral.png", preview: `${BASE}assets/backgrounds-light/Property 1=Neutral.png` },
    ],
  },
  {
    id: "icons",
    title: "Product Icons",
    description: "Glass-style product feature icons",
    color: "#FBBF24",
    items: [
      { name: "Capture — Dark Glass", file: "icons/Icon=Capture, Glass=Dark, Color=None (Glass).png", preview: `${BASE}assets/icons/Icon=Capture, Glass=Dark, Color=None (Glass).png` },
      { name: "Capture — Medium Glass", file: "icons/Icon=Capture, Glass=Medium, Color=None (Glass).png", preview: `${BASE}assets/icons/Icon=Capture, Glass=Medium, Color=None (Glass).png` },
      { name: "Close — Medium Glass", file: "icons/Icon=Close, Glass=Medium, Color=None (Glass).png", preview: `${BASE}assets/icons/Icon=Close, Glass=Medium, Color=None (Glass).png` },
      { name: "Evangelize — Medium Glass", file: "icons/Icon=Evangelize, Glass=Medium, Color=None (Glass).png", preview: `${BASE}assets/icons/Icon=Evangelize, Glass=Medium, Color=None (Glass).png` },
      { name: "Nurture — Medium Glass", file: "icons/Icon=Nurture, Glass=Medium, Color=None (Glass).png", preview: `${BASE}assets/icons/Icon=Nurture, Glass=Medium, Color=None (Glass).png` },
      { name: "Reactivate — Medium Glass", file: "icons/Icon=Reactivate, Glass=Medium, Color=None (Glass).png", preview: `${BASE}assets/icons/Icon=Reactivate, Glass=Medium, Color=None (Glass).png` },
    ],
  },
  {
    id: "orbits",
    title: "Orbit Rings",
    description: "Decorative orbit ring graphics for compositions",
    color: "#22C55E",
    items: [
      { name: "6 Ring — Standard", file: "orbits/Rings=6 Ring, Color=Standard.png", preview: `${BASE}assets/orbits/Rings=6 Ring, Color=Standard.png` },
      { name: "6 Ring — Capture", file: "orbits/Rings=6 Ring, Color=Capture.png", preview: `${BASE}assets/orbits/Rings=6 Ring, Color=Capture.png` },
      { name: "6 Ring — Close", file: "orbits/Rings=6 Ring, Color=Close.png", preview: `${BASE}assets/orbits/Rings=6 Ring, Color=Close.png` },
      { name: "6 Ring — Nurture", file: "orbits/Rings=6 Ring, Color=Nurture.png", preview: `${BASE}assets/orbits/Rings=6 Ring, Color=Nurture.png` },
      { name: "6 Ring — Dark", file: "orbits/Rings=6 Ring, Color=Dark.png", preview: `${BASE}assets/orbits/Rings=6 Ring, Color=Dark.png` },
      { name: "6 Ring — Engine Light", file: "orbits/Rings=6 Ring, Color=Engine Light.png", preview: `${BASE}assets/orbits/Rings=6 Ring, Color=Engine Light.png` },
      { name: "6 Ring — Backer", file: "orbits/Rings=6 Ring, Color=Backer.png", preview: `${BASE}assets/orbits/Rings=6 Ring, Color=Backer.png` },
      { name: "8 Ring — Standard", file: "orbits/Rings=8 Ring, Color=Standard.png", preview: `${BASE}assets/orbits/Rings=8 Ring, Color=Standard.png` },
      { name: "8 Ring — Capture", file: "orbits/Rings=8 Ring, Color=Capture.png", preview: `${BASE}assets/orbits/Rings=8 Ring, Color=Capture.png` },
      { name: "8 Ring — Close", file: "orbits/Rings=8 Ring, Color=Close.png", preview: `${BASE}assets/orbits/Rings=8 Ring, Color=Close.png` },
      { name: "8 Ring — Nurture", file: "orbits/Rings=8 Ring, Color=Nurture.png", preview: `${BASE}assets/orbits/Rings=8 Ring, Color=Nurture.png` },
      { name: "8 Ring — Engine Dark", file: "orbits/Rings=8 Ring, Color=Engine Dark.png", preview: `${BASE}assets/orbits/Rings=8 Ring, Color=Engine Dark.png` },
      { name: "8 Ring — Engine Light", file: "orbits/Rings=8 Ring, Color=Engine Light.png", preview: `${BASE}assets/orbits/Rings=8 Ring, Color=Engine Light.png` },
      { name: "8 Ring — Backer", file: "orbits/Rings=8 Ring, Color=Backer.png", preview: `${BASE}assets/orbits/Rings=8 Ring, Color=Backer.png` },
    ],
  },
  {
    id: "bundles",
    title: "Product Bundles",
    description: "Feature bundle graphics — Capture, Close, Nurture",
    color: "#FF6B6B",
    items: [
      { name: "Narrow — Capture Yellow", file: "bundles/Type=Narrow, Color=Capture Yellow.png", preview: `${BASE}assets/bundles/Type=Narrow, Color=Capture Yellow.png` },
      { name: "Narrow — Close Green", file: "bundles/Type=Narrow, Color=Close Green.png", preview: `${BASE}assets/bundles/Type=Narrow, Color=Close Green.png` },
      { name: "Narrow — Nurture Blue", file: "bundles/Type=Narrow, Color=Nurture Blue.png", preview: `${BASE}assets/bundles/Type=Narrow, Color=Nurture Blue.png` },
      { name: "Wide — Capture Yellow", file: "bundles/Type=Wide, Color=Capture Yellow.png", preview: `${BASE}assets/bundles/Type=Wide, Color=Capture Yellow.png` },
      { name: "Wide — Close Green", file: "bundles/Type=Wide, Color=Close Green.png", preview: `${BASE}assets/bundles/Type=Wide, Color=Close Green.png` },
      { name: "Wide — Nurture Blue", file: "bundles/Type=Wide, Color=Nurture Blue.png", preview: `${BASE}assets/bundles/Type=Wide, Color=Nurture Blue.png` },
      { name: "Product UI — Capture", file: "bundles/Type=Product UI (Frosted), Color=Capture Yellow.png", preview: `${BASE}assets/bundles/Type=Product UI (Frosted), Color=Capture Yellow.png` },
      { name: "Product UI — Close", file: "bundles/Type=Product UI (Frosted), Color=Close Green.png", preview: `${BASE}assets/bundles/Type=Product UI (Frosted), Color=Close Green.png` },
      { name: "Product UI — Nurture", file: "bundles/Type=Product UI (Frosted), Color=Nurture Blue.png", preview: `${BASE}assets/bundles/Type=Product UI (Frosted), Color=Nurture Blue.png` },
    ],
  },
];

function downloadAsset(filePath: string, name: string) {
  const url = `${BASE}assets/${filePath}`;
  const a = document.createElement("a");
  a.href = url;
  a.download = name.replace(/[^a-zA-Z0-9\s\-_]/g, "").replace(/\s+/g, "_") + ".png";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

const darkTile = (item: AssetItem, catId: string) =>
  catId === "logos" ? /Light|AllWhite|OnDarkBlue/.test(item.file) : catId === "orbits" || catId === "icons";

function Tile({ item, catId }: { item: AssetItem; catId: string }) {
  const cover = catId === "backgrounds-dark" || catId === "backgrounds-light" || catId === "bundles";
  return (
    <button className={`bd-tile ${cover ? "cover" : ""} ${darkTile(item, catId) ? "dk" : ""} ${catId === "highly" ? "hl" : ""}`} onClick={() => downloadAsset(item.file, item.name)} title={`Download ${item.name}`}>
      <span className="bd-art"><img src={item.preview} alt={item.name} loading="lazy" /></span>
      <span className="bd-cap"><span>{item.name}</span><i><Download size={14} /></i></span>
    </button>
  );
}

export function BrandDirectoryWorkspace() {
  const [searchQuery, setSearchQuery] = useState("");
  const [active, setActive] = useState<string>("overview");
  const [copied, setCopied] = useState<string | null>(null);
  const q = searchQuery.trim().toLowerCase();
  const isSearching = q.length > 0;
  const filtered = CATEGORIES.map(cat => ({ ...cat, items: cat.items.filter(i => !q || i.name.toLowerCase().includes(q) || cat.title.toLowerCase().includes(q)) })).filter(c => c.items.length > 0);
  const totalAssets = CATEGORIES.reduce((sum, cat) => sum + cat.items.length, 0);
  const cat = CATEGORIES.find(c => c.id === active);
  const copy = (hex: string) => { navigator.clipboard?.writeText(hex); setCopied(hex); window.setTimeout(() => setCopied(c => (c === hex ? null : c)), 1200); };

  return (
    <div className="bd">
      <h1 className="ui-dup-title">Brand Directory</h1>
      <aside className="bd-nav">
        <label className="bd-search"><Search size={16} /><input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search assets" /></label>
        <button className={`bd-ni ${active === "overview" && !isSearching ? "on" : ""}`} onClick={() => { setActive("overview"); setSearchQuery(""); }}>
          <i className="bd-dot" style={{ background: "linear-gradient(135deg,#2896FB,#17D94B)" }} /><span>Overview</span><em>{totalAssets}</em>
        </button>
        {CATEGORIES.map(c => (
          <button key={c.id} className={`bd-ni ${active === c.id && !isSearching ? "on" : ""}`} onClick={() => { setActive(c.id); setSearchQuery(""); }}>
            <i className="bd-dot" style={{ background: c.color }} /><span>{c.title}</span><em>{c.items.length}</em>
          </button>
        ))}
      </aside>

      <div className="bd-main">
        {isSearching ? (
          filtered.length ? filtered.map(c => (
            <section key={c.id} className="bd-sec">
              <div className="bd-sh"><h2>{c.title}</h2><span>{c.items.length} found</span></div>
              <div className={`bd-grid g-${c.id}`}>{c.items.map(i => <Tile key={i.file} item={i} catId={c.id} />)}</div>
            </section>
          )) : <div className="bd-empty"><b>No assets found</b><span>Try another word, like “icon” or “dark”.</span></div>
        ) : cat ? (
          <section className="bd-sec">
            <div className="bd-sh big"><div><h2>{cat.title}</h2><p>{cat.description}</p></div><span>{cat.items.length} assets · click to download</span></div>
            <div className={`bd-grid g-${cat.id}`}>{cat.items.map(i => <Tile key={i.file} item={i} catId={cat.id} />)}</div>
          </section>
        ) : (
          <>
            <section className="bd-card bd-colors">
              <div className="bd-sh"><h2>Brand colours</h2><span>Font: Poppins · click a colour to copy</span></div>
              <div className="bd-chips">
                {BRAND_COLORS.map(c => (
                  <button key={c.hex} className="bd-chip" onClick={() => copy(c.hex)} title={c.usage}>
                    <i style={{ background: c.hex }} />
                    <span><b>{c.name}</b><code>{copied === c.hex ? "Copied" : c.hex}</code></span>
                  </button>
                ))}
              </div>
            </section>
            {(() => { const logos = CATEGORIES[0]; return (
              <section className="bd-sec">
                <div className="bd-sh"><h2>{logos.title}</h2><span>{logos.items.length} assets · click to download</span></div>
                <div className="bd-grid g-logos">{logos.items.map(i => <Tile key={i.file} item={i} catId={logos.id} />)}</div>
              </section>
            ); })()}
          </>
        )}
      </div>
    </div>
  );
}
