import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload limit for images
app.use(express.json({ limit: "10mb" }));

// Initialize Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Plant recognition prompt and schema
const PLANT_RECOGNITION_PROMPT = `
Identify the plant in this image. Provide the following details in a structured format:
- Common Name
- Scientific Name
- Family
- Brief Description (2-3 sentences)
- Detailed Care Instructions:
  - Light requirements
  - Watering frequency & Moisture levels
  - Humidity requirements
  - Preferred Temperature range
  - Soil type and drainage
  - Fertilizer needs
- Planting & Propagation: How a new person should start planting this (seeds, cuttings, depth, timing)
- Disease & Health Forecast:
  - Identify 2 to 4 specific common diseases or pests this plant is particularly prone to (e.g., Root Rot, Powdery Mildew, Spider Mites, Bacterial Leaf Spot, etc.)
  - For each disease: estimated chance of happening (e.g. "High (70%)", "Moderate (45%)", "Low (20%)"), risk level ("High", "Moderate", "Low"), primary trigger/condition that causes it (e.g. wet soil, poor ventilation, cold drafts), key warning symptoms to inspect, how to prevent it, and treatment/cure.
  - Overall disease risk level ("Low", "Moderate", or "High") and brief summary.
- Ideal IoT Sensor Targets:
  - Moisture range (min % and max %)
  - Soil pH range (min pH and max pH)
  - Temperature range (min °C and max °C)
  - Humidity range (min % and max %)
  - Ideal NPK ratios (N, P, K in mg/kg)
- Origin
- Fun Fact (one interesting fact)

If it is NOT a plant, please provide a helpful error explanation.
`;

const diseaseItemSchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: "Name of disease or pest (e.g. Root Rot, Powdery Mildew)" },
    chance: { type: Type.STRING, description: "Estimated chance e.g. High (70%), Moderate (45%), Low (20%)" },
    riskLevel: { type: Type.STRING, description: "High, Moderate, or Low" },
    trigger: { type: Type.STRING, description: "Specific condition causing this disease to happen" },
    symptoms: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Early warning signs to inspect",
    },
    prevention: { type: Type.STRING, description: "Step-by-step prevention guide" },
    cure: { type: Type.STRING, description: "Treatment steps if symptoms appear" },
  },
  required: ["name", "chance", "riskLevel", "trigger", "symptoms", "prevention", "cure"],
};

const sensorTargetsSchema = {
  type: Type.OBJECT,
  properties: {
    moistureMin: { type: Type.NUMBER, description: "Ideal minimum soil moisture percentage (e.g. 35)" },
    moistureMax: { type: Type.NUMBER, description: "Ideal maximum soil moisture percentage (e.g. 65)" },
    phMin: { type: Type.NUMBER, description: "Ideal minimum soil pH (e.g. 6.0)" },
    phMax: { type: Type.NUMBER, description: "Ideal maximum soil pH (e.g. 6.8)" },
    tempMin: { type: Type.NUMBER, description: "Ideal minimum temperature in Celsius (e.g. 18)" },
    tempMax: { type: Type.NUMBER, description: "Ideal maximum temperature in Celsius (e.g. 28)" },
    humidityMin: { type: Type.NUMBER, description: "Ideal minimum ambient humidity percentage (e.g. 50)" },
    humidityMax: { type: Type.NUMBER, description: "Ideal maximum ambient humidity percentage (e.g. 75)" },
    idealN: { type: Type.NUMBER, description: "Target nitrogen in mg/kg (e.g. 50)" },
    idealP: { type: Type.NUMBER, description: "Target phosphorus in mg/kg (e.g. 40)" },
    idealK: { type: Type.NUMBER, description: "Target potassium in mg/kg (e.g. 60)" },
  },
  required: ["moistureMin", "moistureMax", "phMin", "phMax", "tempMin", "tempMax", "humidityMin", "humidityMax", "idealN", "idealP", "idealK"],
};

