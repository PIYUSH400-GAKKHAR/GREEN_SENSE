/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Sprout, 
  Search, 
  Trash2, 
  Edit3, 
  Check, 
  X, 
  Calendar, 
  Droplets, 
  Eye, 
  Leaf, 
  Plus, 
  Clock, 
  Sun, 
  FileText,
  ShieldAlert,
  HeartPulse,
  Stethoscope,
  AlertTriangle,
  Activity,
  Cpu,
  Thermometer,
  Wind,
  MessageSquare,
  Waves
} from "lucide-react";
import { GardenPlant, DiseaseForecast, IoTTelemetry, LiveSupportMessage, AISuggestionItem } from "../types";
import { PlantCareDisplay } from "./PlantCareDisplay";
import { PlantDiseaseForecast } from "./PlantDiseaseForecast";
import { IoTPlantHub } from "./IoTPlantHub";

interface MyGardenProps {
  plants: GardenPlant[];
  onUpdatePlant: (id: string, customName: string, notes?: string) => void;
  onDeletePlant: (id: string) => void;
  onWaterPlant: (id: string) => void;
  onScanNewPlant: () => void;
  onSaveDiseaseReport?: (id: string, report: DiseaseForecast) => void;
  onUpdateTelemetry?: (id: string, telemetry: IoTTelemetry) => void;
  onUpdateChatHistory?: (id: string, history: LiveSupportMessage[]) => void;
  onUpdateSuggestions?: (id: string, suggestions: AISuggestionItem[]) => void;
}

