/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GardenPlant, IoTTelemetry, TargetSensorRanges, AISuggestionItem } from "../types";

export function getSpeciesSensorTargets(plant: GardenPlant): TargetSensorRanges {
  const commonName = (plant.plantInfo.commonName || plant.customName).toLowerCase();
  const care = plant.plantInfo.care;
  const isSucculent = commonName.includes("succulent") || commonName.includes("cactus") || commonName.includes("aloe") || commonName.includes("snake") || commonName.includes("jade");
  const isFern = commonName.includes("fern") || commonName.includes("moss") || commonName.includes("calathea") || commonName.includes("fittonia");
  const isFruiting = commonName.includes("tomato") || commonName.includes("pepper") || commonName.includes("strawberry") || commonName.includes("citrus");
  const isOrchid = commonName.includes("orchid");

  if (plant.plantInfo.sensorTargets) {
    return plant.plantInfo.sensorTargets;
  }

  if (isSucculent) {
    return {
      moistureMin: 15,
      moistureMax: 35,
      phMin: 6.0,
      phMax: 7.2,
      tempMin: 16,
      tempMax: 32,
      humidityMin: 30,
      humidityMax: 50,
      idealN: 25,
      idealP: 35,
      idealK: 45,
    };
  }

  if (isFern) {
    return {
      moistureMin: 55,
      moistureMax: 80,
      phMin: 5.5,
      phMax: 6.5,
      tempMin: 18,
      tempMax: 26,
      humidityMin: 65,
      humidityMax: 90,
      idealN: 45,
      idealP: 30,
      idealK: 40,
    };
  }

  if (isFruiting) {
    return {
      moistureMin: 45,
      moistureMax: 70,
      phMin: 6.0,
      phMax: 6.8,
      tempMin: 20,
      tempMax: 30,
      humidityMin: 50,
      humidityMax: 70,
      idealN: 60,
      idealP: 50,
      idealK: 75,
    };
  }

  if (isOrchid) {
    return {
      moistureMin: 30,
      moistureMax: 55,
      phMin: 5.5,
      phMax: 6.5,
      tempMin: 18,
      tempMax: 28,
      humidityMin: 55,
      humidityMax: 80,
      idealN: 35,
      idealP: 40,
      idealK: 45,
    };
  }

  // Standard tropical / indoor foliage (Monstera, Pothos, Ficus, Philodendron)
  return {
    moistureMin: 35,
    moistureMax: 65,
    phMin: 6.0,
    phMax: 6.8,
    tempMin: 18,
    tempMax: 28,
    humidityMin: 45,
    humidityMax: 75,
    idealN: 50,
    idealP: 40,
    idealK: 60,
  };
}

export function generateInitialTelemetry(plant: GardenPlant): IoTTelemetry {
  const targets = getSpeciesSensorTargets(plant);
  const now = Date.now();

  // Generate initial values comfortably within or slightly drifting from optimal
  const moisture = Math.round(targets.moistureMin + (targets.moistureMax - targets.moistureMin) * 0.45);
  const ph = Number(((targets.phMin + targets.phMax) / 2).toFixed(1));
  const temperature = Number(((targets.tempMin + targets.tempMax) / 2 + 1.2).toFixed(1));
  const humidity = Math.round((targets.humidityMin + targets.humidityMax) / 2);

  const history = [
    { timestamp: now - 3600000 * 6, moisture: moisture + 5, ph: ph, temperature: temperature - 1.1, humidity: humidity + 4 },
    { timestamp: now - 3600000 * 4, moisture: moisture + 3, ph: ph + 0.1, temperature: temperature - 0.5, humidity: humidity + 2 },
    { timestamp: now - 3600000 * 2, moisture: moisture + 1, ph: ph, temperature: temperature + 0.4, humidity: humidity - 1 },
    { timestamp: now, moisture, ph, temperature, humidity },
  ];

  return {
    deviceId: `ESP32-BOTANIC-${plant.id.substring(plant.id.length - 4).toUpperCase()}`,
    connected: true,
    lastUpdated: now,
    batteryPercent: 94,
    signalStrength: -58,
    moisture,
    ph,
    temperature,
    humidity,
    pumpOn: false,
    pumpMode: "AUTO",
    nitrogen: targets.idealN - 4,
    phosphorus: targets.idealP - 2,
    potassium: targets.idealK + 3,
    smartHydration: {
      enabled: true,
      autoThreshold: targets.moistureMin,
      targetMoisture: Math.round(targets.moistureMin + (targets.moistureMax - targets.moistureMin) * 0.7),
      dispenseAmountMl: 150,
      isHydrating: false,
      lastHydratedAt: plant.lastWatered || now - 86400000 * 2,
      totalDispensedMl: 450,
    },
    history,
  };
}