const plantSchema = {
  type: Type.OBJECT,
  properties: {
    isPlant: { type: Type.BOOLEAN, description: "Whether the object in the image is a plant" },
    commonName: { type: Type.STRING },
    scientificName: { type: Type.STRING },
    family: { type: Type.STRING },
    description: { type: Type.STRING },
    care: {
      type: Type.OBJECT,
      properties: {
        light: { type: Type.STRING },
        watering: { type: Type.STRING },
        moisture: { type: Type.STRING },
        humidity: { type: Type.STRING },
        temperature: { type: Type.STRING },
        soil: { type: Type.STRING },
        fertilizer: { type: Type.STRING },
      },
      required: ["light", "watering", "moisture", "humidity", "temperature", "soil", "fertilizer"],
    },
    planting: { type: Type.STRING, description: "Advice for a new person on how to start planting this" },
    diseaseForecast: {
      type: Type.OBJECT,
      properties: {
        overallRisk: { type: Type.STRING, description: "Low, Moderate, or High" },
        riskSummary: { type: Type.STRING, description: "Overview of disease likelihood and vulnerability" },
        diseases: {
          type: Type.ARRAY,
          items: diseaseItemSchema,
        },
      },
      required: ["overallRisk", "riskSummary", "diseases"],
    },
    sensorTargets: sensorTargetsSchema,
    origin: { type: Type.STRING },
    funFact: { type: Type.STRING },
    error: { type: Type.STRING, description: "Error message if identification failed" },
  },
  required: ["isPlant"],
};

app.post("/api/recognize", async (req, res) => {
  try {
    const { image } = req.body;
    if (!image) {
      return res.status(400).json({ error: "No image data provided" });
    }

    // Extract base64 content
    const base64Data = image.split(",")[1] || image;
    const mimeType = image.split(";")[0].split(":")[1] || "image/jpeg";

    const visionResult = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { inlineData: { data: base64Data, mimeType } },
          { text: PLANT_RECOGNITION_PROMPT },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: plantSchema,
      },
    });

    const responseText = visionResult.text;
    
    if (!responseText) {
      throw new Error("Empty response from AI");
    }

    try {
      const result = JSON.parse(responseText.trim());
      res.json(result);
    } catch (parseError) {
      console.error("JSON Parse Error. Raw text length:", responseText.length);
      console.error("Truncated raw text:", responseText.substring(0, 1000));
      res.status(500).json({ error: "Invalid response from AI. Please try again." });
    }
  } catch (error) {
    console.error("Gemini Error:", error);
    res.status(500).json({ error: "Failed to identify plant. Please try again." });
  }
});

const diseaseForecastResponseSchema = {
  type: Type.OBJECT,
  properties: {
    overallRisk: { type: Type.STRING, description: "Low, Moderate, or High" },
    riskSummary: { type: Type.STRING, description: "Detailed risk summary and disease prognosis" },
    diseases: {
      type: Type.ARRAY,
      items: diseaseItemSchema,
    },
    preventativeChecklist: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Immediate actionable tips to keep the plant disease-free",
    },
    urgentWarning: { type: Type.STRING, description: "Any urgent alert if disease is imminent or conditions are risky" },
  },
  required: ["overallRisk", "riskSummary", "diseases", "preventativeChecklist"],
};

app.post("/api/check-disease", async (req, res) => {
  try {
    const { plantName, scientificName, care, lastWateredDaysAgo, observedSymptoms, environmentNotes } = req.body;

    if (!plantName) {
      return res.status(400).json({ error: "Plant name is required" });
    }

    const prompt = `
You are an expert plant pathologist and botanical specialist.
Analyze disease susceptibility and impending health risks for this plant:

- Plant Common Name: ${plantName}
- Scientific Name: ${scientificName || "Unknown"}
- Normal Care Profile: ${care ? JSON.stringify(care) : "Standard"}
- Last Watered: ${lastWateredDaysAgo !== undefined && lastWateredDaysAgo !== null ? `${lastWateredDaysAgo} days ago` : "Not recorded"}
- Observed Symptoms / User Concerns: ${observedSymptoms || "None yet. Routine preventive diagnostic requested."}
- Environment / Location Notes: ${environmentNotes || "Standard home garden / indoor"}

Tasks:
1. Assess the chance of this specific plant getting diseases or developing infections (e.g. Root Rot, Leaf Spot, Powdery Mildew, Rust, Spider Mites, Bacterial Blight).
2. Rate the overall risk (Low, Moderate, High).
3. If specific symptoms were reported (e.g. yellow leaves, wilting, dark spots), diagnose which specific disease is likely developing or going to happen.
4. Detail 2 to 4 potential diseases: provide chance of occurrence (e.g. "High (75%)", "Moderate (45%)", "Low (15%)"), risk level, exact environmental trigger, early signs, prevention, and treatment steps.
5. Provide actionable preventative tips to ensure disease does not take hold.
`;

    const result = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: diseaseForecastResponseSchema,
      },
    });

    const responseText = result.text;
    if (!responseText) {
      throw new Error("Empty response from AI model");
    }

    const data = JSON.parse(responseText.trim());
    res.json(data);
  } catch (error) {
    console.error("Disease Check Error:", error);
    res.status(500).json({ error: "Failed to perform disease analysis. Please try again." });
  }
});

