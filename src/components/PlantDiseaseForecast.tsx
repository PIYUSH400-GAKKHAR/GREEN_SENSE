/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle2, 
  Activity, 
  HeartPulse, 
  Sparkles, 
  RefreshCw, 
  AlertCircle,
  ChevronDown,
  Stethoscope
} from "lucide-react";
import { DiseaseForecast, DiseaseRiskItem, GardenPlant } from "../types";

interface PlantDiseaseForecastProps {
  plant: GardenPlant;
  onSaveDiseaseReport?: (plantId: string, report: DiseaseForecast) => void;
}

// Fallback intelligent generator for older plants in garden that don't have disease forecast yet
function getFallbackForecast(plant: GardenPlant): DiseaseForecast {
  const commonName = plant.plantInfo.commonName?.toLowerCase() || "";
  const watering = plant.plantInfo.care?.watering?.toLowerCase() || "";
  const isSucculent = commonName.includes("cactus") || commonName.includes("succulent") || commonName.includes("aloe") || commonName.includes("snake");

  const diseases: DiseaseRiskItem[] = [
    {
      name: "Root Rot (Fungal Decay)",
      chance: isSucculent ? "High (70% chance)" : "Moderate (45% chance)",
      riskLevel: isSucculent ? "High" : "Moderate",
      trigger: "Soil remaining waterlogged for multiple days without adequate pot drainage holes or air circulation.",
      symptoms: [
        "Yellowing lower leaves that feel soft or translucent",
        "Base of stem becomes mushy or dark brown/black",
        "Musty or swampy odor emerging from potting mix",
        "Plant wilts even though the soil is wet"
      ],
      prevention: "Allow top 2 inches of soil to dry out between waterings. Always discard water collected in the drip saucer after 15 minutes.",
      cure: "Unpot immediately, inspect roots, trim off brown mushy roots with sterile shears, repot in fresh airy potting mix with perlite."
    },
    {
      name: "Powdery Mildew & Foliar Fungal Spot",
      chance: "Moderate (35% chance)",
      riskLevel: "Moderate",
      trigger: "High humidity combined with stagnant indoor air, or water droplets remaining overnight on foliage.",
      symptoms: [
        "Chalky white dust-like powder on leaf surfaces",
        "Curling or distorted new leaf tips",
        "Small circular brown spots with faint yellow halos"
      ],
      prevention: "Water strictly at the soil base rather than overhead. Ensure gentle room airflow and avoid clustering plants too tightly.",
      cure: "Prune heavily affected leaves and wipe remaining foliage with a diluted neem oil or baking soda spray (1 tsp per quart of water)."
    },
    {
      name: "Spider Mites & Sap-Sucking Pests",
      chance: "Moderate (30% chance)",
      riskLevel: "Moderate",
      trigger: "Warm, dry indoor heating environments with low ambient humidity (<40%).",
      symptoms: [
        "Fine silky webbing underneath leaf joints",
        "Tiny yellow or silver stippling dots across leaves",
        "Leaves losing vibrancy and dropping prematurely"
      ],
      prevention: "Mist surrounding air or use a pebble tray to maintain 50%+ humidity. Periodically rinse foliage with lukewarm water.",
      cure: "Spray thoroughly with organic insecticidal soap or neem oil solution, paying special attention to leaf undersides every 5 days."
    }
  ];

  return {
    overallRisk: isSucculent ? "Moderate" : "Moderate",
    riskSummary: `${plant.plantInfo.commonName || "This plant"} has susceptibility to root diseases if moisture builds up, as well as dry-air foliar pests during warm seasons.`,
    diseases,
    preventativeChecklist: [
      "Check soil moisture with your finger before each watering cycle",
      "Ensure drainage holes are completely unobstructed",
      "Wipe dust off leaves once a month to support natural pest resistance",
      "Isolate immediately if strange spots or webbings are spotted"
    ]
  };
}

const COMMON_SYMPTOMS_LIST = [
  "Yellowing lower leaves",
  "Brown or crispy leaf tips",
  "Mushy or soft stems",
  "White powdery coating",
  "Dark spots with yellow rings",
  "Drooping despite wet soil",
  "Fine webbing on stems",
  "Stunted new growth"
];

