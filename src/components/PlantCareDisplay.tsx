/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Sun, Droplets, Sprout, Globe, Thermometer, Wind, Sparkles, HeartPulse, ShieldAlert, AlertTriangle, Activity, Cpu, Waves } from "lucide-react";
import { PlantInfo } from "../types";

interface PlantCareDisplayProps {
  info: PlantInfo;
}

export const PlantCareDisplay: React.FC<PlantCareDisplayProps> = ({ info }) => {
  const sensorTargets = info.sensorTargets || {
    moistureMin: 35,
    moistureMax: 65,
    phMin: 6.0,
    phMax: 7.0,
    tempMin: 18,
    tempMax: 27,
    humidityMin: 45,
    humidityMax: 75,
    idealN: 45,
    idealP: 30,
    idealK: 40,
    smartHydrationThreshold: 30,
  };
  return (
    <div className="space-y-5">
      {/* Primary Care Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <div className="glass-card interactive-card p-4 rounded-2xl flex flex-col items-center text-center">
          <div className="bg-amber-50 border border-amber-200/60 p-2.5 rounded-xl mb-2.5 text-amber-700">
            <Sun size={18} />
          </div>
          <h4 className="font-semibold text-[10px] uppercase tracking-widest text-[#68786d] mb-1">Sunlight</h4>
          <p className="text-xs font-medium text-[#223027] leading-snug">{info.care?.light || "Moderate"}</p>
        </div>

        <div className="glass-card interactive-card p-4 rounded-2xl flex flex-col items-center text-center">
          <div className="bg-blue-50 border border-blue-200/60 p-2.5 rounded-xl mb-2.5 text-blue-700">
            <Droplets size={18} />
          </div>
          <h4 className="font-semibold text-[10px] uppercase tracking-widest text-[#68786d] mb-1">Watering</h4>
          <p className="text-xs font-medium text-[#223027] leading-snug">{info.care?.watering || "Weekly"}</p>
        </div>

        <div className="glass-card interactive-card p-4 rounded-2xl flex flex-col items-center text-center">
          <div className="bg-cyan-50 border border-cyan-200/60 p-2.5 rounded-xl mb-2.5 text-cyan-700">
            <Droplets size={18} />
          </div>
          <h4 className="font-semibold text-[10px] uppercase tracking-widest text-[#68786d] mb-1">Moisture</h4>
          <p className="text-xs font-medium text-[#223027] leading-snug">{info.care?.moisture || "Medium"}</p>
        </div>

        <div className="glass-card interactive-card p-4 rounded-2xl flex flex-col items-center text-center">
          <div className="bg-orange-50 border border-orange-200/60 p-2.5 rounded-xl mb-2.5 text-orange-700">
            <Sprout size={18} />
          </div>
          <h4 className="font-semibold text-[10px] uppercase tracking-widest text-[#68786d] mb-1">Soil Type</h4>
          <p className="text-xs font-medium text-[#223027] leading-snug">{info.care?.soil || "Well-draining"}</p>
        </div>
      </div>

      {/* Extended Environmental Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
        <div className="glass-card interactive-card p-4 rounded-2xl flex items-center gap-3.5">
          <div className="bg-purple-50 border border-purple-200/60 p-2.5 rounded-xl text-purple-700 shrink-0">
            <Thermometer size={17} />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-[#68786d] font-semibold">Temperature</p>
            <p className="text-xs font-medium text-[#223027] mt-0.5 tabular-nums">{info.care?.temperature || "18-24°C"}</p>
          </div>
        </div>

        <div className="glass-card interactive-card p-4 rounded-2xl flex items-center gap-3.5">
          <div className="bg-sky-50 border border-sky-200/60 p-2.5 rounded-xl text-sky-700 shrink-0">
            <Wind size={17} />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-[#68786d] font-semibold">Humidity</p>
            <p className="text-xs font-medium text-[#223027] mt-0.5 tabular-nums">{info.care?.humidity || "40-60%"}</p>
          </div>
        </div>

        <div className="glass-card interactive-card p-4 rounded-2xl flex items-center gap-3.5">
          <div className="bg-emerald-50 border border-emerald-200/60 p-2.5 rounded-xl text-emerald-700 shrink-0">
            <Sprout size={17} />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-[#68786d] font-semibold">Fertilizer</p>
            <p className="text-xs font-medium text-[#223027] mt-0.5">{info.care?.fertilizer || "Monthly during spring"}</p>
          </div>
        </div>
      </div>

      {/* Beginner Planting Guide */}
      {info.planting && (
        <div className="rounded-3xl p-6 md:p-7 bg-[#1d2b22] text-white shadow-[0_12px_28px_-10px_rgba(18,34,24,0.38)] border border-emerald-800/40">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-emerald-500/15 border border-emerald-400/20 rounded-xl">
              <Sprout className="w-5 h-5 text-emerald-400" />
            </div>
            <h3 className="text-lg md:text-xl font-display font-bold text-white">Planting Guide for Beginners</h3>
          </div>
          <p className="text-emerald-50/85 leading-relaxed text-sm md:text-[15px]">
            {info.planting}
          </p>
        </div>
      )}

      {/* Disease Risk & Vulnerability Snapshot */}
      {info.diseaseForecast && (
        <div className="glass-card rounded-3xl p-6 border-red-200/80 bg-red-50/35 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-red-950">
              <div className="p-2 bg-white rounded-xl border border-red-100 text-red-600">
                <HeartPulse size={18} />
              </div>
              <h4 className="font-bold text-base">Disease Susceptibility & Risk Analysis</h4>
            </div>
            <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-red-100 text-red-800 border border-red-200/80">
              {info.diseaseForecast.overallRisk} Risk
            </span>
          </div>

          <p className="text-xs text-[#4a5a4f] leading-relaxed">
            {info.diseaseForecast.riskSummary}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {info.diseaseForecast.diseases.slice(0, 2).map((d, i) => (
              <div key={i} className="p-3.5 bg-white/90 rounded-2xl border border-red-100/90 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#1e2d24]">{d.name}</span>
                  <span className="text-[10px] font-mono font-semibold text-red-700 shrink-0">{d.chance}</span>
                </div>
                <p className="text-[11px] text-[#5c6d62] line-clamp-2 leading-relaxed">
                  <strong className="text-[#2d3a31]">Trigger:</strong> {d.trigger}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* IoT Sensors & SMART Hydration Compatibility Profile */}
      <div className="rounded-3xl p-6 bg-gradient-to-br from-[#13261c] via-[#1a2e22] to-[#15241b] text-white border border-emerald-700/35 shadow-[0_12px_30px_-10px_rgba(14,32,20,0.42)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-400 shrink-0">
              <Cpu size={19} />
            </div>
            <div>
              <h4 className="font-semibold text-base text-emerald-100">
                IoT Sensor Targets & SMART Hydration Readiness
              </h4>
              <p className="text-xs text-emerald-200/70">
                Ideal sensor ranges configured for real-time ESP32, Zigbee, or Arduino probes
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold border border-emerald-400/25">
            Hardware Ready
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          <div className="p-3.5 bg-white/[0.06] rounded-2xl border border-white/10 space-y-1">
            <span className="text-[10px] text-emerald-100/70 flex items-center gap-1.5">
              <Droplets size={12} className="text-sky-400" /> Soil Moisture
            </span>
            <div className="text-[15px] font-mono font-semibold tabular-nums text-sky-300">
              {sensorTargets.moistureMin}%–{sensorTargets.moistureMax}%
            </div>
            <p className="text-[10px] text-emerald-100/50">Capacitive probe</p>
          </div>

          <div className="p-3.5 bg-white/[0.06] rounded-2xl border border-white/10 space-y-1">
            <span className="text-[10px] text-emerald-100/70 flex items-center gap-1.5">
              <Activity size={12} className="text-violet-400" /> Soil pH
            </span>
            <div className="text-[15px] font-mono font-semibold tabular-nums text-violet-300">
              {sensorTargets.phMin}–{sensorTargets.phMax} pH
            </div>
            <p className="text-[10px] text-emerald-100/50">Glass electrode</p>
          </div>

          <div className="p-3.5 bg-white/[0.06] rounded-2xl border border-white/10 space-y-1">
            <span className="text-[10px] text-emerald-100/70 flex items-center gap-1.5">
              <Thermometer size={12} className="text-amber-400" /> Temp Level
            </span>
            <div className="text-[15px] font-mono font-semibold tabular-nums text-amber-300">
              {sensorTargets.tempMin}°C–{sensorTargets.tempMax}°C
            </div>
            <p className="text-[10px] text-emerald-100/50">DS18B20 / SHT31</p>
          </div>

          <div className="p-3.5 bg-white/[0.06] rounded-2xl border border-white/10 space-y-1">
            <span className="text-[10px] text-emerald-100/70 flex items-center gap-1.5">
              <Wind size={12} className="text-teal-400" /> Humidity
            </span>
            <div className="text-[15px] font-mono font-semibold tabular-nums text-teal-300">
              {sensorTargets.humidityMin}%–{sensorTargets.humidityMax}%
            </div>
            <p className="text-[10px] text-emerald-100/50">Ambient RH</p>
          </div>
        </div>

        {/* NPK & Smart Hydration Row */}
        <div className="p-3.5 bg-black/25 rounded-2xl border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-semibold text-emerald-300">Ideal NPK Nutrients:</span>
            <span className="font-mono tabular-nums text-emerald-100/80">
              N: <strong className="text-white">{sensorTargets.idealN}</strong> · P: <strong className="text-white">{sensorTargets.idealP}</strong> · K: <strong className="text-white">{sensorTargets.idealK}</strong> mg/kg
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-sky-300 font-medium">
            <Waves size={14} className="text-sky-400" />
            <span>
              SMART Hydration Trigger: <strong className="font-mono tabular-nums">&lt; {sensorTargets.smartHydrationThreshold}%</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Botanical Profile & Fun Facts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card p-5 md:p-6 rounded-3xl">
          <div className="flex items-center gap-2.5 mb-3.5 text-[#1e2d24]">
            <Globe size={18} className="text-emerald-600" />
            <h4 className="font-bold text-base">Botany & Origin</h4>
          </div>
          <ul className="space-y-2.5">
            <li className="flex justify-between items-center text-sm py-1.5 border-b border-[#edf1eb]">
              <span className="text-[#68786d]">Common Name</span>
              <span className="font-medium text-[#223027]">{info.commonName || "Unknown"}</span>
            </li>
            <li className="flex justify-between items-center text-sm py-1.5 border-b border-[#edf1eb]">
              <span className="text-[#68786d]">Scientific Name</span>
              <span className="font-medium italic text-emerald-800">{info.scientificName || "N/A"}</span>
            </li>
            <li className="flex justify-between items-center text-sm py-1.5 border-b border-[#edf1eb]">
              <span className="text-[#68786d]">Family</span>
              <span className="font-medium text-[#223027]">{info.family || "N/A"}</span>
            </li>
            <li className="flex justify-between items-center text-sm py-1.5">
              <span className="text-[#68786d]">Native Region</span>
              <span className="font-medium text-[#223027]">{info.origin || "Global / Tropical"}</span>
            </li>
          </ul>
        </div>

        <div className="glass-card p-5 md:p-6 rounded-3xl bg-emerald-50/45 border-emerald-200/70 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-3 text-emerald-950">
              <Sparkles size={18} className="text-emerald-600" />
              <h4 className="font-bold text-base">Botanical Fact</h4>
            </div>
            <p className="text-sm italic text-emerald-900/90 leading-relaxed font-display">
              "{info.funFact || "Plants can communicate with each other through subterranean fungal networks called mycorrhizae."}"
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-emerald-200/60 flex items-center justify-between text-xs text-emerald-800/80">
            <span>Identification verified</span>
            <span className="font-semibold text-emerald-900">GreenSense AI</span>
          </div>
        </div>
      </div>
    </div>
  );
};
