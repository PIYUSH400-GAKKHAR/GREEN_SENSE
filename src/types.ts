/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PlantCare {
  light: string;
  watering: string;
  moisture: string;
  humidity: string;
  temperature: string;
  soil: string;
  fertilizer: string;
}

export interface TargetSensorRanges {
  moistureMin: number; // e.g. 35%
  moistureMax: number; // e.g. 65%
  phMin: number; // e.g. 6.0
  phMax: number; // e.g. 6.8
  tempMin: number; // °C e.g. 18
  tempMax: number; // °C e.g. 27
  humidityMin: number; // e.g. 45%
  humidityMax: number; // e.g. 75%
  idealN: number; // mg/kg e.g. 50
  idealP: number; // mg/kg e.g. 40
  idealK: number; // mg/kg e.g. 60
}

export interface IoTTelemetry {
  deviceId: string;
  connected: boolean;
  lastUpdated: number;
  batteryPercent: number;
  signalStrength: number; // RSSI dBm e.g. -58

  // 1. Moisture Level
  moisture: number; // percentage 0 - 100

  // 2. pH value
  ph: number; // 3.0 - 9.0

  // 3. Temperature level
  temperature: number; // °C

  // 4. Humidity level
  humidity: number; // percentage 0 - 100

  // Real-time Physical Water Pump Relay State (Arduino Pin D7)
  pumpOn?: boolean;
  pumpMode?: "AUTO" | "MANUAL";

  // 5. NPK Sensor
  nitrogen: number; // mg/kg
  phosphorus: number; // mg/kg
  potassium: number; // mg/kg

  // 6. SMART Hydration
  smartHydration: {
    enabled: boolean;
    autoThreshold: number; // triggers pump when moisture < threshold
    targetMoisture: number; // target moisture after pump
    dispenseAmountMl: number; // ml per cycle
    isHydrating: boolean;
    lastHydratedAt?: number;
    totalDispensedMl: number;
  };

  // Historical data points for charts
  history?: Array<{
    timestamp: number;
    moisture: number;
    ph: number;
    temperature: number;
    humidity: number;
  }>;
}

export interface AISuggestionItem {
  id: string;
  type: "warning" | "optimal" | "action";
  category: "moisture" | "ph" | "temperature" | "humidity" | "npk" | "disease" | "smartHydration";
  title: string;
  message: string;
  actionableStep?: string;
}

export interface LiveSupportMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: number;
}

export interface DiseaseRiskItem {
  name: string;
  chance: string;
  riskLevel: "High" | "Moderate" | "Low" | string;
  trigger: string;
  symptoms: string[];
  prevention: string;
  cure: string;
}

export interface DiseaseForecast {
  overallRisk: "High" | "Moderate" | "Low" | string;
  riskSummary: string;
  diseases: DiseaseRiskItem[];
  preventativeChecklist?: string[];
  urgentWarning?: string;
  lastCheckedAt?: number;
}

export interface PlantInfo {
  isPlant: boolean;
  commonName?: string;
  scientificName?: string;
  family?: string;
  description?: string;
  care?: PlantCare;
  planting?: string;
  diseaseForecast?: DiseaseForecast;
  sensorTargets?: TargetSensorRanges;
  origin?: string;
  funFact?: string;
  error?: string;
}

export interface GardenPlant {
  id: string;
  customName: string;
  image: string;
  plantInfo: PlantInfo;
  addedAt: number;
  notes?: string;
  lastWatered?: number;
  customDiseaseReport?: DiseaseForecast;
  telemetry?: IoTTelemetry;
  chatHistory?: LiveSupportMessage[];
  aiSuggestions?: AISuggestionItem[];
}

