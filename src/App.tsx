/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Upload, 
  Camera, 
  Leaf, 
  Sprout, 
  AlertCircle, 
  RefreshCcw, 
  BookmarkCheck, 
  Plus, 
  ArrowRight,
  CheckCircle2
} from "lucide-react";
import { PlantInfo, GardenPlant, DiseaseForecast, IoTTelemetry, LiveSupportMessage, AISuggestionItem } from "./types";
import { PlantCareDisplay } from "./components/PlantCareDisplay";
import { MyGarden } from "./components/MyGarden";
import { SaveGardenModal } from "./components/SaveGardenModal";
import { HeartPulse, ShieldAlert, Cpu, Activity, Droplets } from "lucide-react";
import { generateInitialTelemetry } from "./utils/iotUtils";

const GARDEN_STORAGE_KEY = "greensense_garden_plants_v1";

export default function App() {
  const [activeTab, setActiveTab] = useState<"scan" | "garden">("scan");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PlantInfo | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  // Garden state persisted in localStorage
  const [gardenPlants, setGardenPlants] = useState<GardenPlant[]>(() => {
    try {
      const saved = localStorage.getItem(GARDEN_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync garden to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(gardenPlants));
    } catch (e) {
      console.error("Failed to persist garden:", e);
    }
  }, [gardenPlants]);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setSelectedImage(base64);
      recognizePlant(base64);
    };
    reader.readAsDataURL(file);
  };

  const recognizePlant = async (base64Image: string) => {
    setLoading(true);
    setResult(null);
    try {
      const response = await fetch("/api/recognize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64Image }),
      });
      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error("Analysis failed:", error);
      setResult({ isPlant: false, error: "Network error. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageUpload(e.dataTransfer.files[0]);
    }
  };

  const resetScanner = () => {
    setSelectedImage(null);
    setResult(null);
    setLoading(false);
  };

  // Garden Actions
  const handleSaveToGarden = (customName: string, notes?: string) => {
    if (!result || !selectedImage) return;

    const newPlant: GardenPlant = {
      id: "plant_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
      customName,
      image: selectedImage,
      plantInfo: result,
      addedAt: Date.now(),
      notes,
    };
    newPlant.telemetry = generateInitialTelemetry(newPlant);

    setGardenPlants((prev) => [newPlant, ...prev]);
    showToast(`"${customName}" saved to My Garden with IoT Sensors! 🌱`);
  };

  const handleUpdatePlant = (id: string, customName: string, notes?: string) => {
    setGardenPlants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, customName, notes } : p))
    );
    showToast("Plant details updated!");
  };

  const handleDeletePlant = (id: string) => {
    setGardenPlants((prev) => prev.filter((p) => p.id !== id));
    showToast("Plant removed from your garden.");
  };

  const handleWaterPlant = (id: string) => {
    setGardenPlants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, lastWatered: Date.now() } : p))
    );
    showToast("Watering recorded! 💧");
  };

  const handleSaveDiseaseReport = (id: string, report: DiseaseForecast) => {
    setGardenPlants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, customDiseaseReport: report } : p))
    );
    showToast("Disease health analysis updated! 🩺");
  };

  const handleUpdateTelemetry = (id: string, telemetry: IoTTelemetry) => {
    setGardenPlants((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              telemetry,
              lastWatered: telemetry.smartHydration.lastHydratedAt || p.lastWatered,
            }
          : p
      )
    );
  };

  const handleUpdateChatHistory = (id: string, chatHistory: LiveSupportMessage[]) => {
    setGardenPlants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, chatHistory } : p))
    );
  };

  const handleUpdateSuggestions = (id: string, aiSuggestions: AISuggestionItem[]) => {
    setGardenPlants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, aiSuggestions } : p))
    );
  };

  // Check if currently analyzed plant is already in garden (by image or name)
  const isAlreadyInGarden = result && gardenPlants.some(
    (p) => p.plantInfo.commonName === result.commonName && p.image === selectedImage
  );

  const smoothEase = [0.16, 1, 0.3, 1] as const;

  return (
    <div className="min-h-screen botanical-gradient leaf-pattern font-sans px-4 py-8 md:py-12">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -16, x: "-50%", scale: 0.96 }}
            animate={{ opacity: 1, y: 0, x: "-50%", scale: 1 }}
            exit={{ opacity: 0, y: -12, x: "-50%", scale: 0.96 }}
            transition={{ duration: 0.22, ease: smoothEase }}
            className="fixed top-6 left-1/2 z-50 bg-[#1c2921]/95 backdrop-blur-md text-white px-5 py-3 rounded-full shadow-[0_12px_32px_-8px_rgba(16,32,22,0.45)] flex items-center gap-2.5 text-sm font-medium border border-emerald-500/30"
          >
            <CheckCircle2 size={17} className="text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-5xl mx-auto">
        {/* Top Header & Logo */}
        <header className="text-center mb-10">
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: smoothEase }}
            className="flex flex-col items-center justify-center gap-3 mb-3"
          >
            <div className="relative w-16 h-16 md:w-[72px] md:h-[72px]">
              <div className="absolute inset-0 bg-white rounded-full shadow-[0_8px_24px_-6px_rgba(30,52,38,0.16)] flex items-center justify-center overflow-hidden border border-[#d6e2d3] botanical-gradient">
                <div className="relative">
                  <div className="absolute inset-0 bg-emerald-500/15 blur-lg rounded-full" />
                  <Leaf className="text-[#223027] w-7 h-7 md:w-9 md:h-9 relative z-10 stroke-[1.75]" />
                </div>
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 bg-white p-1 rounded-full shadow-md border border-[#dfe6dc]">
                <div className="bg-emerald-600 rounded-full p-1">
                  <Sprout className="text-white w-3 h-3" />
                </div>
              </div>
            </div>
            <h1 className="text-3xl md:text-5xl font-display font-bold text-[#1e2d24] tracking-tight text-balance">
              GreenSense
            </h1>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, delay: 0.06, ease: smoothEase }}
            className="text-sm md:text-base text-[#526358] max-w-lg mx-auto leading-relaxed"
          >
            AI-powered plant identification, beginner planting advice, and personal garden tracking.
          </motion.p>

          {/* Navigation Mode Switcher with Silky Sliding Indicator */}
          <div className="flex items-center justify-center mt-6">
            <div className="bg-white/90 backdrop-blur-md p-1.5 rounded-full border border-[#d9e2d6] shadow-[0_4px_16px_-6px_rgba(24,38,29,0.08)] inline-flex gap-1 relative">
              <button
                onClick={() => setActiveTab("scan")}
                className={`relative z-10 flex items-center gap-2 px-5 py-2 rounded-full text-xs md:text-sm font-semibold transition-colors duration-200 cursor-pointer ${
                  activeTab === "scan"
                    ? "text-white"
                    : "text-[#4e5f54] hover:text-[#1e2d24]"
                }`}
              >
                {activeTab === "scan" && (
                  <motion.span
                    layoutId="mainNavIndicator"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-[#233329] rounded-full shadow-sm -z-10"
                  />
                )}
                <Camera size={15} />
                <span>Identify Plant</span>
              </button>

              <button
                onClick={() => setActiveTab("garden")}
                className={`relative z-10 flex items-center gap-2 px-5 py-2 rounded-full text-xs md:text-sm font-semibold transition-colors duration-200 cursor-pointer ${
                  activeTab === "garden"
                    ? "text-white"
                    : "text-[#4e5f54] hover:text-[#1e2d24]"
                }`}
              >
                {activeTab === "garden" && (
                  <motion.span
                    layoutId="mainNavIndicator"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-[#233329] rounded-full shadow-sm -z-10"
                  />
                )}
                <Sprout size={15} />
                <span>My Garden</span>
                {gardenPlants.length > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold tabular-nums transition-colors duration-200 ${
                      activeTab === "garden"
                        ? "bg-emerald-500/90 text-white"
                        : "bg-emerald-100/90 text-emerald-800"
                    }`}
                  >
                    {gardenPlants.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="space-y-8">
          <AnimatePresence mode="wait">
            {activeTab === "scan" ? (
              <motion.div
                key="tab-scanner"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: smoothEase }}
                className="space-y-8"
              >
                {/* Upload or Results View */}
                {!selectedImage ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.28, ease: smoothEase }}
                    className={`glass-card rounded-[2rem] p-4 md:p-5 transition-all duration-200 ease-out ${
                      dragActive
                        ? "border-emerald-500 bg-emerald-50/70 scale-[1.01] shadow-[0_16px_40px_-14px_rgba(16,120,64,0.2)]"
                        : "hover:border-[#c6d6c2]"
                    }`}
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                  >
                    <div
                      className={`cursor-pointer rounded-[1.5rem] border border-dashed transition-colors duration-200 px-6 py-10 md:py-14 text-center space-y-6 ${
                        dragActive
                          ? "border-emerald-500 bg-emerald-50/40"
                          : "border-[#cfdacc] hover:border-emerald-500/60 bg-[#fafcf8]/60"
                      }`}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <div className="w-20 h-20 md:w-22 md:h-22 bg-emerald-50 border border-emerald-200/70 rounded-2xl flex items-center justify-center mx-auto text-emerald-700 shadow-xs transition-transform duration-200 group-hover:scale-105">
                        <Upload className="w-8 h-8 stroke-[1.75]" />
                      </div>
                      <div className="space-y-2">
                        <h2 className="text-2xl md:text-3xl font-display font-bold text-[#1e2d24] text-balance">
                          Scan Your Botanical Friend
                        </h2>
                        <p className="text-[#5c6d62] text-sm max-w-md mx-auto leading-relaxed">
                          Upload or drop a clear photo of leaves, flowers, or whole plants to identify species and care requirements.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="bg-[#233329] text-white px-7 py-3 rounded-full text-sm font-medium inline-flex items-center gap-2 mx-auto hover:bg-[#314539] transition-all duration-200 shadow-[0_8px_20px_-6px_rgba(24,42,30,0.35)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] cursor-pointer"
                      >
                        <Upload size={16} />
                        Select Photo
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
                      />
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, ease: smoothEase }}
                    className="space-y-8"
                  >
                    <div className="grid md:grid-cols-[1fr_2fr] gap-6 md:gap-8 items-start">
                      {/* Left: Image Card & Quick Tools */}
                      <div className="glass-card rounded-3xl overflow-hidden md:sticky md:top-6">
                        <div className="relative aspect-square overflow-hidden bg-[#edf2ea]">
                          <img
                            src={selectedImage}
                            alt="Selected plant"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-4 flex justify-between items-center bg-white/80 border-t border-[#e7ede4]">
                          <span className="text-[11px] font-semibold text-[#607065] uppercase tracking-wider">
                            Analyzed Photo
                          </span>
                          <button
                            onClick={resetScanner}
                            className="px-3 py-1.5 text-xs font-medium text-[#2d3a31] hover:bg-[#eef3ec] rounded-lg transition-colors duration-150 flex items-center gap-1.5 cursor-pointer"
                            title="Scan another plant"
                          >
                            <RefreshCcw size={13} />
                            Scan Another
                          </button>
                        </div>
                      </div>

                      {/* Right: Results Content */}
                      <div className="space-y-6">
                        {loading ? (
                          <div className="glass-card rounded-3xl p-12 flex flex-col items-center justify-center text-center space-y-6 min-h-[400px]">
                            <div className="relative flex items-center justify-center w-20 h-20">
                              <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ repeat: Infinity, duration: 2.6, ease: "linear" }}
                                className="absolute inset-0 rounded-full border-2 border-emerald-200/80 border-t-emerald-600"
                              />
                              <motion.div
                                animate={{ scale: [1, 1.08, 1] }}
                                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                                className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-700"
                              >
                                <Sprout className="w-6 h-6" />
                              </motion.div>
                            </div>
                            <div className="space-y-1.5">
                              <h3 className="text-xl md:text-2xl font-display font-semibold text-[#1e2d24]">
                                Consulting botanical database...
                              </h3>
                              <p className="text-[#5c6d62] italic text-sm md:text-base font-display max-w-sm mx-auto">
                                Analyzing leaves, growth patterns, moisture preferences, and care instructions.
                              </p>
                            </div>
                          </div>
                        ) : result?.isPlant ? (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.28, ease: smoothEase }}
                            className="space-y-6"
                          >
                            {/* Summary Card with Add to Garden CTA */}
                            <div className="glass-card rounded-3xl p-6 md:p-8 space-y-4">
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                                <div>
                                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-emerald-700 mb-1.5">
                                    <CheckCircle2 size={13} className="text-emerald-600" />
                                    <span>Species Verified</span>
                                  </div>
                                  <h2 className="text-3xl md:text-4xl font-display font-bold text-[#1e2d24] text-balance">
                                    {result.commonName}
                                  </h2>
                                  <p className="text-lg italic text-emerald-700 font-display mt-0.5">
                                    {result.scientificName}
                                  </p>
                                </div>

                                {/* Save to Garden Button */}
                                <div className="shrink-0">
                                  {isAlreadyInGarden ? (
                                    <button
                                      onClick={() => setActiveTab("garden")}
                                      className="px-5 py-2.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80 flex items-center gap-2 hover:bg-emerald-100/80 transition-colors duration-150 cursor-pointer"
                                    >
                                      <BookmarkCheck size={15} className="text-emerald-700" />
                                      Saved in My Garden
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => setIsSaveModalOpen(true)}
                                      className="px-6 py-2.5 rounded-full text-xs md:text-sm font-semibold bg-[#233329] hover:bg-[#314539] text-white flex items-center gap-2 shadow-[0_6px_18px_-6px_rgba(24,42,30,0.4)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] cursor-pointer"
                                    >
                                      <Plus size={15} />
                                      Save to My Garden
                                    </button>
                                  )}
                                </div>
                              </div>

                              <p className="text-[#4a5a4f] leading-relaxed text-[15px] pt-1 border-t border-[#ebf0e8]">
                                {result.description}
                              </p>
                            </div>

                            {/* Full Care and Environmental Profile */}
                            <PlantCareDisplay info={result} />

                            {/* Quick Navigation to Garden */}
                            <div className="glass-card interactive-card p-5 rounded-2xl flex items-center justify-between gap-4">
                              <div className="flex items-center gap-3">
                                <div className="p-2.5 bg-emerald-50 border border-emerald-200/60 rounded-xl text-emerald-700">
                                  <Sprout size={18} />
                                </div>
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wider text-[#2c3b31]">
                                    My Garden Collection
                                  </p>
                                  <p className="text-xs text-[#617267]">
                                    You currently have <span className="font-mono font-semibold tabular-nums text-[#2c3b31]">{gardenPlants.length}</span> plant{gardenPlants.length === 1 ? "" : "s"} saved.
                                  </p>
                                </div>
                              </div>
                              <button
                                onClick={() => setActiveTab("garden")}
                                className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 flex items-center gap-1.5 group cursor-pointer shrink-0"
                              >
                                <span>Go to Garden</span>
                                <ArrowRight size={14} className="transition-transform duration-150 group-hover:translate-x-0.5" />
                              </button>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.24, ease: smoothEase }}
                            className="glass-card rounded-3xl p-10 text-center flex flex-col items-center justify-center min-h-[350px]"
                          >
                            <div className="bg-red-50 border border-red-200/70 text-red-600 p-4 rounded-2xl mb-4">
                              <AlertCircle size={36} />
                            </div>
                            <h3 className="text-xl font-display font-bold text-[#1e2d24] mb-2">
                              Identification Limited
                            </h3>
                            <p className="text-[#5c6d62] max-w-sm mb-6 text-sm leading-relaxed">
                              {result?.error || "We couldn't clearly identify a plant in this photo. Please make sure the subject is well-lit and clearly visible."}
                            </p>
                            <button
                              onClick={resetScanner}
                              className="px-6 py-2.5 bg-[#233329] text-white rounded-full text-xs font-semibold hover:bg-[#314539] transition-all duration-150 active:scale-[0.985] cursor-pointer"
                            >
                              Try Another Photo
                            </button>
                          </motion.div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="tab-garden"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: smoothEase }}
              >
                <MyGarden
                  plants={gardenPlants}
                  onUpdatePlant={handleUpdatePlant}
                  onDeletePlant={handleDeletePlant}
                  onWaterPlant={handleWaterPlant}
                  onSaveDiseaseReport={handleSaveDiseaseReport}
                  onUpdateTelemetry={handleUpdateTelemetry}
                  onUpdateChatHistory={handleUpdateChatHistory}
                  onUpdateSuggestions={handleUpdateSuggestions}
                  onScanNewPlant={() => {
                    resetScanner();
                    setActiveTab("scan");
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Save to Garden Modal */}
        {result && selectedImage && (
          <SaveGardenModal
            isOpen={isSaveModalOpen}
            onClose={() => setIsSaveModalOpen(false)}
            onSave={handleSaveToGarden}
            plantInfo={result}
            image={selectedImage}
          />
        )}

        {/* Footer */}
        <footer className="mt-16 pt-6 border-t border-[#dde5da] text-center text-[#78877d] text-xs">
          <p>© 2026 GreenSense — AI Botanical Intelligence & Garden Journal</p>
          <div className="flex justify-center gap-6 mt-3">
            <button
              type="button"
              onClick={() => { resetScanner(); setActiveTab("scan"); }}
              className="hover:text-emerald-700 cursor-pointer transition-colors duration-150"
            >
              Plant Identifier
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("garden")}
              className="hover:text-emerald-700 cursor-pointer transition-colors duration-150"
            >
              My Garden ({gardenPlants.length})
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
