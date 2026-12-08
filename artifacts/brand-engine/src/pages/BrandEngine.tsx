import { useState, useEffect } from "react";
import { Sidebar } from "@/components/brand/Sidebar";
import { Toolbar } from "@/components/brand/Toolbar";
import { CraftStart } from "@/components/brand/CraftStart";
import { CraftStudio, type CraftSeed } from "@/components/brand/craft/CraftStudio";
import AuroraBg from "@/components/brand/AuroraBg";
import { TemplatesWorkspace } from "@/components/brand/TemplatesWorkspace";
import { ShaunWorkspace } from "@/components/brand/ShaunWorkspace";
import { ZoomWorkspace } from "@/components/brand/ZoomWorkspace";
import { BrandDirectoryWorkspace } from "@/components/brand/BrandDirectoryWorkspace";
import { LevelUpBrandDirectoryWorkspace } from "@/components/brand/LevelUpBrandDirectoryWorkspace";
import { SettingsWorkspace } from "@/components/brand/SettingsWorkspace";
import { MyExportsWorkspace } from "@/components/brand/MyExportsWorkspace";
import { BizDevWorkspace } from "@/components/brand/BizDevWorkspace";
import { SuperPromo2Workspace } from "@/components/brand/SuperPromo2Workspace";
import { MasterClassWorkspace } from "@/components/brand/MasterClassWorkspace";
import { EventsWorkspace } from "@/components/brand/EventsWorkspace";
import { HighlyCutoutWorkspace } from "@/components/brand/HighlyCutoutWorkspace";
import { ContentArmyWorkspace } from "@/components/brand/ContentArmyWorkspace";
import { DidYouKnowWorkspace } from "@/components/brand/DidYouKnowWorkspace";
import { FeatureRequestsWorkspace } from "@/components/brand/FeatureRequestsWorkspace";
import { EmailTemplatesWorkspace } from "@/components/brand/EmailTemplatesWorkspace";
import { BrandBrainWorkspace } from "@/components/brand/BrandBrainWorkspace";
import { GrowthFlywheelWorkspace } from "@/components/brand/GrowthFlywheelWorkspace";
import { LandingPageWorkspace } from "@/components/brand/LandingPageWorkspace";
import { SwooshBackgroundWorkspace } from "@/components/brand/SwooshBackgroundWorkspace";
import { LeaderBoardWorkspace } from "@/components/brand/LeaderBoardWorkspace";
import { PartnerHeroWorkspace } from "@/components/brand/PartnerHeroWorkspace";
import { SpotlightSessionsWorkspace } from "@/components/brand/SpotlightSessionsWorkspace";
import { ReleaseRadarWorkspace } from "@/components/brand/ReleaseRadarWorkspace";
import { AffiliateBlurbWorkspace } from "@/components/brand/AffiliateBlurbWorkspace";
import { LevelUpImageLibraryWorkspace } from "@/components/brand/LevelUpImageLibraryWorkspace";
import { LevelUpFigmaWorkspace } from "@/components/brand/LevelUpFigmaWorkspace";
import { SummerOfAiWorkspace } from "@/components/brand/SummerOfAiWorkspace";
import { CertifiedAdminWorkspace } from "@/components/brand/CertifiedAdminWorkspace";
import type { SummerSection } from "@/components/brand/summerThemes";
import { useBrandMode, BRAND_THEMES } from "@/components/brand/brandModeStore";
import { WelcomeIntro } from "@/components/brand/WelcomeIntro";
import { SaveSessionToolbar } from "@/components/brand/sessions/ui/SaveSessionToolbar";
import { SessionProvider } from "@/components/brand/sessions/SessionProvider";
import { useAuth } from "@clerk/react";
import { HomeWorkspace } from "@/components/brand/HomeWorkspace";
import { pushRecentTool } from "@/components/brand/navConfig";

const SESSIONS_SUPPORTED_MODES = [
  "bizdev-templates", "master-class", "super-promo", "spotlight-sessions", "release-radar", 
  "content-army", "did-you-know", "email-templates", "zoom-backgrounds", 
  "events", "affiliate-leaderboard", "affiliate-partner-hero", 
  "swoosh-backgrounds", "growth-flywheel", 
  "summer-sun-drunk", "summer-electric", "summer-feral",
  "lu26-speakers", "lu26-emails", "lu26-community", "lu26-covers", "social-composer",
  "shaun-thumbnails"
];