export function generateAISuggestions(
  plant: GardenPlant,
  telemetry: IoTTelemetry,
  realSensorsOnly = true
): AISuggestionItem[] {
  const targets = getSpeciesSensorTargets(plant);
  const suggestions: AISuggestionItem[] = [];

  // 1. Moisture Check (Real Arduino Pin A0)
  if (telemetry.moisture < targets.moistureMin) {
    suggestions.push({
      id: "sug-moisture-low",
      type: "warning",
      category: "moisture",
      title: "Low Soil Moisture Detected",
      message: `Live Soil Moisture is ${telemetry.moisture}%, below target minimum of ${targets.moistureMin}%. Roots may experience dryness stress.`,
      actionableStep: telemetry.smartHydration.enabled
        ? "Smart Hydration will automatically engage, or water with 150-200ml room temperature water."
        : "Water your plant with 150-200ml room temperature water until moisture enters the target range.",
    });
  } else if (telemetry.moisture > targets.moistureMax) {
    suggestions.push({
      id: "sug-moisture-high",
      type: "warning",
      category: "moisture",
      title: "Soil Moisture Saturated",
      message: `Live Soil Moisture is ${telemetry.moisture}%, exceeding safe upper bound of ${targets.moistureMax}%. Risk of root fungal rot.`,
      actionableStep: "Pause watering, check pot drainage holes, and allow top soil to dry before next cycle.",
    });
  } else {
    suggestions.push({
      id: "sug-moisture-ok",
      type: "optimal",
      category: "moisture",
      title: "Soil Moisture is in Sweet Spot",
      message: `Live Soil Moisture is ${telemetry.moisture}% (Target: ${targets.moistureMin}% - ${targets.moistureMax}%). Root respiration is optimal.`,
    });
  }

  // 2. Temperature Check (Real DHT11 Pin D2)
  if (telemetry.temperature < targets.tempMin) {
    suggestions.push({
      id: "sug-temp-low",
      type: "warning",
      category: "temperature",
      title: "Low Temperature Warning",
      message: `Live DHT11 temperature is ${telemetry.temperature}°C, colder than ideal ${targets.tempMin}°C. Plant growth may slow down.`,
      actionableStep: "Move plant away from cold window drafts or direct AC airflow.",
    });
  } else if (telemetry.temperature > targets.tempMax) {
    suggestions.push({
      id: "sug-temp-high",
      type: "warning",
      category: "temperature",
      title: "High Temperature / Heat Stress",
      message: `Live DHT11 temperature is ${telemetry.temperature}°C, above ideal limit of ${targets.tempMax}°C. High moisture evaporation expected.`,
      actionableStep: "Provide filtered shade and monitor soil moisture more closely.",
    });
  } else {
    suggestions.push({
      id: "sug-temp-ok",
      type: "optimal",
      category: "temperature",
      title: "Ambient Temperature Optimal",
      message: `Live DHT11 temperature is ${telemetry.temperature}°C (Target: ${targets.tempMin}°C - ${targets.tempMax}°C). Ideal for steady photosynthesis.`,
    });
  }

  // 3. Humidity Check (Real DHT11 Pin D2)
  if (telemetry.humidity < targets.humidityMin) {
    suggestions.push({
      id: "sug-humidity-low",
      type: "action",
      category: "humidity",
      title: "Dry Ambient Air Detected",
      message: `Live DHT11 humidity is ${telemetry.humidity}%, below ideal ${targets.humidityMin}%. Leaves may develop crispy tips.`,
      actionableStep: "Group plants together, place pot on a water pebble tray, or mist surrounding air.",
    });
  } else if (telemetry.humidity > targets.humidityMax) {
    suggestions.push({
      id: "sug-humidity-high",
      type: "warning",
      category: "humidity",
      title: "Elevated Ambient Humidity",
      message: `Live DHT11 humidity is ${telemetry.humidity}%, above ideal ${targets.humidityMax}%. Stagnant humid air increases fungal leaf spot risk.`,
      actionableStep: "Increase gentle airflow around foliage and avoid misting leaves.",
    });
  } else {
    suggestions.push({
      id: "sug-humidity-ok",
      type: "optimal",
      category: "humidity",
      title: "Relative Humidity Balanced",
      message: `Live DHT11 humidity is ${telemetry.humidity}% (Target: ${targets.humidityMin}% - ${targets.humidityMax}%). Great foliar comfort.`,
    });
  }

  // 4. Water Pump Status Check (Real Arduino Relay Pin D7)
  const isPumpRunning = Boolean(telemetry.pumpOn || telemetry.smartHydration.isHydrating);
  if (isPumpRunning) {
    suggestions.push({
      id: "sug-pump-active",
      type: "action",
      category: "smartHydration",
      title: "Water Pump Actively Running",
      message: `Arduino water pump relay is currently ON (${telemetry.pumpMode || "AUTO"} mode) while soil moisture reads ${telemetry.moisture}%.`,
      actionableStep: `Pump will stop automatically once moisture recovers, or click Turn Pump OFF anytime.`,
    });
  } else if (telemetry.moisture < targets.moistureMin) {
    suggestions.push({
      id: "sug-pump-ready",
      type: "action",
      category: "smartHydration",
      title: "Water Pump Standby — Irrigation Recommended",
      message: `Pump is currently OFF while soil moisture (${telemetry.moisture}%) is below your plant's ${targets.moistureMin}% minimum.`,
      actionableStep: "Turn the Arduino Water Pump ON from the Pump Status card or enable Auto Mode.",
    });
  }

  if (realSensorsOnly) {
    return suggestions;
  }

  // Optional pH & NPK checks (only when full industrial probes are attached)
  if (telemetry.ph < targets.phMin) {
    suggestions.push({
      id: "sug-ph-acid",
      type: "action",
      category: "ph",
      title: "Soil Acidity Elevated (Low pH)",
      message: `Soil pH is ${telemetry.ph}, below recommended ${targets.phMin} - ${targets.phMax}.`,
      actionableStep: "Top-dress with a pinch of agricultural lime to buffer pH.",
    });
  } else if (telemetry.ph > targets.phMax) {
    suggestions.push({
      id: "sug-ph-alkaline",
      type: "action",
      category: "ph",
      title: "Soil Alkalinity Elevated (High pH)",
      message: `Soil pH is ${telemetry.ph}, above ideal ${targets.phMin} - ${targets.phMax}.`,
      actionableStep: "Water with slightly acidic rainwater.",
    });
  }

  return suggestions;
}

