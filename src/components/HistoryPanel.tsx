import React from "react";

export interface HistoryPanelProps {
  [key: string]: unknown;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = () => {
  return (
    <div className="p-4 text-sm">
      <span>HistoryPanel</span>
    </div>
  );
};

export default HistoryPanel;
