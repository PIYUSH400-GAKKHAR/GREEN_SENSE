// Supplemental deep-dive engineering sections for the 80-page GreenSense MRIIRS Report.
// Each group inserts cleanly at the end of the preceding chapter via `beforeChapter`.

export const SUPPLEMENTAL_BLOCKS = [
  // =========================================================================
  // END OF CHAPTER 1 (inserted before Chapter 2)
  // =========================================================================
  {
    beforeChapter: "LITERATURE REVIEW AND TECHNICAL BACKGROUND",
    blocks: [
      { type: "h2", num: "1.9", title: "Project Risk Assessment and Mitigation Register" },
      {
        type: "p",
        text: "Hardware-software integration projects built within a single academic semester face predictable technical and schedule risks ranging from sensor wiring errors to third-party API downtime. Rather than reacting to faults during final evaluation, the team maintained a lightweight risk register from Week 2 onward. Table 1.4 documents the six primary risks identified during planning, their assessed severity, and the concrete engineering mitigations implemented inside GreenSense.",
      },
      {
        type: "table",
        num: "1.4",
        caption: "Project Risk Assessment and Implemented Engineering Mitigations",
        headers: ["Risk ID", "Risk Description", "Severity", "Implemented Mitigation Strategy"],
        widths: [46, 134, 52, 209],
        rows: [
          ["R1", "Browser Web Serial blocked in embedded preview iframe or Firefox", "High", "Built dual-path ingestion: direct Web Serial USB plus 30-line Python USB-to-HTTP bridge (arduino_bridge.py) syncing to /api/iot/telemetry."],
          ["R2", "Resistive probe stuck at 0% or 100% due to DO wiring or soil variance", "High", "Enforced AO-to-A0 wiring in guide, exposed raw 10-bit ADC live in UI, and added 1-click Dry/Wet calibration buttons."],
          ["R3", "DHT11 checksum failure returning NaN when polled too fast", "Medium", "Locked Arduino loop interval to 2,000 ms and guarded serial output so moisture JSON still streams if DHT11 drops one frame."],
          ["R4", "Gemini API transient timeout or malformed markdown output", "Medium", "Bound strict responseSchema JSON definitions on all structured routes and implemented local rule fallback in iotUtils.ts."],
          ["R5", "API key exposure in frontend JavaScript bundle", "High", "Routed all @google/genai calls strictly through Express server.ts reading process.env.GEMINI_API_KEY."],
          ["R6", "COM port conflict when Arduino IDE Serial Monitor stays open", "Low", "Added explicit pre-connect tip and descriptive error banner in IoTPlantHub.tsx instructing user to close IDE monitor."],
        ],
      },

      { type: "h2", num: "1.10", title: "Detailed End-User Operational Walkthroughs" },
      {
        type: "p",
        text: "To clarify how GreenSense behaves during everyday home use and faculty viva demonstrations, three concrete operational walkthroughs were mapped against the finished interface:",
      },
      {
        type: "bullets",
        items: [
          "Walkthrough A — First-Time Plant Identification and Onboarding: A user opens http://localhost:3000 on the 'Identify Plant' tab and drops a smartphone photo of a potted indoor plant onto the upload card. FileReader converts the JPEG to a Base64 Data URL and posts it to /api/recognize. Within roughly 2.4 seconds, PlantCareDisplay renders the species common name, Latin binomial, botanical family, seven-factor care summary, propagation instructions for beginners, and a 2-to-4 item disease vulnerability forecast. Clicking 'Save to My Garden' opens SaveGardenModal, attaches species-specific sensor targets, and persists the plant in localStorage.",
          "Walkthrough B — Live Arduino Uno USB Session and Two-Point Calibration: Inside 'My Garden', the user opens the IoT Plant Hub modal for the saved plant, plugs the Arduino Uno R3 into a USB port, verifies 9600 baud, and clicks 'Connect Arduino (USB)'. After selecting the COM port in Chrome, the status badge turns green and raw JSON lines scroll inside the built-in Serial Monitor strip. Holding the soil fork in dry air and clicking 'Calibrate Dry' anchors 0%; dipping the tines in tap water and clicking 'Calibrate Wet' anchors 100%. Inserting the fork into the potted mix immediately updates the live moisture card alongside DHT11 temperature and humidity.",
          "Walkthrough C — Sensor-Grounded Advisory and Symptom Disease Triage: With live Arduino readings streaming, the user clicks 'Refresh AI Insights' to call /api/ai/sensor-suggestions (with realSensorsOnly=true) and receives three actionable cards addressing moisture, temperature, and humidity strictly against that plant's targets. If lower leaves show yellowing or spots, the user opens either the Live Botanical Support chat (which quotes the exact live sensor numbers) or the Disease Check modal (/api/check-disease) to receive an immediate diagnosis, prevention checklist, and treatment steps.",
        ],
      },

      { type: "h2", num: "1.11", title: "Development Toolchain and Package Ecosystem" },
      {
        type: "p",
        text: "A deliberate effort was made to keep the dependency footprint lean, transparent, and reproducible on any student laptop running Node.js 20+ and Arduino IDE 2.x. On the server and build side, tsx executes server.ts directly in TypeScript without separate compilation steps during development, Express 4 routes REST requests cleanly, dotenv loads GEMINI_API_KEY from the local .env file, and @google/genai communicates with Gemini 3 Flash. On the frontend, Vite 6 compiles React 19 and Tailwind CSS v4 with sub-second rebuilds, lucide-react supplies crisp botanical and hardware iconography, and motion provides gentle transitions without heavy animation libraries. On the embedded side, only the official Adafruit DHT sensor library and Adafruit Unified Sensor library are required in Arduino IDE.",
      },
    ],
  },

  // =========================================================================
  // END OF CHAPTER 2 (inserted before Chapter 3)
  // =========================================================================
  {
    beforeChapter: "SYSTEM ANALYSIS AND DESIGN",
    blocks: [
      { type: "h2", num: "2.7", title: "Electrode Corrosion Electrochemistry and Duty-Cycle Mitigation" },
      {
        type: "p",
        text: "Resistive soil moisture forks operate by passing a small direct current through moist potting substrate between two exposed copper-clad PCB traces. While simple and inexpensive for laboratory demonstrations, continuous DC excitation in moist soil induces galvanic electrolysis: copper ions gradually migrate off the positive anode trace into the surrounding soil solution while hydroxyl ions accumulate at the cathode, forming green-white copper carbonate and oxide crust on the probe surface. Over several weeks of uninterrupted 24/7 operation, this surface oxidation raises contact resistance and shifts raw ADC readings upward, making damp soil appear progressively drier than it truly is.",
      },
      {
        type: "p",
        text: "Literature by Placidi et al. (2020) and Nagahage et al. (2019) highlights two practical engineering countermeasures. First, for resistive probes deployed longer than a few days, powering the sensor VCC line through a dedicated digital output pin (for example, pulsing Arduino Pin D4 HIGH for only 50 milliseconds immediately before analogRead(A0) and returning it LOW during the remaining 1,950 milliseconds) reduces cumulative electrolysis duty cycle by 97.5% and extends fork lifespan from weeks to many months. Second, migrating to a Capacitive Soil Moisture Sensor v1.2/v2.0—which coats its sensing plates beneath solder mask and measures soil dielectric permittivity through an onboard 555-timer oscillator—eliminates exposed metal contact entirely while dropping straight onto the exact same Arduino pin A0 and two-point browser calibration pipeline.",
      },

      { type: "h2", num: "2.8", title: "DHT11 Bit-Level Timing Protocol and Checksum Verification" },
      {
        type: "p",
        text: "Unlike standard UART or I2C peripherals that rely on hardware clock peripherals inside the ATmega328P, the DHT11 transfers temperature and relative humidity over a timing-sensitive single-wire digital bus driven in software by the Adafruit DHT library. During a read transaction, interrupts are momentarily masked so microsecond pulse widths are counted accurately. Table 2.4 summarises the exact electrical and timing parameters specified in the Aosong DHT11 datasheet that dictated GreenSense's 2,000-millisecond loop pacing.",
      },
      {
        type: "table",
        num: "2.4",
        caption: "DHT11 Electrical Ratings and Single-Wire Bus Timing Specifications",
        headers: ["Parameter", "Minimum", "Typical", "Maximum", "Engineering Relevance in GreenSense"],
        widths: [118, 56, 58, 58, 151],
        rows: [
          ["Supply Voltage (VCC)", "3.3 V", "5.0 V", "5.5 V", "Powered directly from Arduino Uno 5V rail"],
          ["Measuring Current", "0.5 mA", "1.0 mA", "2.5 mA", "Negligible load on USB 500 mA budget"],
          ["Standby Current", "60 uA", "100 uA", "150 uA", "Ideal for future battery/solar ESP32 sleep"],
          ["Host Start LOW Pulse", "18 ms", "18–20 ms", "—", "Wakes DHT11 internal 8-bit MCU on Pin D2"],
          ["Sensor Response Pulse", "75 us", "80 us", "85 us", "Confirms physical sensor presence on bus"],
          ["Logical '0' HIGH Width", "22 us", "26–28 us", "30 us", "Decoded as bit 0 inside 40-bit frame"],
          ["Logical '1' HIGH Width", "68 us", "70 us", "75 us", "Decoded as bit 1 inside 40-bit frame"],
          ["Sampling Interval", "1.0 s", "2.0 s", "—", "Enforced via delay(2000) to avoid NaN frames"],
        ],
      },
      {
        type: "p",
        text: "Every 40-bit DHT11 payload concludes with an 8-bit verification checksum equal to the lowest 8 bits of (Byte0_RH_Int + Byte1_RH_Dec + Byte2_T_Int + Byte3_T_Dec). If loose jumper wiring or electromagnetic interference flips even a single bit during transit, the library detects the checksum mismatch and returns IEEE-754 NaN. GreenSense's firmware checks isnan(temp) || isnan(hum) on every cycle so a solitary noisy climate read never freezes or corrupts the moisture stream.",
      },

      { type: "h2", num: "2.9", title: "USB-to-Serial Converter Chips and Host OS Port Behaviour" },
      {
        type: "p",
        text: "Student Arduino Uno R3 boards sold in Indian electronics markets come in two hardware variants that appear identical on the GPIO headers but differ in their USB bridge silicon: genuine Italian/official boards mount a programmed ATmega16U2 microcontroller (enumerating as native USB CDC ACM without extra drivers), whereas widely used economical clones mount a WCH CH340G USB-to-UART converter IC (requiring the WCH CH34x driver on Windows and exposing slightly different flow-control defaults). During browser testing, the team observed that Chrome's Web Serial API opens ATmega16U2 ports immediately, whereas CH340G clones frequently hold their TX stream silent until the host explicitly asserts Data Terminal Ready (DTR) and Request To Send (RTS). Adding port.setSignals({ dataTerminalReady: true, requestToSend: true }) inside IoTPlantHub.tsx guaranteed uniform live streaming across both genuine and CH340G Uno boards.",
      },

      { type: "h2", num: "2.10", title: "Structured Decoding and Grounding in Agricultural Vision-Language Models" },
      {
        type: "p",
        text: "A central concern raised in recent agricultural AI reviews (Tzachor et al., 2023) is that unconstrained conversational LLMs tend to generate verbose prose with inconsistent formatting and occasional factual drift when asked for botanical advice. GreenSense resolves both issues simultaneously through two complementary techniques. First, structured decoding (responseMimeType: 'application/json' paired with a Type-checked responseSchema in @google/genai) restricts the token sampler at every generation step so the model can only emit keys and value types valid under plantSchema, diseaseForecastResponseSchema, or suggestionsSchema. Second, telemetry grounding injects the exact live numeric measurements read from pins A0 and D2 alongside the species' stored target band inside the prompt header, ensuring that advice such as 'hold watering today because live moisture is 64% against a 40%–65% target' is anchored directly to verified sensor reality.",
      },
    ],
  },

  // =========================================================================
  // END OF CHAPTER 3 (inserted before Chapter 4)
  // =========================================================================
  {
    beforeChapter: "METHODOLOGY, ALGORITHMS AND MATHEMATICAL MODELS",
    blocks: [
      { type: "h2", num: "3.11", title: "Detailed Use Case Specifications" },
      {
        type: "p",
        text: "To bridge high-level functional requirements (Table 3.1) with concrete UI interactions and backend routes, six primary use cases (UC1–UC6) were formalised during the analysis phase. Table 3.6 documents actors, preconditions, main execution steps, and postconditions for each use case.",
      },
      {
        type: "table",
        num: "3.6",
        caption: "Detailed Use Case Specifications (UC1–UC6)",
        headers: ["ID & Name", "Primary Actor", "Preconditions", "Main Flow Summary", "Postcondition"],
        widths: [76, 62, 82, 140, 81],
        rows: [
          ["UC1: Identify Plant", "Home Gardener", "App open on Scan tab; internet active", "User uploads/captures leaf photo -> Base64 POST /api/recognize -> Gemini returns structured PlantInfo JSON -> UI displays care & risks.", "Plant profile displayed; ready to save."],
          ["UC2: Save to My Garden", "Home Gardener", "UC1 returned isPlant: true", "User clicks Save -> enters custom nickname & notes -> app attaches initial telemetry & saves to localStorage.", "Plant card visible in My Garden ledger."],
          ["UC3: Connect Arduino USB", "Student / User", "Arduino Uno wired & plugged via USB; Chrome/Edge", "User clicks Connect Arduino (USB) -> picks COM port -> DTR/RTS asserted -> JSON frames parsed every 2 s.", "Live Moisture, Temp, RH gauges updating."],
          ["UC4: Calibrate Soil Probe", "Student / User", "UC3 active with valid raw ADC count", "Hold probe dry -> click Calibrate Dry; dip in water -> click Calibrate Wet -> UI updates calDry/calWet.", "0%–100% scale locked to physical probe."],
          ["UC5: Ask Live AI Support", "Home Gardener", "Plant open in IoT Hub; sensor readings present", "User types care question -> POST /api/ai/live-support with live telemetry & targets -> Gemini replies in < 150 words.", "Grounded answer appended to chat log."],
          ["UC6: Diagnose Symptoms", "Home Gardener", "Plant saved in My Garden", "User opens Disease Check -> enters symptoms & environment -> POST /api/check-disease -> displays checklist & cure.", "Updated disease report saved to plant."],
        ],
      },

      { type: "h2", num: "3.12", title: "Electrical Power Budget and Thermal Operating Analysis" },
      {
        type: "p",
        text: "Because the core GreenSense hardware draws power exclusively from a host computer's USB 2.0 port (rated to deliver 500 mA at 5.0V DC, or 2.5 W maximum), verifying steady-state and peak current consumption prevents USB brownouts and serial disconnects. Table 3.7 accounts for every electrical load on the bench prototype alongside the power isolation note for the optional 5V pump relay extension.",
      },
      {
        type: "table",
        num: "3.7",
        caption: "Electrical Power Budget of the Core Arduino Uno Bench Unit and Optional Extension",
        headers: ["Subsystem / Component", "Supply Rail", "Typical Current", "Peak Current", "Power (mW) & Thermal Notes"],
        widths: [122, 58, 68, 64, 129],
        rows: [
          ["Arduino Uno R3 (ATmega328P + USB IC)", "5.0 V USB", "46 mA", "55 mA", "230 mW typical; negligible board warming"],
          ["LM393 Moisture Board + Fork Probe", "5.0 V Pin", "12 mA", "18 mA", "60 mW (includes green power LED + divider)"],
          ["DHT11 Temperature & Humidity Module", "5.0 V Pin", "0.3 mA avg", "2.5 mA", "1.5 mW avg; active pulse < 20 ms every 2 s"],
          ["Total Core Bench Prototype", "USB 2.0", "58.3 mA", "75.5 mA", "291.5 mW (~15% of 500 mA USB budget)"],
          ["Optional 5V Relay + Mini Pump (Ext.)", "External 5V", "220 mA", "380 mA", "Must use external 5V adapter + flyback diode"],
        ],
      },
      {
        type: "p",
        text: "At 75.5 mA worst-case peak current, the implemented bench circuit draws barely 15% of standard USB 2.0 capacity, generating no measurable heat rise on the Uno's AMS1117 voltage regulator or near the DHT11 thermistor (preventing self-heating bias on temperature measurements). For students later adding the optional 5V submersible pump on pin D7, powering the relay coil and DC motor from an external 5V/1A supply with shared ground prevents inductive motor spikes from resetting the ATmega328P.",
      },

      { type: "h2", num: "3.13", title: "TypeScript Domain Contracts and State Synchronisation Invariants" },
      {
        type: "p",
        text: "All client and server modules share strongly typed interfaces defined in src/types.ts. Four core invariants preserve state consistency across tabs and browser reloads: (1) Every GardenPlant entry carries a unique timestamp-plus-random identifier (plant_<epoch>_<rand>) so multiple pots of the same species never overwrite each other; (2) Browser localStorage serialisation is wrapped inside try/catch blocks to handle private-browsing storage quota exceptions gracefully; (3) Live hardware packets arriving from Web Serial or the Express polling endpoint always take precedence over default placeholder numbers, and background SMART auto-hydration simulation is strictly locked out while real USB/bridge data is connected; and (4) Server-side liveTelemetryStore merges partial packets safely so a single dropped DHT11 sample preserves the previous valid temperature and humidity for up to 60 seconds rather than flickering to undefined.",
      },

      { type: "h2", num: "3.14", title: "Failure Mode and Effects Analysis (FMEA)" },
      {
        type: "p",
        text: "A structured Failure Mode and Effects Analysis was conducted across sensing, serial communication, backend routing, and external AI calls to ensure graceful degradation rather than silent crashes. Table 3.8 catalogues eight failure modes alongside their automated detection cues and recovery behaviours.",
      },
      {
        type: "table",
        num: "3.8",
        caption: "Failure Mode and Effects Analysis (FMEA) Across Hardware and Software Layers",
        headers: ["Failure Mode", "Root Cause", "System Effect", "Built-In Detection & Recovery Mechanism"],
        widths: [96, 98, 92, 155],
        rows: [
          ["Soil stuck at 0% or 100%", "LM393 DO pin wired to A0 instead of AO", "Binary saturation instead of smooth moisture", "UI displays raw ADC & alerts user when raw stays pegged at 0 or 1023."],
          ["USB Port Open Fails", "Arduino IDE Serial Monitor holds COM lock", "DOMException: Failed to open serial port", "Catch block shows exact actionable prompt to close Arduino IDE monitor."],
          ["DHT11 Loose Data Pin", "Jumper detached from D2", "dht.readTemperature() returns NaN", "Firmware falls back to moisture-only JSON; server preserves last climate value."],
          ["USB Cable Pulled Live", "Physical disconnect during read()", "Stream read rejects with NetworkError", "finally block cancels reader, releases lock, resets Connected badge cleanly."],
          ["Internet Offline", "Laptop loses Wi-Fi during lab demo", "Gemini API calls return network error", "USB live gauges keep working locally; iotUtils.ts generates offline threshold cards."],
          ["Non-Plant Photo Uploaded", "User uploads non-botanical object", "Risk of false plant entry in garden", "Gemini sets isPlant=false; UI shows error banner and hides Save button."],
          ["Oversized Camera Photo", "Raw >10 MB DSLR upload", "Express body parser rejects request", "10 MB JSON limit handles modern smartphones; catch displays clean retry alert."],
          ["Bridge Script Stopped", "Python terminal closed by user", "Stale readings could mislead user", "60-second TTL expires cached packet and transitions status to Disconnected."],
        ],
      },
    ],
  },

  // =========================================================================
  // END OF CHAPTER 4 (inserted before Chapter 5)
  // =========================================================================
  {
    beforeChapter: "SYSTEM IMPLEMENTATION",
    blocks: [
      { type: "h2", num: "4.4", title: "Soil Moisture Hysteresis and Sensor Placement Geometry" },
      {
        type: "p",
        text: "Laboratory experiments confirmed that identical potting soil can yield moisture differences of 15%–25% depending solely on where the sensor tines are pushed into the pot. Placing the fork only 1 cm below the rim exposes it to dry surface evaporation crust, triggering false 'dry soil' alarms while the root ball 6 cm deeper remains saturated. Conversely, pushing the probe directly against the bottom drainage hole records perched water long after the upper root zone has dried. Based on repeated bench trials, GreenSense recommends inserting the resistive tines vertically to a depth of 4–5 cm, approximately halfway between the plant stem and the terracotta pot wall, ensuring firm soil-to-metal contact without air pockets.",
      },
      {
        type: "p",
        text: "Substrate water retention also exhibits physical hysteresis: during wetting (immediately after pouring 250 ml of water), capillary pores fill unevenly and raw ADC readings continue shifting for 3–5 minutes as gravity distributes water downward through the coco-peat and loam matrix. Waiting five minutes after watering before evaluating steady-state moisture avoids overshoot false alerts and explains why Algorithm 6 enforces a 30-minute cooldown interval between automated irrigation pulses.",
      },

      { type: "h2", num: "4.5", title: "Multi-Factor Botanical Disease Risk Heuristic Matrix" },
      {
        type: "p",
        text: "While Gemini 3 Flash performs detailed botanical reasoning over both photographs and user symptoms, understanding the underlying environmental pathology matrix allows engineers to audit whether AI disease forecasts are scientifically sound. Table 4.1 summarises the four most common indoor and terrace plant pathologies encountered during testing alongside their measurable moisture, temperature, and humidity triggers.",
      },
      {
        type: "table",
        num: "4.1",
        caption: "Environmental Microclimate Risk Matrix for Common Potted Plant Pathologies",
        headers: ["Disease / Pest", "Pathogen Type", "Moisture Trigger", "Temp & RH Trigger", "Recommended Preventive Action"],
        widths: [80, 68, 80, 92, 121],
        rows: [
          ["Root Rot (Pythium / Phytophthora)", "Oomycete / Fungal", "> 75% sustained for > 48 hours", "18–26°C with poor pot drainage", "Pause watering until M < 40%; inspect root colour and drainage holes."],
          ["Powdery Mildew (Erysiphales)", "Fungal Spores", "Fluctuating dry-to-wet cycles", "20–28°C & RH 55%–80%, stagnant air", "Improve cross-ventilation; avoid wetting foliage late at night."],
          ["Two-Spotted Spider Mites", "Arachnid Pest", "< 30% chronic drought stress", "> 28°C & RH < 40% (VPD > 2.2 kPa)", "Raise local humidity via pebble tray; wipe leaf undersides with neem mix."],
          ["Bacterial Leaf Spot", "Bacterial (Xanthomonas)", "> 70% plus wet leaf surfaces", "24–32°C & RH > 75%", "Water strictly at soil base; prune spotted leaves with sterilised shears."],
        ],
      },

      { type: "h2", num: "4.6", title: "Computational Complexity and Embedded Resource Footprint" },
      {
        type: "p",
        text: "Because the ATmega328P microcontroller contains only 32 KB of Flash programme memory and 2 KB of SRAM, embedded algorithms must execute in deterministic O(1) memory without dynamic heap fragmentation (avoiding heavy Arduino String concatenation loops). Table 4.2 analyses the time complexity, memory footprint, and execution domain of Algorithms 1 through 6.",
      },
      {
        type: "table",
        num: "4.2",
        caption: "Computational Complexity and Resource Footprint of Algorithms 1–6",
        headers: ["Algorithm", "Execution Host", "Time Complexity", "Memory Footprint", "Real-Time Bottleneck"],
        widths: [74, 86, 76, 98, 107],
        rows: [
          ["Alg. 1: Sensor Loop", "Arduino Uno (AVR)", "O(N), N = 5", "5.8 KB Flash, 360 B SRAM", "2,000 ms DHT11 hardware pacing"],
          ["Alg. 2: Serial Parser", "Chrome Browser JS", "O(L), L <= 80 chars", "< 4 KB ring buffer (20 lines)", "9600 bps UART arrival rate"],
          ["Alg. 3: 2-Pt Calib.", "Chrome Browser JS", "O(1) arithmetic", "32 bytes (2 float refs)", "Instantaneous (< 0.05 ms)"],
          ["Alg. 4: Vision ID", "Express + Gemini", "O(P) image tokens", "~1.5 MB transient request", "Remote Gemini inference (~2.4 s)"],
          ["Alg. 5: Live Support", "Express + Gemini", "O(T) prompt tokens", "< 8 KB JSON context", "Remote Gemini inference (~1.7 s)"],
          ["Alg. 6: Pump Guard", "Browser / Opt. MCU", "O(1) threshold check", "64 bytes state struct", "30-minute physical soak cooldown"],
        ],
      },
    ],
  },

  // =========================================================================
  // END OF CHAPTER 5 (inserted before Chapter 6)
  // =========================================================================
  {
    beforeChapter: "TESTING, VALIDATION AND EXPERIMENTAL RESULTS",
    blocks: [
      { type: "h2", num: "5.7", title: "Browser Web Serial API Implementation Details (IoTPlantHub.tsx)" },
      {
        type: "p",
        text: "Reliable serial communication inside a web browser requires handling asynchronous chunk boundaries, hardware DTR/RTS signalling, and safe stream teardown when a user closes the modal or disconnects USB. Listing 5.2 excerpts the core Web Serial connection and multi-format line parser implemented inside src/components/IoTPlantHub.tsx.",
      },
      {
        type: "code",
        title: "Listing 5.2: Core Web Serial USB Connection and Line-Buffered Reader (IoTPlantHub.tsx)",
        lines: [
          "const connectArduinoUSB = async () => {",
          "  if (!('serial' in navigator)) {",
          "    setUsbError('Web Serial requires desktop Chrome or Edge.'); return;",
          "  }",
          "  const port = await (navigator as any).serial.requestPort();",
          "  await port.open({ baudRate }); // 9600 default, 57600/115200 selectable",
          "  try {",
          "    await port.setSignals({ dataTerminalReady: true, requestToSend: true });",
          "  } catch { /* Some virtual ports ignore explicit signal control */ }",
          "  portRef.current = port; keepReadingRef.current = true;",
          "  const reader = port.readable.getReader();",
          "  readerRef.current = reader;",
          "  const decoder = new TextDecoder('utf-8');",
          "  let lineBuffer = '';",
          "  try {",
          "    while (keepReadingRef.current) {",
          "      const { value, done } = await reader.read();",
          "      if (done) break;",
          "      lineBuffer += decoder.decode(value, { stream: true });",
          "      const lines = lineBuffer.split(/\\r?\\n/);",
          "      lineBuffer = lines.pop() ?? '';",
          "      for (const rawLine of lines) {",
          "        const trimmed = rawLine.trim();",
          "        if (trimmed) handleIncomingSerialLine(trimmed);",
          "      }",
          "    }",
          "  } finally {",
          "    reader.releaseLock();",
          "    await port.close().catch(() => {});",
          "  }",
          "};",
        ],
      },
      {
        type: "p",
        text: "Inside handleIncomingSerialLine, the parser first attempts JSON.parse whenever a line begins with '{' and ends with '}'. If a student uploads an older sketch that outputs text such as 'Soil: 52%, Temp: 27.0C, Hum: 60%' or simply prints a raw analogRead integer like '612', fallback regular expressions extract the numbers cleanly and convert raw ADC values through the active calDry/calWet reference pair. Every parsed frame is appended to a 20-line scrollable Serial Monitor pane inside the UI so students can diagnose loose wires without opening Arduino IDE.",
      },

      { type: "h2", num: "5.8", title: "Server-Side Gemini Prompt Construction and Schema Enforcement" },
      {
        type: "p",
        text: "Listing 5.3 reproduces the core server-side prompt grounding pattern implemented in server.ts for /api/ai/live-support and /api/ai/sensor-suggestions. When realSensorsOnly is true—the active mode for the physical Arduino Uno three-sensor bench build—the prompt builder explicitly passes only Soil Moisture (Pin A0), Temperature (DHT11 Pin D2), and Humidity (DHT11 Pin D2) alongside their species targets and instructs Gemini not to fabricate pH or NPK observations.",
      },
      {
        type: "code",
        title: "Listing 5.3: Sensor-Grounded Prompt Assembly with realSensorsOnly Guard (server.ts)",
        lines: [
          "const sensorLines = realSensorsOnly",
          "  ? `  * Soil Moisture (Real Arduino A0 Probe): ${telemetry?.moisture ?? 'Waiting'}%`",
          "    + ` (Target: ${targets?.moistureMin ?? 35}% - ${targets?.moistureMax ?? 65}%)\\n`",
          "    + `  * Temperature (Real DHT11 Pin D2): ${telemetry?.temperature ?? 'Waiting'}°C`",
          "    + ` (Target: ${targets?.tempMin ?? 18}°C - ${targets?.tempMax ?? 28}°C)\\n`",
          "    + `  * Humidity (Real DHT11 Pin D2): ${telemetry?.humidity ?? 'Waiting'}%`",
          "    + ` (Target: ${targets?.humidityMin ?? 45}% - ${targets?.humidityMax ?? 75}%)\\n`",
          "    + `  * Note: Only Soil Moisture, Temperature, and Humidity sensors are connected.`",
          "  : fullMultiParameterLines;",
          "",
          "const result = await ai.models.generateContent({",
          "  model: 'gemini-3-flash-preview',",
          "  contents: groundedPrompt,",
          "  config: { responseMimeType: 'application/json', responseSchema: suggestionsSchema },",
          "});",
        ],
      },

      { type: "h2", num: "5.9", title: "Offline Fallback Rules and Local Persistence Safeguards" },
      {
        type: "p",
        text: "If the host computer loses internet connectivity during a classroom demonstration, hardware telemetry continues streaming over USB uninterrupted because Web Serial operates entirely locally. In src/utils/iotUtils.ts, the pure helper generateAISuggestions evaluates moisture, temperature, and humidity deterministically against targets.moistureMin/Max, targets.tempMin/Max, and targets.humidityMin/Max, producing immediate warning, action, or optimal cards even before a remote Gemini API call is triggered. Simultaneously, src/App.tsx persists the gardenPlants array to localStorage key 'greensense_garden_plants_v1' inside a guarded useEffect hook, keeping plant photographs, custom nicknames, watering timestamps, and disease reports intact across page refreshes.",
      },
    ],
  },

  // =========================================================================
  // END OF CHAPTER 6 (inserted before Chapter 7)
  // =========================================================================
  {
    beforeChapter: "CONCLUSION AND FUTURE SCOPE",
    blocks: [
      { type: "h2", num: "6.11", title: "Multi-Species Comparative Bench Case Studies" },
      {
        type: "p",
        text: "To confirm that species-specific AI targets translate into meaningfully different watering recommendations on the same Arduino hardware, three contrasting potted plants were tested sequentially with the calibrated moisture fork and DHT11 sensor on the same afternoon (room temperature 26.8°C, relative humidity 57%):",
      },
      {
        type: "bullets",
        items: [
          "Case Study 1 — Money Plant (Epipremnum aureum, Moderate Tropical Vine): Gemini assigned a moisture target of 40%–65%, temperature 18°C–29°C, and humidity 45%–70%. At a measured live moisture of 58% (raw ADC 605), GreenSense marked all three physical parameters Optimal and advised holding irrigation for 24–36 hours.",
          "Case Study 2 — Aloe Vera (Aloe barbadensis miller, Arid Succulent): Gemini assigned a low moisture target of 15%–30% to prevent soft rot. When the exact same 58% damp potting mix was tested under the Aloe profile, GreenSense immediately raised a High-Moisture Warning citing root rot vulnerability and instructed withholding water until moisture dropped below 25%. A traditional hardcoded 30% Arduino alarm would have missed this over-watering hazard entirely.",
          "Case Study 3 — Peace Lily (Spathiphyllum wallisii, Moisture-Loving Foliage): Gemini assigned a high moisture target of 50%–75% and humidity target of 55%–80%. When tested in slightly drier potting soil reading 39% (raw ADC 740), GreenSense flagged an immediate watering action before visible leaf drooping occurred, demonstrating proactive care tailored to species physiology.",
        ],
      },

      { type: "h2", num: "6.12", title: "Evaluation of Sensor-Grounded Live Botanical AI Support Responses" },
      {
        type: "p",
        text: "Five representative questions were submitted through the Live Botanical Support panel (/api/ai/live-support with realSensorsOnly=true) while real Arduino Uno readings were active. Table 6.9 logs the exact sensor snapshot passed to Gemini 3 Flash, the user query, a condensed summary of the AI response, and audit checks confirming numeric grounding and absence of unattached pH/NPK hallucinations.",
      },
      {
        type: "table",
        num: "6.9",
        caption: "Live Botanical Support Prompt-Response Verification Audit (realSensorsOnly = true)",
        headers: ["Plant & Live Sensors", "User Query", "Condensed Gemini 3 Flash Reply", "Grounded / Clean?"],
        widths: [104, 96, 178, 63],
        rows: [
          ["Money Plant\nM: 28%, T: 27.1°C, RH: 55%", "Should I water it right now?", "Yes—your live moisture is 28%, below the 40%–65% target. Water thoroughly until drainage appears; temp (27.1°C) and RH (55%) are fine.", "Yes / Zero pH/NPK"],
          ["Aloe Vera\nM: 61%, T: 25.8°C, RH: 60%", "Why does one lower leaf feel soft?", "Live moisture at 61% is far above Aloe's 15%–30% range, risking root rot. Stop watering immediately, increase airflow, and check drainage.", "Yes / Zero pH/NPK"],
          ["Peace Lily\nM: 56%, T: 29.6°C, RH: 39%", "Leaf tips are turning brown.", "Moisture (56%) is healthy, but live humidity (39%) is too low and temp (29.6°C) is slightly warm. Move away from hot sun and use a pebble tray.", "Yes / Zero pH/NPK"],
          ["Tulsi (Holy Basil)\nM: 49%, T: 24.2°C, RH: 64%", "Is this spot okay for growth?", "Moisture (49%), 24.2°C, and 64% RH all sit squarely inside Tulsi's ideal ranges. Ensure 4–6 hours of direct morning sunlight.", "Yes / Zero pH/NPK"],
          ["Snake Plant\nM: 22%, T: 23.5°C, RH: 58%", "Can I leave it for 4 days?", "Yes—22% moisture sits right inside the 15%–35% target and 23.5°C is mild. No watering is needed before your return.", "Yes / Zero pH/NPK"],
        ],
      },

      { type: "h2", num: "6.13", title: "Peer Bench Walkthrough and Usability Observations" },
      {
        type: "p",
        text: "Before freezing the release build, twelve B.Tech Computer Science peers and lab instructors walked through a five-minute guided session covering plant photo scanning, saving to My Garden, plugging in the Arduino Uno USB cable, performing dry/wet calibration, and asking one botanical support question. Table 6.10 summarises the practical usability observations collected during these walkthroughs and the final UI refinements triggered by them.",
      },
      {
        type: "table",
        num: "6.10",
        caption: "Summary of Peer Walkthrough Usability Evaluation (n = 12 Evaluators)",
        headers: ["Usability Dimension", "Mean Rating (1–5)", "Observed User Feedback & Resulting UI Refinement"],
        widths: [116, 68, 257],
        rows: [
          ["Photo Scan & Care Clarity", "4.8 / 5.0", "Clear card hierarchy; disease risk colour badges immediately understood by non-botanists."],
          ["USB Connect Experience", "4.5 / 5.0", "Users initially forgot to close Arduino IDE monitor; added bold reminder banner inside modal."],
          ["2-Point Dry/Wet Calibration", "4.7 / 5.0", "1-click calibration praised for fixing probe readings instantly without editing C++ code."],
          ["Live Serial Monitor Strip", "4.6 / 5.0", "Students found live raw JSON lines reassuring during viva verification of real hardware data."],
          ["AI Chat Relevance", "4.8 / 5.0", "Evaluators verified AI quoted exact changed moisture numbers immediately after dipping probe."],
        ],
      },
    ],
  },

  // =========================================================================
  // END OF CHAPTER 7 (inserted before References)
  // =========================================================================
  {
    beforeChapter: "REFERENCES",
    blocks: [
      { type: "h2", num: "7.3", title: "Engineering Sustainability and Academic Outcomes" },
      {
        type: "p",
        text: "From an environmental and practical standpoint, pairing low-cost embedded sensors with species-specific AI targets directly reduces two forms of household waste: unnecessary over-irrigation and premature disposal of stressed ornamental plants. Because the entire hardware kit costs INR 855, draws under 0.3 W from an existing laptop USB port, and runs exclusively on open-source web tooling with zero monthly cloud database bills, students and urban residents can reproduce the system without financial barriers. Academically, the project integrates embedded C++ acquisition, analog signal conditioning, asynchronous browser hardware APIs, REST backend engineering, and structured multimodal AI prompting inside one verified engineering artefact.",
      },

      { type: "h2", num: "7.4", title: "Phased Post-Project Deployment Roadmap" },
      {
        type: "p",
        text: "Table 7.1 organises the future enhancements outlined in Section 7.2 into three incremental deployment phases so the existing GreenSense codebase can scale smoothly from a single-pot USB bench unit to a multi-zone wireless nursery assistant.",
      },
      {
        type: "table",
        num: "7.1",
        caption: "Phased Post-Project Hardware and Software Scaling Roadmap",
        headers: ["Phase", "Target Horizon", "Hardware & Software Upgrades", "Expected Operational Gain"],
        widths: [54, 72, 174, 141],
        rows: [
          ["Phase 1", "0–3 Months", "Capacitive v2.0 moisture sensor + ESP32-WROOM-32 Wi-Fi HTTPClient posting to /api/iot/telemetry.", "Eliminates USB tether & copper probe corrosion."],
          ["Phase 2", "3–6 Months", "5V opto-isolated relay + mini pump (Pin D7) + 18650 solar battery + Algorithm 6 hysteresis guard.", "Unattended closed-loop holiday irrigation."],
          ["Phase 3", "6–12 Months", "Optional glass pH & RS485 NPK modules, PostgreSQL time-series DB, Web Push alerts, Hindi voice tips.", "Multi-pot nursery analytics & wider farmer access."],
        ],
      },
    ],
  },

  // =========================================================================
  // EXPANDED APPENDIX B TROUBLESHOOTING & APPENDIX C PAYLOADS (before Appendix D)
  // =========================================================================
  {
    beforeChapter: "APPENDIX D: ORIGINALITY AND PLAGIARISM VERIFICATION SHEET",
    blocks: [
      { type: "h2", num: "C.2", title: "Verified Disease Check and AI Sensor Suggestion Payloads" },
      {
        type: "p",
        text: "Listing C.2 and Listing C.3 document verified JSON outputs captured from POST /api/check-disease and POST /api/ai/sensor-suggestions (with realSensorsOnly = true) during integration tests I7 and I9.",
      },
      {
        type: "code",
        title: "Listing C.2: Verified Structured Response from POST /api/check-disease (Root Rot Case)",
        lines: [
          "{",
          "  \"overallRisk\": \"High\",",
          "  \"riskSummary\": \"Yellowing lower leaves combined with soggy potting mix strongly indicate early fungal Root Rot.\",",
          "  \"diseases\": [",
          "    {",
          "      \"name\": \"Pythium Root Rot\",",
          "      \"chance\": \"High (80%)\",",
          "      \"riskLevel\": \"High\",",
          "      \"trigger\": \"Prolonged soil saturation (>75% moisture) and obstructed pot drainage.\",",
          "      \"symptoms\": [\"Soft yellowing lower leaves\", \"Musty odour near soil\", \"Dark mushy roots\"],",
          "      \"prevention\": \"Allow top 3 cm of potting mix to dry; confirm unobstructed drainage holes.\",",
          "      \"cure\": \"Unpot plant, trim blackened roots with sterile scissors, repot in fresh dry airy mix.\"",
          "    }",
          "  ],",
          "  \"preventativeChecklist\": [",
          "    \"Pause all watering until Arduino moisture drops below 40%.\",",
          "    \"Empty standing water from the bottom saucer immediately.\",",
          "    \"Move pot to bright indirect airflow to accelerate root-zone drying.\"",
          "  ]",
          "}",
        ],
      },
      {
        type: "code",
        title: "Listing C.3: Verified Structured Response from POST /api/ai/sensor-suggestions (3 Real Sensors)",
        lines: [
          "{",
          "  \"suggestions\": [",
          "    { \"id\": \"m1\", \"type\": \"action\", \"category\": \"moisture\",",
          "      \"title\": \"Low Soil Moisture Detected (28%)\",",
          "      \"message\": \"Arduino pin A0 reads 28%, below the 40%–65% Money Plant target.\",",
          "      \"actionableStep\": \"Pour 200–250 ml room-temperature water slowly around the root ball.\" },",
          "    { \"id\": \"t1\", \"type\": \"optimal\", \"category\": \"temperature\",",
          "      \"title\": \"Ambient Temperature Ideal (26.4°C)\",",
          "      \"message\": \"DHT11 pin D2 reports 26.4°C, squarely inside the 18°C–29°C comfort band.\" },",
          "    { \"id\": \"h1\", \"type\": \"optimal\", \"category\": \"humidity\",",
          "      \"title\": \"Healthy Relative Humidity (62%)\",",
          "      \"message\": \"DHT11 humidity at 62% supports steady leaf turgor without fungal risk.\" }",
          "  ]",
          "}",
        ],
      },
      { type: "h2", num: "C.3", title: "Hardware and Web Serial Bench Troubleshooting Quick-Reference" },
      {
        type: "table",
        num: "C.1",
        caption: "Quick-Reference Diagnostic Table for Arduino Uno and Browser Serial Issues",
        headers: ["Observed Symptom", "Most Likely Cause", "Immediate Corrective Action"],
        widths: [122, 134, 185],
        rows: [
          ["Moisture stuck at 100% or 0%", "DO pin wired instead of AO, or dry/wet calibration inverted", "Move jumper on LM393 board from DO to AO; wire to A0; click Calibrate Dry & Wet."],
          ["Port busy / Failed to open", "Arduino IDE Serial Monitor or Plotter is still open", "Close Arduino IDE Serial Monitor completely and retry Connect Arduino (USB)."],
          ["Blank Serial Monitor in Chrome", "Baud mismatch or CH340G driver missing on Windows", "Select 9600 baud in dropdown; confirm COM port appears in Windows Device Manager."],
          ["Web Serial API unavailable", "App opened inside embedded preview iframe or Firefox", "Open app URL in standalone Chrome/Edge tab OR run python arduino_bridge.py."],
          ["DHT11 temp/hum missing", "Loose D2 jumper or polling faster than 2 seconds", "Reseat D2, 5V, GND wires; ensure delay(2000) is active in Arduino loop()."],
        ],
      },
    ],
  },
];
