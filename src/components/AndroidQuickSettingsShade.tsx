import React from "react";

export interface AndroidQuickSettingsShadeProps {
  [key: string]: unknown;
}

export const AndroidQuickSettingsShade: React.FC<AndroidQuickSettingsShadeProps> = () => {
  return (
    <div className="p-4 text-sm">
      <span>AndroidQuickSettingsShade</span>
    </div>
  );
};

export default AndroidQuickSettingsShade;