export const MyGarden: React.FC<MyGardenProps> = ({
  plants,
  onUpdatePlant,
  onDeletePlant,
  onWaterPlant,
  onScanNewPlant,
  onSaveDiseaseReport,
  onUpdateTelemetry,
  onUpdateChatHistory,
  onUpdateSuggestions,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "name">("newest");
  const [selectedPlant, setSelectedPlant] = useState<GardenPlant | null>(null);
  const [modalTab, setModalTab] = useState<"iot" | "disease" | "care">("iot");
  const [editingPlantId, setEditingPlantId] = useState<string | null>(null);
  const [editNameInput, setEditNameInput] = useState("");
  const [editNotesInput, setEditNotesInput] = useState("");

  const filteredPlants = plants
    .filter((p) => {
      const q = searchQuery.toLowerCase();
      return (
        p.customName.toLowerCase().includes(q) ||
        p.plantInfo.commonName?.toLowerCase().includes(q) ||
        p.plantInfo.scientificName?.toLowerCase().includes(q) ||
        p.plantInfo.family?.toLowerCase().includes(q) ||
        p.notes?.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === "name") {
        return a.customName.localeCompare(b.customName);
      }
      return b.addedAt - a.addedAt;
    });

  const startEditing = (plant: GardenPlant) => {
    setEditingPlantId(plant.id);
    setEditNameInput(plant.customName);
    setEditNotesInput(plant.notes || "");
  };

  const saveEditing = (id: string) => {
    if (!editNameInput.trim()) return;
    onUpdatePlant(id, editNameInput.trim(), editNotesInput.trim() || undefined);
    if (selectedPlant && selectedPlant.id === id) {
      setSelectedPlant({
        ...selectedPlant,
        customName: editNameInput.trim(),
        notes: editNotesInput.trim() || undefined,
      });
    }
    setEditingPlantId(null);
  };

  const cancelEditing = () => {
    setEditingPlantId(null);
  };

  const formatLastWatered = (timestamp?: number) => {
    if (!timestamp) return "Not recorded";
    const diffHours = Math.floor((Date.now() - timestamp) / (1000 * 60 * 60));
    if (diffHours < 1) return "Watered just now";
    if (diffHours < 24) return `Watered ${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "Watered yesterday";
    return `Watered ${diffDays} days ago`;
  };

  const smoothEase = [0.16, 1, 0.3, 1] as const;

  return (
    <div className="space-y-8">
      {/* Controls Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3.5">
        {/* Search input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#78877d]" size={17} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by custom name, species, family..."
            className="w-full pl-11 pr-9 py-2.5 rounded-full glass-card focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600/60 text-sm text-[#1e2d24] placeholder:text-[#86948a] transition-all duration-150"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#78877d] hover:text-[#1e2d24] p-1 rounded-full hover:bg-[#edf2ea] transition-colors cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 justify-between md:justify-end">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "newest" | "name")}
            className="glass-card text-xs font-medium px-4 py-2.5 rounded-full focus:outline-none focus:ring-2 focus:ring-emerald-500/25 text-[#2d3a31] cursor-pointer transition-colors"
          >
            <option value="newest">Sort: Recently Added</option>
            <option value="name">Sort: Name (A-Z)</option>
          </select>

          <button
            onClick={onScanNewPlant}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#233329] text-white hover:bg-[#314539] transition-all duration-150 shadow-[0_6px_16px_-6px_rgba(24,42,30,0.4)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] shrink-0 cursor-pointer"
          >
            <Plus size={15} />
            Add New Plant
          </button>
        </div>
      </div>

      {/* Plants Grid or Empty State */}
      {plants.length === 0 ? (
        <div className="glass-card rounded-[2rem] p-12 text-center max-w-xl mx-auto space-y-6">
          <div className="w-22 h-22 bg-emerald-50 border border-emerald-200/70 rounded-2xl flex items-center justify-center mx-auto text-emerald-700">
            <Sprout size={40} className="stroke-[1.75]" />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-display font-bold text-[#1e2d24]">Your Garden is Empty</h3>
            <p className="text-[#5c6d62] text-sm max-w-md mx-auto leading-relaxed">
              Scan or upload a photo of any indoor or outdoor plant to identify it, give it a custom name, and save it to your personal garden collection.
            </p>
          </div>
          <button
            onClick={onScanNewPlant}
            className="bg-[#233329] text-white px-7 py-3 rounded-full text-sm font-medium inline-flex items-center gap-2 hover:bg-[#314539] transition-all duration-200 shadow-[0_8px_20px_-6px_rgba(24,42,30,0.35)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] cursor-pointer"
          >
            <Plus size={17} />
            Scan Your First Plant
          </button>
        </div>
      ) : filteredPlants.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center text-[#5c6d62]">
          <p className="text-base font-medium">No plants match &quot;{searchQuery}&quot;</p>
          <button
            onClick={() => setSearchQuery("")}
            className="mt-3 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredPlants.map((plant) => (
              <motion.div
                key={plant.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.24, ease: smoothEase }}
                className="glass-card interactive-card rounded-3xl overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  {/* Plant Image & Overlays */}
                  <div
                    onClick={() => {
                      setSelectedPlant(plant);
                      setModalTab("disease");
                    }}
                    className="relative aspect-[4/3] overflow-hidden bg-[#edf2ea] cursor-pointer"
                  >
                    <img
                      src={plant.image}
                      alt={plant.customName}
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-black/15" />

                    {/* Species Badge */}
                    <div className="absolute top-3 left-3 bg-white/92 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-semibold text-[#1e2d24] shadow-xs flex items-center gap-1.5 border border-white/60">
                      <Leaf size={12} className="text-emerald-600" />
                      <span className="truncate max-w-[140px]">{plant.plantInfo.commonName}</span>
                    </div>

                    {/* Quick Delete */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Remove "${plant.customName}" from your garden?`)) {
                          onDeletePlant(plant.id);
                        }
                      }}
                      className="absolute top-3 right-3 p-2 bg-black/40 hover:bg-red-600 text-white rounded-full backdrop-blur-sm transition-all duration-150 opacity-85 hover:opacity-100 cursor-pointer"
                      title="Delete plant"
                    >
                      <Trash2 size={14} />
                    </button>

                    {/* Bottom overlay with custom name */}
                    <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                      {editingPlantId === plant.id ? (
                        <div className="flex items-center gap-1.5 bg-white/95 p-1.5 rounded-xl shadow-lg" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="text"
                            value={editNameInput}
                            onChange={(e) => setEditNameInput(e.target.value)}
                            className="text-xs text-gray-900 font-semibold px-2 py-1 rounded-lg border border-emerald-300 w-full focus:outline-none"
                            placeholder="Custom Name"
                            autoFocus
                          />
                          <button
                            onClick={() => saveEditing(plant.id)}
                            className="p-1 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            onClick={cancelEditing}
                            className="p-1 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 cursor-pointer"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-display font-bold text-lg text-white drop-shadow-sm truncate">
                            {plant.customName}
                          </h4>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              startEditing(plant);
                            }}
                            className="p-1.5 rounded-lg bg-white/20 hover:bg-white/35 text-white transition-colors duration-150 cursor-pointer shrink-0"
                            title="Edit nickname"
                          >
                            <Edit3 size={13} />
                          </button>
                        </div>
                      )}
                      <p className="text-[11px] text-emerald-100/90 italic truncate drop-shadow-xs">
                        {plant.plantInfo.scientificName}
                      </p>
                    </div>
                  </div>

                  {/* Card Body & Quick Stats */}
                  <div className="p-4 md:p-5 space-y-3">
                    {/* Live IoT Sensors & SMART Hydration Strip */}
                    <div
                      onClick={() => {
                        setSelectedPlant(plant);
                        setModalTab("iot");
                      }}
                      className="p-3 bg-gradient-to-br from-[#13261c] via-[#1b3024] to-[#15241b] hover:from-[#173023] hover:to-[#1b3024] text-white rounded-2xl border border-emerald-700/35 transition-all duration-200 cursor-pointer shadow-xs group/iot"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5 text-emerald-200 font-semibold text-xs">
                          <Cpu size={13} className="text-emerald-400" />
                          <span>IoT Sensors &amp; Smart Hydration</span>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/20">
                          {plant.telemetry?.deviceId || "ESP32-ONLINE"}
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5 text-center">
                        <div className="p-1.5 bg-white/[0.07] rounded-xl border border-white/[0.05]">
                          <span className="text-[9px] text-emerald-100/65 block">Moisture</span>
                          <span className="text-xs font-mono font-semibold tabular-nums text-sky-300">
                            {plant.telemetry ? `${plant.telemetry.moisture}%` : "48%"}
                          </span>
                        </div>
                        <div className="p-1.5 bg-white/[0.07] rounded-xl border border-white/[0.05]">
                          <span className="text-[9px] text-emerald-100/65 block">Pump</span>
                          <span
                            className={`text-xs font-mono font-semibold ${
                              plant.telemetry?.pumpOn || plant.telemetry?.smartHydration?.isHydrating
                                ? "text-cyan-300"
                                : "text-emerald-200/80"
                            }`}
                          >
                            {plant.telemetry?.pumpOn || plant.telemetry?.smartHydration?.isHydrating ? "ON" : "OFF"}
                          </span>
                        </div>
                        <div className="p-1.5 bg-white/[0.07] rounded-xl border border-white/[0.05]">
                          <span className="text-[9px] text-emerald-100/65 block">Temp</span>
                          <span className="text-xs font-mono font-semibold tabular-nums text-amber-300">
                            {plant.telemetry ? `${plant.telemetry.temperature}°C` : "23°C"}
                          </span>
                        </div>
                        <div className="p-1.5 bg-white/[0.07] rounded-xl border border-white/[0.05]">
                          <span className="text-[9px] text-emerald-100/65 block">Humidity</span>
                          <span className="text-xs font-mono font-semibold tabular-nums text-teal-300">
                            {plant.telemetry ? `${plant.telemetry.humidity}%` : "60%"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-emerald-200/75 pt-2 border-t border-white/10 mt-2">
                        <span className="flex items-center gap-1">
                          <Waves size={11} className="text-sky-400" />
                          {plant.telemetry?.pumpOn || plant.telemetry?.smartHydration?.isHydrating
                            ? "Water Pump Running"
                            : plant.telemetry?.smartHydration?.enabled
                            ? "Auto Pump Armed"
                            : "Manual Pump Mode"}
                        </span>
                        <span className="text-emerald-300 font-semibold group-hover/iot:translate-x-0.5 transition-transform duration-150">
                          Live Hub →
                        </span>
                      </div>
                    </div>

                    {/* Disease Risk Snapshot Banner on Card */}
                    <div
                      onClick={() => {
                        setSelectedPlant(plant);
                        setModalTab("disease");
                      }}
                      className="p-3 bg-red-50/60 hover:bg-red-50 rounded-2xl border border-red-200/70 hover:border-red-300/90 transition-all duration-150 cursor-pointer group/disease"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="p-1.5 bg-white rounded-xl border border-red-100 text-red-600 shrink-0">
                            <HeartPulse size={15} />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-red-800 block">
                              Disease Risk &amp; Chance
                            </span>
                            <p className="text-xs font-semibold text-[#1e2d24] truncate">
                              {plant.customDiseaseReport?.overallRisk
                                ? `${plant.customDiseaseReport.overallRisk} Risk (${plant.customDiseaseReport.diseases?.[0]?.name || "Root/Leaf"})`
                                : plant.plantInfo.diseaseForecast?.overallRisk
                                ? `${plant.plantInfo.diseaseForecast.overallRisk} Risk (${plant.plantInfo.diseaseForecast.diseases?.[0]?.name || "Susceptible"})`
                                : "Check Chance of Disease"}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-red-700 group-hover/disease:translate-x-0.5 transition-transform duration-150 shrink-0">
                          Inspect →
                        </span>
                      </div>
                    </div>

                    {/* Mini Care Chips */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center gap-2 p-2.5 bg-amber-50/70 border border-amber-200/50 rounded-xl text-amber-950">
                        <Sun size={14} className="text-amber-600 shrink-0" />
                        <span className="truncate">{plant.plantInfo.care?.light || "Sunlight"}</span>
                      </div>
                      <div className="flex items-center gap-2 p-2.5 bg-sky-50/70 border border-sky-200/50 rounded-xl text-sky-950">
                        <Droplets size={14} className="text-sky-600 shrink-0" />
                        <span className="truncate">{plant.plantInfo.care?.watering || "Watering"}</span>
                      </div>
                    </div>

                    {/* Notes preview if any */}
                    {plant.notes && (
                      <div className="p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-200/60 text-xs text-emerald-950 flex items-start gap-2">
                        <FileText size={13} className="text-emerald-600 shrink-0 mt-0.5" />
                        <p className="line-clamp-2 italic leading-snug">{plant.notes}</p>
                      </div>
                    )}

                    {/* Watering info */}
                    <div className="flex items-center justify-between text-[11px] text-[#64756a] pt-2 border-t border-[#edf1eb]">
                      <span className="flex items-center gap-1.5">
                        <Clock size={12} className="text-[#86948a]" />
                        {formatLastWatered(plant.lastWatered)}
                      </span>
                      <button
                        onClick={() => onWaterPlant(plant.id)}
                        className="text-sky-700 hover:text-sky-900 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                        title="Mark as watered today"
                      >
                        <Droplets size={12} />
                        Water Plant
                      </button>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions - 3 Responsive Buttons */}
                <div className="px-4 md:px-5 pb-4 md:pb-5 pt-0 grid grid-cols-3 gap-2">
                  <button
                    onClick={() => {
                      setSelectedPlant(plant);
                      setModalTab("iot");
                    }}
                    className="py-2.5 px-2 rounded-xl bg-[#233329] hover:bg-[#314539] text-white text-[11px] font-semibold flex items-center justify-center gap-1 transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    title="Real-time IoT sensors & Smart Hydration"
                  >
                    <Activity size={13} className="text-emerald-400 shrink-0" />
                    <span>IoT Sensors</span>
                  </button>
                  <button
                    onClick={() => {
                      setSelectedPlant(plant);
                      setModalTab("disease");
                    }}
                    className="py-2.5 px-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold flex items-center justify-center gap-1 transition-all duration-150 active:scale-[0.98] cursor-pointer"
                  >
                    <HeartPulse size={13} className="shrink-0" />
                    <span>Disease</span>
                  </button>
                  <button
                    onClick={() => {
                      setSelectedPlant(plant);
                      setModalTab("care");
                    }}
                    className="py-2.5 px-2 rounded-xl bg-emerald-800/10 hover:bg-emerald-800/18 text-emerald-950 text-[11px] font-semibold flex items-center justify-center gap-1 transition-all duration-150 active:scale-[0.98] cursor-pointer"
                  >
                    <Eye size={13} className="shrink-0" />
                    <span>Care</span>
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Full Plant Detail Modal */}
      <AnimatePresence>
        {selectedPlant && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: smoothEase }}
            onClick={() => setSelectedPlant(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121e16]/60 backdrop-blur-sm overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.24, ease: smoothEase }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#f5f7f2] rounded-3xl max-w-3xl w-full shadow-[0_28px_70px_-16px_rgba(12,26,17,0.45)] border border-[#dce4d9] max-h-[90vh] overflow-y-auto relative my-8"
            >
              {/* Modal Header with Plant Photo Banner */}
              <div className="relative h-60 md:h-68 overflow-hidden rounded-t-3xl">
                <img
                  src={selectedPlant.image}
                  alt={selectedPlant.customName}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

                <button
                  onClick={() => setSelectedPlant(null)}
                  className="absolute top-4 right-4 p-2 bg-black/45 hover:bg-black/65 text-white rounded-full backdrop-blur-sm transition-colors duration-150 cursor-pointer"
                  aria-label="Close plant details"
                >
                  <X size={19} />
                </button>

                <div className="absolute bottom-5 left-6 right-6 text-white">
                  <div className="flex items-center gap-2.5 mb-2">
                    <span className="bg-emerald-600/90 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider">
                      My Garden Plant
                    </span>
                    <span className="text-xs text-white/80 font-mono">
                      Added {new Date(selectedPlant.addedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="text-3xl md:text-4xl font-display font-bold">{selectedPlant.customName}</h2>
                  <p className="text-emerald-200 text-base italic mt-0.5 font-display">
                    {selectedPlant.plantInfo.commonName} ({selectedPlant.plantInfo.scientificName})
                  </p>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 md:p-8 space-y-6">
                {/* Modal Navigation Tabs: IoT vs Disease vs Care with Smooth Sliding Indicator */}
                <div className="flex items-center gap-1 p-1.5 bg-[#e6ece3] rounded-2xl border border-[#d6e0d2]">
                  <button
                    onClick={() => setModalTab("iot")}
                    className={`relative z-10 flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer ${
                      modalTab === "iot"
                        ? "text-emerald-950"
                        : "text-[#58695e] hover:text-[#1e2d24]"
                    }`}
                  >
                    {modalTab === "iot" && (
                      <motion.span
                        layoutId="gardenModalTab"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-white rounded-xl shadow-xs ring-1 ring-black/[0.04] -z-10"
                      />
                    )}
                    <Activity size={15} className={modalTab === "iot" ? "text-emerald-600" : "text-[#7a8b80]"} />
                    <span>IoT Sensors &amp; Smart Care</span>
                    <span className="text-[10px] uppercase px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold hidden md:inline-block">
                      Live
                    </span>
                  </button>

                  <button
                    onClick={() => setModalTab("disease")}
                    className={`relative z-10 flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer ${
                      modalTab === "disease"
                        ? "text-red-800"
                        : "text-[#58695e] hover:text-[#1e2d24]"
                    }`}
                  >
                    {modalTab === "disease" && (
                      <motion.span
                        layoutId="gardenModalTab"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-white rounded-xl shadow-xs ring-1 ring-black/[0.04] -z-10"
                      />
                    )}
                    <HeartPulse size={15} className={modalTab === "disease" ? "text-red-600" : "text-[#7a8b80]"} />
                    <span>Disease Forecast</span>
                    <span className="text-[10px] uppercase px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold hidden md:inline-block">
                      Risk
                    </span>
                  </button>

                  <button
                    onClick={() => setModalTab("care")}
                    className={`relative z-10 flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer ${
                      modalTab === "care"
                        ? "text-emerald-950"
                        : "text-[#58695e] hover:text-[#1e2d24]"
                    }`}
                  >
                    {modalTab === "care" && (
                      <motion.span
                        layoutId="gardenModalTab"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-white rounded-xl shadow-xs ring-1 ring-black/[0.04] -z-10"
                      />
                    )}
                    <Leaf size={15} className={modalTab === "care" ? "text-emerald-600" : "text-[#7a8b80]"} />
                    <span>Care Guide</span>
                  </button>
                </div>

                {/* Editable Nickname & Notes Section */}
                <div className="glass-card p-5 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-semibold uppercase tracking-widest text-[#68786d]">
                      Plant Identity &amp; Notes
                    </h4>
                    {editingPlantId !== selectedPlant.id ? (
                      <button
                        onClick={() => startEditing(selectedPlant)}
                        className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 size={13} />
                        Edit Name &amp; Notes
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => saveEditing(selectedPlant.id)}
                          className="text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200/80 px-3 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Check size={13} /> Save
                        </button>
                        <button
                          onClick={cancelEditing}
                          className="text-xs text-[#64756a] hover:text-[#1e2d24] px-2 py-1 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  {editingPlantId === selectedPlant.id ? (
                    <div className="space-y-3 pt-2">
                      <div>
                        <label className="text-[11px] font-semibold text-[#4a5a4f] block mb-1">Custom Nickname</label>
                        <input
                          type="text"
                          value={editNameInput}
                          onChange={(e) => setEditNameInput(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#d5dfd2] bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600 transition-all"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#4a5a4f] block mb-1">Personal Care Notes</label>
                        <textarea
                          value={editNotesInput}
                          onChange={(e) => setEditNotesInput(e.target.value)}
                          rows={2}
                          className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#d5dfd2] bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-600 transition-all resize-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#1e2d24]">
                        Nickname: <span className="font-normal text-[#3c4c42]">{selectedPlant.customName}</span>
                      </p>
                      {selectedPlant.notes ? (
                        <p className="text-xs text-[#526358]">
                          Notes: <span className="italic">{selectedPlant.notes}</span>
                        </p>
                      ) : (
                        <p className="text-xs text-[#86948a] italic">No notes recorded yet.</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Watering Status Action Bar */}
                <div className="flex items-center justify-between p-4 glass-card rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-sky-50 border border-sky-200/70 rounded-xl text-sky-700">
                      <Droplets size={19} />
                    </div>
                    <div>
                      <p className="text-[10px] text-[#68786d] uppercase tracking-widest font-semibold">Watering Status</p>
                      <p className="text-sm font-medium text-[#1e2d24]">{formatLastWatered(selectedPlant.lastWatered)}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      onWaterPlant(selectedPlant.id);
                      setSelectedPlant({
                        ...selectedPlant,
                        lastWatered: Date.now(),
                      });
                    }}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] shadow-xs cursor-pointer"
                  >
                    <Droplets size={14} />
                    Watered Today
                  </button>
                </div>

                {/* Keep IoTPlantHub mounted while modal is open so active Arduino USB Serial connection never drops on tab switch */}
                <div className={modalTab === "iot" ? "block" : "hidden"}>
                  <IoTPlantHub
                    key={selectedPlant.id}
                    plant={selectedPlant}
                    onUpdateTelemetry={(plantId, telemetry) => {
                      if (onUpdateTelemetry) {
                        onUpdateTelemetry(plantId, telemetry);
                      }
                      setSelectedPlant((prev) => (prev && prev.id === plantId ? { ...prev, telemetry } : prev));
                    }}
                    onUpdateChatHistory={(plantId, history) => {
                      if (onUpdateChatHistory) {
                        onUpdateChatHistory(plantId, history);
                      }
                      setSelectedPlant((prev) => (prev && prev.id === plantId ? { ...prev, chatHistory: history } : prev));
                    }}
                    onUpdateSuggestions={(plantId, suggestions) => {
                      if (onUpdateSuggestions) {
                        onUpdateSuggestions(plantId, suggestions);
                      }
                      setSelectedPlant((prev) => (prev && prev.id === plantId ? { ...prev, aiSuggestions: suggestions } : prev));
                    }}
                    onWaterSuccess={(plantId) => {
                      onWaterPlant(plantId);
                      setSelectedPlant((prev) => (prev && prev.id === plantId ? { ...prev, lastWatered: Date.now() } : prev));
                    }}
                  />
                </div>

                {/* Secondary Tabs with Smooth Transition */}
                <AnimatePresence mode="wait">
                  {modalTab === "disease" ? (
                    <motion.div
                      key="modal-disease"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18, ease: smoothEase }}
                    >
                      <PlantDiseaseForecast
                        plant={selectedPlant}
                        onSaveDiseaseReport={(plantId, report) => {
                          if (onSaveDiseaseReport) {
                            onSaveDiseaseReport(plantId, report);
                          }
                          setSelectedPlant((prev) =>
                            prev ? { ...prev, customDiseaseReport: report } : prev
                          );
                        }}
                      />
                    </motion.div>
                  ) : modalTab === "care" ? (
                    <motion.div
                      key="modal-care"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18, ease: smoothEase }}
                      className="space-y-6"
                    >
                      {/* Description */}
                      {selectedPlant.plantInfo.description && (
                        <div className="glass-card rounded-2xl p-6">
                          <h4 className="font-display font-bold text-lg text-[#1e2d24] mb-2">Botanical Overview</h4>
                          <p className="text-[#4a5a4f] text-sm leading-relaxed">{selectedPlant.plantInfo.description}</p>
                        </div>
                      )}

                      {/* Comprehensive Care & Planting Display */}
                      <PlantCareDisplay info={selectedPlant.plantInfo} />
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                {/* Modal Footer */}
                <div className="flex items-center justify-between pt-6 border-t border-[#dde5da]">
                  <button
                    onClick={() => {
                      if (confirm(`Remove "${selectedPlant.customName}" from your garden?`)) {
                        onDeletePlant(selectedPlant.id);
                        setSelectedPlant(null);
                      }
                    }}
                    className="text-red-600 hover:text-red-700 text-xs font-semibold flex items-center gap-1.5 py-2 px-3 rounded-lg hover:bg-red-50 transition-colors duration-150 cursor-pointer"
                  >
                    <Trash2 size={15} />
                    Remove from Garden
                  </button>

                  <button
                    onClick={() => setSelectedPlant(null)}
                    className="px-6 py-2.5 bg-[#233329] text-white text-sm font-medium rounded-full hover:bg-[#314539] transition-all duration-150 active:scale-[0.985] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
