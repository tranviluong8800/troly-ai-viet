import React from "react";

export interface AndroidSourceModalProps {
  [key: string]: unknown;
}

export const AndroidSourceModal: React.FC<AndroidSourceModalProps> = () => {
  return (
    <div className="p-4 text-sm">
      <span>AndroidSourceModal</span>
    </div>
  );
};

export default AndroidSourceModal;
