/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Droplets,
  Thermometer,
  Wind,
  Activity,
  Cpu,
  Sparkles,
  RefreshCw,
  Send,
  MessageSquare,
  Bot,
  User,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Flame,
  BatteryCharging,
  Wifi,
  Radio,
  Copy,
  ChevronDown,
  ChevronUp,
  Settings2,
  Layers,
  HelpCircle,
  Clock,
  Waves,
  Usb,
  Unplug,
  Power,
  ExternalLink
} from "lucide-react";
import {
  GardenPlant,
  IoTTelemetry,
  LiveSupportMessage,
  AISuggestionItem,
  TargetSensorRanges,
} from "../types";
import {
  getSpeciesSensorTargets,
  generateInitialTelemetry,
  generateAISuggestions,
  simulateSmartHydrationCycle,
  getHardwareIntegrationSnippets,
} from "../utils/iotUtils";

interface IoTPlantHubProps {
  plant: GardenPlant;
  onUpdateTelemetry: (plantId: string, telemetry: IoTTelemetry) => void;
  onUpdateChatHistory?: (plantId: string, history: LiveSupportMessage[]) => void;
  onUpdateSuggestions?: (plantId: string, suggestions: AISuggestionItem[]) => void;
  onWaterSuccess?: (plantId: string) => void;
}