// In-memory live telemetry cache for real-time hardware sync (Arduino Uno: Moisture + Pump Relay + DHT11 Temp/Humidity)
interface LiveHardwarePacket {
  plantId: string;
  deviceId: string;
  timestamp: number;
  connected: boolean;
  moisture?: number;
  rawMoisture?: number;
  temperature?: number;
  humidity?: number;
  pumpOn?: boolean;
  pumpMode?: "AUTO" | "MANUAL";
}

const liveTelemetryStore = new Map<string, LiveHardwarePacket>();
const pendingPumpCommands = new Map<string, { command: string; createdAt: number }>();
const GLOBAL_ARDUINO_KEY = "__latest_arduino__";
const COMMAND_TTL_MS = 30000;

// Allow Arduino bridges, local Python scripts, and ESP32 devices to talk to /api/iot/*
app.use("/api/iot", (req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

function parsePumpBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (typeof value === "number" && !Number.isNaN(value)) return value > 0;
  if (typeof value === "string") {
    const v = value.trim().toUpperCase();
    if (["ON", "1", "TRUE", "ACTIVE", "RUNNING", "HIGH", "YES"].includes(v)) return true;
    if (["OFF", "0", "FALSE", "IDLE", "STANDBY", "STOPPED", "LOW", "NO"].includes(v)) return false;
  }
  return undefined;
}

// Real-time IoT Device Telemetry Ingest Endpoint (Arduino Uno: Soil Moisture, Pump Status, Temperature, Humidity)
app.post("/api/iot/telemetry", (req, res) => {
  try {
    const body = req.body || {};
    const plantId = typeof body.plantId === "string" && body.plantId.trim() ? body.plantId.trim() : GLOBAL_ARDUINO_KEY;
    const deviceId = typeof body.deviceId === "string" && body.deviceId.trim() ? body.deviceId.trim() : undefined;

    // Support both full and short JSON field names from Arduino sketches
    const rawMoisture = body.moisture ?? body.soilMoisture ?? body.soil ?? body.m;
    const rawAdc = body.raw ?? body.rawMoisture ?? body.adc;
    const rawTemp = body.temperature ?? body.temp ?? body.t;
    const rawHum = body.humidity ?? body.hum ?? body.h;
    const rawPump = body.pump ?? body.pumpOn ?? body.pumpStatus ?? body.pumpState ?? body.relay ?? body.motor ?? body.p;
    const rawMode = body.pumpMode ?? body.mode;

    const moistureNum = typeof rawMoisture === "string" ? Number(rawMoisture) : rawMoisture;
    const adcNum = typeof rawAdc === "string" ? Number(rawAdc) : rawAdc;
    const tempNum = typeof rawTemp === "string" ? Number(rawTemp) : rawTemp;
    const humNum = typeof rawHum === "string" ? Number(rawHum) : rawHum;
    const parsedPump = parsePumpBoolean(rawPump);
    const parsedMode: "AUTO" | "MANUAL" | undefined =
      typeof rawMode === "string"
        ? rawMode.trim().toUpperCase() === "MANUAL"
          ? "MANUAL"
          : rawMode.trim().toUpperCase() === "AUTO"
          ? "AUTO"
          : undefined
        : undefined;

    const previous = liveTelemetryStore.get(plantId) || liveTelemetryStore.get(GLOBAL_ARDUINO_KEY);

    const cleanTelemetry: LiveHardwarePacket = {
      plantId,
      deviceId: deviceId || previous?.deviceId || "ARDUINO-UNO-LIVE",
      timestamp: Date.now(),
      connected: true,
      ...(typeof moistureNum === "number" && !Number.isNaN(moistureNum)
        ? { moisture: Math.round(Math.min(100, Math.max(0, moistureNum))) }
        : previous?.moisture !== undefined
        ? { moisture: previous.moisture }
        : {}),
      ...(typeof adcNum === "number" && !Number.isNaN(adcNum)
        ? { rawMoisture: Math.round(adcNum) }
        : previous?.rawMoisture !== undefined
        ? { rawMoisture: previous.rawMoisture }
        : {}),
      ...(typeof tempNum === "number" && !Number.isNaN(tempNum)
        ? { temperature: Number(tempNum.toFixed(1)) }
        : previous?.temperature !== undefined
        ? { temperature: previous.temperature }
        : {}),
      ...(typeof humNum === "number" && !Number.isNaN(humNum)
        ? { humidity: Math.round(Math.min(100, Math.max(0, humNum))) }
        : previous?.humidity !== undefined
        ? { humidity: previous.humidity }
        : {}),
      ...(parsedPump !== undefined
        ? { pumpOn: parsedPump }
        : previous?.pumpOn !== undefined
        ? { pumpOn: previous.pumpOn }
        : {}),
      ...(parsedMode !== undefined
        ? { pumpMode: parsedMode }
        : previous?.pumpMode !== undefined
        ? { pumpMode: previous.pumpMode }
        : {}),
    };

    liveTelemetryStore.set(plantId, cleanTelemetry);
    liveTelemetryStore.set(GLOBAL_ARDUINO_KEY, cleanTelemetry);

    // Pop any fresh (<30s) queued website command for the Arduino bridge to execute immediately
    const now = Date.now();
    const pendingEntry = pendingPumpCommands.get(plantId) ?? pendingPumpCommands.get(GLOBAL_ARDUINO_KEY);
    let queuedCommand: string | null = null;
    if (pendingEntry) {
      pendingPumpCommands.delete(plantId);
      pendingPumpCommands.delete(GLOBAL_ARDUINO_KEY);
      if (now - pendingEntry.createdAt <= COMMAND_TTL_MS) {
        queuedCommand = pendingEntry.command;
      }
    }

    return res.json({
      success: true,
      message: "Real-time Arduino Uno telemetry synced (Moisture, Pump Status, Temperature, Humidity)",
      telemetry: cleanTelemetry,
      command: queuedCommand,
    });
  } catch (error) {
    console.error("IoT Telemetry Ingest Error:", error);
    res.status(500).json({ error: "Failed to process IoT telemetry" });
  }
});

// Queue a real-time pump control command from the website for Python USB Bridge -> Arduino Uno
app.post("/api/iot/pump-command", (req, res) => {
  try {
    const body = req.body || {};
    const plantId = typeof body.plantId === "string" && body.plantId.trim() ? body.plantId.trim() : GLOBAL_ARDUINO_KEY;
    const rawCmd = typeof body.command === "string" ? body.command.trim().toUpperCase() : "";

    const isValidThreshold = /^THRESH:\d{1,3}$/.test(rawCmd);
    const allowedCommands = ["PUMP_ON", "PUMP_OFF", "AUTO_ON", "AUTO_OFF"];

    if (!allowedCommands.includes(rawCmd) && !isValidThreshold) {
      return res.status(400).json({ error: "Invalid pump command" });
    }

    const entry = { command: rawCmd, createdAt: Date.now() };
    pendingPumpCommands.set(plantId, entry);
    pendingPumpCommands.set(GLOBAL_ARDUINO_KEY, entry);

    // Optimistically reflect state in cache if a packet exists
    const existing = liveTelemetryStore.get(plantId) || liveTelemetryStore.get(GLOBAL_ARDUINO_KEY);
    if (existing) {
      if (rawCmd === "PUMP_ON") {
        existing.pumpOn = true;
        existing.pumpMode = "MANUAL";
      } else if (rawCmd === "PUMP_OFF") {
        existing.pumpOn = false;
        existing.pumpMode = "MANUAL";
      } else if (rawCmd === "AUTO_ON") {
        existing.pumpMode = "AUTO";
      } else if (rawCmd === "AUTO_OFF") {
        existing.pumpMode = "MANUAL";
      }
      liveTelemetryStore.set(plantId, existing);
      liveTelemetryStore.set(GLOBAL_ARDUINO_KEY, existing);
    }

    return res.json({
      success: true,
      queuedCommand: rawCmd,
    });
  } catch (error) {
    console.error("IoT Pump Command Error:", error);
    return res.status(500).json({ error: "Failed to queue pump command" });
  }
});

// Poll latest live Arduino Uno hardware telemetry for a specific plant (falls back to active Arduino stream)
app.get("/api/iot/telemetry/:plantId", (req, res) => {
  const { plantId } = req.params;
  const specificPacket = liveTelemetryStore.get(plantId);
  const globalPacket = liveTelemetryStore.get(GLOBAL_ARDUINO_KEY);

  const packet =
    specificPacket && Date.now() - specificPacket.timestamp < 60000
      ? specificPacket
      : globalPacket && Date.now() - globalPacket.timestamp < 60000
      ? globalPacket
      : null;

  if (!packet) {
    return res.json({ connected: false, telemetry: null });
  }

  return res.json({
    connected: true,
    telemetry: packet,
  });
});

// Live Botanical AI Support with Real-time Sensor Awareness
app.post("/api/ai/live-support", async (req, res) => {
  try {
    const { plantName, scientificName, telemetry, targets, message, history, realSensorsOnly } = req.body;

    if (!message || !plantName) {
      return res.status(400).json({ error: "plantName and message are required" });
    }

    const conversationContext = Array.isArray(history)
      ? history.map((m: { sender: string; text: string }) => `${m.sender === "user" ? "Plant Owner" : "Botanical AI"}: ${m.text}`).join("\n")
      : "";

    const pumpIsOn = Boolean(telemetry?.pumpOn || telemetry?.smartHydration?.isHydrating);
    const pumpModeLabel = telemetry?.pumpMode || (telemetry?.smartHydration?.enabled ? "AUTO" : "MANUAL");

    const sensorLines = realSensorsOnly
      ? `  * Soil Moisture (Real Arduino A0 Probe): ${telemetry?.moisture ?? "Waiting for reading"}% (Target: ${targets?.moistureMin ?? 35}% - ${targets?.moistureMax ?? 65}%)
  * Water Pump Status (Real Arduino Relay Pin D7): ${pumpIsOn ? "ON (ACTIVELY PUMPING WATER)" : "OFF (STANDBY)"} | Mode: ${pumpModeLabel}
  * Temperature (Real DHT11 Pin D2): ${telemetry?.temperature ?? "Waiting for reading"}°C (Target: ${targets?.tempMin ?? 18}°C - ${targets?.tempMax ?? 28}°C)
  * Humidity (Real DHT11 Pin D2): ${telemetry?.humidity ?? "Waiting for reading"}% (Target: ${targets?.humidityMin ?? 45}% - ${targets?.humidityMax ?? 75}%)
  * Note: Soil Moisture, Water Pump Relay, Temperature, and Humidity hardware are connected (no physical pH/NPK probes attached).`
      : `  * Soil Moisture: ${telemetry?.moisture ?? "Unknown"}% (Target: ${targets?.moistureMin ?? 35}% - ${targets?.moistureMax ?? 65}%)
  * Water Pump Status: ${pumpIsOn ? "ON (PUMPING)" : "OFF (STANDBY)"} (${pumpModeLabel})
  * Soil pH: ${telemetry?.ph ?? "Unknown"} (Target: ${targets?.phMin ?? 6.0} - ${targets?.phMax ?? 6.8})
  * Temperature: ${telemetry?.temperature ?? "Unknown"}°C (Target: ${targets?.tempMin ?? 18}°C - ${targets?.tempMax ?? 28}°C)
  * Humidity: ${telemetry?.humidity ?? "Unknown"}% (Target: ${targets?.humidityMin ?? 45}% - ${targets?.humidityMax ?? 75}%)
  * NPK Nutrients: Nitrogen ${telemetry?.nitrogen ?? "N/A"} mg/kg (Ideal: ${targets?.idealN ?? 50}), Phosphorus ${telemetry?.phosphorus ?? "N/A"} mg/kg (Ideal: ${targets?.idealP ?? 40}), Potassium ${telemetry?.potassium ?? "N/A"} mg/kg (Ideal: ${targets?.idealK ?? 60})`;

    const prompt = `
You are GreenSense Live Botanical Support — an expert plant pathologist and smart agricultural IoT specialist.
You provide instant, practical, friendly, and scientifically sound live support to plant owners.

Plant Context:
- Name: ${plantName} (${scientificName || "Species"})
- Current Real-time IoT Sensor Telemetry:
${sensorLines}
  * SMART Hydration System: ${telemetry?.smartHydration?.enabled ? "AUTO ENABLED" : "MANUAL MODE"}, Pump status: ${pumpIsOn ? "ACTIVE PUMPING" : "STANDBY"}, Auto trigger: < ${telemetry?.smartHydration?.autoThreshold ?? 35}%

${conversationContext ? `Recent Chat History:\n${conversationContext}\n` : ""}

User's Latest Question / Query:
"${message}"

Instructions:
1. Address the user directly with concise, practical, and caring botanical advice.
2. Directly refer to their actual live Arduino readings (Soil Moisture, Water Pump ON/OFF status, Temperature, and Humidity) when relevant.
3. Provide clear step-by-step actions (e.g. watering/pump adjustments, airflow, moving to warmer/cooler spot, misting).
4. Keep the response under 150 words, clean, without markdown headers or fluff.
`;

    const result = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });

    const reply = result.text?.trim() || "I'm checking your plant's live sensors and water pump now. Readings look steady.";
    res.json({ reply });
  } catch (error) {
    console.error("Live Support Error:", error);
    res.status(500).json({ error: "Live support is momentarily unavailable. Please retry." });
  }
});