export function simulateSmartHydrationCycle(
  telemetry: IoTTelemetry,
  dispenseMl?: number
): IoTTelemetry {
  const targets = {
    targetMoisture: telemetry.smartHydration.targetMoisture,
    dispenseAmountMl: dispenseMl || telemetry.smartHydration.dispenseAmountMl,
  };

  const newMoisture = Math.min(100, Math.max(telemetry.moisture + 22, targets.targetMoisture));
  const now = Date.now();

  const newHistory = [
    ...(telemetry.history || []),
    {
      timestamp: now,
      moisture: newMoisture,
      ph: telemetry.ph,
      temperature: telemetry.temperature,
      humidity: telemetry.humidity,
    },
  ];

  return {
    ...telemetry,
    moisture: newMoisture,
    lastUpdated: now,
    smartHydration: {
      ...telemetry.smartHydration,
      isHydrating: false,
      lastHydratedAt: now,
      totalDispensedMl: telemetry.smartHydration.totalDispensedMl + targets.dispenseAmountMl,
    },
    history: newHistory.slice(-10),
  };
}

export function getHardwareIntegrationSnippets(plant: GardenPlant) {
  const deviceId = plant.telemetry?.deviceId || `ESP32-${plant.id.slice(-4).toUpperCase()}`;
  const apiUrl = window.location.origin + "/api/iot/telemetry";

  const curlSnippet = `curl -X POST "${apiUrl}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "plantId": "${plant.id}",
    "deviceId": "${deviceId}",
    "moisture": 48,
    "temperature": 23.2,
    "humidity": 62,
    "pump": true,
    "mode": "AUTO"
  }'`;

  const esp32Snippet = `// ESP32 Arduino C++ Firmware Snippet for GreenSense IoT Probe
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
const char* serverUrl = "${apiUrl}";
const char* plantId = "${plant.id}";

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  Serial.println("WiFi Connected!");
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");

    // Read analog/RS485 sensor values
    float moisture = map(analogRead(34), 3200, 1400, 0, 100);
    float ph = analogRead(35) * (14.0 / 4095.0);
    float temp = 22.5; // From DHT22 or SHT31
    float hum = 60.0;
    
    StaticJsonDocument<256> doc;
    doc["plantId"] = plantId;
    doc["deviceId"] = "${deviceId}";
    doc["moisture"] = moisture;
    doc["ph"] = ph;
    doc["temperature"] = temp;
    doc["humidity"] = hum;
    doc["nitrogen"] = 45;
    doc["phosphorus"] = 36;
    doc["potassium"] = 58;

    String requestBody;
    serializeJson(doc, requestBody);
    int httpResponseCode = http.POST(requestBody);
    Serial.printf("Telemetry sent! Response: %d\\n", httpResponseCode);
    http.end();
  }
  delay(10000); // 10s sensor reporting interval
}`;

  const arduinoUnoSnippet = `// GreenSense — Arduino Uno + Soil Moisture (A0) + DHT11 (Pin D2) + Water Pump Relay (Pin D7)
// Required Library: "DHT sensor library" by Adafruit (Install via Arduino Library Manager)
#include <DHT.h>

#define DHTPIN 2          // DHT11 DATA pin -> Arduino Digital Pin 2
#define DHTTYPE DHT11     // DHT11 sensor
#define MOISTURE_PIN A0   // Soil Moisture AO/AOUT pin -> Arduino Analog Pin A0
#define PUMP_PIN 7        // 5V Relay IN pin (Water Pump) -> Arduino Digital Pin 7

// Most 5V relay modules are ACTIVE-LOW (LOW = Pump ON, HIGH = Pump OFF).
// If your relay turns ON on HIGH instead, change this to false:
const bool RELAY_ACTIVE_LOW = true;

// Soil moisture calibration values (tune in Serial Monitor or 1-click calibrate in website):
const int DRY_VALUE = 1023;
const int WET_VALUE = 300;

DHT dht(DHTPIN, DHTTYPE);

bool autoMode = true;
bool pumpState = false;
int autoThreshold = ${plant.telemetry?.smartHydration?.autoThreshold ?? 35}; // Auto pump ON below this %
unsigned long lastSendMs = 0;

void setPump(bool on) {
  pumpState = on;
  if (RELAY_ACTIVE_LOW) {
    digitalWrite(PUMP_PIN, on ? LOW : HIGH);
  } else {
    digitalWrite(PUMP_PIN, on ? HIGH : LOW);
  }
}

void sendTelemetry(int moisturePercent, int rawMoisture, float temp, float hum) {
  Serial.print("{\\"moisture\\":");
  Serial.print(moisturePercent);
  Serial.print(",\\"raw\\":");
  Serial.print(rawMoisture);
  if (!isnan(temp) && !isnan(hum)) {
    Serial.print(",\\"temperature\\":");
    Serial.print(temp, 1);
    Serial.print(",\\"humidity\\":");
    Serial.print(hum, 0);
  }
  Serial.print(",\\"pump\\":");
  Serial.print(pumpState ? 1 : 0);
  Serial.print(",\\"mode\\":\\"");
  Serial.print(autoMode ? "AUTO" : "MANUAL");
  Serial.println("\\"}");
}

void handleSerialCommands() {
  if (!Serial.available()) return;
  String cmd = Serial.readStringUntil('\\n');
  cmd.trim();
  cmd.toUpperCase();

  if (cmd == "PUMP_ON" || cmd == "ON" || cmd == "1") {
    autoMode = false;
    setPump(true);
    lastSendMs = 0; // Immediately report new state to website
  } else if (cmd == "PUMP_OFF" || cmd == "OFF" || cmd == "0") {
    autoMode = false;
    setPump(false);
    lastSendMs = 0;
  } else if (cmd == "AUTO_ON") {
    autoMode = true;
    lastSendMs = 0;
  } else if (cmd == "AUTO_OFF") {
    autoMode = false;
    lastSendMs = 0;
  } else if (cmd.startsWith("THRESH:")) {
    int val = cmd.substring(7).toInt();
    if (val >= 10 && val <= 90) {
      autoThreshold = val;
      lastSendMs = 0;
    }
  }
}

void setup() {
  Serial.begin(9600);
  Serial.setTimeout(50); // Prevent blocking on partial Serial lines
  pinMode(PUMP_PIN, OUTPUT);
  setPump(false); // Start safely with pump OFF
  dht.begin();
  delay(600);
  lastSendMs = 0; // Transmit first live reading immediately
}

void loop() {
  // 1. Listen continuously for instant ON/OFF/AUTO commands from GreenSense website
  handleSerialCommands();

  // 2. Read sensors & report every 1.5 seconds (or immediately after a command)
  if (millis() - lastSendMs >= 1500 || lastSendMs == 0) {
    lastSendMs = millis();

    int rawMoisture = analogRead(MOISTURE_PIN);
    int moisturePercent = map(rawMoisture, DRY_VALUE, WET_VALUE, 0, 100);
    moisturePercent = constrain(moisturePercent, 0, 100);

    // Automatic watering with 5% hysteresis to prevent relay clicking
    if (autoMode) {
      if (moisturePercent < autoThreshold && !pumpState) {
        setPump(true);
      } else if (moisturePercent >= min(95, autoThreshold + 5) && pumpState) {
        setPump(false);
      }
    }

    float humidity = dht.readHumidity();
    float temperature = dht.readTemperature(); // Celsius
    sendTelemetry(moisturePercent, rawMoisture, temperature, humidity);
  }
}`;

  const pythonBridgeSnippet = `# GreenSense — Two-Way Arduino Uno USB Bridge (Auto-Detects COM Port + Live Pump Control)
# Install dependencies once:  pip install pyserial requests
import json
import re
import time
import serial
import serial.tools.list_ports
import requests

SERIAL_PORT = ""  # Leave empty to AUTO-DETECT Arduino Uno, or set e.g. "COM3" / "/dev/ttyACM0"
BAUD_RATE = 9600
API_URL = "${apiUrl}"
PLANT_ID = "${plant.id}"
DEVICE_ID = "ARDUINO-UNO-LIVE"

def find_arduino_port():
    if SERIAL_PORT:
        return SERIAL_PORT
    ports = list(serial.tools.list_ports.comports())
    for p in ports:
        desc = f"{p.description} {p.manufacturer or ''}".lower()
        if any(k in desc for k in ["arduino", "ch340", "ch341", "cp210", "usb serial", "usbmodem", "ttyacm", "ttyusb"]):
            return p.device
    if ports:
        return ports[0].device
    return None

def parse_line(line):
    m = re.search(r"\\{[^{}]+\\}", line)
    if m:
        try:
            return json.loads(m.group(0))
        except Exception:
            pass
    data = {}
    moist = re.search(r"(?:soil\\s*moisture|moisture|soil)[^\\d-]{0,12}(-?\\d+(?:\\.\\d+)?)", line, re.I)
    temp = re.search(r"(?:temperature|temp)[^\\d-]{0,12}(-?\\d+(?:\\.\\d+)?)", line, re.I)
    hum = re.search(r"(?:humidity|hum)[^\\d-]{0,12}(-?\\d+(?:\\.\\d+)?)", line, re.I)
    pump = re.search(r"(?:water\\s*pump|pump|relay|motor)[^a-z0-9]{0,10}(on|off|true|false|1|0)", line, re.I)
    if moist: data["moisture"] = float(moist.group(1))
    if temp: data["temperature"] = float(temp.group(1))
    if hum: data["humidity"] = float(hum.group(1))
    if pump: data["pump"] = pump.group(1).upper() in ("ON", "TRUE", "1")
    return data if data else None

port_name = find_arduino_port()
if not port_name:
    raise SystemExit("No Arduino USB port found! Plug in Arduino Uno and close Arduino IDE Serial Monitor.")

print(f"Connecting to Arduino Uno on {port_name} ({BAUD_RATE} baud)...")
ser = serial.Serial(port_name, BAUD_RATE, timeout=1.5)
time.sleep(2)  # Wait for Arduino Uno auto-reset
print("Connected! Streaming live Moisture, Pump Status, Temp & Humidity + listening for website Pump commands...")

while True:
    try:
        line = ser.readline().decode("utf-8", errors="ignore").strip()
        if not line:
            continue
        sensor_data = parse_line(line)
        if not sensor_data:
            print("Raw Serial:", line)
            continue
        payload = {"plantId": PLANT_ID, "deviceId": DEVICE_ID, **sensor_data}
        res = requests.post(API_URL, json=payload, timeout=5)
        if "application/json" not in res.headers.get("content-type", ""):
            print(f"Server returned non-JSON (HTTP {res.status_code}). Use Chrome Direct USB in a New Tab for private preview links.")
            time.sleep(2)
            continue
        data = res.json() if res.ok else {}
        print(f"Synced -> {sensor_data} | HTTP {res.status_code}")

        cmd = data.get("command")
        if cmd:
            ser.write(f"{cmd}\\n".encode("utf-8"))
            print(f"Sent Website Command -> Arduino: {cmd}")
    except Exception as e:
        print("Waiting / Error:", e)
        time.sleep(1)`;

  const pythonSnippet = `# Raspberry Pi / MicroPython sensor payload script
import requests
import time

url = "${apiUrl}"
payload = {
    "plantId": "${plant.id}",
    "deviceId": "${deviceId}",
    "moisture": 52.0,
    "ph": 6.3,
    "temperature": 23.8,
    "humidity": 65.2,
    "nitrogen": 48,
    "phosphorus": 39,
    "potassium": 62,
    "batteryPercent": 95
}

response = requests.post(url, json=payload)
print("Telemetry status:", response.status_code, response.json())`;

  return {
    curlSnippet,
    esp32Snippet,
    arduinoUnoSnippet,
    pythonBridgeSnippet,
    pythonSnippet,
    deviceId,
    apiUrl,
  };
}
