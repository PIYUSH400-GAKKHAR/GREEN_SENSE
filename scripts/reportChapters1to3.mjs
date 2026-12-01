// Chapters 1, 2, and 3 of the GreenSense B.Tech Project Report (MRIIRS Format).
// Written in grounded, natural technical engineering prose (British/Indian academic style).

export const CHAPTERS_1_TO_3 = [
  // =========================================================================
  // CHAPTER 1: INTRODUCTION
  // =========================================================================
  { type: "chapter", num: "1", title: "INTRODUCTION" },

  { type: "h2", num: "1.1", title: "Background and Motivation of Plant Monitoring" },
  {
    type: "p",
    text: "Urban households, college laboratories, rooftop nurseries, and small-scale polyhouses maintain potted plants and kitchen gardens under microclimatic conditions that vary considerably from hour to hour. In cities across northern India such as Faridabad and the wider National Capital Region, indoor rooms experience sharp diurnal swings between dry afternoon heat and cooler evening air, while potted substrates hold limited water volume compared to open field soil. Under these conditions, guessing when to irrigate or how to respond to early leaf discolouration remains one of the primary causes of plant loss among beginners and busy urban growers.",
  },
  {
    type: "p",
    text: "Traditional plant maintenance depends almost entirely on periodic visual inspection and rough watering schedules. A homeowner typically touches the top layer of potting mix or pours a fixed cup of water every second morning regardless of ambient temperature, relative humidity, or plant species. Although simple, this habit frequently produces two opposite failures. Excessive irrigation displaces oxygen from root pores and accelerates fungal decay such as Pythium root rot, whereas delayed watering during dry summer afternoons causes rapid turgor loss, stomatal closure, and premature leaf drop.",
  },
  {
    type: "p",
    text: "Two practical technological shifts make it feasible to replace guesswork with measured, species-aware plant care at low student-project cost. First, entry-level embedded microcontrollers such as the Arduino Uno R3 paired with analog soil moisture probes and digital temperature-humidity sensors (DHT11) can sample root-zone and canopy conditions every two seconds for well under INR 800. Second, modern multimodal vision-language models—specifically Google Gemini 3 Flash accessed through a server-side Node.js application—can inspect a single smartphone photograph of a leaf or potted specimen, identify its botanical taxonomy, return structured environmental thresholds, and reason directly over live numeric readings streamed from attached hardware.",
  },
  {
    type: "p",
    text: "GreenSense brings these two strands together inside a single browser-based web application. Rather than treating hardware telemetry and visual diagnostics as disconnected utilities, GreenSense links physical Arduino Uno sensor measurements directly to the botanical profile of each saved plant. When a user scans a potted specimen, saves it to the personal garden ledger, and plugs an Arduino Uno into the laptop USB port, the web interface streams live soil moisture, ambient temperature, and relative humidity over the browser Web Serial API (or an optional Python USB-to-HTTP bridge), calibrates the raw 10-bit ADC counts against dry and wet reference points, and feeds those live numbers into Gemini prompts to generate grounded watering advice and disease risk assessments.",
  },

  { type: "h2", num: "1.2", title: "Existing Plant Monitoring Systems" },
  {
    type: "p",
    text: "Commercial and academic plant care tools currently fall into three separate categories, each addressing only one portion of the everyday care workflow:",
  },
  {
    type: "bullets",
    items: [
      "Standalone Plant Identification Mobile Applications (such as PlantNet, PictureThis, and iNaturalist): These tools classify plant species from uploaded photographs and display static encyclopedia care sheets. However, they have no physical connection to the user's pot, cannot measure real soil water content or room humidity, and cannot tell whether a plant was watered ten minutes ago or six days ago.",
      "Basic Microcontroller Soil Alerts and LCD Dataloggers: Many undergraduate Arduino or NodeMCU prototypes read a moisture fork and print percentages onto a 16x2 LCD screen or flash a buzzer when soil crosses a fixed threshold (commonly hardcoded at 30%). Because the threshold is static, the circuit treats a desert succulent and a moisture-loving tropical fern identically and offers no diagnostic assistance when leaves turn yellow or develop spots.",
      "Commercial Greenhouse Telemetry Suites and Cloud IoT Platforms: Industrial polyhouse controllers integrate multi-probe weather stations, solenoid irrigation manifolds, and cloud dashboards hosted on paid infrastructure such as AWS IoT Core or Azure IoT Hub. While accurate for commercial estates, their hardware procurement costs (often exceeding INR 25,000 per zone), ongoing subscription charges, and complex wiring place them out of reach for domestic growers, small nurseries, and academic benches.",
    ],
  },

  { type: "h2", num: "1.3", title: "Shortcomings Observed in Existing Approaches" },
  {
    type: "p",
    text: "A structured examination of these existing approaches reveals five operational gaps that directly affect novice gardeners, botany students, and small nursery operators:",
  },
  {
    type: "bullets",
    items: [
      "Disconnection Between Species Identity and Sensor Thresholds: Static moisture thresholds ignore the fact that optimal root-zone moisture ranges from 15%-30% for cacti and snake plants (Dracaena trifasciata) to 50%-75% for peace lilies (Spathiphyllum) and ferns. Without species-specific targets, generic alerts frequently mislead the caretaker.",
      "Absence of In-App Sensor Calibration: Low-cost resistive soil moisture probes show wide unit-to-unit manufacturing tolerances and drift across different potting substrates (coco peat, red garden loam, or sandy mix). Firmware that hardcodes raw ADC limits without interactive calibration regularly reports stuck 0% or 100% readings.",
      "Complex Hardware Onboarding: Requiring users to flash Wi-Fi SSID credentials into C++ firmware, provision cloud MQTT certificates, or install proprietary mobile apps creates steep setup friction during classroom demonstrations and home use.",
      "Lack of Sensor-Grounded Disease Prognosis: Fungal diseases such as powdery mildew and root rot arise from the combined interaction of sustained high substrate moisture, warm temperatures, and stagnant humidity. Pure image classifiers only identify a disease after visible necrosis has already damaged the foliage.",
      "Cost and Infrastructure Lock-In: Systems dependent on paid cloud databases, cellular gateways, or industrial RS485 bus converters raise recurring costs and complicate maintenance for single-bench educational deployments.",
    ],
  },

  { type: "h2", num: "1.4", title: "Problem Definition and Objectives" },
  {
    type: "p",
    text: "Problem Statement: Home gardeners, nursery caretakers, and agricultural students lack an affordable, single-interface platform that combines instant camera-based plant identification with real-time microcontroller sensor acquisition and sensor-aware botanical diagnosis. Existing tools either identify plants without measuring live environmental conditions or log raw numbers without species-specific interpretation, leading to avoidable over-watering, undetected microclimate stress, and delayed disease intervention.",
  },
  {
    type: "p",
    text: "To address this problem statement systematically, the GreenSense project defines six concrete engineering objectives:",
  },
  {
    type: "bullets",
    items: [
      "Objective 1 — Multimodal Plant Identification & Target Generation: Build a server-side Gemini 3 Flash vision pipeline (/api/recognize) that accepts an uploaded or camera-captured plant image and returns validated JSON containing taxonomy, beginner planting guidance, disease susceptibility forecasts, and species-specific target ranges for moisture, temperature, humidity, pH, and NPK.",
      "Objective 2 — Real-Time Arduino Uno Sensor Acquisition: Interface an Arduino Uno R3 with a resistive soil moisture sensor (analog pin A0) and a DHT11 digital temperature-humidity sensor (digital pin D2), applying 5-sample averaging and emitting newline-delimited JSON packets over 9600-baud UART every two seconds.",
      "Objective 3 — Zero-Driver Browser USB Connectivity & Fallback Bridge: Implement direct browser-to-Arduino ingestion via the W3C Web Serial API with explicit DTR/RTS assertion, multi-format frame parsing, and a complementary Python serial-to-HTTP bridge (arduino_bridge.py) for browsers or embedded frames that restrict Web Serial permissions.",
      "Objective 4 — Interactive Two-Point Dry/Wet ADC Calibration: Provide live one-click dry-air and wet-water ADC calibration controls inside the IoT dashboard so users can correct probe tolerances immediately without recompiling or re-uploading Arduino firmware.",
      "Objective 5 — Sensor-Grounded AI Advisory & Disease Diagnosis: Feed live physical readings from the connected Arduino sensors alongside species targets into dedicated backend routes (/api/ai/sensor-suggestions, /api/ai/live-support, and /api/check-disease) so every recommendation reflects measured conditions rather than generic templates.",
      "Objective 6 — Modular Extensibility for Field Upgrades: Keep the data schema and Express telemetry store cleanly decoupled from the physical transport so the same web application can later accept Wi-Fi packets from an ESP32, drive a 5V relay micro-pump, or incorporate optional glass pH and RS485 NPK probes.",
    ],
  },

  { type: "h2", num: "1.5", title: "Feasibility Study" },
  {
    type: "p",
    text: "Before freezing the hardware wiring and software stack, the project team assessed technical, economic, operational, and schedule feasibility against the constraints of a final-year B.Tech semester timeline at MRIIRS Faridabad.",
  },

  { type: "h3", num: "1.5.1", title: "Technical Feasibility" },
  {
    type: "p",
    text: "All core hardware components—the Arduino Uno R3 (ATmega328P), LM393 soil moisture sensor module, and DHT11 temperature-humidity sensor—operate cleanly on regulated 5V DC drawn directly from a standard laptop USB port, eliminating external bench power supplies during demonstration. On the software side, React 19, TypeScript, Vite, and Express 4 are mature open-source packages, while the official @google/genai TypeScript SDK natively supports multimodal Base64 image parts and strict responseSchema JSON enforcement. Chrome and Edge browsers provide native Web Serial API support on desktop operating systems, and the server-side Express POST /api/iot/telemetry endpoint offers an immediate HTTP fallback whenever Web Serial is unavailable inside sandboxed frames or mobile browsers.",
  },

  { type: "h3", num: "1.5.2", title: "Economic Feasibility and Bill of Materials" },
  {
    type: "p",
    text: "Cost control was an explicit design priority. Table 1.1 itemises the actual procurement cost of the implemented Arduino Uno bench prototype in Indian Rupees (INR), totalling INR 855—well within an individual student project budget. Table 1.2 documents the optional modular hardware extension tier (ESP32 Wi-Fi microcontroller, 5V relay with submersible pump, analog pH probe, and RS485 NPK sensor) designed into the software schema for future field deployment without forcing unnecessary expenditure during the core build.",
  },
  {
    type: "table",
    num: "1.1",
    caption: "Bill of Materials for the Core Bench Prototype (Implemented Hardware)",
    headers: ["S. No.", "Component Name", "Model / Specification", "Qty", "Unit Cost (INR)", "Total (INR)"],
    widths: [36, 128, 124, 30, 62, 61],
    rows: [
      ["1", "Microcontroller Board", "Arduino Uno R3 (ATmega328P, USB-B)", "1", "480", "480"],
      ["2", "Soil Moisture Sensor", "LM393 Comparator + Fork Probe (AO/DO)", "1", "85", "85"],
      ["3", "Temp & Humidity Sensor", "DHT11 Digital Module (3-pin PCB)", "1", "95", "95"],
      ["4", "Solderless Breadboard", "400-Tie-Point Half-Size Breadboard", "1", "65", "65"],
      ["5", "Jumper Wire Assortment", "Male-to-Male & Male-to-Female (20 cm)", "1 set", "70", "70"],
      ["6", "USB Data Cable", "USB Type-A to Type-B Shielded (1 m)", "1", "60", "60"],
      ["7", "Software & Runtime", "React, Express, Vite, Arduino IDE (OSS)", "—", "0", "0"],
      ["", "Total Core Prototype Cost", "Complete Live USB Bench Unit", "", "", "855"],
    ],
  },
  {
    type: "table",
    num: "1.2",
    caption: "Bill of Materials for Optional Modular Extended Hardware Tier (Future Upgrade Path)",
    headers: ["S. No.", "Module", "Specification", "Qty", "Est. Cost (INR)", "Integration Role"],
    widths: [36, 98, 118, 28, 66, 95],
    rows: [
      ["1", "Wi-Fi MCU Node", "ESP32-WROOM-32 DevKitC (3.3V)", "1", "420", "Direct HTTP Wi-Fi sync"],
      ["2", "Irrigation Actuator", "5V 1-Channel Relay + 5V Mini Pump", "1", "210", "SMART Hydration loop"],
      ["3", "Soil pH Kit", "Glass Electrode + BNC Analog Board", "1", "1,450", "Acid/alkali monitoring"],
      ["4", "NPK Nutrient Probe", "RS485 Modbus Soil NPK + MAX485", "1", "2,850", "N, P, K macro tracking"],
      ["5", "Weatherproof Box", "IP65 ABS Polycarbonate Enclosure", "1", "320", "Outdoor terrace protection"],
      ["", "Optional Extension Total", "Full Multi-Parameter Field Node", "", "5,250", "Supported in API schema"],
    ],
  },

  { type: "h3", num: "1.5.3", title: "Operational Feasibility" },
  {
    type: "p",
    text: "Operational usability was evaluated from the viewpoint of a non-technical gardener. Identifying a plant takes a single image upload or camera tap, saving to the garden requires one confirmation click, and attaching the Arduino Uno requires connecting one USB cable and pressing 'Connect Arduino (USB)'. Raw ADC calibration is performed via two labelled buttons ('Calibrate Dry' and 'Calibrate Wet') rather than editing source code. Because all Gemini API keys remain isolated on the Express backend via environment variables, end users never manage cloud credentials or terminal scripts during normal operation.",
  },

  { type: "h3", num: "1.5.4", title: "Schedule Feasibility" },
  {
    type: "p",
    text: "The development effort was structured into seven overlapping phases spanning sixteen academic weeks from August 2026 to November 2026. Hardware wiring and firmware debugging ran in parallel with Express backend development so integration testing could begin by Week 11, leaving three full weeks for bench calibration, validation across eight plant species, and report preparation. Figure 1.1 presents the completed project schedule.",
  },
  {
    type: "figure",
    id: "fig1_1",
    num: "1.1",
    caption: "Sixteen-Week GreenSense Project Development Schedule (Gantt Chart, August–November 2026)",
  },

  { type: "h2", num: "1.6", title: "Project Overview and End-to-End Workflow" },
  {
    type: "p",
    text: "GreenSense operates as a unified full-stack TypeScript application served on TCP port 3000 by an Express server (server.ts) that mounts Vite middleware during development and serves the compiled React production bundle in deployment. The user interface is organised into two primary workspaces: 'Identify Plant' (camera/drag-and-drop botanical scanner) and 'My Garden' (persistent personal garden journal with an embedded IoT Plant Hub per saved plant).",
  },
  {
    type: "p",
    text: "When a user opens a saved plant inside My Garden and connects the Arduino Uno over USB, the microcontroller continuously samples the soil probe on pin A0 and the DHT11 sensor on pin D2 every two seconds, formats a compact JSON string over UART at 9600 baud, and streams it to the browser. The IoTPlantHub component parses each frame, applies active dry/wet calibration bounds, updates the live telemetry gauges, and mirrors the latest reading to the Express cache via POST /api/iot/telemetry. Whenever the user requests AI sensor suggestions or asks a question in the Live Botanical Support panel, the backend injects the live Arduino numbers alongside that plant's species targets into a structured Gemini 3 Flash prompt. Figure 1.2 illustrates this complete end-to-end data and AI pipeline.",
  },
  {
    type: "figure",
    id: "fig1_2",
    num: "1.2",
    caption: "End-to-End GreenSense Hardware Telemetry, Backend Ingestion, and Gemini AI Pipeline",
  },

  { type: "h2", num: "1.7", title: "Hardware and Software Specifications" },
  {
    type: "p",
    text: "Table 1.3 summarises the verified hardware and software specifications used across the bench implementation and testing phases.",
  },
  {
    type: "table",
    num: "1.3",
    caption: "Summary of Verified Hardware and Software Specifications of GreenSense",
    headers: ["Category", "Parameter / Subsystem", "Implemented Specification"],
    widths: [95, 130, 216],
    rows: [
      ["Microcontroller", "Board & MCU Core", "Arduino Uno R3, ATmega328P 8-bit AVR @ 16 MHz, 32 KB Flash, 2 KB SRAM"],
      ["ADC Stage", "Resolution & Channel", "10-bit successive-approximation ADC (0–1023), Pin A0 (0–5V reference)"],
      ["Moisture Sensor", "Transducer & Interface", "LM393 Soil Moisture Module (AO analog pin wired to A0; DO unused)"],
      ["Climate Sensor", "Temp & Humidity Probe", "DHT11 digital 1-wire sensor on Pin D2 (0–50°C ±2°C; 20–90% RH ±5%)"],
      ["Serial Transport", "UART Parameters", "9600 baud (configurable 57600/115200), 8N1, newline-delimited JSON"],
      ["Browser Link", "Primary USB Interface", "W3C Web Serial API (Chrome/Edge desktop) with DTR/RTS assertion"],
      ["Fallback Bridge", "Secondary USB Link", "Python 3 script (pyserial + requests) forwarding to POST /api/iot/telemetry"],
      ["Frontend Stack", "UI Framework & Styling", "React 19, TypeScript 5.8, Tailwind CSS v4, Vite 6, Motion, Lucide Icons"],
      ["Backend Stack", "Runtime & Server", "Node.js + Express (server.ts, port 3000, 10 MB JSON body limit)"],
      ["AI Engine", "Multimodal Model & SDK", "Google Gemini 3 Flash (gemini-3-flash-preview) via @google/genai SDK"],
      ["Client Storage", "Persistence Layer", "Browser localStorage (greensense_garden_plants_v1) + server Map cache"],
    ],
  },

  { type: "h2", num: "1.8", title: "Organisation of the Report" },
  {
    type: "p",
    text: "The remainder of this report is organised into six technical chapters followed by IEEE references and four appendices. Chapter 2 reviews twelve peer-reviewed research papers in smart agriculture, soil sensing physics, browser serial communication, and multimodal vision models, concluding with a formal gap analysis. Chapter 3 details functional and non-functional requirements, four-layer system architecture, hardware pin schematics, Data Flow Diagrams (Levels 0, 1, and 2), ER data modelling, sequence interactions, REST API contracts, and telemetry bandwidth budgets. Chapter 4 presents the six core algorithms and mathematical calibration models used in the firmware, browser, and AI backend. Chapter 5 walks through the physical wiring, Arduino C++ firmware, Web Serial implementation, Python bridge, Express Gemini routes, and React components. Chapter 6 reports systematic unit tests, integration tests, bench calibration curves, 24-hour climate logs, 7-day drying curves, eight-species AI recognition accuracy, real debugging challenges encountered during construction, and system limitations. Chapter 7 summarises the work completed and outlines concrete engineering directions for future upgrades.",
  },

  // =========================================================================
  // CHAPTER 2: LITERATURE REVIEW AND TECHNICAL BACKGROUND
  // =========================================================================
  { type: "chapter", num: "2", title: "LITERATURE REVIEW AND TECHNICAL BACKGROUND" },

  { type: "h2", num: "2.1", title: "Review of Related Research in IoT Plant Monitoring and AI Diagnostics" },
  {
    type: "p",
    text: "Automated plant monitoring and computer-aided crop diagnostics have attracted sustained engineering research over the past decade. Earlier projects concentrated on wireless sensor networks (WSNs) and microcontroller irrigation relays, whereas recent studies investigate deep convolutional networks for leaf pathology and large vision-language models for interactive agronomy. To establish an accurate baseline for GreenSense, twelve published works spanning 2019 to 2025 were examined across four themes: low-cost Arduino/ESP32 telemetry nodes, soil moisture calibration methods, automated leaf disease classification, and multimodal AI assistants in agriculture.",
  },
  {
    type: "p",
    text: "Goap et al. (2019) built an open-source IoT smart irrigation architecture combining soil moisture, air temperature, ultraviolet radiation, and weather forecast data with a support-vector regression model to predict soil moisture deficit across agricultural plots. While their machine-learning irrigation forecast reduced water waste in open fields, the deployment required dedicated Linux gateways and historical training data unavailable to casual home plant owners. Similarly, Rawal (2019) demonstrated an Arduino Uno automated irrigation prototype driving a 5V water pump through a relay whenever an analog moisture fork fell below a preset limit, confirming the reliability and affordability of the ATmega328P platform while highlighting the rigidity of hardcoded thresholds.",
  },
  {
    type: "p",
    text: "In the domain of sensor reliability, Nagahage et al. (2019) conducted controlled gravimetric calibration experiments on low-cost resistive and capacitive soil moisture probes across sandy, loamy, and organic substrates. Their findings proved that uncalibrated factory-default ADC mappings can introduce absolute errors exceeding 18% volumetric water content, whereas simple two-point linear calibration performed in dry air and saturated medium cuts error below 4% for practical irrigation decisions. Placidi et al. (2020) reinforced this conclusion by characterising corrosion drift on exposed resistive forks and recommending brief pulsed readings or capacitive probes for long-term multi-month installations.",
  },
  {
    type: "p",
    text: "On the computer-vision side, Mohanty et al. (2019) and Too et al. (2019) fine-tuned deep convolutional architectures (AlexNet, GoogLeNet, ResNet, and DenseNet) on the PlantVillage dataset of 54,306 leaf images across 14 crop species and 26 diseases, achieving validation accuracies above 98% under uniform studio backgrounds. However, Ferentinos (2019) and Barbedo (2020) showed that fixed-class CNN classifiers suffer sharp accuracy drops (often below 65%) when presented with cluttered indoor backgrounds, uneven window light, or ornamental houseplant species absent from the training classes. Retraining a bespoke CNN every time a new ornamental species is added is impractical for a student-built consumer app.",
  },
  {
    type: "p",
    text: "More recently, researchers have evaluated multimodal transformer models and IoT-LLM hybrids. Tzachor et al. (2023) examined large language models in agricultural extension services, noting that unconstrained text prompts frequently hallucinate numeric thresholds unless grounded with real sensor readings and explicit output schemas. Kumar and Singh (2024) connected an ESP32 telemetry stream to a cloud dashboard with rule-based watering alerts, while Patel et al. (2024) demonstrated smartphone-based leaf classification coupled with static care tips. None of these reviewed systems unified live desktop USB Web Serial acquisition, interactive two-point calibration, strict JSON-schema multimodal identification, and sensor-grounded conversational support inside one zero-subscription web application.",
  },

  {
    type: "table",
    num: "2.1",
    caption: "Comparative Summary Matrix of Reviewed Literature (2019–2025)",
    headers: ["Study / Year", "Hardware / Platform", "AI / Analytics Method", "Key Strength", "Observed Limitation"],
    widths: [74, 86, 88, 94, 99],
    rows: [
      ["Goap et al. (2019)", "Arduino + Raspberry Pi + Sensors", "SVR + K-Means moisture prediction", "Weather-aware irrigation scheduling", "High gateway setup complexity; no plant ID"],
      ["Rawal (2019)", "Arduino Uno + Moisture + Relay", "Fixed threshold rule (< 30%)", "Very low cost (< INR 1,000)", "Hardcoded threshold; no species awareness"],
      ["Nagahage et al. (2019)", "Arduino + Resistive/Capacitive", "Gravimetric linear regression", "Quantified probe calibration error", "Lab calibration study only; no web UI"],
      ["Too et al. (2019)", "GPU Workstation (PlantVillage)", "Fine-tuned DenseNet-121 CNN", "99.7% accuracy on lab leaf images", "Fails on unseen indoor species; no IoT"],
      ["Barbedo (2020)", "Field Smartphone Images", "Multi-class CNN evaluation", "Documented field background errors", "Requires huge labelled datasets per crop"],
      ["Placidi et al. (2020)", "Low-cost Soil Probes + MCU", "Impedance & drift profiling", "Detailed probe corrosion analysis", "No software advisory or AI integration"],
      ["Muangprathub et al. (2020)", "NodeMCU + Moisture + Mobile App", "Association rules data mining", "Automated farm watering alerts", "Cloud server dependency; no vision ID"],
      ["Kamble et al. (2022)", "ESP32 + DHT11 + ThingSpeak", "Cloud line-chart visualization", "Simple Wi-Fi telemetry logging", "No live calibration; no disease diagnosis"],
      ["Tzachor et al. (2023)", "Cloud Advisory Study", "LLM agricultural extension", "Natural language farmer advice", "Hallucination risk without live sensor data"],
      ["Patel et al. (2024)", "Android App + MobileNetV2", "On-device leaf classifier", "Fast offline inference on 15 plants", "Static text tips; zero real-time sensors"],
      ["Kumar & Singh (2024)", "ESP32 + Soil + DHT22 + MQTT", "Rule engine + SMS alerts", "Reliable greenhouse logging", "Requires Wi-Fi creds & cloud broker setup"],
      ["Sharma et al. (2025)", "Raspberry Pi + Camera + Sensors", "Hybrid CNN + threshold logic", "Combined visual & moisture checks", "Costly Pi hardware (> INR 7,000); bulky"],
    ],
  },

  { type: "h2", num: "2.2", title: "Physics of Soil Moisture Sensing: Resistive vs. Capacitive Probes" },
  {
    type: "p",
    text: "Understanding the electrical behaviour of the soil moisture transducer is essential for interpreting raw microcontroller readings accurately. The bench prototype employs a widely available LM393 resistive soil moisture module paired with a twin-prong copper-plated fork probe. When inserted into potting mix, the soil mass between the two conductive tines behaves as a variable resistance R_soil whose value changes inversely with volumetric water content. Dry air or bone-dry sand conducts almost no current (R_soil approaches several megaohms), whereas damp soil containing dissolved mineral ions conducts readily (R_soil drops into the low kilohm range).",
  },
  {
    type: "p",
    text: "On the LM393 interface board, R_soil forms the lower leg of a series voltage divider with a fixed 10 kΩ reference resistor R_ref tied to the +5V supply rail. The midpoint node connects directly to the AO (Analog Output) header pin, which feeds the Arduino Uno analog channel A0. Simultaneously, the board routes the same midpoint voltage into an LM393 voltage comparator whose switching threshold is adjusted via an onboard blue potentiometer to drive the DO (Digital Output) pin. Figure 2.1 shows the equivalent voltage-divider circuit alongside the inverse ADC response curve measured during bench testing.",
  },
  {
    type: "figure",
    id: "fig2_1",
    num: "2.1",
    caption: "Equivalent Voltage-Divider Circuit of the LM393 Soil Moisture Module and Inverse ADC Response Curve",
  },
  {
    type: "p",
    text: "A critical practical distinction exists between the AO and DO pins. If a builder accidentally wires DO instead of AO to pin A0, the comparator outputs only rail-to-rail logic HIGH (5V, ADC ~1023) or logic LOW (0V, ADC ~0), causing the dashboard moisture gauge to stay permanently locked at 0% or 100% regardless of actual watering. Conversely, wiring AO to pin A0 delivers a continuous analog voltage mapped across the ATmega328P's 10-bit ADC range (0 to 1023). Table 2.2 compares resistive fork probes against capacitive sensors and industrial tensiometers to justify the prototype choice and future upgrade option.",
  },
  {
    type: "table",
    num: "2.2",
    caption: "Technical Comparison of Soil Moisture Sensing Technologies",
    headers: ["Sensor Type", "Operating Principle", "Typical Cost (INR)", "Sensitivity to Salinity", "Lifespan & Bench Suitability"],
    widths: [88, 108, 66, 76, 103],
    rows: [
      ["Resistive Fork (LM393, Used)", "DC conductivity across exposed twin tines", "70 – 100", "Moderate–High", "3–6 months continuous; ideal for student bench demos"],
      ["Capacitive v1.2 / v2.0", "Dielectric permittivity of soil via RC oscillator", "140 – 220", "Low", "2+ years corrosion-free; drop-in replacement on Pin A0"],
      ["TDR / FDR Probe", "High-frequency electromagnetic wave travel", "4,500 – 15,000", "Very Low", "5+ years; laboratory and commercial agronomy"],
      ["Soil Tensiometer", "Water-filled porous ceramic vacuum gauge", "2,200 – 6,000", "Negligible", "Measures matric potential directly; needs refilling"],
    ],
  },

  { type: "h2", num: "2.3", title: "DHT11 Temperature and Relative Humidity Sensing Protocol" },
  {
    type: "p",
    text: "Ambient air temperature and relative humidity directly govern plant transpiration rate and fungal germination risk. GreenSense uses the DHT11 composite sensor module wired to Arduino digital pin D2. Internally, the DHT11 combines a negative temperature coefficient (NTC) thermistor for temperature measurement (0°C to 50°C, ±2°C accuracy, 1°C native resolution on classic dies and 0.1°C fractional byte reporting on newer revisions) with a resistive humidity-sensing polymer element (20% to 90% RH, ±5% accuracy) and an integrated 8-bit factory-calibrated microcontroller.",
  },
  {
    type: "p",
    text: "Communication between the Arduino Uno and the DHT11 occurs over a proprietary single-wire bidirectional timing protocol rather than standard I2C or Dallas 1-Wire. To request a reading, the Arduino pulls pin D2 LOW for at least 18 milliseconds, releases the bus high for 20–40 microseconds, and then listens for an 80-microsecond LOW/HIGH handshake pulse followed by 40 data bits (8-bit integral RH, 8-bit decimal RH, 8-bit integral temperature, 8-bit decimal temperature, and an 8-bit additive checksum). Each bit begins with a 50-microsecond LOW sync slot; a subsequent HIGH pulse of 26–28 microseconds encodes logical '0', whereas a 70-microsecond HIGH pulse encodes logical '1'. Crucially, the DHT11 datasheet specifies a minimum interval of 1.0 to 2.0 seconds between successive reads; polling faster causes checksum failures and NaN readings in firmware, which is why GreenSense enforces a strict 2000 ms sampling loop.",
  },

  { type: "h2", num: "2.4", title: "Serial Telemetry Ingestion: Web Serial API vs. Local HTTP Bridge" },
  {
    type: "p",
    text: "Historically, connecting an Arduino Uno (which has no onboard Wi-Fi radio) to a browser-based web application required installing third-party desktop daemons, Node.js serial proxies, or paid cloud brokers. Modern Chromium-based browsers (Google Chrome 89+ and Microsoft Edge 89+) implement the W3C Web Serial API (navigator.serial), allowing a web page served over HTTPS or localhost to request user permission for a COM/ttyUSB port, open it at 9600 baud, assert DTR/RTS hardware control signals, and read raw byte streams directly in JavaScript.",
  },
  {
    type: "p",
    text: "However, during engineering testing inside embedded preview iframes and non-Chromium browsers (such as Firefox or Safari), Web Serial calls may be blocked by the browser's Permissions Policy ('serial' feature disabled in cross-origin frames). To guarantee uninterrupted classroom and lab usability across every host environment, GreenSense implements a dual-channel ingestion architecture: direct Web Serial USB when permitted, paired with an ultra-lightweight Python USB-to-HTTP bridge (arduino_bridge.py) that reads the exact same COM port and posts JSON frames to Express at POST /api/iot/telemetry. Table 2.3 contrasts these transport channels alongside future wireless options.",
  },
  {
    type: "table",
    num: "2.3",
    caption: "Comparison of Hardware-to-Web Telemetry Ingestion Channels",
    headers: ["Transport Method", "Hardware Needed", "Setup Effort", "Latency", "Role in GreenSense"],
    widths: [90, 88, 86, 54, 123],
    rows: [
      ["Browser Web Serial API", "Arduino Uno + USB Cable", "1-click browser prompt", "< 40 ms", "Primary bench live stream in IoTPlantHub"],
      ["Python USB-HTTP Bridge", "Arduino Uno + USB + Python 3", "Run 1 terminal command", "60 – 120 ms", "Universal fallback for iframes & Firefox"],
      ["ESP32 Direct Wi-Fi HTTP", "ESP32-WROOM-32 + Router", "Flash SSID + server URL", "120 – 350 ms", "Supported wireless upgrade via /api/iot/telemetry"],
      ["MQTT Cloud Broker", "ESP32 + Cloud Account", "Broker TLS certs & topics", "200 – 600 ms", "Deferred for multi-farm enterprise scaling"],
    ],
  },

  { type: "h2", num: "2.5", title: "Multimodal Vision-Language Models vs. Traditional CNN Classifiers" },
  {
    type: "p",
    text: "Traditional plant identification engines rely on supervised Convolutional Neural Networks (CNNs) trained over a closed set of N species labels. While fast, a closed-set classifier only outputs a probability vector over its fixed label list; it cannot explain beginner propagation steps, estimate disease probabilities from mixed user-reported symptoms, or combine a live soil moisture reading of 24% with an indoor temperature of 31°C to advise whether to water immediately or wait until evening.",
  },
  {
    type: "p",
    text: "Multimodal transformer models such as Google Gemini 3 Flash (gemini-3-flash-preview) process image tokens and text instructions within a shared attention space. By supplying a Base64-encoded plant photograph alongside a strict JSON responseSchema enforced at the API decoding layer, GreenSense receives guaranteed, machine-parseable fields (isPlant, commonName, scientificName, family, care, planting, diseaseForecast, and sensorTargets) in a single HTTP round trip. If the user uploads an unrelated object such as a keyboard or coffee mug, the model sets isPlant to false and returns a polite error string instead of forcing a false botanical label. The exact same model powers sensor-aware text reasoning in /api/ai/sensor-suggestions and /api/ai/live-support without managing separate ML model servers.",
  },

  { type: "h2", num: "2.6", title: "Research Gap Summary" },
  {
    type: "p",
    text: "Synthesising the twelve studies in Table 2.1 against practical home and academic requirements identifies four concrete gaps filled by GreenSense: (1) zero-cost species-specific sensor targets generated automatically from a photograph rather than manual lookup tables; (2) interactive two-point browser calibration that resolves resistive probe spread without reflashing Arduino firmware; (3) dual-path USB ingestion (Web Serial + Python HTTP bridge) compatible with an INR 855 Arduino Uno bench kit while keeping the backend ready for wireless ESP32 nodes; and (4) direct injection of real-time physical sensor telemetry into structured multimodal AI prompts so care recommendations and disease warnings reflect measured plant microclimate conditions.",
  },

  // =========================================================================
  // CHAPTER 3: SYSTEM ANALYSIS AND DESIGN
  // =========================================================================
  { type: "chapter", num: "3", title: "SYSTEM ANALYSIS AND DESIGN" },

  { type: "h2", num: "3.1", title: "Functional Requirements" },
  {
    type: "p",
    text: "Functional requirements specify the verifiable behaviours that GreenSense must execute across its sensing hardware, transport layer, backend API, and React user interface. Fourteen core functional requirements (FR1–FR14) were baselined prior to implementation and traced through system verification in Chapter 6.",
  },
  {
    type: "table",
    num: "3.1",
    caption: "Functional Requirements Specification (FR1–FR14)",
    headers: ["Req. ID", "Subsystem", "Functional Requirement Description", "Priority"],
    widths: [46, 86, 255, 54],
    rows: [
      ["FR1", "Plant Scanner", "Accept plant images via file picker, drag-and-drop, or camera input and encode to Base64 Data URL.", "High"],
      ["FR2", "Vision AI", "Send encoded image to POST /api/recognize and return validated JSON with species, care, disease forecast, and sensor targets.", "High"],
      ["FR3", "Non-Plant Guard", "Detect non-botanical photographs (isPlant: false) and show a clear user-friendly rejection message.", "High"],
      ["FR4", "Garden Ledger", "Save identified plants with custom nickname, notes, photo, and AI profile to persistent browser localStorage.", "High"],
      ["FR5", "Hardware Sensing", "Read analog soil moisture (Pin A0) and DHT11 temperature & humidity (Pin D2) on Arduino Uno every 2 seconds.", "High"],
      ["FR6", "Noise Filtering", "Compute a 5-sample moving average on raw pin A0 readings before serial transmission to suppress ADC jitter.", "High"],
      ["FR7", "USB Web Serial", "Connect directly to Arduino Uno from Chrome/Edge via Web Serial API with configurable baud rate (9600/57600/115200).", "High"],
      ["FR8", "Multi-Format Parse", "Parse incoming serial lines in JSON, key-value text, or bare numeric ADC format without crashing on partial frames.", "High"],
      ["FR9", "Live Calibration", "Provide 1-click Dry Air and Wet Water calibration buttons using live raw ADC counts to recalibrate 0–100% scale.", "High"],
      ["FR10", "HTTP Bridge Sync", "Accept live telemetry over POST /api/iot/telemetry and serve active readings (< 60s fresh) on GET /api/iot/telemetry/:plantId.", "High"],
      ["FR11", "Real-Only Filter", "Display only connected physical sensor metrics (Moisture, Temperature, Humidity) without fabricating pH or NPK readings.", "High"],
      ["FR12", "AI Suggestions", "Evaluate live Arduino readings against species targets via POST /api/ai/sensor-suggestions and render categorised cards.", "Medium"],
      ["FR13", "Live AI Support", "Provide multi-turn botanical chat via POST /api/ai/live-support grounded in live moisture, temperature, and humidity values.", "Medium"],
      ["FR14", "Disease Check", "Accept user-reported symptoms and watering recency via POST /api/check-disease to produce a preventative checklist and cure guide.", "Medium"],
    ],
  },

  { type: "h2", num: "3.2", title: "Non-Functional Requirements" },
  {
    type: "p",
    text: "Non-functional requirements define performance envelopes, reliability, security boundaries, and usability standards across the application stack. Table 3.2 records the ten non-functional targets established for GreenSense.",
  },
  {
    type: "table",
    num: "3.2",
    caption: "Non-Functional Requirements Specification (NFR1–NFR10)",
    headers: ["Req. ID", "Quality Attribute", "Measurable Target Specification"],
    widths: [50, 102, 289],
    rows: [
      ["NFR1", "Telemetry Latency", "Sensor reading to browser gauge update must complete within 250 ms over direct Web Serial USB."],
      ["NFR2", "AI Vision Response", "End-to-end /api/recognize response (upload + Gemini 3 Flash inference) should complete within 6 seconds on broadband."],
      ["NFR3", "Payload Capacity", "Express server must accept Base64 image payloads up to 10 MB without HTTP 413 rejection."],
      ["NFR4", "API Key Security", "GEMINI_API_KEY must reside exclusively in server-side environment variables and never appear in client bundles."],
      ["NFR5", "Port Release Safety", "Disconnecting USB must cancel active ReadableStream readers and close the SerialPort cleanly without port lock leaks."],
      ["NFR6", "Fault Tolerance", "A transient DHT11 NaN read must not halt moisture streaming; firmware must continue emitting valid moisture JSON."],
      ["NFR7", "Staleness Expiry", "Server-side liveTelemetryStore entries older than 60 seconds must automatically transition status to disconnected."],
      ["NFR8", "Responsive UI", "All scanner, garden grid, and IoT hub cards must adapt cleanly across desktop (1440px), tablet, and mobile viewports."],
      ["NFR9", "Zero Subscription", "Core bench operation must run locally on port 3000 with zero recurring cloud database or MQTT broker fees."],
      ["NFR10", "Maintainability", "TypeScript strict interfaces (src/types.ts) and modular component files must isolate UI, serial logic, and AI routes."],
    ],
  },

  { type: "h2", num: "3.3", title: "User Classes, Use Cases, and Operational Constraints" },
  {
    type: "p",
    text: "GreenSense serves three distinct user groups: (1) Home Gardeners and Urban Beginners, who need clear visual identification, plain-language watering advice, and early disease checklists without technical jargon; (2) Undergraduate Engineering and Botany Students, who use the live Serial Monitor strip, raw ADC readout, and one-click calibration controls during bench experiments; and (3) Small Nursery Assistants, who track multiple potted plants inside the My Garden ledger and check microclimate suitability before shifting trays between shade and sunlight.",
  },
  {
    type: "p",
    text: "Key operational constraints include: (a) desktop Chromium browser requirement (Chrome or Edge) for native Web Serial USB, mitigated by the Python HTTP bridge on all other browsers; (b) active internet access for Gemini 3 Flash cloud inference while local USB telemetry continues working offline; (c) 5V USB power budget (< 120 mA drawn by Arduino Uno + LM393 + DHT11 combined); and (d) periodic inspection of resistive soil probe tines for oxidation if left continuously powered in wet soil over multiple weeks.",
  },

  { type: "h2", num: "3.4", title: "Four-Layer System Architecture" },
  {
    type: "p",
    text: "To isolate embedded hardware timing from web UI rendering and external AI network latency, GreenSense follows a four-layer decoupled architecture shown in Figure 3.1. Layer 1 (Physical Sensing & Edge Acquisition) handles analog-to-digital sampling, averaging, and DHT11 timing inside the ATmega328P. Layer 2 (Hardware Transport & Framing) carries newline-delimited serial packets over USB Web Serial or the Python HTTP bridge. Layer 3 (Application Backend & Multimodal AI) executes on Node.js Express at port 3000, maintaining the in-memory liveTelemetryStore Map and orchestrating authenticated Gemini 3 Flash calls with strict JSON schemas. Layer 4 (Presentation & Interaction) renders the React 19 interface, persists garden records in browser localStorage, and presents real-time gauges, calibration buttons, and chat workflows.",
  },
  {
    type: "figure",
    id: "fig3_1",
    num: "3.1",
    caption: "Four-Layer GreenSense System Architecture (Sensing, Transport, Backend/AI, and Presentation Layers)",
  },

  { type: "h2", num: "3.5", title: "Hardware Block Diagram and Pin-Level Schematic" },
  {
    type: "p",
    text: "Figure 3.2 details the physical block interconnection and exact pin-level wiring implemented on the Arduino Uno R3 breadboard assembly. Both the LM393 soil moisture module and the DHT11 sensor share the regulated +5V and GND rails from the Arduino Uno power header. The soil moisture module's AO (Analog Output) pin connects directly to analog input A0, while its DO (Digital Output) comparator pin is intentionally left disconnected so full 10-bit analog resolution is preserved. The DHT11 DATA pin connects to digital pin D2 (using the standard 3-pin PCB module with an integrated 10 kΩ pull-up resistor). Digital pin D7 and spare analog/UART pins remain free for optional future expansion to a 5V irrigation relay pump or external pH/NPK modules. Table 3.3 records the complete pin mapping and measured current draw.",
  },
  {
    type: "figure",
    id: "fig3_2",
    num: "3.2",
    caption: "Hardware Block Diagram and Arduino Uno R3 Pin-Level Wiring Schematic (Pin A0 Soil Probe + Pin D2 DHT11)",
  },
  {
    type: "table",
    num: "3.3",
    caption: "Arduino Uno R3 Pin Allocation, Signal Type, and Electrical Characteristics",
    headers: ["Arduino Pin", "Connected Module", "Module Pin", "Signal Type", "Nominal Voltage / Current"],
    widths: [74, 110, 74, 82, 101],
    rows: [
      ["5V", "Breadboard + Rail", "VCC (Soil + DHT11)", "Regulated DC Power", "+5.0V DC (~45 mA combined)"],
      ["GND", "Breadboard - Rail", "GND (Soil + DHT11)", "Common Ground", "0V Reference"],
      ["A0", "LM393 Moisture Board", "AO (Analog Out)", "Analog Input (10-bit)", "0.0V – 5.0V (0–1023 ADC)"],
      ["D2", "DHT11 PCB Module", "DATA / OUT", "Bidirectional 1-Wire", "5V TTL Pulse Timing"],
      ["USB-B (D0/D1)", "Host PC / Laptop", "UART TX / RX", "USB-to-Serial (9600)", "5V Bus Power (~50 mA Uno)"],
      ["D7 (Reserved)", "Optional 5V Relay", "IN (Active Low/High)", "Digital Output", "5V TTL (Future Pump Control)"],
    ],
  },

  { type: "h2", num: "3.6", title: "Data Flow Diagrams (Levels 0, 1, and 2)" },
  {
    type: "p",
    text: "Data Flow Diagrams trace how plant photographs, raw hardware bytes, and user queries transform as they traverse the system. Figure 3.3 presents the Context Diagram (DFD Level 0), establishing the system boundary between four external entities: the Plant Owner, the Arduino Uno Sensor Node, the Gemini AI API, and Browser Local Storage.",
  },
  {
    type: "figure",
    id: "fig3_3",
    num: "3.3",
    caption: "Context-Level Data Flow Diagram (DFD Level 0) Showing External Entities and System Boundary",
  },
  {
    type: "p",
    text: "Decomposing Process 0.0 yields DFD Level 1 (Figure 3.4), which separates GreenSense into four concurrent functional processes: Process 1.0 (Plant Vision Recognition), Process 2.0 (Symptom-Based Disease Analysis), Process 3.0 (Serial Telemetry Ingestion & Calibration), and Process 4.0 (Sensor-Grounded AI Advisory), all coordinating through Data Store D1 (browser localStorage garden profiles and the Express liveTelemetryStore cache).",
  },
  {
    type: "figure",
    id: "fig3_4",
    num: "3.4",
    caption: "Level 1 Data Flow Diagram Illustrating Core Processes and Shared Telemetry/Garden Data Stores",
  },
  {
    type: "p",
    text: "To capture the real-time IoT-to-AI coupling in granular detail, Figure 3.5 expands Processes 3.0 and 4.0 into DFD Level 2. Incoming UART bytes pass sequentially through line-buffered stream reading (3.1), JSON/regex frame parsing (3.2), two-point dry/wet ADC calibration and clamping (3.3), and HTTP synchronisation (3.4), before supplying verified sensor snapshots into prompt construction (4.1), Gemini inference (4.2), and UI rendering (4.3).",
  },
  {
    type: "figure",
    id: "fig3_5",
    num: "3.5",
    caption: "Level 2 Data Flow Diagram Expanding Serial Telemetry Processing and Sensor-Grounded AI Advisory",
  },

  { type: "h2", num: "3.7", title: "Data Modelling and Entity-Relationship Structure" },
  {
    type: "p",
    text: "Although GreenSense avoids heavy relational database administration to keep deployment zero-cost and instant, its TypeScript domain contracts (src/types.ts) and Express cache strictly enforce structured relationships between entities. Each GardenPlant document stored in localStorage owns a 1:1 PlantInfo botanical profile returned by Gemini Vision, binds to a live HardwarePacket streamed from the Arduino Uno (keyed by plantId with a global __latest_arduino__ active-board fallback), and maintains 1:N collections of AISuggestionItem recommendations and LiveSupportMessage chat turns. Figure 3.6 visualises this entity model.",
  },
  {
    type: "figure",
    id: "fig3_6",
    num: "3.6",
    caption: "Entity-Relationship and Structured TypeScript Data Model of GreenSense",
  },

  { type: "h2", num: "3.8", title: "End-to-End Runtime Sequence Diagram" },
  {
    type: "p",
    text: "Figure 3.7 illustrates the time-ordered message exchange across the four active participants—Arduino Uno, Browser UI (IoTPlantHub), Express API (server.ts), and Gemini 3 Flash—during a complete live session from USB port handshake through calibration, server sync, and sensor-aware botanical support.",
  },
  {
    type: "figure",
    id: "fig3_7",
    num: "3.7",
    caption: "Sequence Diagram for Arduino USB Handshake, Telemetry Calibration, API Sync, and Gemini Live Support",
  },

  { type: "h2", num: "3.9", title: "REST API Specification and Telemetry Bandwidth Analysis" },
  {
    type: "p",
    text: "The Node.js Express backend exposes six structured JSON endpoints under the /api namespace. Table 3.4 documents every implemented route, HTTP method, request payload fields, response schema, and error handling codes.",
  },
  {
    type: "table",
    num: "3.4",
    caption: "REST API Endpoint Specification Implemented in server.ts",
    headers: ["Endpoint", "Method", "Key Request Fields", "Response Payload", "Status Codes"],
    widths: [104, 42, 108, 128, 59],
    rows: [
      ["/api/recognize", "POST", "image (Base64 Data URL)", "PlantInfo JSON (isPlant, taxonomy, care, diseaseForecast, sensorTargets)", "200, 400, 500"],
      ["/api/check-disease", "POST", "plantName, scientificName, care, lastWateredDaysAgo, observedSymptoms", "DiseaseForecast JSON (overallRisk, diseases[], preventativeChecklist[])", "200, 400, 500"],
      ["/api/iot/telemetry", "POST", "plantId?, deviceId?, moisture, temperature, humidity", "{ success, message, telemetry: LiveHardwarePacket }", "200, 500"],
      ["/api/iot/telemetry/:plantId", "GET", "URL param: plantId", "{ connected: boolean, telemetry: LiveHardwarePacket | null }", "200"],
      ["/api/ai/sensor-suggestions", "POST", "plantName, telemetry, targets, realSensorsOnly", "{ suggestions: AISuggestionItem[] } (3 live cards)", "200, 500"],
      ["/api/ai/live-support", "POST", "plantName, telemetry, targets, message, history, realSensorsOnly", "{ reply: string } (< 150 words grounded advice)", "200, 400, 500"],
    ],
  },
  {
    type: "p",
    text: "To confirm that continuous two-second telemetry poses zero bottleneck to UART links, browser memory, or local Express throughput, Table 3.5 calculates the exact serial frame size and daily telemetry volume budget for one active Arduino Uno node.",
  },
  {
    type: "table",
    num: "3.5",
    caption: "Sampling Cadence, Serial Frame Footprint, and Daily Data Volume Budget",
    headers: ["Metric", "Calculation / Formula", "Computed Value"],
    widths: [130, 180, 131],
    rows: [
      ["Typical Serial JSON Frame", "{\"moisture\":58,\"raw\":582,\"temperature\":26.4,\"humidity\":62}\\n", "58 bytes / packet"],
      ["UART Transmission Time", "58 bytes × 10 bits/byte ÷ 9,600 bps (8N1 framing)", "60.4 milliseconds"],
      ["Channel Utilisation", "60.4 ms active TX ÷ 2,000 ms sampling period", "3.02% bus load"],
      ["Packets per Hour / Day", "30 packets/min × 60 min × 24 hr", "1,800 / hr; 43,200 / day"],
      ["Raw Serial Volume per Day", "43,200 packets × 58 bytes", "2.51 MB / day"],
      ["Server RAM Footprint", "Latest packet Map entry per plant (O(1) overwrite)", "< 1 KB steady state"],
    ],
  },

  { type: "h2", num: "3.10", title: "Security, Privacy, and Architectural Design Decisions" },
  {
    type: "p",
    text: "Four key design trade-offs shaped the final GreenSense architecture. First, all Gemini API calls are proxied strictly through server.ts rather than invoked directly from browser React code; this keeps GEMINI_API_KEY out of client-side JavaScript bundles and prevents credential scraping. Second, saving personal plant photographs and custom notes in browser localStorage protects user privacy by keeping household images off third-party cloud storage buckets while maintaining sub-millisecond garden load times. Third, enforcing Gemini's native responseSchema parameter on /api/recognize, /api/check-disease, and /api/ai/sensor-suggestions eliminates fragile regular-expression scraping of markdown prose. Fourth, adding the realSensorsOnly flag on AI routes ensures that when only the Arduino Uno soil probe and DHT11 are physically connected, the AI strictly reasons over measured moisture, temperature, and humidity rather than inventing remarks about unattached pH or NPK probes.",
  },
];
