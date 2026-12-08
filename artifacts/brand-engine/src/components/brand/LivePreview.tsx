import { type ReactNode } from "react";

interface LivePreviewProps {
  children: ReactNode;
  className?: string;
}

export function LivePreview({ children, className = "" }: LivePreviewProps) {
  return (
    <div className={`ui-stage-wrap flex-1 flex flex-col min-w-0 min-h-0 p-[20px] ${className}`}>

      <div className="ui-stage flex-1 min-h-0 flex items-center justify-center rounded-[18px] overflow-hidden bg-[rgba(255,255,255,0.015)] border border-[rgba(255,255,255,0.04)] relative">
        <div data-output="" className="flex justify-center items-center w-full h-full p-[28px]">
          {children}
        </div>
      </div>
    </div>
  );
}