export const PlantDiseaseForecast: React.FC<PlantDiseaseForecastProps> = ({
  plant,
  onSaveDiseaseReport
}) => {
  const activeReport = plant.customDiseaseReport || plant.plantInfo.diseaseForecast || getFallbackForecast(plant);
  
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [customSymptomInput, setCustomSymptomInput] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [showDiagnosticForm, setShowDiagnosticForm] = useState(false);
  const [expandedDisease, setExpandedDisease] = useState<string | null>(activeReport.diseases[0]?.name || null);

  const toggleSymptom = (sym: string) => {
    if (selectedSymptoms.includes(sym)) {
      setSelectedSymptoms(selectedSymptoms.filter((s) => s !== sym));
    } else {
      setSelectedSymptoms([...selectedSymptoms, sym]);
    }
  };

  const handleRunDiagnosis = async () => {
    setIsScanning(true);
    setScanError(null);

    const daysAgo = plant.lastWatered 
      ? Math.max(0, Math.floor((Date.now() - plant.lastWatered) / (1000 * 60 * 60 * 24)))
      : null;

    const allSymptoms = [...selectedSymptoms];
    if (customSymptomInput.trim()) {
      allSymptoms.push(customSymptomInput.trim());
    }

    try {
      const res = await fetch("/api/check-disease", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plantName: plant.customName || plant.plantInfo.commonName,
          scientificName: plant.plantInfo.scientificName,
          care: plant.plantInfo.care,
          lastWateredDaysAgo: daysAgo,
          observedSymptoms: allSymptoms.join("; "),
          environmentNotes: plant.notes,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to run disease analysis");
      }

      const data: DiseaseForecast = await res.json();
      data.lastCheckedAt = Date.now();
      
      if (onSaveDiseaseReport) {
        onSaveDiseaseReport(plant.id, data);
      }
      setShowDiagnosticForm(false);
      if (data.diseases && data.diseases.length > 0) {
        setExpandedDisease(data.diseases[0].name);
      }
    } catch (err) {
      console.error("Diagnosis error:", err);
      setScanError("Could not complete AI health assessment. Please try again.");
    } finally {
      setIsScanning(false);
    }
  };

  const getRiskBadge = (level: string) => {
    const l = level.toLowerCase();
    if (l.includes("high")) {
      return {
        bg: "bg-red-500/10 text-red-700 border-red-200",
        pill: "bg-red-600 text-white",
        icon: <AlertTriangle size={15} className="text-red-600 shrink-0" />,
        label: "High Chance / Vulnerability"
      };
    }
    if (l.includes("mod") || l.includes("med")) {
      return {
        bg: "bg-amber-500/10 text-amber-800 border-amber-200",
        pill: "bg-amber-600 text-white",
        icon: <ShieldAlert size={15} className="text-amber-600 shrink-0" />,
        label: "Moderate Chance"
      };
    }
    return {
      bg: "bg-emerald-500/10 text-emerald-800 border-emerald-200",
      pill: "bg-emerald-600 text-white",
      icon: <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />,
      label: "Low Chance / Hardy"
    };
  };

  const overallBadge = getRiskBadge(activeReport.overallRisk);

  return (
    <div className="space-y-6" id={`disease-forecast-${plant.id}`}>
      {/* Top Main Risk Banner */}
      <div className={`rounded-3xl p-6 border transition-colors duration-200 ${overallBadge.bg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/[0.06]">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-white rounded-2xl border border-black/[0.06] shadow-xs">
              <HeartPulse size={22} className="text-red-600" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#5c6d62]">
                  Botanical Disease &amp; Health Risk Forecast
                </span>
                <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${overallBadge.pill}`}>
                  {activeReport.overallRisk} Risk
                </span>
              </div>
              <h3 className="text-xl md:text-2xl font-display font-bold text-[#1e2d24] mt-0.5">
                Disease Susceptibility for {plant.customName}
              </h3>
            </div>
          </div>

          <button
            onClick={() => setShowDiagnosticForm(!showDiagnosticForm)}
            className="self-start sm:self-auto px-4 py-2.5 rounded-full text-xs font-semibold bg-[#233329] text-white hover:bg-[#314539] transition-all duration-150 active:scale-[0.985] flex items-center gap-2 shadow-sm shrink-0 cursor-pointer"
          >
            <Stethoscope size={14} />
            {showDiagnosticForm ? "Hide Symptom Checker" : "Check Impending Symptoms"}
          </button>
        </div>

        <p className="text-sm mt-3.5 text-[#3c4c42] leading-relaxed">
          {activeReport.riskSummary}
        </p>

        {activeReport.urgentWarning && (
          <div className="mt-3.5 p-3.5 bg-red-100/80 border border-red-200 text-red-900 rounded-2xl text-xs flex items-start gap-2.5">
            <AlertTriangle size={16} className="shrink-0 text-red-600 mt-0.5" />
            <span className="leading-relaxed">
              <strong>Urgent Alert:</strong> {activeReport.urgentWarning}
            </span>
          </div>
        )}
      </div>

      {/* Interactive Symptom & Impending Disease Diagnostic Form */}
      <AnimatePresence initial={false}>
        {showDiagnosticForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="glass-card rounded-3xl p-6 border-emerald-700/20 bg-white/95 space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles size={17} className="text-emerald-700" />
                <h4 className="font-semibold text-sm text-[#1e2d24]">
                  Is something wrong with your plant? Select signs to predict impending disease
                </h4>
              </div>
              <p className="text-xs text-[#5c6d62] leading-relaxed">
                Select any symptoms you observe on leaves, stems, or soil. Our AI pathologist will forecast which specific disease is likely to develop and how to stop it immediately.
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {COMMON_SYMPTOMS_LIST.map((sym) => {
                  const isSelected = selectedSymptoms.includes(sym);
                  return (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => toggleSymptom(sym)}
                      className={`text-xs px-3.5 py-1.5 rounded-xl font-medium border transition-all duration-150 cursor-pointer active:scale-[0.98] ${
                        isSelected
                          ? "bg-[#233329] text-white border-[#233329] shadow-xs"
                          : "bg-[#f6f9f4] text-[#3c4c42] border-[#dce5d9] hover:border-emerald-400/70 hover:bg-emerald-50/60"
                      }`}
                    >
                      {isSelected ? "✓ " : "+ "}
                      {sym}
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#4a5a4f] block mb-1.5">
                  Other observations (e.g. recent repotting, moved indoors, over-fertilized):
                </label>
                <input
                  type="text"
                  value={customSymptomInput}
                  onChange={(e) => setCustomSymptomInput(e.target.value)}
                  placeholder="Type any other symptoms or environmental changes..."
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#d5dfd2] bg-[#fafcf9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600 transition-all duration-150"
                />
              </div>

              {scanError && (
                <p className="text-xs text-red-600 flex items-center gap-1.5">
                  <AlertCircle size={14} /> {scanError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#edf1eb]">
                <button
                  type="button"
                  onClick={() => setShowDiagnosticForm(false)}
                  className="text-xs px-4 py-2 rounded-full text-[#5c6d62] hover:bg-[#eff4ed] transition-colors duration-150 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRunDiagnosis}
                  disabled={isScanning}
                  className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-full flex items-center gap-2 shadow-sm transition-all duration-150 active:scale-[0.985] disabled:opacity-50 cursor-pointer"
                >
                  {isScanning ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      Analyzing Health &amp; Disease Prognosis...
                    </>
                  ) : (
                    <>
                      <Activity size={13} />
                      Predict Impending Disease Risk
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Disease Risk Forecast Breakdown: Which specific diseases are going to happen? */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#1e2d24]">
            <ShieldAlert size={18} className="text-amber-600" />
            <h4 className="font-bold text-base">
              Specific Diseases This Plant Is Prone To ({activeReport.diseases.length})
            </h4>
          </div>
          <span className="text-xs text-[#78877d]">Click a disease card to inspect triggers &amp; cure</span>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {activeReport.diseases.map((disease, idx) => {
            const isExpanded = expandedDisease === disease.name;
            const badge = getRiskBadge(disease.riskLevel);

            return (
              <div
                key={idx}
                className={`glass-card rounded-2xl overflow-hidden transition-all duration-200 ${
                  isExpanded
                    ? "border-emerald-600/45 shadow-[0_10px_26px_-10px_rgba(24,42,30,0.12)]"
                    : "hover:border-[#c3d3bf]"
                }`}
              >
                {/* Header Row */}
                <button
                  type="button"
                  onClick={() => setExpandedDisease(isExpanded ? null : disease.name)}
                  className="w-full text-left p-4 cursor-pointer flex items-center justify-between gap-3 bg-white/80 hover:bg-white transition-colors duration-150 select-none"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-xl bg-[#f3f6f1] border border-[#e3eae0] shrink-0">
                      {badge.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h5 className="font-display font-bold text-sm md:text-base text-[#1e2d24] truncate">
                          {disease.name}
                        </h5>
                        <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full ${badge.pill}`}>
                          {disease.chance}
                        </span>
                      </div>
                      <p className="text-xs text-[#64756a] truncate mt-0.5">
                        Trigger: {disease.trigger}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-emerald-700 font-semibold hidden md:inline">
                      {isExpanded ? "Collapse" : "View Protocol"}
                    </span>
                    <div
                      className={`p-1 text-[#68786d] transition-transform duration-200 ease-out ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    >
                      <ChevronDown size={16} />
                    </div>
                  </div>
                </button>

                {/* Expanded Details */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 pt-3 border-t border-[#ebf0e8] bg-[#fafcf9]/75 space-y-4 text-xs">
                        {/* Why it is going to happen */}
                        <div className="p-3.5 bg-amber-50/75 rounded-xl border border-amber-200/70">
                          <p className="font-semibold text-amber-950 uppercase tracking-wider text-[10px] mb-1">
                            Trigger Conditions
                          </p>
                          <p className="text-amber-900/90 leading-relaxed">
                            {disease.trigger}
                          </p>
                        </div>

                        {/* Symptoms checklist */}
                        <div>
                          <p className="font-semibold text-[#3d4d42] uppercase tracking-wider text-[10px] mb-2 flex items-center gap-1.5">
                            <AlertTriangle size={13} className="text-red-500" />
                            Early Warning Signs &amp; Symptoms to Spot
                          </p>
                          <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                            {disease.symptoms.map((sym, sIdx) => (
                              <li
                                key={sIdx}
                                className="flex items-start gap-2 bg-white/90 border border-[#e7ede4] p-2.5 rounded-xl text-[#3c4c42]"
                              >
                                <span className="text-red-500 font-bold leading-none mt-0.5">•</span>
                                <span className="leading-snug">{sym}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Prevention and Cure side by side */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                          <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-200/70">
                            <p className="font-semibold text-emerald-950 uppercase tracking-wider text-[10px] mb-1.5 flex items-center gap-1.5">
                              <CheckCircle2 size={13} className="text-emerald-600" />
                              How to Prevent It
                            </p>
                            <p className="text-emerald-900/90 leading-relaxed">
                              {disease.prevention}
                            </p>
                          </div>

                          <div className="p-3.5 bg-sky-50/70 rounded-xl border border-sky-200/70">
                            <p className="font-semibold text-sky-950 uppercase tracking-wider text-[10px] mb-1.5 flex items-center gap-1.5">
                              <Activity size={13} className="text-sky-600" />
                              Treatment &amp; Emergency Cure
                            </p>
                            <p className="text-sky-900/90 leading-relaxed">
                              {disease.cure}
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      {/* Actionable Preventative Checklist */}
      {activeReport.preventativeChecklist && activeReport.preventativeChecklist.length > 0 && (
        <div className="glass-card rounded-2xl p-5 border-emerald-200/80 bg-emerald-50/40">
          <div className="flex items-center gap-2 mb-3 text-emerald-950">
            <CheckCircle2 size={17} className="text-emerald-600" />
            <h4 className="font-bold text-sm">Actionable Protocol to Keep {plant.customName} Disease-Free</h4>
          </div>
          <ul className="space-y-2">
            {activeReport.preventativeChecklist.map((item, cIdx) => (
              <li key={cIdx} className="flex items-start gap-2.5 text-xs text-emerald-900/90 leading-relaxed">
                <span className="w-4 h-4 rounded-full bg-emerald-200/80 text-emerald-900 font-mono font-bold flex items-center justify-center shrink-0 text-[10px] mt-0.5 tabular-nums">
                  {cIdx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