export const IoTPlantHub: React.FC<IoTPlantHubProps> = ({
  plant,
  onUpdateTelemetry,
  onUpdateChatHistory,
  onUpdateSuggestions,
  onWaterSuccess,
}) => {
  // 1. Initialize or load Telemetry
  const [telemetry, setTelemetry] = useState<IoTTelemetry>(() => {
    return plant.telemetry || generateInitialTelemetry(plant);
  });

  const targets: TargetSensorRanges = getSpeciesSensorTargets(plant);

  // Active sub-tabs in the IoT Hub: overview, live-support, smart-hydration, hardware
  const [activeSubTab, setActiveSubTab] = useState<"telemetry" | "support" | "hydration" | "hardware">("telemetry");

  // Temperature unit toggle (°C vs °F)
  const [tempUnit, setTempUnit] = useState<"C" | "F">("C");

  // Optional simulation toggle (OFF by default so real Arduino Uno hardware readings take full priority)
  const [isLiveStreaming, setIsLiveStreaming] = useState<boolean>(false);

  // Manual override calibration drawer
  const [showManualOverride, setShowManualOverride] = useState<boolean>(false);

  // Smart Hydration pump state
  const [isHydrationPumping, setIsHydrationPumping] = useState<boolean>(false);
  const [pumpProgress, setPumpProgress] = useState<number>(0);

  // Hardware modal / accordion
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Real-Time Physical Hardware Connection state (Arduino Uno USB Web Serial or HTTP Bridge)
  const [hardwareSource, setHardwareSource] = useState<"disconnected" | "usb-serial" | "server-bridge">("disconnected");
  const [hasRealReading, setHasRealReading] = useState<boolean>(false);
  const [liveChannels, setLiveChannels] = useState<{
    moisture: boolean;
    temp: boolean;
    humidity: boolean;
    pump: boolean;
  }>({ moisture: false, temp: false, humidity: false, pump: false });
  const [usbError, setUsbError] = useState<string | null>(null);
  const [baudRate, setBaudRate] = useState<number>(9600);
  const [bytesReceived, setBytesReceived] = useState<number>(0);
  const [packetsParsed, setPacketsParsed] = useState<number>(0);
  const [serialLog, setSerialLog] = useState<string[]>([]);
  const [lastRawSerialLine, setLastRawSerialLine] = useState<string | null>(null);
  const [lastRawMoistureAdc, setLastRawMoistureAdc] = useState<number | null>(null);
  const [dryAdc, setDryAdc] = useState<number>(1023);
  const [wetAdc, setWetAdc] = useState<number>(300);
  const dryAdcRef = useRef<number>(1023);
  const wetAdcRef = useRef<number>(300);
  const isInIframe = typeof window !== "undefined" && window.self !== window.top;
  const serialPortRef = useRef<{
    open: (options: { baudRate: number }) => Promise<void>;
    close: () => Promise<void>;
    setSignals?: (signals: { dataTerminalReady?: boolean; requestToSend?: boolean }) => Promise<void>;
    readable: ReadableStream<Uint8Array> | null;
    writable: WritableStream<Uint8Array> | null;
  } | null>(null);
  const serialReaderRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const isReadingUsbRef = useRef<boolean>(false);
  const lastServerTimestampRef = useRef<number>(0);
  const [pumpCommandFeedback, setPumpCommandFeedback] = useState<string | null>(null);
  const [isSendingPumpCommand, setIsSendingPumpCommand] = useState<boolean>(false);

  // AI Suggestions state (focused on Soil Moisture, Water Pump, Temperature, and Humidity)
  const [suggestions, setSuggestions] = useState<AISuggestionItem[]>(() => {
    return generateAISuggestions(plant, telemetry, true);
  });
  const [isRefreshingSuggestions, setIsRefreshingSuggestions] = useState<boolean>(false);

  // Live Support Chat state
  const [chatHistory, setChatHistory] = useState<LiveSupportMessage[]>(() => {
    if (plant.chatHistory && plant.chatHistory.length > 0) {
      return plant.chatHistory;
    }
    return [
      {
        id: "msg-welcome",
        sender: "bot",
        text: `Hello! I'm GreenSense Live Support for "${plant.customName || plant.plantInfo.commonName}". Connect your Arduino Uno (Soil Moisture A0 + DHT11 D2 + Water Pump Relay D7) to stream real-time Moisture, Pump Status, Temperature, and Humidity directly into our chat!`,
        timestamp: Date.now(),
      },
    ];
  });
  const [chatInput, setChatInput] = useState<string>("");
  const [isSendingChat, setIsSendingChat] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Keep parent in sync when telemetry changes
  useEffect(() => {
    onUpdateTelemetry(plant.id, telemetry);
  }, [telemetry, plant.id]);

  // Scroll chat to bottom
  useEffect(() => {
    if (activeSubTab === "support") {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatHistory, activeSubTab]);

  // Helper to interpret boolean/numeric/text pump states from Arduino Serial or API
  const parsePumpValue = (val: unknown): boolean | undefined => {
    if (typeof val === "boolean") return val;
    if (typeof val === "number") return val > 0;
    if (typeof val === "string") {
      const normalized = val.trim().toUpperCase();
      if (["1", "ON", "TRUE", "ACTIVE", "RUNNING", "HIGH"].includes(normalized)) return true;
      if (["0", "OFF", "FALSE", "INACTIVE", "IDLE", "STANDBY", "STOPPED", "LOW"].includes(normalized)) return false;
    }
    return undefined;
  };

  // Helper to merge real Arduino Uno readings: Soil Moisture, Water Pump Status, Temperature, Humidity
  const applyLiveHardwarePacket = (packet: {
    deviceId?: string;
    moisture?: number;
    rawMoisture?: number;
    temperature?: number;
    humidity?: number;
    pumpOn?: boolean;
    pumpMode?: "AUTO" | "MANUAL";
  }) => {
    const gotRawAdc = typeof packet.rawMoisture === "number" && !Number.isNaN(packet.rawMoisture);
    const gotMoisture = typeof packet.moisture === "number" && !Number.isNaN(packet.moisture);
    const gotTemp = typeof packet.temperature === "number" && !Number.isNaN(packet.temperature);
    const gotHum = typeof packet.humidity === "number" && !Number.isNaN(packet.humidity);
    const gotPump = typeof packet.pumpOn === "boolean";
    const gotMode = packet.pumpMode === "AUTO" || packet.pumpMode === "MANUAL";

    if (!gotMoisture && !gotRawAdc && !gotTemp && !gotHum && !gotPump && !gotMode) return;
    setHasRealReading(true);
    setLiveChannels((prev) => ({
      moisture: prev.moisture || gotMoisture || gotRawAdc,
      temp: prev.temp || gotTemp,
      humidity: prev.humidity || gotHum,
      pump: prev.pump || gotPump || gotMode,
    }));
    setPacketsParsed((c) => c + 1);

    // Track raw 0-1023 ADC value when provided (or if moisture itself was sent as raw > 100)
    const activeRawAdc = gotRawAdc
      ? packet.rawMoisture!
      : gotMoisture && packet.moisture! > 100 && packet.moisture! <= 1024
      ? packet.moisture!
      : null;

    if (activeRawAdc !== null) {
      setLastRawMoistureAdc(Math.round(activeRawAdc));
    }

    setTelemetry((prev) => {
      let computedMoisture = prev.moisture;

      if (activeRawAdc !== null) {
        const dry = dryAdcRef.current;
        const wet = wetAdcRef.current;
        const denom = dry - wet;
        const pct = denom !== 0 ? ((dry - activeRawAdc) / denom) * 100 : 0;
        computedMoisture = Math.round(Math.min(100, Math.max(0, pct)));
      } else if (gotMoisture) {
        computedMoisture = Math.round(Math.min(100, Math.max(0, packet.moisture!)));
      }

      const nextTemp = gotTemp
        ? Number(packet.temperature!.toFixed(1))
        : prev.temperature;
      const nextHum = gotHum
        ? Math.round(Math.min(100, Math.max(0, packet.humidity!)))
        : prev.humidity;
      const nextPumpOn = gotPump ? packet.pumpOn! : Boolean(prev.pumpOn);
      const nextPumpMode: "AUTO" | "MANUAL" = gotMode
        ? packet.pumpMode!
        : prev.pumpMode || (prev.smartHydration.enabled ? "AUTO" : "MANUAL");

      const now = Date.now();
      const updatedHistory = [
        ...(prev.history || []),
        {
          timestamp: now,
          moisture: computedMoisture,
          ph: prev.ph,
          temperature: nextTemp,
          humidity: nextHum,
        },
      ].slice(-12);

      const nextTelemetry: IoTTelemetry = {
        ...prev,
        deviceId: packet.deviceId || "ARDUINO-UNO-LIVE",
        connected: true,
        moisture: computedMoisture,
        temperature: nextTemp,
        humidity: nextHum,
        pumpOn: nextPumpOn,
        pumpMode: nextPumpMode,
        smartHydration: {
          ...prev.smartHydration,
          enabled: nextPumpMode === "AUTO",
          isHydrating: nextPumpOn,
        },
        lastUpdated: now,
        history: updatedHistory,
      };

      // Immediately refresh local AI suggestions for the live hardware readings
      const refreshed = generateAISuggestions(plant, nextTelemetry, true);
      setSuggestions(refreshed);

      return nextTelemetry;
    });
  };

  // Flexible parser for Arduino Uno Serial output (JSON, key-value text, or 3/4-column CSV)
  const parseArduinoSerialLine = (
    line: string
  ): {
    moisture?: number;
    rawMoisture?: number;
    temperature?: number;
    humidity?: number;
    pumpOn?: boolean;
    pumpMode?: "AUTO" | "MANUAL";
  } | null => {
    const trimmed = line.trim();
    if (!trimmed) return null;

    // 1. JSON anywhere inside the line: e.g. {"moisture":52,"raw":640,"temperature":25.4,"humidity":63,"pump":1,"mode":"AUTO"}
    const jsonMatch = trimmed.match(/\{[^{}]+\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        const moistureRaw = parsed.moisture ?? parsed.soilMoisture ?? parsed.soil ?? parsed.m;
        const adcRaw = parsed.raw ?? parsed.rawMoisture ?? parsed.adc;
        const tempRaw = parsed.temperature ?? parsed.temp ?? parsed.t;
        const humRaw = parsed.humidity ?? parsed.hum ?? parsed.h;
        const pumpRaw =
          parsed.pump ??
          parsed.pumpOn ??
          parsed.pumpStatus ??
          parsed.pumpState ??
          parsed.relay ??
          parsed.motor;
        const modeRaw = parsed.mode ?? parsed.pumpMode;

        const moisture = moistureRaw !== undefined ? Number(moistureRaw) : undefined;
        const rawMoisture = adcRaw !== undefined ? Number(adcRaw) : undefined;
        const temperature = tempRaw !== undefined ? Number(tempRaw) : undefined;
        const humidity = humRaw !== undefined ? Number(humRaw) : undefined;
        const pumpOn = parsePumpValue(pumpRaw);
        const pumpMode: "AUTO" | "MANUAL" | undefined =
          typeof modeRaw === "string"
            ? modeRaw.trim().toUpperCase() === "MANUAL"
              ? "MANUAL"
              : modeRaw.trim().toUpperCase() === "AUTO"
              ? "AUTO"
              : undefined
            : undefined;

        if (
          (moisture !== undefined && !Number.isNaN(moisture)) ||
          (rawMoisture !== undefined && !Number.isNaN(rawMoisture)) ||
          (temperature !== undefined && !Number.isNaN(temperature)) ||
          (humidity !== undefined && !Number.isNaN(humidity)) ||
          pumpOn !== undefined ||
          pumpMode !== undefined
        ) {
          return { moisture, rawMoisture, temperature, humidity, pumpOn, pumpMode };
        }
      } catch {
        // Fall through to text parser
      }
    }

    // 2. Plain-text key-value format (works on single OR multi-line Serial.println output)
    const rawAdcMatch = trimmed.match(/(?:raw\s*moisture|raw|adc)\s*(?:value|val)?\s*[:=\->is\s]{1,5}(\d{1,4})/i);
    const moistureMatch = trimmed.match(
      /(?:soil\s*moisture|moisture|soil)(?:\s*(?:value|level|sensor|percent|%))?\s*(?:is|[:=\->])?\s*(-?\d+(?:\.\d+)?)/i
    );
    const tempMatch = trimmed.match(
      /(?:temperature|temp)(?:\s*(?:value|c|f))?\s*(?:is|[:=\->])?\s*(-?\d+(?:\.\d+)?)/i
    );
    const humMatch = trimmed.match(
      /(?:humidity|hum)(?:\s*(?:value|level|%))?\s*(?:is|[:=\->])?\s*(-?\d+(?:\.\d+)?)/i
    );
    const pumpMatch = trimmed.match(
      /(?:water\s*pump|pump\s*status|pump\s*state|pump|relay|motor)\s*(?:status|state)?\s*(?:is|[:=\->])?\s*(on|off|true|false|1|0|running|active|idle|standby|started|stopped)/i
    );
    const modeMatch = trimmed.match(/(?:pump\s*mode|mode)\s*(?:is|[:=\->])?\s*(auto|manual)/i);

    // Compact single-letter format: "M:45 T:26.5 H:60 P:1"
    const compactM = !moistureMatch ? trimmed.match(/(?:^|[\s,|;])M\s*[:=]\s*(-?\d+(?:\.\d+)?)/i) : null;
    const compactT = !tempMatch ? trimmed.match(/(?:^|[\s,|;])T\s*[:=]\s*(-?\d+(?:\.\d+)?)/i) : null;
    const compactH = !humMatch ? trimmed.match(/(?:^|[\s,|;])H\s*[:=]\s*(-?\d+(?:\.\d+)?)/i) : null;
    const compactP = !pumpMatch ? trimmed.match(/(?:^|[\s,|;])P\s*[:=]\s*(on|off|true|false|1|0)/i) : null;

    if (
      rawAdcMatch ||
      moistureMatch ||
      tempMatch ||
      humMatch ||
      pumpMatch ||
      modeMatch ||
      compactM ||
      compactT ||
      compactH ||
      compactP
    ) {
      const pumpToken = pumpMatch ? pumpMatch[1] : compactP ? compactP[1] : undefined;
      const mappedPump =
        pumpToken?.toUpperCase() === "STARTED"
          ? true
          : pumpToken?.toUpperCase() === "STOPPED"
          ? false
          : parsePumpValue(pumpToken);

      return {
        rawMoisture: rawAdcMatch ? Number(rawAdcMatch[1]) : undefined,
        moisture: moistureMatch
          ? Number(moistureMatch[1])
          : compactM
          ? Number(compactM[1])
          : undefined,
        temperature: tempMatch
          ? Number(tempMatch[1])
          : compactT
          ? Number(compactT[1])
          : undefined,
        humidity: humMatch
          ? Number(humMatch[1])
          : compactH
          ? Number(compactH[1])
          : undefined,
        pumpOn: mappedPump,
        pumpMode: modeMatch
          ? (modeMatch[1].toUpperCase() as "AUTO" | "MANUAL")
          : undefined,
      };
    }

    // 3. 4-value CSV fallback: "48,26.5,61,1" -> moisture, temperature, humidity, pump
    const csv4Match = trimmed.match(
      /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(on|off|true|false|1|0)$/i
    );
    if (csv4Match) {
      return {
        moisture: Number(csv4Match[1]),
        temperature: Number(csv4Match[2]),
        humidity: Number(csv4Match[3]),
        pumpOn: parsePumpValue(csv4Match[4]),
      };
    }

    // 4. 3-value CSV fallback: "48,26.5,61" -> moisture, temperature, humidity
    const csvMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (csvMatch) {
      return {
        moisture: Number(csvMatch[1]),
        temperature: Number(csvMatch[2]),
        humidity: Number(csvMatch[3]),
      };
    }

    return null;
  };

  // Send two-way real-time pump commands to Arduino Uno over USB Web Serial or Python HTTP Bridge
  const sendHardwarePumpCommand = async (command: string) => {
    const cleanCmd = command.trim().toUpperCase();
    setIsSendingPumpCommand(true);

    const showFeedback = (msg: string) => {
      setPumpCommandFeedback(msg);
      setTimeout(() => {
        setPumpCommandFeedback((prev) => (prev === msg ? null : prev));
      }, 3200);
    };

    try {
      if (hardwareSource === "usb-serial" && serialPortRef.current?.writable) {
        if (serialPortRef.current.writable.locked) {
          showFeedback("USB write stream busy — try again in a moment");
          return;
        }
        const writer = serialPortRef.current.writable.getWriter();
        try {
          const encoded = new TextEncoder().encode(`${cleanCmd}\n`);
          await writer.write(encoded);
          setSerialLog((prev) => [...prev.slice(-7), `TX -> ${cleanCmd}`]);
          showFeedback(`Sent ${cleanCmd} to Arduino via USB`);
        } finally {
          writer.releaseLock();
        }
      } else if (hardwareSource === "server-bridge") {
        const res = await fetch("/api/iot/pump-command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plantId: plant.id, command: cleanCmd }),
        });
        if (res.ok) {
          showFeedback(`Queued ${cleanCmd} for Arduino Bridge`);
        } else {
          showFeedback(`Bridge command failed (${res.status})`);
        }
      } else {
        showFeedback(`Updated locally (${cleanCmd}) — connect Arduino USB to switch relay`);
      }

      setLiveChannels((prev) => ({ ...prev, pump: true }));

      // Apply immediate optimistic UI state update
      setTelemetry((prev) => {
        const nextPumpOn =
          cleanCmd === "PUMP_ON"
            ? true
            : cleanCmd === "PUMP_OFF"
            ? false
            : prev.pumpOn;
        const nextPumpMode: "AUTO" | "MANUAL" =
          cleanCmd === "AUTO_ON"
            ? "AUTO"
            : cleanCmd === "AUTO_OFF" || cleanCmd === "PUMP_ON" || cleanCmd === "PUMP_OFF"
            ? "MANUAL"
            : prev.pumpMode || "AUTO";
        const threshMatch = cleanCmd.match(/^THRESH:(\d{1,3})$/);
        const nextThresh = threshMatch
          ? Math.max(5, Math.min(95, Number(threshMatch[1])))
          : prev.smartHydration.autoThreshold;

        const nextTelemetry: IoTTelemetry = {
          ...prev,
          pumpOn: nextPumpOn,
          pumpMode: nextPumpMode,
          smartHydration: {
            ...prev.smartHydration,
            enabled: nextPumpMode === "AUTO",
            isHydrating: Boolean(nextPumpOn),
            autoThreshold: nextThresh,
            lastHydratedAt: cleanCmd === "PUMP_ON" ? Date.now() : prev.smartHydration.lastHydratedAt,
          },
          lastUpdated: Date.now(),
        };

        setSuggestions(generateAISuggestions(plant, nextTelemetry, true));
        return nextTelemetry;
      });

      if (cleanCmd === "PUMP_ON" && onWaterSuccess) {
        onWaterSuccess(plant.id);
      }
    } catch (err) {
      console.error("Pump command error:", err);
      showFeedback("Could not send command — check USB connection");
    } finally {
      setIsSendingPumpCommand(false);
    }
  };

  // Poll backend /api/iot/telemetry/:plantId for live Python USB Bridge packets
  useEffect(() => {
    if (hardwareSource === "usb-serial") return;

    const pollServerHardware = async () => {
      try {
        const res = await fetch(`/api/iot/telemetry/${encodeURIComponent(plant.id)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.connected && data.telemetry) {
          setHardwareSource("server-bridge");
          if (data.telemetry.timestamp !== lastServerTimestampRef.current) {
            lastServerTimestampRef.current = data.telemetry.timestamp;
            applyLiveHardwarePacket({
              deviceId: data.telemetry.deviceId || "ARDUINO-UNO-BRIDGE",
              moisture: data.telemetry.moisture,
              rawMoisture: data.telemetry.rawMoisture,
              temperature: data.telemetry.temperature,
              humidity: data.telemetry.humidity,
              pumpOn: data.telemetry.pumpOn,
              pumpMode: data.telemetry.pumpMode,
            });
          }
        } else if (hardwareSource === "server-bridge") {
          setHardwareSource("disconnected");
        }
      } catch {
        // Ignore transient network polling errors
      }
    };

    pollServerHardware();
    const pollInterval = setInterval(pollServerHardware, 2000);
    return () => clearInterval(pollInterval);
  }, [plant.id, hardwareSource]);

  // Direct USB Connection to Arduino Uno via Browser Web Serial API (Chrome/Edge)
  const disconnectArduinoUSB = async () => {
    isReadingUsbRef.current = false;
    const reader = serialReaderRef.current;
    const port = serialPortRef.current;
    serialReaderRef.current = null;
    serialPortRef.current = null;

    try {
      if (reader) {
        await reader.cancel().catch(() => {});
        try {
          reader.releaseLock();
        } catch {
          // Already released
        }
      }
      if (port) {
        await port.close().catch(() => {});
      }
    } catch {
      // Ignore close errors
    } finally {
      setHardwareSource("disconnected");
    }
  };

  const connectArduinoUSB = async () => {
    setUsbError(null);
    setBytesReceived(0);
    setPacketsParsed(0);
    setSerialLog([]);
    setLastRawSerialLine(null);

    // Ensure any previous handle is cleanly unlocked and closed first
    if (serialPortRef.current || serialReaderRef.current) {
      await disconnectArduinoUSB();
      await new Promise((r) => setTimeout(r, 150));
    }

    const nav = navigator as Navigator & {
      serial?: {
        getPorts?: () => Promise<
          Array<{
            open: (options: { baudRate: number }) => Promise<void>;
            close: () => Promise<void>;
            setSignals?: (signals: { dataTerminalReady?: boolean; requestToSend?: boolean }) => Promise<void>;
            readable: ReadableStream<Uint8Array> | null;
            writable: WritableStream<Uint8Array> | null;
          }>
        >;
        requestPort: () => Promise<{
          open: (options: { baudRate: number }) => Promise<void>;
          close: () => Promise<void>;
          setSignals?: (signals: { dataTerminalReady?: boolean; requestToSend?: boolean }) => Promise<void>;
          readable: ReadableStream<Uint8Array> | null;
          writable: WritableStream<Uint8Array> | null;
        }>;
      };
    };

    if (!nav.serial) {
      setUsbError(
        "Direct USB (Web Serial API) requires Google Chrome or Microsoft Edge on desktop. Or use Option 2 (Python USB Bridge) in 'Device Setup'."
      );
      return;
    }

    try {
      const port = await nav.serial.requestPort();
      serialPortRef.current = port;

      // Open port safely (if Chrome left it open from an earlier session, reuse it instead of throwing)
      if (!port.readable && !port.writable) {
        try {
          await port.open({ baudRate });
        } catch (openErr: unknown) {
          const openMsg = openErr instanceof Error ? openErr.message.toLowerCase() : "";
          if (!openMsg.includes("already open")) {
            throw openErr;
          }
        }
      }

      // Assert DTR/RTS signals so Arduino Uno / CH340 USB-to-Serial chips transmit reliably
      if (typeof port.setSignals === "function") {
        await port.setSignals({ dataTerminalReady: true, requestToSend: true }).catch(() => {});
      }

      setHardwareSource("usb-serial");
      setIsLiveStreaming(false);
      isReadingUsbRef.current = true;

      const decoder = new TextDecoder("utf-8", { fatal: false });
      let buffer = "";

      // Resilient outer loop: automatically recovers from UART framing/overrun glitches when the 5V water pump relay switches!
      while (isReadingUsbRef.current && port.readable) {
        let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
        try {
          if (port.readable.locked) {
            await new Promise((r) => setTimeout(r, 200));
            continue;
          }
          reader = port.readable.getReader();
          serialReaderRef.current = reader;

          while (isReadingUsbRef.current) {
            const { value, done } = await reader.read();
            if (done) break;
            if (!value || value.length === 0) continue;

            setBytesReceived((prev) => prev + value.length);
            const chunk = decoder.decode(value, { stream: true });
            buffer += chunk;

            // Process newline-delimited lines
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() || "";

            for (const rawLine of lines) {
              const trimmed = rawLine.trim();
              if (!trimmed) continue;
              setLastRawSerialLine(trimmed);
              setSerialLog((prev) => [...prev.slice(-7), trimmed]);
              const parsed = parseArduinoSerialLine(trimmed);
              if (parsed) {
                applyLiveHardwarePacket({
                  deviceId: "ARDUINO-UNO-USB",
                  ...parsed,
                });
              }
            }

            // Also handle JSON printed with Serial.print() without a newline
            const inlineJson = buffer.match(/\{[^{}]+\}/);
            if (inlineJson) {
              const rawObj = inlineJson[0];
              setLastRawSerialLine(rawObj);
              setSerialLog((prev) => [...prev.slice(-7), rawObj]);
              const parsed = parseArduinoSerialLine(rawObj);
              if (parsed) {
                applyLiveHardwarePacket({
                  deviceId: "ARDUINO-UNO-USB",
                  ...parsed,
                });
              }
              buffer = buffer.slice(buffer.indexOf(rawObj) + rawObj.length);
            }
          }
        } catch (readErr: unknown) {
          if (!isReadingUsbRef.current) break;
          const errName = readErr instanceof Error ? readErr.name : "";
          const errMsg = readErr instanceof Error ? readErr.message.toLowerCase() : "";
          const isRecoverableGlitch =
            ["BufferOverrunError", "FramingError", "BreakError", "ParityError"].includes(errName) ||
            errMsg.includes("framing") ||
            errMsg.includes("overrun") ||
            errMsg.includes("break") ||
            errMsg.includes("parity");

          if (isRecoverableGlitch) {
            // Brief voltage dip (e.g., water pump relay switching) — re-acquire reader cleanly
            setSerialLog((prev) => [...prev.slice(-7), "WARN: Serial line glitch recovered"]);
            await new Promise((r) => setTimeout(r, 250));
          } else {
            throw readErr;
          }
        } finally {
          if (reader) {
            try {
              reader.releaseLock();
            } catch {
              // Ignore
            }
            if (serialReaderRef.current === reader) {
              serialReaderRef.current = null;
            }
          }
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not open USB Serial port.";
      const lower = message.toLowerCase();

      if (lower.includes("permissions policy") || lower.includes("disallowed") || lower.includes("securityerror")) {
        setUsbError(
          "Direct USB is blocked inside the embedded preview window. Click 'Open in New Tab to Connect USB' to open GreenSense directly in Chrome/Edge where Arduino USB connects immediately!"
        );
      } else if (lower.includes("failed to open serial port") || lower.includes("access denied") || lower.includes("busy")) {
        setUsbError(
          "COM port is currently busy! Close Arduino IDE Serial Monitor completely (and any Python bridge), then click Connect Arduino Uno (USB) again."
        );
      } else if (!lower.includes("no port selected")) {
        setUsbError(
          `${message} — Fix: 1) Close Arduino IDE Serial Monitor. 2) Unplug & replug the Arduino USB cable. 3) Verify baud rate (${baudRate}) matches Serial.begin() in your sketch.`
        );
      }
      await disconnectArduinoUSB();
    }
  };

  // Cleanup USB serial connection cleanly on unmount (cancel -> releaseLock -> close sequentially so port never locks)
  useEffect(() => {
    return () => {
      isReadingUsbRef.current = false;
      const reader = serialReaderRef.current;
      const port = serialPortRef.current;
      serialReaderRef.current = null;
      serialPortRef.current = null;

      if (reader) {
        reader
          .cancel()
          .catch(() => {})
          .finally(() => {
            try {
              reader.releaseLock();
            } catch {
              // Ignore
            }
            if (port) {
              port.close().catch(() => {});
            }
          });
      } else if (port) {
        port.close().catch(() => {});
      }
    };
  }, []);

  // Optional demo simulation (ONLY runs if user manually turns it on AND no real Arduino is connected)
  useEffect(() => {
    if (!isLiveStreaming || isHydrationPumping || hardwareSource !== "disconnected") return;

    const interval = setInterval(() => {
      setTelemetry((prev) => {
        const tempDrift = Number((prev.temperature + (Math.random() * 0.4 - 0.2)).toFixed(1));
        const humDrift = Math.min(100, Math.max(10, Math.round(prev.humidity + (Math.random() * 2 - 1))));
        const moistureDrift = Math.max(5, Math.min(100, prev.moisture + (Math.random() < 0.1 ? -1 : 0)));

        return {
          ...prev,
          temperature: tempDrift,
          humidity: humDrift,
          moisture: moistureDrift,
          lastUpdated: Date.now(),
        };
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [isLiveStreaming, isHydrationPumping, hardwareSource, targets]);

  // Trigger SMART Hydration cycle
  const triggerSmartHydration = (isAuto = false) => {
    if (isHydrationPumping) return;

    setIsHydrationPumping(true);
    setPumpProgress(10);

    // Progressive pump simulation
    const interval = setInterval(() => {
      setPumpProgress((p) => {
        if (p >= 100) {
          clearInterval(interval);
          finishHydration(isAuto);
          return 100;
        }
        return p + 25;
      });
    }, 400);
  };

  const finishHydration = (isAuto: boolean) => {
    const updated = simulateSmartHydrationCycle(telemetry, 150);
    setTelemetry(updated);
    setIsHydrationPumping(false);
    setPumpProgress(0);

    // Update parent watering
    if (onWaterSuccess) {
      onWaterSuccess(plant.id);
    }

    // Add a live chat confirmation message from the bot
    const botNote: LiveSupportMessage = {
      id: "hydrate-" + Date.now(),
      sender: "bot",
      text: `💧 ${isAuto ? "Smart Auto-Hydration" : "Manual Smart Hydration"} cycle executed! Dispensed 150ml filtered water. Soil moisture has rebounded to ${updated.moisture}%. Sensor telemetry has normalized.`,
      timestamp: Date.now(),
    };
    const newChat = [...chatHistory, botNote];
    setChatHistory(newChat);
    if (onUpdateChatHistory) onUpdateChatHistory(plant.id, newChat);

    // Refresh suggestions
    const newSuggestions = generateAISuggestions(plant, updated);
    setSuggestions(newSuggestions);
    if (onUpdateSuggestions) onUpdateSuggestions(plant.id, newSuggestions);
  };

  // Send message to Live Botanical AI Support
  const handleSendLiveSupport = async (queryText?: string) => {
    const textToSend = queryText || chatInput;
    if (!textToSend.trim() || isSendingChat) return;

    const userMessage: LiveSupportMessage = {
      id: "msg-" + Date.now(),
      sender: "user",
      text: textToSend.trim(),
      timestamp: Date.now(),
    };

    const updatedHistory = [...chatHistory, userMessage];
    setChatHistory(updatedHistory);
    setChatInput("");
    setIsSendingChat(true);

    try {
      const response = await fetch("/api/ai/live-support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plantName: plant.customName || plant.plantInfo.commonName,
          scientificName: plant.plantInfo.scientificName,
          telemetry,
          targets,
          message: textToSend,
          history: updatedHistory.slice(-6),
          realSensorsOnly: true,
        }),
      });

      const data = await response.json();
      const botReply: LiveSupportMessage = {
        id: "msg-bot-" + Date.now(),
        sender: "bot",
        text: data.reply || "I've reviewed your live Soil Moisture, Temperature, and Humidity readings.",
        timestamp: Date.now(),
      };

      const finalHistory = [...updatedHistory, botReply];
      setChatHistory(finalHistory);
      if (onUpdateChatHistory) onUpdateChatHistory(plant.id, finalHistory);
    } catch (err) {
      console.error("Live support error:", err);
      const fallbackReply: LiveSupportMessage = {
        id: "msg-bot-err-" + Date.now(),
        sender: "bot",
        text: `Based on your Arduino Uno hardware: Soil Moisture is ${telemetry.moisture}%, Water Pump is ${telemetry.pumpOn ? "ON" : "OFF"} (${telemetry.pumpMode || "AUTO"} mode), Temperature is ${telemetry.temperature}°C, and Humidity is ${telemetry.humidity}%.`,
        timestamp: Date.now(),
      };
      setChatHistory([...updatedHistory, fallbackReply]);
    } finally {
      setIsSendingChat(false);
    }
  };

  // Run dynamic AI Telemetry Diagnostics (for the 3 real connected sensors)
  const handleRefreshAISuggestions = async () => {
    setIsRefreshingSuggestions(true);
    try {
      const response = await fetch("/api/ai/sensor-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plantName: plant.customName || plant.plantInfo.commonName,
          scientificName: plant.plantInfo.scientificName,
          telemetry,
          targets,
          realSensorsOnly: true,
        }),
      });
      const data = await response.json();
      if (data.suggestions && data.suggestions.length > 0) {
        setSuggestions(data.suggestions);
        if (onUpdateSuggestions) onUpdateSuggestions(plant.id, data.suggestions);
      } else {
        const localSug = generateAISuggestions(plant, telemetry, true);
        setSuggestions(localSug);
        if (onUpdateSuggestions) onUpdateSuggestions(plant.id, localSug);
      }
    } catch {
      const localSug = generateAISuggestions(plant, telemetry, true);
      setSuggestions(localSug);
      if (onUpdateSuggestions) onUpdateSuggestions(plant.id, localSug);
    } finally {
      setIsRefreshingSuggestions(false);
    }
  };

  const snippets = getHardwareIntegrationSnippets(plant);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Helper status color determinations
  const getMoistureStatus = () => {
    if (telemetry.moisture < targets.moistureMin) {
      return { label: "Low (Dry Soil)", color: "text-amber-600 bg-amber-50 border-amber-200", barColor: "bg-amber-500" };
    }
    if (telemetry.moisture > targets.moistureMax) {
      return { label: "High (Saturated)", color: "text-blue-700 bg-blue-50 border-blue-200", barColor: "bg-blue-600" };
    }
    return { label: "Optimal Sweet Spot", color: "text-green-700 bg-green-50 border-green-200", barColor: "bg-emerald-500" };
  };

  const getPHStatus = () => {
    if (telemetry.ph < targets.phMin) {
      return { label: "Acidic (Low pH)", color: "text-orange-700 bg-orange-50 border-orange-200" };
    }
    if (telemetry.ph > targets.phMax) {
      return { label: "Alkaline (High pH)", color: "text-purple-700 bg-purple-50 border-purple-200" };
    }
    return { label: "Optimal Range", color: "text-green-700 bg-green-50 border-green-200" };
  };

  const getTempStatus = () => {
    if (telemetry.temperature < targets.tempMin) {
      return { label: "Cold Warning", color: "text-cyan-700 bg-cyan-50 border-cyan-200" };
    }
    if (telemetry.temperature > targets.tempMax) {
      return { label: "Heat Stress", color: "text-red-700 bg-red-50 border-red-200" };
    }
    return { label: "Comfort Zone", color: "text-green-700 bg-green-50 border-green-200" };
  };

  const getHumidityStatus = () => {
    if (telemetry.humidity < targets.humidityMin) {
      return { label: "Dry Air", color: "text-amber-700 bg-amber-50 border-amber-200" };
    }
    return { label: "Good Foliar Humidity", color: "text-teal-700 bg-teal-50 border-teal-200" };
  };

  const displayTemp = tempUnit === "C" ? `${telemetry.temperature}°C` : `${(telemetry.temperature * 1.8 + 32).toFixed(1)}°F`;
  const moistureStatus = getMoistureStatus();
  const phStatus = getPHStatus();
  const tempStatus = getTempStatus();
  const humStatus = getHumidityStatus();

  const smoothEase = [0.16, 1, 0.3, 1] as const;

  return (
    <div className="space-y-6">
      {/* 1. TOP HARDWARE & TELEMETRY STATUS BAR */}
      <div className="rounded-2xl p-4 md:p-5 bg-gradient-to-br from-[#13261c] via-[#1b3024] to-[#15241b] text-white shadow-[0_12px_30px_-10px_rgba(14,32,20,0.42)] border border-emerald-700/35">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-400">
                <Cpu size={19} />
              </div>
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                {hardwareSource !== "disconnected" && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                )}
                <span
                  className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                    hardwareSource !== "disconnected" ? "bg-emerald-400" : "bg-amber-400/90"
                  }`}
                ></span>
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-semibold text-emerald-200">
                  {hardwareSource !== "disconnected" ? telemetry.deviceId : "ARDUINO-UNO (READY)"}
                </span>
                {hardwareSource === "usb-serial" ? (
                  <span className="text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 font-semibold border border-cyan-400/35">
                    Live Arduino USB
                  </span>
                ) : hardwareSource === "server-bridge" ? (
                  <span className="text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 font-semibold border border-emerald-300/35">
                    Live Python Bridge
                  </span>
                ) : (
                  <span className="text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-200 font-semibold border border-amber-400/25">
                    Waiting for Arduino Uno
                  </span>
                )}
              </div>
              <p className="text-xs text-emerald-100/75 flex flex-wrap items-center gap-2 mt-0.5">
                <span>Active Hardware: Moisture (A0) · Water Pump (D7) · Temp &amp; Humidity (DHT11 D2)</span>
                {hasRealReading && (
                  <>
                    <span>·</span>
                    <span className="text-emerald-300 font-mono tabular-nums text-[11px]">
                      Synced {new Date(telemetry.lastUpdated).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Primary Hardware Connect Button + Baud Selector right in the top bar */}
          <div className="flex flex-wrap items-center gap-2">
            {hardwareSource !== "usb-serial" && (
              <select
                value={baudRate}
                onChange={(e) => setBaudRate(Number(e.target.value))}
                className="text-xs px-2.5 py-2 rounded-xl bg-black/35 text-emerald-200 border border-emerald-500/30 font-mono tabular-nums focus:outline-none cursor-pointer"
                title="Match Serial.begin() baud rate in your Arduino sketch"
              >
                <option value={9600}>9600 baud</option>
                <option value={115200}>115200 baud</option>
                <option value={57600}>57600 baud</option>
              </select>
            )}

            {hardwareSource === "usb-serial" ? (
              <button
                onClick={disconnectArduinoUSB}
                className="text-xs px-3.5 py-2 rounded-xl font-semibold bg-red-600 hover:bg-red-700 text-white flex items-center gap-1.5 shadow-sm transition-all duration-150 active:scale-[0.98] cursor-pointer"
              >
                <Unplug size={14} />
                <span>Disconnect USB</span>
              </button>
            ) : (
              <button
                onClick={connectArduinoUSB}
                className="text-xs px-3.5 py-2 rounded-xl font-semibold bg-emerald-500 hover:bg-emerald-600 text-white flex items-center gap-1.5 shadow-sm transition-all duration-150 active:scale-[0.98] cursor-pointer"
                title="Connect your plugged-in Arduino Uno directly over USB Serial (Chrome/Edge)"
              >
                <Usb size={14} />
                <span>Connect Arduino Uno (USB)</span>
              </button>
            )}

            <button
              onClick={() => setShowManualOverride(!showManualOverride)}
              className="text-xs px-3 py-2 rounded-xl font-medium bg-white/10 hover:bg-white/15 text-white flex items-center gap-1.5 transition-all duration-150 border border-white/10 cursor-pointer"
              title="Manually test sensor thresholds"
            >
              <Sliders size={13} />
              <span>Test Sliders</span>
            </button>
          </div>
        </div>

        {/* Live USB Packet or Error Alert right below header */}
        {usbError && (
          <div className="mt-3 p-3.5 rounded-xl bg-amber-500/20 border border-amber-400/35 text-amber-100 text-xs flex flex-wrap items-center justify-between gap-2.5">
            <span className="flex-1 min-w-[220px] leading-relaxed">{usbError}</span>
            <div className="flex flex-wrap items-center gap-2">
              {isInIframe && typeof window !== "undefined" && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-emerald-400 text-emerald-950 font-semibold text-[11px] hover:bg-emerald-300 transition-colors inline-flex items-center gap-1.5"
                >
                  <ExternalLink size={12} />
                  <span>Open in New Tab to Connect USB</span>
                </a>
              )}
              <button
                onClick={() => setActiveSubTab("hardware")}
                className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-amber-950 font-semibold text-[11px] hover:bg-amber-300 transition-colors cursor-pointer"
              >
                Open Arduino Sketch &amp; Bridge
              </button>
            </div>
          </div>
        )}

        {hardwareSource === "usb-serial" && (
          <div className="mt-3 p-3 rounded-xl bg-black/40 border border-cyan-500/30 font-mono text-[11px] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-cyan-200 border-b border-white/10 pb-1.5">
              <span>Live USB Serial Monitor ({baudRate} baud · Two-Way Pump Ready)</span>
              <span className="text-emerald-300 tabular-nums">
                Bytes: <strong>{bytesReceived}</strong> · Parsed: <strong>{packetsParsed}</strong>
              </span>
            </div>
            {serialLog.length > 0 ? (
              <div className="space-y-0.5 text-emerald-300 max-h-28 overflow-y-auto">
                {serialLog.map((line, idx) => (
                  <div key={idx} className="truncate">
                    &gt; {line}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-amber-200 text-[11px] leading-relaxed">
                Port connected — waiting for data from Arduino Uno... Wait 2 seconds for auto-reset, press <strong>RESET</strong> on your Arduino, or disconnect and try <strong>115200 baud</strong> if your sketch uses <code className="text-white">Serial.begin(115200)</code>.
              </p>
            )}
            {bytesReceived > 0 && packetsParsed === 0 && (
              <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-400/35 text-amber-100 text-[11px] flex flex-wrap items-center justify-between gap-2 font-sans">
                <span>Raw USB bytes are arriving, but the line format was not recognized. Upload the GreenSense sketch from Device Setup!</span>
                <button
                  onClick={() => setActiveSubTab("hardware")}
                  className="px-2.5 py-1 rounded-md bg-amber-400 text-amber-950 font-semibold text-[11px] cursor-pointer"
                >
                  View Arduino Sketch
                </button>
              </div>
            )}
          </div>
        )}

        {/* Manual Test Slider Drawer (Moisture, Pump, Temperature, Humidity) */}
        <AnimatePresence initial={false}>
          {showManualOverride && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: smoothEase }}
              className="overflow-hidden"
            >
              <div className="mt-4 pt-4 border-t border-emerald-800/60">
                <div className="p-4 bg-black/35 rounded-xl space-y-3 text-xs border border-white/[0.06]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
                      <Settings2 size={14} /> Manual Hardware Test Controls (Moisture, Pump, Temp, Humidity)
                    </span>
                    <button
                      onClick={() => setIsLiveStreaming(!isLiveStreaming)}
                      className={`text-[11px] px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                        isLiveStreaming ? "bg-emerald-500 text-white" : "bg-white/10 text-gray-300"
                      }`}
                    >
                      {isLiveStreaming ? "Demo Drift: ON" : "Demo Drift: OFF"}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                    {/* Moisture */}
                    <div className="bg-white/[0.06] p-3 rounded-xl space-y-1.5">
                      <div className="flex justify-between font-medium">
                        <span>Soil Moisture (A0)</span>
                        <span className="text-emerald-300 font-mono font-semibold tabular-nums">{telemetry.moisture}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={telemetry.moisture}
                        onChange={(e) => {
                          setHasRealReading(true);
                          setLiveChannels((p) => ({ ...p, moisture: true }));
                          setTelemetry({ ...telemetry, moisture: Number(e.target.value), lastUpdated: Date.now() });
                        }}
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                    </div>

                    {/* Water Pump Relay */}
                    <div className="bg-white/[0.06] p-3 rounded-xl space-y-2">
                      <div className="flex justify-between font-medium">
                        <span>Water Pump (D7)</span>
                        <span
                          className={`font-mono font-semibold ${
                            telemetry.pumpOn ? "text-cyan-300" : "text-gray-300"
                          }`}
                        >
                          {telemetry.pumpOn ? "ON" : "OFF"}
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          setHasRealReading(true);
                          setLiveChannels((p) => ({ ...p, pump: true }));
                          sendHardwarePumpCommand(telemetry.pumpOn ? "PUMP_OFF" : "PUMP_ON");
                        }}
                        className={`w-full py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                          telemetry.pumpOn
                            ? "bg-red-500/80 hover:bg-red-500 text-white"
                            : "bg-sky-500 hover:bg-sky-400 text-white"
                        }`}
                      >
                        {telemetry.pumpOn ? "Turn Pump OFF" : "Turn Pump ON"}
                      </button>
                    </div>

                    {/* Temperature */}
                    <div className="bg-white/[0.06] p-3 rounded-xl space-y-1.5">
                      <div className="flex justify-between font-medium">
                        <span>Temperature (DHT11)</span>
                        <span className="text-emerald-300 font-mono font-semibold tabular-nums">{telemetry.temperature}°C</span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="45"
                        step="0.5"
                        value={telemetry.temperature}
                        onChange={(e) => {
                          setHasRealReading(true);
                          setLiveChannels((p) => ({ ...p, temp: true }));
                          setTelemetry({ ...telemetry, temperature: Number(e.target.value), lastUpdated: Date.now() });
                        }}
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                    </div>

                    {/* Humidity */}
                    <div className="bg-white/[0.06] p-3 rounded-xl space-y-1.5">
                      <div className="flex justify-between font-medium">
                        <span>Humidity (DHT11)</span>
                        <span className="text-emerald-300 font-mono font-semibold tabular-nums">{telemetry.humidity}%</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="98"
                        value={telemetry.humidity}
                        onChange={(e) => {
                          setHasRealReading(true);
                          setLiveChannels((p) => ({ ...p, humidity: true }));
                          setTelemetry({ ...telemetry, humidity: Number(e.target.value), lastUpdated: Date.now() });
                        }}
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 2. SUB-NAVIGATION TABS WITH SMOOTH SLIDING PILL */}
      <div className="flex items-center gap-1 p-1.5 bg-[#e6ece3] rounded-2xl border border-[#d6e0d2] text-xs sm:text-sm font-semibold">
        <button
          onClick={() => setActiveSubTab("telemetry")}
          className={`relative z-10 flex-1 py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer ${
            activeSubTab === "telemetry"
              ? "text-emerald-950"
              : "text-[#58695e] hover:text-[#1e2d24]"
          }`}
        >
          {activeSubTab === "telemetry" && (
            <motion.span
              layoutId="iotSubTab"
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="absolute inset-0 bg-white rounded-xl shadow-xs ring-1 ring-black/[0.04] -z-10"
            />
          )}
          <Activity size={15} className={activeSubTab === "telemetry" ? "text-emerald-600" : "text-[#7a8b80]"} />
          <span>Real-Time Sensors</span>
        </button>

        <button
          onClick={() => setActiveSubTab("hydration")}
          className={`relative z-10 flex-1 py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer ${
            activeSubTab === "hydration"
              ? "text-sky-950"
              : "text-[#58695e] hover:text-[#1e2d24]"
          }`}
        >
          {activeSubTab === "hydration" && (
            <motion.span
              layoutId="iotSubTab"
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="absolute inset-0 bg-white rounded-xl shadow-xs ring-1 ring-black/[0.04] -z-10"
            />
          )}
          <Droplets size={15} className={activeSubTab === "hydration" ? "text-sky-600" : "text-[#7a8b80]"} />
          <span>SMART Hydration</span>
          {telemetry.smartHydration.enabled && (
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
          )}
        </button>

        <button
          onClick={() => setActiveSubTab("support")}
          className={`relative z-10 flex-1 py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer ${
            activeSubTab === "support"
              ? "text-purple-950"
              : "text-[#58695e] hover:text-[#1e2d24]"
          }`}
        >
          {activeSubTab === "support" && (
            <motion.span
              layoutId="iotSubTab"
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="absolute inset-0 bg-white rounded-xl shadow-xs ring-1 ring-black/[0.04] -z-10"
            />
          )}
          <MessageSquare size={15} className={activeSubTab === "support" ? "text-purple-600" : "text-[#7a8b80]"} />
          <span>Live Support</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-semibold hidden sm:inline">
            AI Assistant
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab("hardware")}
          className={`relative z-10 flex-1 py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer ${
            activeSubTab === "hardware"
              ? "text-[#1e2d24]"
              : "text-[#58695e] hover:text-[#1e2d24]"
          }`}
        >
          {activeSubTab === "hardware" && (
            <motion.span
              layoutId="iotSubTab"
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="absolute inset-0 bg-white rounded-xl shadow-xs ring-1 ring-black/[0.04] -z-10"
            />
          )}
          <Cpu size={15} className={activeSubTab === "hardware" ? "text-[#223027]" : "text-[#7a8b80]"} />
          <span>Device Setup</span>
        </button>
      </div>

      {/* 3. TAB CONTENT WITH SMOOTH FADE TRANSITION */}
      <AnimatePresence mode="wait">
        {/* TAB A: REAL-TIME ARDUINO UNO SENSORS (ONLY SOIL MOISTURE, TEMPERATURE & HUMIDITY) */}
        {activeSubTab === "telemetry" && (
          <motion.div
            key="subtab-telemetry"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: smoothEase }}
            className="space-y-6"
          >
            {/* Connection Prompt Banner when waiting for Arduino Uno */}
            {hardwareSource === "disconnected" && !hasRealReading && (
              <div className="rounded-2xl p-4 bg-emerald-50/80 border border-emerald-200/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                    <Usb size={19} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-emerald-950">
                      Ready for Real-Time Arduino Uno Readings
                    </h4>
                    <p className="text-xs text-emerald-900/75 leading-relaxed">
                      {isInIframe
                        ? "You are viewing inside the embedded preview. Open GreenSense in a full Chrome/Edge tab to connect Arduino Uno directly over USB (no Python needed), or run arduino_bridge.py from Device Setup."
                        : "Plug your programmed Arduino Uno (Soil Moisture on A0, Water Pump Relay on D7, DHT11 on D2) into USB and click Connect, or run arduino_bridge.py from Device Setup."}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {isInIframe && typeof window !== "undefined" ? (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all duration-150 active:scale-[0.98]"
                    >
                      <ExternalLink size={14} /> Open in New Tab for USB
                    </a>
                  ) : (
                    <button
                      onClick={connectArduinoUSB}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      <Usb size={14} /> Connect USB Now
                    </button>
                  )}
                  <button
                    onClick={() => setActiveSubTab("hardware")}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300/80 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Arduino Sketch &amp; Bridge
                  </button>
                </div>
              </div>
            )}

            {/* 4 Real Physical Hardware Cards: Soil Moisture, Water Pump Status, Temperature, Humidity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1. REAL SOIL MOISTURE SENSOR (Arduino Pin A0) */}
              <div className="glass-card interactive-card rounded-2xl p-5 space-y-3.5 relative overflow-hidden">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#1e2d24]">
                    <div className="p-1.5 rounded-lg bg-sky-50 border border-sky-200/70 text-sky-600">
                      <Droplets size={16} />
                    </div>
                    <span className="font-semibold text-sm">Soil Moisture</span>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                      liveChannels.moisture ? moistureStatus.color : "text-[#68786d] bg-[#f1f5ef] border-[#dfe6dc]"
                    }`}
                  >
                    {liveChannels.moisture ? moistureStatus.label : "Waiting for Arduino"}
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-4xl font-mono font-bold tabular-nums tracking-tight text-[#1e2d24]">
                    {liveChannels.moisture ? `${telemetry.moisture}%` : "--"}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[#64756a]">
                    Target {targets.moistureMin}–{targets.moistureMax}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-[#e8eee6] rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width,background-color] duration-500 ease-out ${
                      liveChannels.moisture ? moistureStatus.barColor : "bg-gray-300"
                    }`}
                    style={{ width: `${liveChannels.moisture ? Math.min(100, telemetry.moisture) : 0}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#64756a] pt-0.5">
                  <span className="font-mono tabular-nums text-sky-800 font-medium">
                    Arduino Uno · A0 {lastRawMoistureAdc !== null ? `(ADC ${lastRawMoistureAdc})` : ""}
                  </span>
                  {hardwareSource !== "disconnected" ? (
                    <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> LIVE
                    </span>
                  ) : (
                    <span className="text-[#86948a]">Standby</span>
                  )}
                </div>

                {/* Live 1-Click Dry/Wet Calibration when raw ADC is reported */}
                {lastRawMoistureAdc !== null && (
                  <div className="pt-2.5 border-t border-[#edf1eb] flex items-center justify-between gap-1.5 text-[10px]">
                    <button
                      onClick={() => {
                        dryAdcRef.current = lastRawMoistureAdc;
                        setDryAdc(lastRawMoistureAdc);
                      }}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 font-mono font-semibold tabular-nums transition-colors cursor-pointer"
                      title={`Current Dry baseline: ${dryAdc}`}
                    >
                      Set Dry 0% ({dryAdc})
                    </button>
                    <button
                      onClick={() => {
                        wetAdcRef.current = lastRawMoistureAdc;
                        setWetAdc(lastRawMoistureAdc);
                      }}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200/80 font-mono font-semibold tabular-nums transition-colors cursor-pointer"
                      title={`Current Wet baseline: ${wetAdc}`}
                    >
                      Set Wet 100% ({wetAdc})
                    </button>
                  </div>
                )}

                {/* Helpful wiring hint if sensor is stuck at 100% */}
                {hardwareSource !== "disconnected" && hasRealReading && telemetry.moisture === 100 && (
                  <p className="text-[10px] leading-snug text-amber-900 bg-amber-50 border border-amber-200/80 rounded-xl p-2.5">
                    Stuck at 100%? Check that your sensor wire is on <strong>AO</strong> (not <strong>DO</strong>), or lower <strong>WET_VALUE</strong> in Arduino sketch if using a Capacitive probe.
                  </p>
                )}
              </div>

              {/* 2. REAL WATER PUMP STATUS & RELAY CONTROL (Arduino Pin D7) */}
              <div
                className={`glass-card interactive-card rounded-2xl p-5 space-y-3.5 relative overflow-hidden ${
                  telemetry.pumpOn ? "ring-1 ring-sky-400/50 bg-sky-50/40" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#1e2d24]">
                    <div
                      className={`p-1.5 rounded-lg border ${
                        telemetry.pumpOn
                          ? "bg-sky-500 border-sky-600 text-white"
                          : "bg-sky-50 border-sky-200/70 text-sky-700"
                      }`}
                    >
                      <Power size={16} />
                    </div>
                    <span className="font-semibold text-sm">Water Pump Status</span>
                  </div>
                  <span
                    className={`text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full border ${
                      telemetry.pumpMode === "MANUAL"
                        ? "text-amber-800 bg-amber-50 border-amber-200"
                        : "text-emerald-800 bg-emerald-50 border-emerald-200"
                    }`}
                  >
                    {telemetry.pumpMode || "AUTO"} MODE
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className={`text-4xl font-mono font-bold tabular-nums tracking-tight ${
                      telemetry.pumpOn ? "text-sky-700" : "text-[#1e2d24]"
                    }`}
                  >
                    {telemetry.pumpOn ? "ON" : "OFF"}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[#64756a]">
                    Auto &lt; {telemetry.smartHydration.autoThreshold}%
                  </span>
                </div>

                {/* Pump Activity Indicator Bar */}
                <div className="w-full bg-[#e8eee6] rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width,background-color] duration-500 ease-out ${
                      telemetry.pumpOn ? "bg-sky-500" : "bg-[#cbd5cb]"
                    }`}
                    style={{ width: telemetry.pumpOn ? "100%" : "0%" }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#64756a] pt-0.5">
                  <span className="font-mono text-sky-900 font-medium">Relay · Pin D7</span>
                  {telemetry.pumpOn ? (
                    <span className="text-sky-700 font-semibold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" /> PUMPING
                    </span>
                  ) : hardwareSource !== "disconnected" ? (
                    <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> READY
                    </span>
                  ) : (
                    <span className="text-[#86948a]">Standby</span>
                  )}
                </div>

                {/* Direct Two-Way Relay Controls */}
                <div className="pt-2.5 border-t border-[#edf1eb] flex items-center gap-2">
                  <button
                    onClick={() => sendHardwarePumpCommand(telemetry.pumpOn ? "PUMP_OFF" : "PUMP_ON")}
                    disabled={isSendingPumpCommand}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-[0.98] disabled:opacity-50 cursor-pointer ${
                      telemetry.pumpOn
                        ? "bg-red-600 hover:bg-red-700 text-white shadow-xs"
                        : "bg-sky-600 hover:bg-sky-700 text-white shadow-xs"
                    }`}
                  >
                    <Power size={13} />
                    <span>{telemetry.pumpOn ? "Turn Pump OFF" : "Turn Pump ON"}</span>
                  </button>
                  <button
                    onClick={() =>
                      sendHardwarePumpCommand(telemetry.pumpMode === "MANUAL" ? "AUTO_ON" : "AUTO_OFF")
                    }
                    disabled={isSendingPumpCommand}
                    className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#f1f5ef] hover:bg-[#e5ede2] text-[#223027] border border-[#d6e0d2] transition-colors disabled:opacity-50 cursor-pointer"
                    title="Switch between Arduino Auto-Watering and Manual Pump Control"
                  >
                    {telemetry.pumpMode === "MANUAL" ? "Switch Auto" : "Manual"}
                  </button>
                </div>

                {pumpCommandFeedback && (
                  <p className="text-[10px] font-mono text-sky-800 bg-sky-50 border border-sky-200/80 rounded-lg px-2.5 py-1.5">
                    {pumpCommandFeedback}
                  </p>
                )}
              </div>

              {/* 3. REAL TEMPERATURE SENSOR (DHT11 Pin D2) */}
              <div className="glass-card interactive-card rounded-2xl p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#1e2d24]">
                    <div className="p-1.5 rounded-lg bg-amber-50 border border-amber-200/70 text-amber-600">
                      <Thermometer size={16} />
                    </div>
                    <span className="font-semibold text-sm">Temperature</span>
                  </div>
                  <button
                    onClick={() => setTempUnit(tempUnit === "C" ? "F" : "C")}
                    className="text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 hover:bg-amber-100 transition-colors cursor-pointer"
                  >
                    °{tempUnit} (Toggle)
                  </button>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-4xl font-mono font-bold tabular-nums tracking-tight text-[#1e2d24]">
                    {liveChannels.temp ? displayTemp : "--"}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[#64756a]">
                    Target {targets.tempMin}–{targets.tempMax}°C
                  </span>
                </div>

                <div className="w-full bg-[#e8eee6] rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width,background-color] duration-500 ease-out ${
                      liveChannels.temp ? "bg-amber-500" : "bg-gray-300"
                    }`}
                    style={{ width: `${liveChannels.temp ? Math.min(100, (telemetry.temperature / 45) * 100) : 0}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#64756a] pt-0.5">
                  <span className="font-mono text-amber-800 font-medium">DHT11 · Pin D2</span>
                  <span className={`font-semibold ${liveChannels.temp ? tempStatus.color.split(" ")[0] : "text-[#86948a]"}`}>
                    {liveChannels.temp
                      ? tempStatus.label
                      : hardwareSource !== "disconnected"
                      ? "Waiting for DHT11..."
                      : "Waiting for Arduino"}
                  </span>
                </div>
              </div>

              {/* 4. REAL HUMIDITY SENSOR (DHT11 Pin D2) */}
              <div className="glass-card interactive-card rounded-2xl p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#1e2d24]">
                    <div className="p-1.5 rounded-lg bg-teal-50 border border-teal-200/70 text-teal-600">
                      <Wind size={16} />
                    </div>
                    <span className="font-semibold text-sm">Humidity</span>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                      liveChannels.humidity ? humStatus.color : "text-[#68786d] bg-[#f1f5ef] border-[#dfe6dc]"
                    }`}
                  >
                    {liveChannels.humidity
                      ? humStatus.label
                      : hardwareSource !== "disconnected"
                      ? "Waiting for DHT11..."
                      : "Waiting for Arduino"}
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-4xl font-mono font-bold tabular-nums tracking-tight text-[#1e2d24]">
                    {liveChannels.humidity ? `${telemetry.humidity}%` : "--"}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[#64756a]">
                    Target {targets.humidityMin}–{targets.humidityMax}%
                  </span>
                </div>

                <div className="w-full bg-[#e8eee6] rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width,background-color] duration-500 ease-out ${
                      liveChannels.humidity ? "bg-teal-500" : "bg-gray-300"
                    }`}
                    style={{ width: `${liveChannels.humidity ? Math.min(100, telemetry.humidity) : 0}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#64756a] pt-0.5">
                  <span className="font-mono text-teal-800 font-medium">DHT11 · Pin D2</span>
                  {liveChannels.humidity && hardwareSource !== "disconnected" ? (
                    <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> LIVE
                    </span>
                  ) : (
                    <span className="text-[#86948a]">Standby</span>
                  )}
                </div>
              </div>
            </div>

            {/* 6. PLANT RECOGNITION & AI TELEMETRY SUGGESTIONS */}
            <div className="glass-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-700">
                    <Sparkles size={19} />
                  </div>
                  <div>
                    <h4 className="font-bold text-base text-[#1e2d24]">
                      Plant Recognition &amp; AI Suggestions
                    </h4>
                    <p className="text-xs text-[#64756a]">
                      Continuous botanical analysis evaluating live sensor readings for {plant.plantInfo.commonName}
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleRefreshAISuggestions}
                  disabled={isRefreshingSuggestions}
                  className="text-xs px-3.5 py-2 rounded-full font-semibold bg-[#233329] text-white hover:bg-[#314539] flex items-center gap-1.5 transition-all duration-150 active:scale-[0.98] shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw size={13} className={isRefreshingSuggestions ? "animate-spin" : ""} />
                  <span>{isRefreshingSuggestions ? "Analyzing..." : "Refresh AI Diagnosis"}</span>
                </button>
              </div>

              <div className="space-y-3">
                {suggestions.map((sug) => (
                  <div
                    key={sug.id}
                    className={`p-4 rounded-2xl border text-xs space-y-1.5 transition-colors duration-150 ${
                      sug.type === "warning"
                        ? "bg-amber-50/75 border-amber-200/80 text-amber-950"
                        : sug.type === "action"
                        ? "bg-sky-50/75 border-sky-200/80 text-sky-950"
                        : "bg-emerald-50/75 border-emerald-200/80 text-emerald-950"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold text-sm">
                      <span className="flex items-center gap-2">
                        {sug.type === "warning" ? (
                          <AlertTriangle size={15} className="text-amber-600 shrink-0" />
                        ) : sug.type === "action" ? (
                          <Droplets size={15} className="text-sky-600 shrink-0" />
                        ) : (
                          <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                        )}
                        {sug.title}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/85 border border-black/[0.05] font-semibold shrink-0">
                        {sug.category}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#3c4c42]">
                      {sug.message}
                    </p>
                    {sug.actionableStep && (
                      <div className="pt-1 font-medium text-xs flex items-start gap-1.5 text-[#1e2d24]">
                        <strong className="text-emerald-700 shrink-0">Recommendation:</strong>
                        <span>{sug.actionableStep}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB B: SMART HYDRATION CONTROLLER */}
        {activeSubTab === "hydration" && (
          <motion.div
            key="subtab-hydration"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: smoothEase }}
            className="space-y-6"
          >
            <div className="rounded-3xl p-6 md:p-8 bg-gradient-to-br from-[#0f2942] via-[#133554] to-[#132547] text-white shadow-[0_14px_34px_-10px_rgba(12,35,62,0.45)] space-y-6 border border-sky-500/25">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/35 flex items-center justify-center text-sky-300">
                      <Droplets size={20} className={isHydrationPumping ? "animate-bounce" : ""} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold font-display">SMART Hydration Controller</h3>
                      <p className="text-xs text-sky-200/80">
                        Intelligent closed-loop soil moisture regulation &amp; precision valve actuator
                      </p>
                    </div>
                  </div>
                </div>

                {/* Auto Hydration Mode Toggle */}
                <div className="flex items-center gap-3 bg-black/25 px-3 py-2 rounded-2xl border border-white/10">
                  <span className="text-xs font-semibold text-sky-100">Auto Smart Mode:</span>
                  <button
                    onClick={() => {
                      const newStatus = !telemetry.smartHydration.enabled;
                      sendHardwarePumpCommand(newStatus ? "AUTO_ON" : "AUTO_OFF");
                    }}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                      telemetry.smartHydration.enabled ? "bg-sky-500" : "bg-slate-600"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
                        telemetry.smartHydration.enabled ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Live Hydration Animation when pumping */}
              <AnimatePresence>
                {(isHydrationPumping || telemetry.pumpOn) && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.2, ease: smoothEase }}
                    className="p-4 bg-sky-500/20 border border-sky-400/45 rounded-2xl text-center space-y-2"
                  >
                    <div className="flex items-center justify-center gap-2 text-sm font-semibold text-sky-200">
                      <Waves className="animate-spin text-sky-300" size={17} />
                      <span>
                        {telemetry.pumpOn
                          ? `Arduino Water Pump Relay (D7) is ON — Irrigating (${telemetry.pumpMode || "AUTO"} Mode)`
                          : `Smart Pump Active: Dispensing ${telemetry.smartHydration.dispenseAmountMl}ml Filtered Water...`}
                      </span>
                    </div>
                    <div className="w-full bg-sky-950/80 rounded-full h-2.5 overflow-hidden border border-sky-400/30">
                      <div
                        className="bg-sky-400 h-full transition-[width] duration-300 ease-out"
                        style={{ width: `${telemetry.pumpOn ? 100 : pumpProgress}%` }}
                      />
                    </div>
                    <p className="text-[11px] font-mono tabular-nums text-sky-200/85">
                      Live Soil Moisture: {telemetry.moisture}% · Target: {telemetry.smartHydration.targetMoisture}%
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Hydration Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-black/25 p-4 rounded-2xl border border-white/10 space-y-1">
                  <span className="text-xs text-sky-200/80">Current Soil Moisture</span>
                  <div className="text-2xl font-mono font-bold tabular-nums text-white">
                    {telemetry.moisture}%
                  </div>
                  <p className="text-[11px] font-mono tabular-nums text-sky-300/90">
                    Trigger threshold: &lt; {telemetry.smartHydration.autoThreshold}%
                  </p>
                </div>

                <div className="bg-black/25 p-4 rounded-2xl border border-white/10 space-y-1">
                  <span className="text-xs text-sky-200/80">Water Pump Status (D7)</span>
                  <div
                    className={`text-2xl font-mono font-bold tabular-nums ${
                      telemetry.pumpOn ? "text-cyan-300" : "text-white"
                    }`}
                  >
                    {telemetry.pumpOn ? "ON" : "OFF"}
                  </div>
                  <p className="text-[11px] font-mono tabular-nums text-sky-300/90">
                    Mode: {telemetry.pumpMode || "AUTO"} · {hardwareSource !== "disconnected" ? "Hardware Linked" : "Local Standby"}
                  </p>
                </div>

                <div className="bg-black/25 p-4 rounded-2xl border border-white/10 space-y-1">
                  <span className="text-xs text-sky-200/80">Total Water Dispensed</span>
                  <div className="text-2xl font-mono font-bold tabular-nums text-white">
                    {telemetry.smartHydration.totalDispensedMl} ml
                  </div>
                  <p className="text-[11px] text-sky-300/90">
                    Last cycle: {telemetry.smartHydration.lastHydratedAt ? new Date(telemetry.smartHydration.lastHydratedAt).toLocaleDateString() : "Pending"}
                  </p>
                </div>
              </div>

              {/* Interactive Pump Trigger Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
                <button
                  onClick={() => sendHardwarePumpCommand(telemetry.pumpOn ? "PUMP_OFF" : "PUMP_ON")}
                  disabled={isSendingPumpCommand}
                  className={`w-full sm:w-auto flex-1 font-semibold py-3.5 px-6 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.985] disabled:opacity-50 cursor-pointer ${
                    telemetry.pumpOn
                      ? "bg-red-600 hover:bg-red-500 text-white"
                      : "bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-white"
                  }`}
                >
                  <Power size={17} />
                  <span>{telemetry.pumpOn ? "Turn Arduino Water Pump OFF" : "Turn Arduino Water Pump ON"}</span>
                </button>

                <button
                  onClick={() => triggerSmartHydration(false)}
                  disabled={isHydrationPumping}
                  className="w-full sm:w-auto bg-white/10 hover:bg-white/15 text-sky-100 border border-white/15 font-semibold py-3.5 px-5 rounded-2xl flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.985] disabled:opacity-50 cursor-pointer text-xs sm:text-sm"
                >
                  <Droplets size={16} />
                  <span>{isHydrationPumping ? "Hydrating..." : "Simulate 150ml Cycle"}</span>
                </button>
              </div>

              {pumpCommandFeedback && (
                <div className="text-xs font-mono text-cyan-200 bg-black/30 border border-cyan-400/30 rounded-xl px-3.5 py-2">
                  {pumpCommandFeedback}
                </div>
              )}

              {/* Threshold Configuration */}
              <div className="p-4 bg-white/[0.06] rounded-2xl border border-white/10 space-y-3">
                <span className="text-xs font-semibold text-sky-200 flex items-center gap-1.5">
                  <Sliders size={14} /> Auto-Hydration Settings (Synced to Arduino Relay D7)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <div className="flex justify-between mb-1.5">
                      <span>Trigger Moisture Threshold</span>
                      <span className="font-mono font-semibold tabular-nums text-sky-300">{telemetry.smartHydration.autoThreshold}%</span>
                    </div>
                    <input
                      type="range"
                      min="15"
                      max="70"
                      value={telemetry.smartHydration.autoThreshold}
                      onChange={(e) =>
                        setTelemetry({
                          ...telemetry,
                          smartHydration: {
                            ...telemetry.smartHydration,
                            autoThreshold: Number(e.target.value),
                          },
                        })
                      }
                      onMouseUp={(e) => {
                        if (hardwareSource !== "disconnected") {
                          sendHardwarePumpCommand(`THRESH:${(e.target as HTMLInputElement).value}`);
                        }
                      }}
                      onTouchEnd={(e) => {
                        if (hardwareSource !== "disconnected") {
                          sendHardwarePumpCommand(`THRESH:${(e.target as HTMLInputElement).value}`);
                        }
                      }}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1.5">
                      <span>Dispense Amount</span>
                      <span className="font-mono font-semibold tabular-nums text-sky-300">{telemetry.smartHydration.dispenseAmountMl} ml</span>
                    </div>
                    <input
                      type="range"
                      min="50"
                      max="350"
                      step="25"
                      value={telemetry.smartHydration.dispenseAmountMl}
                      onChange={(e) =>
                        setTelemetry({
                          ...telemetry,
                          smartHydration: {
                            ...telemetry.smartHydration,
                            dispenseAmountMl: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB C: LIVE BOTANICAL AI SUPPORT */}
        {activeSubTab === "support" && (
          <motion.div
            key="subtab-support"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: smoothEase }}
            className="glass-card rounded-3xl p-6 bg-white/95 border-purple-200/80 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1eb] pb-3.5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200/70 text-purple-700 flex items-center justify-center">
                  <Bot size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-base text-[#1e2d24]">
                    Live Botanical AI Support Console
                  </h4>
                  <p className="text-xs text-[#64756a]">
                    Real-time assistance with live Arduino Uno context (
                    {hasRealReading
                      ? `${telemetry.moisture}% moisture, Pump ${telemetry.pumpOn ? "ON" : "OFF"}, ${telemetry.temperature}°C, ${telemetry.humidity}% humidity`
                      : "connect Arduino Uno for live readings"}
                    )
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-purple-50 text-purple-800 border border-purple-200/80">
                Live Specialist
              </span>
            </div>

            {/* Quick Inquiry Prompts */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                "Is my current soil moisture safe?",
                "Should I turn the water pump ON right now?",
                "Is this temperature good for my plant?",
                "Is the room humidity too dry or too wet?",
                "What disease risk do these readings create?",
              ].map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => handleSendLiveSupport(prompt)}
                  disabled={isSendingChat}
                  className="text-xs py-1.5 px-3 rounded-full bg-purple-50/75 text-purple-900 hover:bg-purple-100 border border-purple-200/70 font-medium transition-colors duration-150 cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Chat Messages Window */}
            <div className="bg-[#f6f9f4] rounded-2xl p-4 h-72 overflow-y-auto space-y-3 border border-[#e3eae0]">
              {chatHistory.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.sender === "bot" && (
                    <div className="w-7 h-7 rounded-full bg-purple-600 text-white flex items-center justify-center flex-shrink-0 text-[11px] font-semibold shadow-xs">
                      AI
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed shadow-2xs ${
                      msg.sender === "user"
                        ? "bg-[#233329] text-white rounded-tr-sm"
                        : "bg-white text-[#223027] border border-[#e3eae0] rounded-tl-sm"
                    }`}
                  >
                    <p>{msg.text}</p>
                    <span
                      className={`block font-mono text-[9px] mt-1.5 ${
                        msg.sender === "user" ? "text-emerald-200/70 text-right" : "text-[#86948a]"
                      }`}
                    >
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  {msg.sender === "user" && (
                    <div className="w-7 h-7 rounded-full bg-[#e3eae0] text-[#3c4c42] flex items-center justify-center flex-shrink-0 text-xs font-bold">
                      <User size={13} />
                    </div>
                  )}
                </div>
              ))}
              {isSendingChat && (
                <div className="flex items-center gap-2 text-xs text-purple-700 font-medium p-2">
                  <RefreshCw size={14} className="animate-spin" />
                  <span>GreenSense AI is consulting botanical data &amp; sensor readings...</span>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Chat Input Field */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendLiveSupport();
              }}
              className="flex items-center gap-2 pt-1"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask Live Support about watering, soil pH, NPK, or plant symptoms..."
                disabled={isSendingChat}
                className="flex-1 bg-[#f6f9f4] border border-[#d5dfd2] focus:bg-white rounded-xl px-4 py-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/25 focus:border-purple-500 transition-all duration-150"
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || isSendingChat}
                className="bg-purple-700 hover:bg-purple-800 text-white p-3 rounded-xl shadow-xs transition-all duration-150 active:scale-[0.97] disabled:opacity-50 cursor-pointer"
              >
                <Send size={16} />
              </button>
            </form>
          </motion.div>
        )}

        {/* TAB D: DEVICE SETUP & REAL HARDWARE INTEGRATION */}
        {activeSubTab === "hardware" && (
          <motion.div
            key="subtab-hardware"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: smoothEase }}
            className="space-y-6"
          >
            <div className="glass-card rounded-3xl p-6 md:p-8 bg-white/95 space-y-6">
              <div>
                <h4 className="font-bold text-lg text-[#1e2d24] flex items-center gap-2">
                  <Cpu className="text-emerald-700" size={20} /> Connect Real-Time IoT Sensors &amp; Hardware
                </h4>
                <p className="text-xs text-[#64756a] mt-1">
                  Link real physical IoT devices (ESP32, Arduino, Raspberry Pi, Tuya, Zigbee, or Home Assistant) to stream live telemetry into this plant.
                </p>
              </div>

              {/* Direct Arduino Uno USB Connection (Web Serial API) */}
              <div className="p-5 bg-gradient-to-br from-emerald-50/80 to-cyan-50/60 rounded-2xl border border-emerald-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h5 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                      <Usb size={16} className="text-emerald-700" />
                      Option 1: Direct Arduino Uno USB Connection (Plug &amp; Play)
                    </h5>
                    <p className="text-xs text-emerald-900/75 mt-0.5">
                      Plug your Arduino Uno (Moisture on A0 + DHT11 on D2 + Water Pump Relay on D7) into your laptop USB port, open this app in Chrome/Edge, and stream live readings plus control the pump directly without Wi-Fi.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {hardwareSource === "usb-serial" ? (
                      <button
                        onClick={disconnectArduinoUSB}
                        className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-2 shadow-xs transition-all duration-150 active:scale-[0.98] cursor-pointer"
                      >
                        <Unplug size={15} />
                        Disconnect Arduino USB
                      </button>
                    ) : isInIframe && typeof window !== "undefined" ? (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-2 shadow-xs transition-all duration-150 active:scale-[0.98]"
                      >
                        <ExternalLink size={15} />
                        Open in New Tab to Connect USB
                      </a>
                    ) : (
                      <button
                        onClick={connectArduinoUSB}
                        className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-2 shadow-xs transition-all duration-150 active:scale-[0.98] cursor-pointer"
                      >
                        <Usb size={15} />
                        Connect Arduino Uno (USB)
                      </button>
                    )}
                  </div>
                </div>

                {hardwareSource === "usb-serial" && (
                  <div className="p-3 bg-[#122219] text-emerald-300 rounded-xl font-mono text-[11px] flex flex-wrap items-center justify-between gap-2">
                    <span>Status: Receiving live USB Serial stream ({baudRate} baud · two-way pump control active)</span>
                    {lastRawSerialLine && (
                      <span className="text-cyan-300">Last packet: {lastRawSerialLine}</span>
                    )}
                  </div>
                )}

                {hardwareSource === "server-bridge" && (
                  <div className="p-3 bg-[#122219] text-emerald-300 rounded-xl font-mono text-[11px]">
                    Status: Live hardware telemetry &amp; pump commands syncing via /api/iot/telemetry ({telemetry.deviceId})
                  </div>
                )}

                {usbError && (
                  <div className="p-3 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl text-xs flex flex-wrap items-center justify-between gap-2">
                    <span>{usbError}</span>
                    {isInIframe && typeof window !== "undefined" && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold text-[11px] inline-flex items-center gap-1"
                      >
                        <ExternalLink size={12} /> Open in New Tab
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Step 1: Arduino Uno + Soil Moisture + DHT11 + Water Pump Sketch */}
              <div className="p-4 bg-[#f6f9f4] rounded-2xl border border-[#dfe6dc] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1e2d24]">
                    Step 1: Arduino Uno Sketch (Soil Moisture A0 + DHT11 D2 + Water Pump Relay D7)
                  </span>
                  <button
                    onClick={() => copyToClipboard(snippets.arduinoUnoSnippet, "uno")}
                    className="text-xs font-semibold text-emerald-700 flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Copy size={12} />
                    {copiedKey === "uno" ? "Copied!" : "Copy .ino Code"}
                  </button>
                </div>
                <p className="text-[11px] text-[#64756a]">
                  Upload this to your Arduino Uno via Arduino IDE (install &quot;DHT sensor library&quot; by Adafruit first). If your relay switches ON with HIGH instead of LOW, set <code className="font-mono font-semibold text-emerald-900">RELAY_ACTIVE_LOW = false</code>.
                </p>
                <pre className="p-3.5 bg-[#152019] text-emerald-300 font-mono text-[11px] rounded-xl overflow-x-auto max-h-56 leading-relaxed">
                  {snippets.arduinoUnoSnippet}
                </pre>
              </div>

              {/* Step 2: Python USB-to-Cloud Bridge (Works even inside iframes!) */}
              <div className="p-4 bg-[#f6f9f4] rounded-2xl border border-[#dfe6dc] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1e2d24]">
                    Option 2: Two-Way Python USB-to-Web Bridge (arduino_bridge.py)
                  </span>
                  <button
                    onClick={() => copyToClipboard(snippets.pythonBridgeSnippet, "pybridge")}
                    className="text-xs font-semibold text-emerald-700 flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Copy size={12} />
                    {copiedKey === "pybridge" ? "Copied!" : "Copy Python Bridge"}
                  </button>
                </div>
                <p className="text-[11px] text-[#64756a]">
                  Run this script on your laptop (<code className="font-mono text-emerald-800 font-semibold">pip install pyserial requests</code>) to stream real-time Moisture, Pump Status, Temp &amp; Humidity and forward website Pump ON/OFF commands back to Arduino.
                </p>
                <pre className="p-3.5 bg-[#152019] text-amber-200 font-mono text-[11px] rounded-xl overflow-x-auto max-h-56 leading-relaxed">
                  {snippets.pythonBridgeSnippet}
                </pre>
              </div>

              {/* Webhook Endpoint */}
              <div className="p-4 bg-[#f6f9f4] rounded-2xl border border-[#dfe6dc] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1e2d24]">Live Ingestion Webhook / REST API</span>
                  <button
                    onClick={() => copyToClipboard(snippets.apiUrl, "api")}
                    className="text-xs font-semibold text-emerald-700 flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Copy size={12} />
                    {copiedKey === "api" ? "Copied!" : "Copy Endpoint"}
                  </button>
                </div>
                <code className="block p-3 bg-[#152019] text-emerald-300 font-mono text-xs rounded-xl overflow-x-auto">
                  POST {snippets.apiUrl}
                </code>
                <p className="text-[11px] text-[#64756a]">
                  Send periodic JSON payloads containing moisture, temperature, humidity (and optional pH/NPK). The dashboard auto-syncs every 2.5 seconds.
                </p>
              </div>

              {/* cURL Example */}
              <div className="p-4 bg-[#f6f9f4] rounded-2xl border border-[#dfe6dc] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1e2d24]">Quick Test via cURL</span>
                  <button
                    onClick={() => copyToClipboard(snippets.curlSnippet, "curl")}
                    className="text-xs font-semibold text-emerald-700 flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Copy size={12} />
                    {copiedKey === "curl" ? "Copied!" : "Copy cURL"}
                  </button>
                </div>
                <pre className="p-3.5 bg-[#152019] text-gray-200 font-mono text-[11px] rounded-xl overflow-x-auto leading-relaxed">
                  {snippets.curlSnippet}
                </pre>
              </div>

              {/* ESP32 Arduino Sketch */}
              <div className="p-4 bg-[#f6f9f4] rounded-2xl border border-[#dfe6dc] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1e2d24]">ESP32 Wi-Fi Firmware Template (Optional Wireless Upgrade)</span>
                  <button
                    onClick={() => copyToClipboard(snippets.esp32Snippet, "esp32")}
                    className="text-xs font-semibold text-emerald-700 flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Copy size={12} />
                    {copiedKey === "esp32" ? "Copied!" : "Copy Firmware"}
                  </button>
                </div>
                <pre className="p-3.5 bg-[#152019] text-cyan-300 font-mono text-[11px] rounded-xl overflow-x-auto max-h-48 leading-relaxed">
                  {snippets.esp32Snippet}
                </pre>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