import { useSessions } from "@/components/brand/sessions/SessionProvider";
import { useSessionState } from "@/components/brand/sessions/useSessionState";
import { useRef } from "react";

import { SharedSessionsLibrary } from "@/components/brand/sessions/ui/SharedSessionsLibrary";

const VALID_MODES = ["home", "saved-sessions", "brand-brain", "templates", "landing-page", "shaun-thumbnails", "content-army", "did-you-know", "spotlight-sessions", "release-radar", "bizdev-templates", "super-promo", "master-class", "email-templates", "zoom-backgrounds", "swoosh-backgrounds", "brand-directory", "settings", "events", "highly-cutout", "feature-requests", "growth-flywheel", "image-library", "social-composer", "lu26-speakers", "lu26-emails", "lu26-community", "lu26-covers", "affiliate-leaderboard", "affiliate-partner-hero", "affiliate-blurb", "certified-admin-graphics", "summer-sun-drunk", "summer-electric", "summer-feral"];

function BrandEngineInner({
  currentMode,
  sidebarOpen,
  setSidebarOpen,
  craftSeedPrompt,
  craftAutoRun,
  sendToCraft,
  setCraftSeedPrompt,
  brandMode,
  setBrandMode,
  showIntro,
  setShowIntro,
  themeVars,
}: any) {
  const { navigateWorkspace } = useSessions();
  // Light UI lives on <html> so portalled popovers/dialogs pick it up too.
  useEffect(() => {
    document.documentElement.classList.add("ui-light");
    return () => document.documentElement.classList.remove("ui-light");
  }, []);
  // Craft Magic opens on the empty prompt screen until something is sent (or the editor is opened).
  const [craftStarted, setCraftStarted] = useState(false);
  const [craftSeedImage, setCraftSeedImage] = useState<string | null>(null);
  const [craftView, setCraftView] = useState<"studio" | "legacy">("studio");
  const [studioSeed, setStudioSeed] = useState<CraftSeed | null>(null);
  const showCraftStart = currentMode === "templates" && !craftStarted;
  // Hand-offs from Brand Brain still open the classic editor with the prompt.
  useEffect(() => { if (craftSeedPrompt) { setCraftView("legacy"); setCraftStarted(true); } }, [craftSeedPrompt]);
  const previousWorkspace = useRef(brandMode === "levelup26" ? "image-library" : brandMode === "summer-of-ai" ? "summer-sun-drunk" : "templates");
  useEffect(() => {
    if (currentMode !== "saved-sessions") previousWorkspace.current = currentMode;
    pushRecentTool(currentMode);
  }, [currentMode]);
  const [summerSection, setSummerSection] = useSessionState<SummerSection>("summer.section", () => "emailers");
  const prevBrandMode = useRef(brandMode);
  const prevCurrentMode = useRef(currentMode);

  useEffect(() => {
    const onHashChange = (e: HashChangeEvent) => {
      const h = window.location.hash.replace("#", "");
      const targetMode = VALID_MODES.includes(h) && h !== "home" ? h : "templates";
      if (targetMode === currentMode) return;
      
      if (!navigateWorkspace(targetMode)) {
        // Revert hash if user declined the dirty prompt
        const oldHash = new URL(e.oldURL).hash;
        window.history.replaceState(null, '', oldHash || "#");
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [navigateWorkspace, currentMode]);

  useEffect(() => {
    const luOnly = ["image-library", "social-composer", "lu26-speakers", "lu26-emails", "lu26-community", "lu26-covers"];
    const summerOnly = ["summer-sun-drunk", "summer-electric", "summer-feral"];
    const hlOnly = ["templates", "brand-brain", "landing-page", "shaun-thumbnails", "content-army", "did-you-know", "spotlight-sessions", "release-radar", "bizdev-templates", "super-promo", "master-class", "email-templates", "zoom-backgrounds", "swoosh-backgrounds", "events", "highly-cutout", "growth-flywheel", "affiliate-leaderboard", "affiliate-partner-hero", "affiliate-blurb", "certified-admin-graphics"];
    const notHl = [...luOnly, ...summerOnly];
    const notLu = [...hlOnly, ...summerOnly];
    
    let target = currentMode;
    if (brandMode === "levelup26" && notLu.includes(currentMode)) target = "image-library";
    if (brandMode === "highlevel" && (notHl.includes(currentMode) || currentMode === "home")) target = "templates";
    if (brandMode === "summer-of-ai" && !summerOnly.includes(currentMode) && currentMode !== "saved-sessions" && currentMode !== "home") target = "summer-sun-drunk";
    
    if (target !== currentMode) {
      navigateWorkspace(target);
    }
  }, [brandMode, currentMode, navigateWorkspace]);

  return (
    <div data-brand-mode={brandMode} className="ui-shell" style={themeVars}>
      <AuroraBg strong={showCraftStart} />
      <Sidebar currentMode={currentMode} setMode={navigateWorkspace} summerSection={summerSection} setSummerSection={setSummerSection} mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="ui-panel">
        {showCraftStart ? (
          <CraftStart onSend={(p, img, t, ref, m) => { setStudioSeed({ prompt: p, image: img, template: t, refImage: ref, mode: m }); setCraftView("studio"); setCraftStarted(true); }} onSkip={() => { setCraftView("legacy"); setCraftStarted(true); }} onBrowse={() => { setCraftView("studio"); setCraftStarted(true); }} />
        ) : (
        <Toolbar
          onMenuToggle={() => setSidebarOpen(true)}
          mode={currentMode}
          sessionSlot={SESSIONS_SUPPORTED_MODES.includes(currentMode)
            ? <SaveSessionToolbar workspaceType={currentMode} onOpenLibrary={() => navigateWorkspace("saved-sessions")} />
            : null}
        />
        )}

        {currentMode === "home" && <HomeWorkspace onOpen={navigateWorkspace} onPrompt={sendToCraft} />}

        {currentMode === "saved-sessions" && (
          <SharedSessionsLibrary
            embedded
            open
            onOpenChange={isOpen => { if (!isOpen) navigateWorkspace(previousWorkspace.current); }}
          />
        )}

        {currentMode === "brand-brain" && <BrandBrainWorkspace onSendToCraft={sendToCraft} />}
        {currentMode === "templates" && !showCraftStart && craftView === "studio" && <CraftStudio seed={studioSeed} onConsumeSeed={() => setStudioSeed(null)} onLegacy={() => setCraftView("legacy")} />}
        {currentMode === "templates" && !showCraftStart && craftView === "legacy" && <TemplatesWorkspace seedPrompt={craftSeedPrompt} seedImage={craftSeedImage} autoRun={craftAutoRun} onConsumeSeed={() => { setCraftSeedPrompt(null); setCraftSeedImage(null); }} />}
        {currentMode === "landing-page" && <LandingPageWorkspace />}
        {currentMode === "shaun-thumbnails" && <ShaunWorkspace />}
        {currentMode === "content-army" && <ContentArmyWorkspace />}
        {currentMode === "did-you-know" && <DidYouKnowWorkspace />}
        {currentMode === "spotlight-sessions" && <SpotlightSessionsWorkspace />}
        {currentMode === "release-radar" && <ReleaseRadarWorkspace />}
        {currentMode === "zoom-backgrounds" && <ZoomWorkspace />}
        {currentMode === "swoosh-backgrounds" && <SwooshBackgroundWorkspace />}
        
        {currentMode === "bizdev-templates" && <BizDevWorkspace />}
        {currentMode === "super-promo" && <SuperPromo2Workspace />}
        {currentMode === "master-class" && <MasterClassWorkspace />}
        {currentMode === "brand-directory" && (brandMode === "levelup26" ? <LevelUpBrandDirectoryWorkspace /> : <BrandDirectoryWorkspace />)}
        {currentMode === "settings" && <SettingsWorkspace />}

        {currentMode === "events" && <EventsWorkspace />}
        {currentMode === "highly-cutout" && <HighlyCutoutWorkspace />}
        {currentMode === "email-templates" && <EmailTemplatesWorkspace />}
        {currentMode === "feature-requests" && <FeatureRequestsWorkspace />}
        {currentMode === "growth-flywheel" && <GrowthFlywheelWorkspace />}

        {currentMode === "affiliate-leaderboard" && <LeaderBoardWorkspace />}
        {currentMode === "affiliate-partner-hero" && <PartnerHeroWorkspace />}
        {currentMode === "affiliate-blurb" && <AffiliateBlurbWorkspace />}

        {currentMode === "certified-admin-graphics" && <CertifiedAdminWorkspace />}

        {currentMode === "image-library" && <LevelUpImageLibraryWorkspace />}
        {currentMode === "social-composer" && <LevelUpFigmaWorkspace category="speaker" social />}
        {currentMode === "lu26-speakers" && <LevelUpFigmaWorkspace category="speaker" />}
        {currentMode === "lu26-emails" && <LevelUpFigmaWorkspace category="email" />}
        {currentMode === "lu26-community" && <LevelUpFigmaWorkspace category="community" />}
        {currentMode === "lu26-covers" && <LevelUpFigmaWorkspace category="cover" />}

        {currentMode === "summer-sun-drunk" && <SummerOfAiWorkspace themeId="sun-drunk" section={summerSection} />}
        {currentMode === "summer-electric" && <SummerOfAiWorkspace themeId="electric" section={summerSection} />}
        {currentMode === "summer-feral" && <SummerOfAiWorkspace themeId="feral" section={summerSection} />}
      </main>
      {showIntro && brandMode === "highlevel" && (
        <WelcomeIntro onDismiss={() => setShowIntro(false)} />
      )}
    </div>
  );
}

export default function BrandEngine() {
  const parseHash = () => {
    const h = window.location.hash.replace("#", "");
    return VALID_MODES.includes(h) && h !== "home" ? h : "templates";
  };
  const [currentMode, _setCurrentMode] = useState(() => parseHash());
  const [summerSection, setSummerSection] = useState<SummerSection>("emailers");
  const setCurrentMode = (mode: string) => {
    // Shared sessions span brand modes. Loading one must reveal its real builder,
    // rather than letting the brand-specific default redirect replace it.
    if (SESSIONS_SUPPORTED_MODES.includes(mode)) {
      setBrandMode(mode.startsWith("summer-") ? "summer-of-ai" : mode.startsWith("lu26-") || mode === "social-composer" ? "levelup26" : "highlevel");
    }
    _setCurrentMode(mode);
    window.location.hash = mode === "home" ? "" : mode;
  };

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [craftSeedPrompt, setCraftSeedPrompt] = useState<string | null>(null);
  const [brandMode, setBrandMode] = useBrandMode();
  const [showIntro, setShowIntro] = useState(false); // welcome splash removed 8 Dec
  
  useEffect(() => {
    const onReplay = () => setShowIntro(true);
    window.addEventListener("brand-engine:replay-intro", onReplay);
    return () => window.removeEventListener("brand-engine:replay-intro", onReplay);
  }, []);

  const [craftAutoRun, setCraftAutoRun] = useState(false);
  const sendToCraft = (prompt: string, autoRun = false) => {
    setCraftAutoRun(autoRun);
    setCraftSeedPrompt(prompt);
    setCurrentMode("templates");
  };

  const activeTheme = BRAND_THEMES[brandMode];
  // Expose the active brand theme as CSS variables on the root container so
  // every surface (sidebar chips, focus rings, accents in shared components)
  // can opt into the live brand palette via var(--brand-*) without each
  // component having to import the theme object.
  const themeVars: React.CSSProperties = {
    // background comes from the light shell (ui-light.css)
    ['--brand-primary' as never]: activeTheme.primary,
    ['--brand-accent' as never]: activeTheme.accent,
    ['--brand-cta' as never]: activeTheme.cta,
    ['--brand-bg-deep' as never]: activeTheme.bgDeep,
    ['--brand-bg-panel' as never]: activeTheme.bgPanel,
    ['--brand-font-heading' as never]: activeTheme.fontHeading,
    ['--brand-font-body' as never]: activeTheme.fontBody,
  };

  const { userId, isLoaded } = useAuth();

  return (
    <SessionProvider 
      userId={userId ?? null} 
      authLoading={!isLoaded} 
      workspaceType={currentMode} 
      supportedWorkspaces={SESSIONS_SUPPORTED_MODES} 
      onWorkspaceChange={setCurrentMode}
    >
      <BrandEngineInner
        currentMode={currentMode}
        summerSection={summerSection}
        setSummerSection={setSummerSection}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        craftSeedPrompt={craftSeedPrompt}
        craftAutoRun={craftAutoRun}
        sendToCraft={sendToCraft}
        setCraftSeedPrompt={setCraftSeedPrompt}
        brandMode={brandMode}
        showIntro={showIntro}
        setShowIntro={setShowIntro}
        themeVars={themeVars}
      />
    </SessionProvider>
  );
}
