import { Menu, Loader2 } from "lucide-react";
import { useAuth } from "@clerk/react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useSessions } from "@/components/brand/sessions/SessionProvider";
import { useToast } from "@/hooks/use-toast";
import type { ReactNode } from "react";
import { findTool, groupOf } from "./navConfig";
import { useBrandMode } from "./brandModeStore";

interface ToolbarProps {
  onMenuToggle?: () => void;
  /** Active workspace id, shown as the page title. */
  mode?: string;
  /** Session save controls for the active workspace. */
  sessionSlot?: ReactNode;
}

export function Toolbar({ onMenuToggle, mode, sessionSlot }: ToolbarProps) {
  const tool = mode ? findTool(mode) : undefined;
  const [brandMode] = useBrandMode();
  const eyebrow = mode ? groupOf(mode, brandMode) : undefined;
  const { isSignedIn, isLoaded } = useAuth();
  const [, setLocation] = useLocation();
  const { prepareSignIn } = useSessions();
  const { toast } = useToast();

  const handleSignIn = async () => {
    try {
      if (!isSignedIn) {
        await prepareSignIn();
      }
      setLocation("/sign-in");
    } catch (e: any) {
      toast({
        title: "Cannot preserve draft",
        description: e.message || "Failed to save draft locally. Ensure you have enough storage.",
        variant: "destructive",
      });
    }
  };

  const handleSignUp = async () => {
    try {
      if (!isSignedIn) {
        await prepareSignIn();
      }
      setLocation("/sign-up");
    } catch (e: any) {
      toast({
        title: "Cannot preserve draft",
        description: e.message || "Failed to save draft locally. Ensure you have enough storage.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="ui-bar">
      <button
        onClick={onMenuToggle}
        aria-label="Open navigation"
        className="md:hidden flex items-center justify-center w-[34px] h-[34px] rounded-[10px] text-[var(--mu)] hover:bg-[rgba(11,18,32,.05)] cursor-pointer"
      >
        <Menu className="w-[18px] h-[18px]" />
      </button>
      {tool && (
        <div className="min-w-0 ui-head">
          {eyebrow && <small>{eyebrow}</small>}
          <h1>{tool.label}</h1>
        </div>
      )}
      <div className="flex items-center gap-2 ml-auto shrink-0">
        {sessionSlot}
        {!isLoaded ? (
          <Loader2 className="w-4 h-4 text-[var(--mu2)] animate-spin" />
        ) : !isSignedIn ? (
          <>
            <Button variant="ghost" onClick={handleSignIn} className="h-9 px-4 rounded-[10px] text-[var(--tx)] font-semibold">Sign in</Button>
            <Button onClick={handleSignUp} className="h-9 px-4 rounded-[10px] bg-[var(--nv)] text-white font-semibold hover:opacity-90">Sign up</Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
