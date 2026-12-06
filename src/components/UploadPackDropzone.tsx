"use client";

import { useState, useRef, useEffect } from "react";
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  X,
  Loader2,
  Sparkles,
  KeyRound,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Cpu,
  ScanLine,
  ShieldCheck,
  DatabaseZap,
} from "lucide-react";

interface UploadPackDropzoneProps {
  geminiConfigured: boolean;
  defaultModel: string;
  onSuccess: (tenderId: string) => void;
}

const PROCESSING_STAGES = [
  {
    id: 0,
    title: "Pack Ingestion & OCR",
    subtitle: "Reading PDFs, rotated scans, drawings, and Excel BOQs",
    icon: ScanLine,
  },
  {
    id: 1,
    title: "Pass 1 · Document Triage",
    subtitle: "Mapping corrigenda, order of precedence & annexures",
    icon: Cpu,
  },
  {
    id: 2,
    title: "Pass 2 · Hydraulic & Bid Extraction",
    subtitle: "Normalizing SI pump duties, MOC, motor specs & risks",
    icon: Sparkles,
  },
  {
    id: 3,
    title: "Validation & Persistence",
    subtitle: "Verifying schema integrity & saving structured report",
    icon: DatabaseZap,
  },
];

function getFileIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    return <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />;
  }
  if (
    lower.endsWith(".png") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".webp")
  ) {
    return <ImageIcon className="w-4 h-4 text-purple-600 shrink-0" />;
  }
  return <FileText className="w-4 h-4 text-rose-600 shrink-0" />;
}

