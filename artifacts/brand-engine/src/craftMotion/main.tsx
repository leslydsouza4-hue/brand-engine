// Craft Motion: Craft Magic's on-brand designs, brought to life, inside Motion Engine (served at /craft/).
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import "../index.css";
import { CraftStart } from "@/components/brand/CraftStart";
import { CraftStudio, type CraftSeed } from "@/components/brand/craft/CraftStudio";
import AuroraBg from "@/components/brand/AuroraBg";

function CraftMotionApp() {
  const [seed, setSeed] = useState<CraftSeed | null>(null);
  const [started, setStarted] = useState(() => !!localStorage.getItem("brandEngine.craftStudio.v1"));
  useEffect(() => { document.documentElement.classList.add("ui-light", "cm-embed"); }, []);
  return (
    <div className="cmo">
      <AuroraBg strong={!started} />
      {!started
        ? <div className="cmo-start"><CraftStart motion onSend={(p, img, t, ref, m) => { setSeed({ prompt: p, image: img, template: t, refImage: ref, mode: m }); setStarted(true); }} onSkip={() => setStarted(true)} onBrowse={() => setStarted(true)} /></div>
        : <CraftStudio motion seed={seed} onConsumeSeed={() => setSeed(null)} />}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<CraftMotionApp />);
