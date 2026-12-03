import React, { useState } from "react";
import { Check, Copy, Download, X } from "lucide-react";
import { ANDROID_SOURCE_FILES } from "../data/androidSourceFiles";
import { GlassCode3D } from "./GlassIcons3D";

interface AndroidSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AndroidSourceModal: React.FC<AndroidSourceModalProps> = ({ isOpen, onClose }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentFile = ANDROID_SOURCE_FILES[selectedIndex];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentFile.code);
      setCopiedPath(currentFile.path);
      setTimeout(() => setCopiedPath(null), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const handleDownloadAll = () => {
    const bundle = ANDROID_SOURCE_FILES.map(
      (f) => `// ==========================================\n// FILE: ${f.path}\n// ${f.description}\n// ==========================================\n\n${f.code}\n\n`
    ).join("\n");
    const blob = new Blob([bundle], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "TroLyAI_Android_Kotlin_Capacitor_Source.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-3xl bg-[#140A35] border border-white/25 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/15">
          <div className="flex items-center gap-3 min-w-0">
            <GlassCode3D size={28} />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">
                Mã Nguồn Android Native (Kotlin + Capacitor)
              </h2>
              <p className="text-xs text-white/70 truncate">
                Đầy đủ Manifest, QuickTile, ForegroundService, NotificationListener, Thời tiết & GitHub Build APK
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadAll}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-violet-950 text-xs font-bold hover:bg-white/90 cursor-pointer"
            >
              <Download size={14} />
              Tải toàn bộ
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ mã nguồn"
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-white/15 p-3 space-y-1.5 overflow-y-auto">
            {ANDROID_SOURCE_FILES.map((file, idx) => {
              const active = idx === selectedIndex;
              const shortName = file.path.split("/").pop();
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                    active
                      ? "bg-white text-violet-950 border-white shadow-md"
                      : "bg-white/5 text-white/85 border-white/10 hover:bg-white/10"
                  }`}
                >
                  <div className="text-xs font-bold font-mono-tabular truncate">{shortName}</div>
                  <div className="text-[11px] opacity-75 truncate mt-0.5">{file.path}</div>
                </button>
              );
            })}
          </div>

          <div className="md:col-span-8 flex flex-col min-h-0 bg-[#0B061E]">
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
              <p className="text-xs text-white/80 leading-relaxed">{currentFile.description}</p>
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[36px] shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer"
              >
                {copiedPath === currentFile.path ? <Check size={14} /> : <Copy size={14} />}
                {copiedPath === currentFile.path ? "Đã chép" : "Sao chép"}
              </button>
            </div>
            <pre className="flex-1 p-4 overflow-auto text-xs font-mono-tabular text-blue-100 leading-relaxed">
              <code>{currentFile.code}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
