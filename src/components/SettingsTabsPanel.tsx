import React from "react";

export interface SettingsTabsPanelProps {
  [key: string]: unknown;
}

export const SettingsTabsPanel: React.FC<SettingsTabsPanelProps> = () => {
  return (
    <div className="p-4 text-sm">
      <span>SettingsTabsPanel</span>
    </div>
  );
};

export default SettingsTabsPanel;