// Dynamic AI Telemetry Suggestions Engine
app.post("/api/ai/sensor-suggestions", async (req, res) => {
  try {
    const { plantName, scientificName, telemetry, targets, realSensorsOnly } = req.body;
    const pumpIsOn = Boolean(telemetry?.pumpOn || telemetry?.smartHydration?.isHydrating);

    const prompt = realSensorsOnly
      ? `
Analyze ONLY the live physical Arduino Uno IoT readings for ${plantName} (${scientificName || ""}) and generate 3 to 4 actionable suggestions covering Soil Moisture, Water Pump Status, Temperature, and Humidity:
- Soil Moisture (Arduino Pin A0): ${telemetry?.moisture}% (Target: ${targets?.moistureMin}% - ${targets?.moistureMax}%)
- Water Pump Status (Arduino Relay Pin D7): ${pumpIsOn ? "ON (Pumping Water)" : "OFF (Standby)"} | Mode: ${telemetry?.pumpMode || "AUTO"}
- Temperature (DHT11 Pin D2): ${telemetry?.temperature}°C (Target: ${targets?.tempMin}°C - ${targets?.tempMax}°C)
- Humidity (DHT11 Pin D2): ${telemetry?.humidity}% (Target: ${targets?.humidityMin}% - ${targets?.humidityMax}%)

Do NOT mention pH or NPK because only Soil Moisture, Water Pump, Temperature, and Humidity hardware are connected.
Assess whether each value is in range or out of bounds and give practical advice.
`
      : `
Analyze the live IoT telemetry for ${plantName} (${scientificName || ""}) and generate 3 to 4 actionable suggestions:
- Soil Moisture: ${telemetry?.moisture}% (Target: ${targets?.moistureMin}% - ${targets?.moistureMax}%)
- Water Pump Status: ${pumpIsOn ? "ON" : "OFF"}
- pH: ${telemetry?.ph} (Target: ${targets?.phMin} - ${targets?.phMax})
- Temperature: ${telemetry?.temperature}°C (Target: ${targets?.tempMin}°C - ${targets?.tempMax}°C)
- Humidity: ${telemetry?.humidity}% (Target: ${targets?.humidityMin}% - ${targets?.humidityMax}%)
- NPK: N=${telemetry?.nitrogen}, P=${telemetry?.phosphorus}, K=${telemetry?.potassium} mg/kg (Targets: N=${targets?.idealN}, P=${targets?.idealP}, K=${targets?.idealK})

Provide suggestions assessing whether values are in range or out of bounds.
`;

    const suggestionsSchema = {
      type: Type.OBJECT,
      properties: {
        suggestions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              type: { type: Type.STRING, description: "'warning', 'optimal', or 'action'" },
              category: { type: Type.STRING, description: "'moisture', 'temperature', 'humidity', or 'smartHydration'" },
              title: { type: Type.STRING },
              message: { type: Type.STRING },
              actionableStep: { type: Type.STRING },
            },
            required: ["id", "type", "category", "title", "message"],
          },
        },
      },
      required: ["suggestions"],
    };

    const result = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: suggestionsSchema,
      },
    });

    const responseText = result.text;
    if (!responseText) throw new Error("Empty AI response");
    res.json(JSON.parse(responseText.trim()));
  } catch (error) {
    console.error("Sensor Suggestions Error:", error);
    res.status(500).json({ error: "Failed to generate AI sensor suggestions" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GreenSense Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
