import React from "react";
import { Sparkles } from "lucide-react";
import { SmartSuggestionItem } from "../utils/smartSuggestions";

interface SmartSuggestionsBarProps {
  suggestions: SmartSuggestionItem[];
  onSelectCommand: (command: string) => void;
  disabled?: boolean;
}

export const SmartSuggestionsBar: React.FC<SmartSuggestionsBarProps> = ({
  suggestions,
  onSelectCommand,
  disabled = false,
}) => {
  if (!suggestions || suggestions.length === 0) return null;

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center gap-1.5 px-1 text-[11px] font-medium text-white/60">
        <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
        <span>Gợi ý lệnh nhanh</span>
      </div>
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {suggestions.map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelectCommand(item.command)}
            className="group shrink-0 flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-left text-xs text-white backdrop-blur-md transition hover:border-cyan-300/50 hover:bg-white/15 active:scale-[0.98] disabled:opacity-50"
          >
            <span className="font-medium text-white group-hover:text-cyan-200">
              {item.command}
            </span>
            <span className="rounded-full bg-cyan-400/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
              {item.badge}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