export function UploadPackDropzone({
  geminiConfigured,
  defaultModel,
  onSuccess,
}: UploadPackDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [packName, setPackName] = useState("");
  const [customApiKey, setCustomApiKey] = useState("");
  const [selectedModel, setSelectedModel] = useState(
    defaultModel || "gemini-3.0-flash"
  );
  const [showAdvanced, setShowAdvanced] = useState(!geminiConfigured);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uploading) {
      setElapsedSec(0);
      setActiveStage(0);
      return;
    }

    const start = Date.now();
    const interval = setInterval(() => {
      const sec = Math.floor((Date.now() - start) / 1000);
      setElapsedSec(sec);
      if (sec >= 22) setActiveStage(3);
      else if (sec >= 10) setActiveStage(2);
      else if (sec >= 4) setActiveStage(1);
      else setActiveStage(0);
    }, 500);

    return () => clearInterval(interval);
  }, [uploading]);

  function addFiles(newList: FileList | null) {
    if (!newList) return;
    setError(null);
    const incoming = Array.from(newList);
    setFiles((prev) => {
      const existingNames = new Set(prev.map((f) => f.name));
      const unique = incoming.filter((f) => !existingNames.has(f.name));
      return [...prev, ...unique];
    });
  }

  function removeFile(name: string) {
    setFiles((prev) => prev.filter((f) => f.name !== name));
  }

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (files.length === 0) {
      setError("Please add at least one tender file (PDF, Excel, or Image).");
      return;
    }
    if (!geminiConfigured && !customApiKey.trim()) {
      setShowAdvanced(true);
      setError(
        "Gemini API key is not set in .env.local. Paste your Gemini API key below to run extraction."
      );
      return;
    }

    setError(null);
    setUploading(true);
    setActiveStage(0);

    try {
      const formData = new FormData();
      for (const f of files) {
        formData.append("files", f);
      }
      if (packName.trim()) formData.append("packName", packName.trim());
      if (customApiKey.trim()) formData.append("apiKey", customApiKey.trim());
      if (selectedModel.trim()) formData.append("model", selectedModel.trim());

      const res = await fetch("/api/tenders", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to analyze tender pack.");
        return;
      }

      setFiles([]);
      setPackName("");
      onSuccess(data.tender.tenderId);
    } catch {
      setError("Network or server timeout while analyzing tender pack.");
    } finally {
      setUploading(false);
    }
  }

  const totalSizeMb = (
    files.reduce((sum, f) => sum + f.size, 0) /
    (1024 * 1024)
  ).toFixed(2);

  return (
    <form
      onSubmit={handleAnalyze}
      className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden"
    >
      {/* Top Header Strip */}
      <div className="px-6 py-5 bg-gradient-to-r from-slate-950 via-slate-900 to-brand-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-300 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            AI Extraction Pipeline
          </div>
          <h2 className="text-lg font-bold tracking-tight">
            Upload New Tender Pack
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Drop all files of one tender together (PDFs, scanned annexures,
            drawings, and Excel BOQs).
          </p>
        </div>

        {files.length > 0 && (
          <div className="flex items-center gap-2 self-start sm:self-center">
            <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-200">
              {files.length} file{files.length > 1 ? "s" : ""} · {totalSizeMb} MB
            </span>
          </div>
        )}
      </div>

      <div className="p-6">
        {uploading ? (
          /* Animated AI Processing Pipeline View */
          <div className="relative rounded-2xl bg-slate-950 text-white p-6 sm:p-8 overflow-hidden border border-cyan-500/30 shadow-inner">
            <div className="pointer-events-none absolute inset-0 bg-cyber-grid opacity-70" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-cyan-400/20 to-transparent animate-scan-beam" />

            <div className="relative z-10 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center">
                    <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Analyzing {files.length} Tender Document
                      {files.length > 1 ? "s" : ""}...
                    </h3>
                    <p className="text-xs text-cyan-300/90 font-mono">
                      Model: {selectedModel} · Two-pass cross-reference engine
                    </p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 font-mono text-xs text-cyan-300 self-start">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                  Elapsed: {String(elapsedSec).padStart(2, "0")}s
                </div>
              </div>

              {/* Shimmer Progress Bar */}
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden relative">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 via-cyan-400 to-emerald-400 transition-all duration-700"
                  style={{
                    width: `${Math.min(94, (activeStage + 1) * 23)}%`,
                  }}
                />
                <div className="absolute inset-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
              </div>

              {/* 4-Stage Pipeline Stepper */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {PROCESSING_STAGES.map((stage, idx) => {
                  const Icon = stage.icon;
                  const isDone = idx < activeStage;
                  const isActive = idx === activeStage;
                  return (
                    <div
                      key={stage.id}
                      className={`rounded-xl p-3.5 border transition-all duration-500 ${
                        isActive
                          ? "bg-cyan-500/15 border-cyan-400/60 shadow-[0_0_24px_-6px_rgba(34,211,238,0.45)]"
                          : isDone
                            ? "bg-emerald-500/10 border-emerald-400/30"
                            : "bg-white/[0.03] border-white/10 opacity-55"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div
                          className={`p-1.5 rounded-lg ${
                            isActive
                              ? "bg-cyan-400/20 text-cyan-300"
                              : isDone
                                ? "bg-emerald-400/20 text-emerald-300"
                                : "bg-white/10 text-slate-400"
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Icon
                              className={`w-4 h-4 ${isActive ? "animate-pulse" : ""}`}
                            />
                          )}
                        </div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                          {isDone ? "Done" : isActive ? "Running" : "Queued"}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-white">
                        {stage.title}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                        {stage.subtitle}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Applying zero-fabrication rules &amp; checking for
                  reference-only equipment traps.
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* Interactive Dropzone */
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            className={`group cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
              dragging
                ? "border-cyan-500 bg-cyan-50/60 scale-[1.005]"
                : "border-slate-300 hover:border-brand-500 hover:bg-slate-50/90"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".pdf,.xlsx,.xls,.png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
            />
            <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-100 text-brand-600 flex items-center justify-center mx-auto mb-3 group-hover:scale-105 group-hover:bg-brand-100 transition-all">
              <UploadCloud className="w-7 h-7" />
            </div>
            <p className="text-sm font-semibold text-slate-900">
              Drag &amp; drop your tender files here, or{" "}
              <span className="text-brand-600 underline decoration-brand-300 underline-offset-2">
                browse files
              </span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Supports digital &amp; rotated/scanned PDFs, Excel (.xlsx/.xls),
              and Engineering Drawings (.png, .jpg)
            </p>
          </div>
        )}

        {/* Selected file chips */}
        {files.length > 0 && !uploading && (
          <div className="mt-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                Files Ready in Pack ({files.length})
              </span>
              <button
                type="button"
                onClick={() => setFiles([])}
                className="text-xs font-medium text-slate-500 hover:text-rose-600 transition"
              >
                Clear all
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
              {files.map((file) => (
                <div
                  key={file.name}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs hover:border-slate-300 transition"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {getFileIcon(file.name)}
                    <span className="truncate font-medium text-slate-800">
                      {file.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-slate-400 font-mono">
                      {Math.max(1, Math.round(file.size / 1024))} KB
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFile(file.name)}
                      className="text-slate-400 hover:text-rose-600 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Optional Pack Label & Advanced Settings */}
        {!uploading && (
          <>
            <div className="mt-5 grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tender / Pack Label (Optional)
                </label>
                <input
                  type="text"
                  value={packName}
                  onChange={(e) => setPackName(e.target.value)}
                  placeholder="Auto-detected from tender if left blank"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 py-2.5 px-3 rounded-xl hover:bg-slate-100 transition"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  AI Model &amp; API Key Options
                  {showAdvanced ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {showAdvanced && (
              <div className="mt-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Gemini API Key{" "}
                    {geminiConfigured
                      ? "(Optional — configured in .env.local)"
                      : "(Required — not found in .env.local)"}
                  </label>
                  <input
                    type="password"
                    value={customApiKey}
                    onChange={(e) => setCustomApiKey(e.target.value)}
                    placeholder={
                      geminiConfigured
                        ? "Using server GEMINI_API_KEY"
                        : "Paste your AIza... Gemini API key"
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Gemini Model
                  </label>
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="gemini-3.0-flash">
                      gemini-3.0-flash (Recommended, multimodal reasoning)
                    </option>
                    <option value="gemini-3.5-flash-lite">
                      gemini-3.5-flash-lite (Fast, lightweight multimodal)
                    </option>
                    <option value="gemini-2.5-flash">
                      gemini-2.5-flash (Legacy accounts only)
                    </option>
                  </select>
                </div>
              </div>
            )}
          </>
        )}

        {error && (
          <div className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {!uploading && (
          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Extracts pump duties, normalized SI units, corrigenda, and
              critical bid terms.
            </p>

            <button
              type="submit"
              disabled={files.length === 0}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-cyan-600 hover:from-brand-700 hover:to-cyan-700 text-white text-sm font-semibold shadow-md shadow-brand-600/20 transition-all inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:shadow-none"
            >
              <Sparkles className="w-4 h-4" />
              Extract Tender Requirements
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
