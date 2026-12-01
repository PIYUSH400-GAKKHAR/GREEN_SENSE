// Vector diagrams and charts for the GreenSense 80-page MRIIRS Project Report.
// All diagrams draw cleanly within printable width W = 441 pt using the MRIIRS palette.

const C = {
  greenFill: "#D9EAD3",
  greenStroke: "#38761D",
  blueFill: "#CFE2F3",
  blueStroke: "#1C4587",
  orangeFill: "#FCE5CD",
  orangeStroke: "#B45F06",
  purpleFill: "#EAD1DC",
  purpleStroke: "#741B47",
  sageFill: "#D9E8D6",
  sageStroke: "#5B8A5A",
  mintFill: "#EEF5EC",
  grayFill: "#F4F6F4",
  grayStroke: "#6B7A69",
  ink: "#1A1A1A",
  muted: "#4A554E",
  red: "#B71C1C",
  teal: "#00695C",
};

function box(doc, x, y, w, h, title, subtitle, fill, stroke, opts = {}) {
  const r = opts.radius ?? 4;
  doc.save();
  doc.roundedRect(x, y, w, h, r).fillAndStroke(fill, stroke);
  doc.fillColor(C.ink).font("Times-Bold").fontSize(opts.titleSize ?? 8.5);
  const titleY = subtitle ? y + (h > 36 ? 7 : 5) : y + (h - 10) / 2;
  doc.text(title, x + 4, titleY, { width: w - 8, align: "center", lineBreak: true });
  if (subtitle) {
    doc.fillColor(C.muted).font("Times-Roman").fontSize(opts.subSize ?? 7.2);
    doc.text(subtitle, x + 4, titleY + (opts.titleGap ?? 13), { width: w - 8, align: "center", lineBreak: true });
  }
  doc.restore();
}

function arrow(doc, x1, y1, x2, y2, label = "", opts = {}) {
  doc.save();
  doc.strokeColor(opts.color || "#3A4A3F").lineWidth(opts.width || 1.1);
  if (opts.dashed) doc.dash(3, { space: 2 });
  doc.moveTo(x1, y1).lineTo(x2, y2).stroke();
  doc.undash();
  // arrowhead
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const len = 5.5;
  doc.fillColor(opts.color || "#3A4A3F");
  doc.moveTo(x2, y2)
    .lineTo(x2 - len * Math.cos(angle - Math.PI / 6), y2 - len * Math.sin(angle - Math.PI / 6))
    .lineTo(x2 - len * Math.cos(angle + Math.PI / 6), y2 - len * Math.sin(angle + Math.PI / 6))
    .closePath()
    .fill();
  if (label) {
    doc.font("Times-Italic").fontSize(7).fillColor(C.muted);
    const mx = (x1 + x2) / 2 + (opts.lx || 0);
    const my = (y1 + y2) / 2 + (opts.ly || -10);
    doc.text(label, mx - 40, my, { width: 80, align: "center" });
  }
  doc.restore();
}

function doubleArrow(doc, x1, y1, x2, y2, label = "", opts = {}) {
  arrow(doc, x1, y1, x2, y2, label, opts);
  const angle = Math.atan2(y1 - y2, x1 - x2);
  const len = 5.5;
  doc.save();
  doc.fillColor(opts.color || "#3A4A3F");
  doc.moveTo(x1, y1)
    .lineTo(x1 - len * Math.cos(angle - Math.PI / 6), y1 - len * Math.sin(angle - Math.PI / 6))
    .lineTo(x1 - len * Math.cos(angle + Math.PI / 6), y1 - len * Math.sin(angle + Math.PI / 6))
    .closePath()
    .fill();
  doc.restore();
}

function drawFrame(doc, x, y, w, h) {
  doc.save();
  doc.rect(x, y, w, h).fillAndStroke("#FFFFFF", "#C6D3C5");
  doc.restore();
}

export const DIAGRAM_HEIGHTS = {
  fig1_1: 195,
  fig1_2: 145,
  fig2_1: 180,
  fig3_1: 215,
  fig3_2: 220,
  fig3_3: 155,
  fig3_4: 225,
  fig3_5: 185,
  fig3_6: 210,
  fig3_7: 235,
  fig4_1: 220,
  fig5_1: 215,
  fig6_1: 190,
  fig6_2: 205,
  fig6_3: 195,
};

export function renderDiagram(doc, id, x, y, w) {
  const h = DIAGRAM_HEIGHTS[id] || 180;
  drawFrame(doc, x, y, w, h);

  switch (id) {
    case "fig1_1":
      drawGantt(doc, x, y, w, h);
      break;
    case "fig1_2":
      drawEndToEndPipeline(doc, x, y, w, h);
      break;
    case "fig2_1":
      drawDividerAndCurve(doc, x, y, w, h);
      break;
    case "fig3_1":
      drawFourLayerArch(doc, x, y, w, h);
      break;
    case "fig3_2":
      drawHardwarePinSchematic(doc, x, y, w, h);
      break;
    case "fig3_3":
      drawDfdLevel0(doc, x, y, w, h);
      break;
    case "fig3_4":
      drawDfdLevel1(doc, x, y, w, h);
      break;
    case "fig3_5":
      drawDfdLevel2(doc, x, y, w, h);
      break;
    case "fig3_6":
      drawErDiagram(doc, x, y, w, h);
      break;
    case "fig3_7":
      drawSequenceDiagram(doc, x, y, w, h);
      break;
    case "fig4_1":
      drawFirmwareFlowchart(doc, x, y, w, h);
      break;
    case "fig5_1":
      drawDashboardWireframe(doc, x, y, w, h);
      break;
    case "fig6_1":
      drawAdcCalibrationChart(doc, x, y, w, h);
      break;
    case "fig6_2":
      draw24hTempHumChart(doc, x, y, w, h);
      break;
    case "fig6_3":
      draw7DayMoistureChart(doc, x, y, w, h);
      break;
  }
  return h;
}

// Fig 1.1: Project Development Gantt Chart (16 Weeks, Aug-Nov 2026)
function drawGantt(doc, x, y, w, h) {
  const pad = 10;
  const labelW = 148;
  const chartX = x + pad + labelW;
  const chartW = w - pad * 2 - labelW;
  const topY = y + 26;
  const tasks = [
    ["1. Problem Study & Literature", 0, 3, C.greenFill, C.greenStroke],
    ["2. Requirements & System Design", 2, 5, C.greenFill, C.greenStroke],
    ["3. Arduino & Sensor Prototyping", 4, 8, C.blueFill, C.blueStroke],
    ["4. Express API & Gemini Integration", 6, 11, C.orangeFill, C.orangeStroke],
    ["5. React Dashboard & Web Serial", 8, 13, C.purpleFill, C.purpleStroke],
    ["6. Calibration & Bench Testing", 11, 14, C.blueFill, C.blueStroke],
    ["7. Validation & Documentation", 13, 16, C.sageFill, C.sageStroke],
  ];
  const rowH = 20;
  const months = ["Aug (W1-W4)", "Sep (W5-W8)", "Oct (W9-W12)", "Nov (W13-W16)"];

  // Month headers
  doc.save();
  for (let m = 0; m < 4; m++) {
    const mx = chartX + (m * chartW) / 4;
    const mw = chartW / 4;
    doc.rect(mx, y + 8, mw, 16).fillAndStroke(C.sageFill, C.grayStroke);
    doc.fillColor(C.ink).font("Times-Bold").fontSize(7.5)
      .text(months[m], mx, y + 12, { width: mw, align: "center" });
  }
  doc.rect(x + pad, y + 8, labelW, 16).fillAndStroke(C.sageFill, C.grayStroke);
  doc.fillColor(C.ink).font("Times-Bold").fontSize(7.5)
    .text("Project Phase", x + pad + 4, y + 12, { width: labelW - 8 });

  // Vertical week grid lines
  for (let wk = 0; wk <= 16; wk++) {
    const gx = chartX + (wk * chartW) / 16;
    doc.strokeColor(wk % 4 === 0 ? "#9EB09D" : "#E3EAE2").lineWidth(wk % 4 === 0 ? 0.8 : 0.4);
    doc.moveTo(gx, topY).lineTo(gx, topY + tasks.length * rowH).stroke();
  }

  tasks.forEach(([name, start, end, fill, stroke], idx) => {
    const ry = topY + idx * rowH;
    doc.rect(x + pad, ry, labelW + chartW, rowH).stroke("#D7E0D6");
    doc.fillColor(C.ink).font("Times-Roman").fontSize(7.5)
      .text(name, x + pad + 4, ry + 6, { width: labelW - 8 });
    const bx = chartX + (start * chartW) / 16 + 1;
    const bw = ((end - start) * chartW) / 16 - 2;
    doc.roundedRect(bx, ry + 4, bw, rowH - 8, 2.5).fillAndStroke(fill, stroke);
    doc.fillColor(C.ink).font("Times-Bold").fontSize(6.5)
      .text(`W${start + 1}-W${end}`, bx, ry + 6.5, { width: bw, align: "center" });
  });

  // Footer legend
  doc.fillColor(C.muted).font("Times-Italic").fontSize(7)
    .text("Timeline: 16-week B.Tech Major Project cycle (August 2026 - November 2026), MRIIRS Faridabad.", x + pad, topY + tasks.length * rowH + 6, { width: w - pad * 2, align: "center" });
  doc.restore();
}

// Fig 1.2: End-to-End Data & AI Pipeline
function drawEndToEndPipeline(doc, x, y, w, h) {
  const bw = 92;
  const bh = 54;
  const gap = 14;
  const startX = x + (w - (bw * 4 + gap * 3)) / 2;
  const topY = y + 24;

  box(doc, startX, topY, bw, bh, "1. Sensing Layer", "Soil Moisture (A0)\nDHT11 Temp/RH (D2)\nArduino Uno R3", C.greenFill, C.greenStroke, { titleGap: 12 });
  box(doc, startX + (bw + gap), topY, bw, bh, "2. USB Serial Link", "Web Serial API (9600)\nor Python Bridge\nJSON Frame Parser", C.blueFill, C.blueStroke, { titleGap: 12 });
  box(doc, startX + (bw + gap) * 2, topY, bw, bh, "3. Node.js & AI", "Express Server (:3000)\nGemini 3 Flash API\nStructured JSON", C.orangeFill, C.orangeStroke, { titleGap: 12 });
  box(doc, startX + (bw + gap) * 3, topY, bw, bh, "4. React Web UI", "Live Sensor Cards\nPlant ID & Disease\nBotanical Support", C.purpleFill, C.purpleStroke, { titleGap: 12 });

  for (let i = 0; i < 3; i++) {
    const ax1 = startX + bw + i * (bw + gap);
    arrow(doc, ax1, topY + bh / 2, ax1 + gap, topY + bh / 2);
  }

  // Bottom feedback bar
  const fbY = topY + bh + 22;
  box(doc, startX + 35, fbY, w - 90, 26, "Closed-Loop Feedback: Two-Point Dry/Wet ADC Calibration & Actionable Watering Guidance", "", C.mintFill, C.sageStroke, { titleSize: 7.6 });
  arrow(doc, startX + (bw + gap) * 3 + bw / 2, topY + bh, startX + (bw + gap) * 3 + bw / 2, fbY, "", { dashed: true });
  arrow(doc, startX + bw / 2, fbY, startX + bw / 2, topY + bh, "", { dashed: true });
}

// Fig 2.1: Resistive Soil Moisture Equivalent Circuit + Response Curve
function drawDividerAndCurve(doc, x, y, w, h) {
  // Left half: circuit schematic
  const lx = x + 16;
  const ly = y + 14;
  doc.save();
  doc.fillColor(C.ink).font("Times-Bold").fontSize(8.2).text("(a) Voltage-Divider Sensing Stage", lx, ly);

  const cx = lx + 65;
  const topV = ly + 22;
  // +5V rail
  doc.strokeColor(C.ink).lineWidth(1.1);
  doc.moveTo(cx - 16, topV).lineTo(cx + 16, topV).stroke();
  doc.fillColor(C.ink).font("Times-Bold").fontSize(7.5).text("+5V (VCC)", cx - 22, topV - 10);
  // wire down to R_ref
  doc.moveTo(cx, topV).lineTo(cx, topV + 16).stroke();
  doc.rect(cx - 10, topV + 16, 20, 32).fillAndStroke(C.blueFill, C.blueStroke);
  doc.fillColor(C.ink).font("Times-Roman").fontSize(7).text("R_ref\n10 kΩ", cx + 14, topV + 24);
  // mid node
  const midY = topV + 64;
  doc.moveTo(cx, topV + 48).lineTo(cx, midY + 14).stroke();
  doc.circle(cx, midY, 2.5).fill(C.ink);
  // tap to Arduino A0
  arrow(doc, cx, midY, cx + 68, midY, "V_out -> A0", { ly: -11 });
  box(doc, cx + 70, midY - 14, 52, 28, "Uno ADC", "10-bit\n0-1023", C.orangeFill, C.orangeStroke, { titleSize: 7.5, subSize: 6.5, titleGap: 10 });
  // R_soil probe
  doc.rect(cx - 10, midY + 14, 20, 34).fillAndStroke(C.greenFill, C.greenStroke);
  doc.fillColor(C.ink).font("Times-Roman").fontSize(7).text("R_soil\n(Probe)", cx + 14, midY + 23);
  // GND
  const gndY = midY + 60;
  doc.moveTo(cx, midY + 48).lineTo(cx, gndY).stroke();
  doc.moveTo(cx - 12, gndY).lineTo(cx + 12, gndY).stroke();
  doc.moveTo(cx - 8, gndY + 3).lineTo(cx + 8, gndY + 3).stroke();
  doc.moveTo(cx - 4, gndY + 6).lineTo(cx + 4, gndY + 6).stroke();
  doc.font("Times-Bold").fontSize(7).text("GND", cx - 9, gndY + 9);

  // Right half: characteristic curve
  const rx = x + w / 2 + 12;
  const rw = w / 2 - 28;
  const ry = y + 32;
  const rh = 112;
  doc.fillColor(C.ink).font("Times-Bold").fontSize(8.2).text("(b) Inverse ADC-to-Moisture Curve", rx, ly);

  // Axes
  doc.strokeColor(C.ink).lineWidth(1);
  doc.moveTo(rx + 28, ry).lineTo(rx + 28, ry + rh).lineTo(rx + rw, ry + rh).stroke();
  // Grid & labels
  const yTicks = [1023, 768, 512, 256, 0];
  yTicks.forEach((v, i) => {
    const ty = ry + (i * rh) / 4;
    doc.strokeColor("#E2EAE1").lineWidth(0.5).moveTo(rx + 28, ty).lineTo(rx + rw, ty).stroke();
    doc.fillColor(C.muted).font("Times-Roman").fontSize(6.5).text(String(v), rx + 2, ty - 3, { width: 23, align: "right" });
  });
  [0, 25, 50, 75, 100].forEach((m, i) => {
    const tx = rx + 28 + (i * (rw - 28)) / 4;
    doc.fillColor(C.muted).font("Times-Roman").fontSize(6.5).text(`${m}%`, tx - 10, ry + rh + 4, { width: 20, align: "center" });
  });
  doc.fillColor(C.ink).font("Times-Italic").fontSize(7)
    .text("Volumetric Soil Moisture (%)", rx + 28, ry + rh + 15, { width: rw - 28, align: "center" });

  // Plot inverse curve (raw drops as moisture rises)
  const pts = [
    [0, 1005], [15, 895], [30, 765], [50, 610], [70, 470], [85, 385], [100, 320],
  ];
  doc.strokeColor(C.greenStroke).lineWidth(1.8);
  pts.forEach(([m, adc], idx) => {
    const px = rx + 28 + (m / 100) * (rw - 28);
    const py = ry + (1 - adc / 1023) * rh;
    if (idx === 0) doc.moveTo(px, py);
    else doc.lineTo(px, py);
  });
  doc.stroke();
  pts.forEach(([m, adc]) => {
    const px = rx + 28 + (m / 100) * (rw - 28);
    const py = ry + (1 - adc / 1023) * rh;
    doc.circle(px, py, 2.3).fill(C.greenStroke);
  });
  doc.restore();
}

// Fig 3.1: Four-Layer System Architecture
function drawFourLayerArch(doc, x, y, w, h) {
  const pad = 12;
  const lw = w - pad * 2;
  const lh = 39;
  const gap = 11;
  const layers = [
    {
      name: "Layer 4: Presentation & User Interaction Layer",
      fill: C.purpleFill,
      stroke: C.purpleStroke,
      items: ["Plant Scanner (Camera/Upload)", "My Garden Manager", "IoT Live Hub & Calibration", "Botanical AI Support Chat"],
    },
    {
      name: "Layer 3: Application Backend & Multimodal AI Layer",
      fill: C.orangeFill,
      stroke: C.orangeStroke,
      items: ["Express REST API (:3000)", "Live Telemetry Cache Map", "Gemini 3 Flash Vision & Text", "Strict JSON Schema Parser"],
    },
    {
      name: "Layer 2: Hardware Transport & Framing Layer",
      fill: C.blueFill,
      stroke: C.blueStroke,
      items: ["Browser Web Serial (9600)", "DTR/RTS Handshake Control", "Python USB-HTTP Bridge", "Extensible ESP32 Wi-Fi Path"],
    },
    {
      name: "Layer 1: Physical Sensing & Edge Acquisition Layer",
      fill: C.greenFill,
      stroke: C.greenStroke,
      items: ["Arduino Uno R3 (ATmega328P)", "Soil Moisture Probe (Pin A0)", "DHT11 Temp/RH (Pin D2)", "5-Sample Moving Avg Filter"],
    },
  ];

  layers.forEach((layer, i) => {
    const ly = y + 10 + i * (lh + gap);
    doc.save();
    doc.roundedRect(x + pad, ly, lw, lh, 4).fillAndStroke(layer.fill, layer.stroke);
    doc.fillColor(C.ink).font("Times-Bold").fontSize(8)
      .text(layer.name, x + pad + 8, ly + 4);
    const iw = (lw - 26) / 4;
    layer.items.forEach((it, j) => {
      const ix = x + pad + 8 + j * (iw + 3.3);
      doc.roundedRect(ix, ly + 16, iw, 18, 2).fillAndStroke("#FFFFFF", layer.stroke);
      doc.fillColor(C.ink).font("Times-Roman").fontSize(6.6)
        .text(it, ix + 2, ly + 21, { width: iw - 4, align: "center" });
    });
    doc.restore();
    if (i < layers.length - 1) {
      doubleArrow(doc, x + w / 2, ly + lh, x + w / 2, ly + lh + gap, "", { width: 1.0 });
    }
  });
}

// Fig 3.2: Hardware Block & Arduino Uno R3 Pin-Level Schematic
function drawHardwarePinSchematic(doc, x, y, w, h) {
  const cx = x + w / 2 - 58;
  const cy = y + 30;
  const cw = 116;
  const ch = 152;

  // Central Arduino Uno R3 block
  doc.save();
  doc.roundedRect(cx, cy, cw, ch, 5).fillAndStroke(C.blueFill, C.blueStroke);
  doc.fillColor(C.ink).font("Times-Bold").fontSize(9.5)
    .text("Arduino Uno R3", cx, cy + 8, { width: cw, align: "center" });
  doc.font("Times-Roman").fontSize(7.2).fillColor(C.muted)
    .text("ATmega328P @ 16 MHz\n10-bit ADC | 5V Logic", cx, cy + 21, { width: cw, align: "center" });

  // Pin labels inside Uno
  const leftPins = [
    ["5V (VCC)", cy + 52],
    ["GND", cy + 74],
    ["A0 (ADC0)", cy + 96],
    ["D2 (GPIO)", cy + 124],
  ];
  leftPins.forEach(([lbl, py]) => {
    doc.roundedRect(cx + 5, py - 7, 50, 14, 2).fillAndStroke("#FFFFFF", C.blueStroke);
    doc.fillColor(C.ink).font("Courier-Bold").fontSize(6.6).text(lbl, cx + 7, py - 3.5);
  });

  const rightPins = [
    ["USB-B TX/RX", cy + 62],
    ["D7 (Opt Relay)", cy + 106],
    ["A1/RX2 (Opt)", cy + 130],
  ];
  rightPins.forEach(([lbl, py]) => {
    doc.roundedRect(cx + cw - 55, py - 7, 50, 14, 2).fillAndStroke("#FFFFFF", C.blueStroke);
    doc.fillColor(C.ink).font("Courier").fontSize(6.2).text(lbl, cx + cw - 53, py - 3.5);
  });

  // Left side sensors
  const sx = x + 14;
  const sw = 112;
  box(doc, sx, cy + 24, sw, 64, "Soil Moisture Module", "LM393 Board + Fork Probe\nVCC -> 5V | GND -> GND\nAO -> Pin A0 (Do NOT use DO)", C.greenFill, C.greenStroke, { titleSize: 8, subSize: 6.8, titleGap: 13 });
  box(doc, sx, cy + 102, sw, 54, "DHT11 Digital Sensor", "Temp (0-50°C) & RH (20-90%)\nVCC -> 5V | GND -> GND\nDATA -> Pin D2 (1-Wire)", C.greenFill, C.greenStroke, { titleSize: 8, subSize: 6.8, titleGap: 13 });

  // Wires from sensors to Uno
  arrow(doc, sx + sw, cy + 52, cx + 5, cy + 52, "5V", { color: C.red, ly: -9 });
  arrow(doc, sx + sw, cy + 74, cx + 5, cy + 74, "GND", { color: "#222", ly: -9 });
  arrow(doc, sx + sw, cy + 84, cx + 5, cy + 96, "AO (Analog)", { color: C.greenStroke, ly: 2 });
  arrow(doc, sx + sw, cy + 124, cx + 5, cy + 124, "DATA", { color: C.blueStroke, ly: -9 });

  // Right side host & extensible tier
  const rx = cx + cw + 36;
  const rw = w - (rx - x) - 14;
  box(doc, rx, cy + 24, rw, 58, "Host PC / Browser", "USB Cable (CH340 / 16U2)\n9600 Baud UART\nWeb Serial / Python Bridge", C.purpleFill, C.purpleStroke, { titleSize: 8, subSize: 6.8, titleGap: 13 });
  box(doc, rx, cy + 98, rw, 58, "Optional Extension Tier", "5V Relay + Mini Pump (D7)\nAnalog pH / RS485 NPK\n(Future Modular Upgrade)", C.orangeFill, C.orangeStroke, { titleSize: 7.8, subSize: 6.6, titleGap: 13 });

  doubleArrow(doc, cx + cw - 5, cy + 62, rx, cy + 54, "USB", { color: C.purpleStroke, ly: -11 });
  arrow(doc, cx + cw - 5, cy + 114, rx, cy + 122, "Optional", { color: C.orangeStroke, dashed: true, ly: -11 });

  // Bottom wiring callout
  doc.fillColor(C.muted).font("Times-Italic").fontSize(7.2)
    .text("Note: Always wire the Soil Moisture Sensor AO (Analog Output) pin to A0; leaving DO connected outputs binary 0/1023 saturation.", x + 12, y + h - 18, { width: w - 24, align: "center" });
  doc.restore();
}

// Fig 3.3: DFD Level 0 (Context Diagram)
function drawDfdLevel0(doc, x, y, w, h) {
  const cy = y + h / 2 - 22;
  const cx = x + w / 2 - 58;
  box(doc, x + 14, cy - 22, 90, 42, "Plant Owner", "Gardener / Student\n(Web Browser)", C.purpleFill, C.purpleStroke);
  box(doc, x + 14, cy + 32, 90, 42, "Arduino Uno", "Soil Probe (A0)\nDHT11 (D2)", C.greenFill, C.greenStroke);
  box(doc, cx, cy - 4, 116, 62, "0.0 GreenSense\nSystem", "IoT Monitoring &\nAI Plant Care Platform", C.blueFill, C.blueStroke, { radius: 14, titleGap: 24 });
  box(doc, x + w - 106, cy - 22, 92, 42, "Gemini AI API", "gemini-3-flash-preview\nVision & Advice", C.orangeFill, C.orangeStroke);
  box(doc, x + w - 106, cy + 32, 92, 42, "Local Storage", "Garden Profiles &\nCalibration State", C.sageFill, C.sageStroke);

  arrow(doc, x + 104, cy - 8, cx, cy + 12, "Photo, Queries", { ly: -12 });
  arrow(doc, cx, cy + 26, x + 104, cy + 6, "Care & Alerts", { ly: 4 });
  arrow(doc, x + 104, cy + 50, cx, cy + 40, "JSON Telemetry", { ly: -11 });
  arrow(doc, cx + 116, cy + 12, x + w - 106, cy - 4, "Image + Sensor Prompt", { ly: -12 });
  arrow(doc, x + w - 106, cy + 10, cx + 116, cy + 24, "Structured JSON", { ly: 4 });
  doubleArrow(doc, cx + 116, cy + 42, x + w - 106, cy + 52, "Save/Load", { ly: -10 });
}

// Fig 3.4: DFD Level 1
function drawDfdLevel1(doc, x, y, w, h) {
  const pW = 104;
  const pH = 44;
  box(doc, x + 12, y + 18, 76, 36, "User / Camera", "Image & Chat", C.purpleFill, C.purpleStroke, { titleSize: 7.5 });
  box(doc, x + 12, y + 144, 76, 38, "Arduino Uno", "9600 Baud USB", C.greenFill, C.greenStroke, { titleSize: 7.5 });

  // Processes
  box(doc, x + 120, y + 14, pW, pH, "1.0 Plant Vision", "Base64 Encode &\n/api/recognize", C.orangeFill, C.orangeStroke, { radius: 8 });
  box(doc, x + 256, y + 14, pW, pH, "2.0 Disease Check", "Symptom Analysis &\n/api/check-disease", C.orangeFill, C.orangeStroke, { radius: 8 });
  box(doc, x + 120, y + 92, pW, pH, "3.0 Serial Ingest", "Web Serial / Bridge\n& 2-Pt Calibration", C.blueFill, C.blueStroke, { radius: 8 });
  box(doc, x + 256, y + 92, pW, pH, "4.0 AI Advisory", "Live Support &\nSensor Suggestions", C.orangeFill, C.orangeStroke, { radius: 8 });
  box(doc, x + 186, y + 164, 120, 42, "D1: Garden & Telemetry", "localStorage + Express\nliveTelemetryStore Map", C.sageFill, C.sageStroke, { radius: 2 });

  // Gemini external right
  box(doc, x + w - 66, y + 54, 56, 56, "Gemini\nAPI", "Vision &\nText LLM", C.orangeFill, C.orangeStroke, { titleSize: 7.5, subSize: 6.5, titleGap: 20 });

  // Arrows
  arrow(doc, x + 88, y + 36, x + 120, y + 36, "Image", { ly: -10 });
  arrow(doc, x + 88, y + 162, x + 120, y + 118, "JSON", { ly: -10 });
  arrow(doc, x + 224, y + 36, x + 256, y + 36, "Profile", { ly: -10 });
  arrow(doc, x + 224, y + 114, x + 256, y + 114, "Live Data", { ly: -10 });
  arrow(doc, x + 172, y + 136, x + 216, y + 164, "Store", { ly: -8 });
  arrow(doc, x + 286, y + 164, x + 308, y + 136, "Read", { ly: 2 });
  arrow(doc, x + 360, y + 36, x + w - 66, y + 66, "", {});
  arrow(doc, x + 360, y + 114, x + w - 66, y + 94, "", {});
}

// Fig 3.5: DFD Level 2 (Telemetry Ingestion & AI Advisory)
function drawDfdLevel2(doc, x, y, w, h) {
  const bw = 88;
  const bh = 46;
  const y1 = y + 22;
  const y2 = y + 110;
  box(doc, x + 14, y1, bw, bh, "3.1 UART Read", "SerialPort Reader\nLine Buffer Split", C.blueFill, C.blueStroke, { radius: 6 });
  box(doc, x + 122, y1, bw, bh, "3.2 Frame Parse", "JSON / Key-Value\nRegex Fallback", C.blueFill, C.blueStroke, { radius: 6 });
  box(doc, x + 230, y1, bw, bh, "3.3 Calibrate", "Dry/Wet Raw ADC\nClamp 0-100%", C.greenFill, C.greenStroke, { radius: 6 });
  box(doc, x + 338, y1, bw, bh, "3.4 Sync API", "POST /api/iot/\ntelemetry", C.orangeFill, C.orangeStroke, { radius: 6 });

  box(doc, x + 68, y2, 108, bh, "4.1 Prompt Builder", "Inject Moisture, Temp,\nRH + Plant Targets", C.orangeFill, C.orangeStroke, { radius: 6 });
  box(doc, x + 204, y2, 108, bh, "4.2 Gemini Inference", "gemini-3-flash-preview\nJSON Schema Output", C.orangeFill, C.orangeStroke, { radius: 6 });
  box(doc, x + 338, y2, bw, bh, "4.3 UI Render", "Alert Badges &\nChat Reply", C.purpleFill, C.purpleStroke, { radius: 6 });

  arrow(doc, x + 102, y1 + 23, x + 122, y1 + 23);
  arrow(doc, x + 210, y1 + 23, x + 230, y1 + 23);
  arrow(doc, x + 318, y1 + 23, x + 338, y1 + 23);
  // Route down from 3.4 to 4.1
  doc.save();
  doc.strokeColor("#3A4A3F").lineWidth(1.1);
  doc.moveTo(x + 382, y1 + bh).lineTo(x + 382, y1 + bh + 18).lineTo(x + 122, y1 + bh + 18).stroke();
  doc.restore();
  arrow(doc, x + 122, y1 + bh + 18, x + 122, y2, "Latest Packet", { lx: 38, ly: -12 });
  arrow(doc, x + 176, y2 + 23, x + 204, y2 + 23);
  arrow(doc, x + 312, y2 + 23, x + 338, y2 + 23);
}

// Fig 3.6: ER / Data Schema Model Diagram
function drawErDiagram(doc, x, y, w, h) {
  function entity(ex, ey, ew, eh, title, fields, fill, stroke) {
    doc.save();
    doc.rect(ex, ey, ew, 17).fillAndStroke(fill, stroke);
    doc.rect(ex, ey + 17, ew, eh - 17).fillAndStroke("#FFFFFF", stroke);
    doc.fillColor(C.ink).font("Times-Bold").fontSize(7.8).text(title, ex + 4, ey + 5, { width: ew - 8, align: "center" });
    doc.fillColor(C.ink).font("Courier").fontSize(6.4);
    fields.forEach((f, idx) => {
      doc.text(f, ex + 5, ey + 21 + idx * 10, { width: ew - 10 });
    });
    doc.restore();
  }

  entity(x + 14, y + 14, 128, 92, "GardenPlant (Client)", [
    "PK id: string",
    "   customName: string",
    "   image: base64",
    "   addedAt: timestamp",
    "   lastWatered: number",
    "FK plantInfo: PlantInfo",
    "FK telemetry: IoTTelemetry",
  ], C.purpleFill, C.purpleStroke);

  entity(x + 162, y + 14, 128, 92, "PlantInfo (Gemini)", [
    "   isPlant: boolean",
    "   commonName: string",
    "   scientificName: string",
    "   family: string",
    "   care: CareGuide",
    "   sensorTargets: Targets",
    "   diseaseForecast: Report",
  ], C.orangeFill, C.orangeStroke);

  entity(x + 310, y + 14, 118, 92, "LiveHardwarePacket", [
    "PK plantId: string",
    "   deviceId: string",
    "   timestamp: number",
    "   connected: boolean",
    "   moisture: 0..100",
    "   temperature: °C",
    "   humidity: 0..100",
  ], C.greenFill, C.greenStroke);

  entity(x + 56, y + 124, 146, 74, "AISuggestionItem", [
    "PK id: string",
    "   type: warning|optimal|action",
    "   category: moisture|temp|hum",
    "   title: string",
    "   message: string",
  ], C.blueFill, C.blueStroke);

  entity(x + 236, y + 124, 152, 74, "LiveSupportMessage", [
    "PK id: string",
    "   sender: user|ai",
    "   text: string",
    "   timestamp: number",
    "   sensorSnapshot: object",
  ], C.sageFill, C.sageStroke);

  // Relationships
  arrow(doc, x + 142, y + 54, x + 162, y + 54, "1:1", { ly: -10 });
  arrow(doc, x + 290, y + 54, x + 310, y + 54, "targets", { ly: -10 });
  arrow(doc, x + 84, y + 106, x + 114, y + 124, "1:N", { lx: -12, ly: -5 });
  arrow(doc, x + 126, y + 106, x + 264, y + 124, "1:N", { lx: 18, ly: -10 });
}

// Fig 3.7: Sequence Diagram
function drawSequenceDiagram(doc, x, y, w, h) {
  const cols = [
    ["Arduino Uno", C.greenFill, C.greenStroke],
    ["Browser UI", C.purpleFill, C.purpleStroke],
    ["Express API", C.blueFill, C.blueStroke],
    ["Gemini 3 Flash", C.orangeFill, C.orangeStroke],
  ];
  const colW = (w - 24) / 4;
  const xs = cols.map((_, i) => x + 12 + i * colW + colW / 2);

  cols.forEach(([name, fill, stroke], i) => {
    box(doc, xs[i] - 44, y + 10, 88, 24, name, "", fill, stroke, { titleSize: 7.8 });
    doc.save();
    doc.strokeColor("#8A9A8C").lineWidth(0.8).dash(3, { space: 3 });
    doc.moveTo(xs[i], y + 34).lineTo(xs[i], y + h - 12).stroke();
    doc.undash();
    doc.restore();
  });

  const msgs = [
    [1, 0, "1. Web Serial open (9600, DTR/RTS)", 54],
    [0, 1, "2. Stream JSON {moisture,raw,temp,hum}", 78],
    [1, 1, "3. Apply Dry/Wet ADC Calibration", 100],
    [1, 2, "4. POST /api/iot/telemetry", 122],
    [2, 1, "5. 200 OK (Cached Packet)", 142],
    [1, 2, "6. POST /api/ai/live-support (+sensors)", 166],
    [2, 3, "7. generateContent(prompt + live values)", 188],
    [3, 2, "8. Grounded Botanical Advice", 206],
    [2, 1, "9. Render Reply & Alert Cards", 222],
  ];

  msgs.forEach(([from, to, lbl, dy]) => {
    const py = y + dy;
    if (from === to) {
      doc.save();
      doc.strokeColor(C.purpleStroke).lineWidth(1);
      doc.moveTo(xs[from], py - 5).lineTo(xs[from] + 22, py - 5).lineTo(xs[from] + 22, py + 5).lineTo(xs[from], py + 5).stroke();
      doc.fillColor(C.ink).font("Times-Roman").fontSize(6.8).text(lbl, xs[from] + 26, py - 4);
      doc.restore();
    } else {
      arrow(doc, xs[from], py, xs[to], py, "", { color: from < to ? "#1C4587" : "#38761D", dashed: from > to });
      const lx = Math.min(xs[from], xs[to]) + 4;
      const lw = Math.abs(xs[to] - xs[from]) - 8;
      doc.fillColor(C.ink).font("Times-Roman").fontSize(6.7)
        .text(lbl, lx, py - 10, { width: lw, align: "center" });
    }
  });
}

// Fig 4.1: Arduino Firmware Flowchart
function drawFirmwareFlowchart(doc, x, y, w, h) {
  const cx = x + w / 2;
  const bw = 160;
  const steps = [
    ["START: Serial.begin(9600), dht.begin()", C.greenFill, C.greenStroke, 14, 22, 11],
    ["Wait 2000 ms (DHT11 Minimum Sampling Period)", C.blueFill, C.blueStroke, 46, 22, 3],
    ["Read Pin A0 5x (20 ms apart) & Compute Mean raw", C.blueFill, C.blueStroke, 78, 22, 3],
    ["Map raw [DRY=1023..WET=300] -> moisture (0-100%)", C.sageFill, C.sageStroke, 110, 22, 3],
    ["Read DHT11 temp (°C) & humidity (%) on Pin D2", C.blueFill, C.blueStroke, 142, 22, 3],
    ["isnan(t)||isnan(h)? Emit moisture-only or full JSON", C.orangeFill, C.orangeStroke, 174, 26, 3],
  ];

  steps.forEach(([txt, fill, stroke, dy, sh, rad], i) => {
    box(doc, cx - bw / 2 - 20, y + dy, bw + 40, sh, txt, "", fill, stroke, { radius: rad, titleSize: 7.4 });
    if (i < steps.length - 1) {
      arrow(doc, cx, y + dy + sh, cx, y + steps[i + 1][3]);
    }
  });

  // Loop back line on the left
  const lx = cx - bw / 2 - 44;
  doc.save();
  doc.strokeColor(C.greenStroke).lineWidth(1.1);
  doc.moveTo(cx - bw / 2 - 20, y + 187).lineTo(lx, y + 187).lineTo(lx, y + 57).stroke();
  doc.restore();
  arrow(doc, lx, y + 57, cx - bw / 2 - 20, y + 57, "Loop", { color: C.greenStroke, lx: -10, ly: -12 });
}

// Fig 5.1: GreenSense Web Dashboard Wireframe
function drawDashboardWireframe(doc, x, y, w, h) {
  const pad = 12;
  const ux = x + pad;
  const uy = y + pad;
  const uw = w - pad * 2;
  const uh = h - pad * 2;

  doc.save();
  doc.roundedRect(ux, uy, uw, uh, 5).fillAndStroke("#FAFBF9", C.grayStroke);
  // Header bar
  doc.roundedRect(ux + 6, uy + 6, uw - 12, 26, 3).fillAndStroke("#2D3A31", "#2D3A31");
  doc.fillColor("#FFFFFF").font("Times-Bold").fontSize(8.5).text("GreenSense — AI Botanical & IoT Plant Hub", ux + 14, uy + 14);
  doc.roundedRect(ux + uw - 145, uy + 11, 62, 16, 8).fill("#4A7C59");
  doc.roundedRect(ux + uw - 77, uy + 11, 62, 16, 8).fill("#FFFFFF");
  doc.fillColor("#FFFFFF").font("Times-Bold").fontSize(6.6).text("Identify Plant", ux + uw - 145, uy + 16, { width: 62, align: "center" });
  doc.fillColor("#2D3A31").text("My Garden", ux + uw - 77, uy + 16, { width: 62, align: "center" });

  // USB bar
  doc.roundedRect(ux + 6, uy + 38, uw - 12, 24, 3).fillAndStroke(C.mintFill, C.sageStroke);
  doc.fillColor(C.ink).font("Times-Bold").fontSize(7.2).text("Arduino Uno Live USB: CONNECTED (9600 baud)   |   Calibrate Dry (1012)   |   Calibrate Wet (315)", ux + 14, uy + 47);

  // 3 Live Sensor Cards
  const cw = (uw - 24) / 3;
  const cards = [
    ["Soil Moisture (A0)", "58%", "Target: 40-65% | Raw: 582", C.greenFill, C.greenStroke],
    ["Temperature (DHT11)", "26.4 °C", "Target: 18-28 °C | Optimal", C.orangeFill, C.orangeStroke],
    ["Humidity (DHT11)", "62%", "Target: 45-75% | Optimal", C.blueFill, C.blueStroke],
  ];
  cards.forEach(([t, v, s, fill, stroke], i) => {
    const cx = ux + 6 + i * (cw + 6);
    doc.roundedRect(cx, uy + 68, cw, 50, 4).fillAndStroke(fill, stroke);
    doc.fillColor(C.ink).font("Times-Bold").fontSize(7.4).text(t, cx + 6, uy + 74);
    doc.font("Times-Bold").fontSize(13).text(v, cx + 6, uy + 86);
    doc.font("Times-Roman").fontSize(6.4).fillColor(C.muted).text(s, cx + 6, uy + 104);
  });

  // Bottom split: AI Suggestions + Live Botanical Support Chat
  const bw = (uw - 18) / 2;
  doc.roundedRect(ux + 6, uy + 124, bw, 60, 4).fillAndStroke("#FFFFFF", C.sageStroke);
  doc.fillColor(C.ink).font("Times-Bold").fontSize(7.4).text("AI Sensor Suggestions (Gemini 3 Flash)", ux + 12, uy + 130);
  doc.font("Times-Roman").fontSize(6.5).fillColor(C.muted)
    .text("• Moisture (58%) is well balanced; hold watering for 24h.\n• Ambient 26.4 °C is ideal for tropical foliage growth.\n• Humidity at 62% prevents leaf-tip browning.", ux + 12, uy + 143, { width: bw - 12 });

  doc.roundedRect(ux + 12 + bw, uy + 124, bw, 60, 4).fillAndStroke("#FFFFFF", C.purpleStroke);
  doc.fillColor(C.ink).font("Times-Bold").fontSize(7.4).text("Live Botanical AI Support Chat", ux + 18 + bw, uy + 130);
  doc.font("Times-Roman").fontSize(6.5).fillColor(C.muted)
    .text("User: Should I mist the leaves today?\nAI: With live DHT11 humidity at 62% and moisture at 58%, misting is unnecessary today. Maintain indirect light.", ux + 18 + bw, uy + 143, { width: bw - 12 });
  doc.restore();
}

// Fig 6.1: ADC Calibration Curve (Bench Data)
function drawAdcCalibrationChart(doc, x, y, w, h) {
  const gx = x + 46;
  const gy = y + 22;
  const gw = w - 70;
  const gh = h - 56;

  doc.save();
  doc.strokeColor(C.ink).lineWidth(1).moveTo(gx, gy).lineTo(gx, gy + gh).lineTo(gx + gw, gy + gh).stroke();

  // Horizontal grid
  for (let i = 0; i <= 5; i++) {
    const val = i * 20;
    const py = gy + gh - (i * gh) / 5;
    doc.strokeColor("#E4ECE3").lineWidth(0.5).moveTo(gx, py).lineTo(gx + gw, py).stroke();
    doc.fillColor(C.muted).font("Times-Roman").fontSize(7).text(`${val}%`, gx - 30, py - 3, { width: 25, align: "right" });
  }
  // X-axis raw ADC (300 to 1050)
  const xTicks = [300, 450, 600, 750, 900, 1050];
  xTicks.forEach((adc) => {
    const px = gx + ((adc - 300) / 750) * gw;
    doc.strokeColor("#E4ECE3").lineWidth(0.5).moveTo(px, gy).lineTo(px, gy + gh).stroke();
    doc.fillColor(C.muted).font("Times-Roman").fontSize(7).text(String(adc), px - 14, gy + gh + 4, { width: 28, align: "center" });
  });

  doc.fillColor(C.ink).font("Times-Bold").fontSize(7.5)
    .text("Raw 10-bit Arduino Uno ADC Reading (Pin A0)", gx, gy + gh + 16, { width: gw, align: "center" });

  // Uncalibrated linear fit (dashed)
  doc.strokeColor(C.orangeStroke).lineWidth(1.2).dash(4, { space: 3 });
  const x0 = gx + ((1023 - 300) / 750) * gw;
  const x1 = gx + ((300 - 300) / 750) * gw;
  doc.moveTo(x1, gy).lineTo(x0, gy + gh).stroke();
  doc.undash();

  // Calibrated bench points (Two-point DRY=1012, WET=315)
  const benchPts = [
    [1012, 0, "Dry Air (0%)"],
    [820, 28, "Dry Soil (28%)"],
    [605, 58, "Damp Soil (58%)"],
    [435, 83, "Wet Soil (83%)"],
    [315, 100, "Water (100%)"],
  ];
  doc.strokeColor(C.greenStroke).lineWidth(2);
  benchPts.forEach(([adc, pct], i) => {
    const px = gx + ((adc - 300) / 750) * gw;
    const py = gy + gh - (pct / 100) * gh;
    if (i === 0) doc.moveTo(px, py);
    else doc.lineTo(px, py);
  });
  doc.stroke();
  benchPts.forEach(([adc, pct, lbl]) => {
    const px = gx + ((adc - 300) / 750) * gw;
    const py = gy + gh - (pct / 100) * gh;
    doc.circle(px, py, 3).fill(C.greenStroke);
    doc.fillColor(C.ink).font("Times-Roman").fontSize(6.5).text(lbl, px - 28, py - 11, { width: 58, align: "center" });
  });

  // Legend
  doc.rect(gx + gw - 148, gy + 6, 142, 30).fillAndStroke("#FFFFFF", C.grayStroke);
  doc.strokeColor(C.greenStroke).lineWidth(2).moveTo(gx + gw - 142, gy + 15).lineTo(gx + gw - 122, gy + 15).stroke();
  doc.fillColor(C.ink).font("Times-Roman").fontSize(6.8).text("Two-Point Calibrated", gx + gw - 118, gy + 12);
  doc.strokeColor(C.orangeStroke).lineWidth(1.2).dash(3, { space: 2 }).moveTo(gx + gw - 142, gy + 27).lineTo(gx + gw - 122, gy + 27).stroke();
  doc.undash();
  doc.fillColor(C.ink).text("Default 1023-300 Map", gx + gw - 118, gy + 24);
  doc.restore();
}

// Fig 6.2: 24-Hour Temperature & Humidity Dual-Axis Bench Log
function draw24hTempHumChart(doc, x, y, w, h) {
  const gx = x + 42;
  const gy = y + 26;
  const gw = w - 84;
  const gh = h - 62;

  const hours = [0, 3, 6, 9, 12, 15, 18, 21, 24];
  const temps = [23.2, 22.6, 22.1, 24.5, 27.4, 28.9, 27.2, 25.4, 23.8];
  const hums = [68, 70, 72, 65, 56, 52, 57, 62, 66];

  doc.save();
  // Axes
  doc.strokeColor(C.ink).lineWidth(1);
  doc.moveTo(gx, gy).lineTo(gx, gy + gh).lineTo(gx + gw, gy + gh).lineTo(gx + gw, gy).stroke();

  // Left axis (Temp 18..34 °C)
  [18, 22, 26, 30, 34].forEach((t, i) => {
    const py = gy + gh - (i * gh) / 4;
    doc.strokeColor("#E6EDE5").lineWidth(0.5).moveTo(gx, py).lineTo(gx + gw, py).stroke();
    doc.fillColor(C.orangeStroke).font("Times-Roman").fontSize(6.8).text(`${t}°C`, gx - 32, py - 3, { width: 28, align: "right" });
  });
  // Right axis (RH 40..80%)
  [40, 50, 60, 70, 80].forEach((rh, i) => {
    const py = gy + gh - (i * gh) / 4;
    doc.fillColor(C.blueStroke).font("Times-Roman").fontSize(6.8).text(`${rh}%`, gx + gw + 4, py - 3, { width: 28 });
  });
  // X-axis hours
  hours.forEach((hr, i) => {
    const px = gx + (i * gw) / (hours.length - 1);
    doc.fillColor(C.muted).font("Times-Roman").fontSize(6.8).text(`${String(hr).padStart(2, "0")}:00`, px - 13, gy + gh + 4, { width: 26, align: "center" });
  });
  doc.fillColor(C.ink).font("Times-Bold").fontSize(7.5)
    .text("Elapsed Time of Day (24-Hour Indoor Bench Run, Faridabad)", gx, gy + gh + 16, { width: gw, align: "center" });

  // Plot Temperature
  doc.strokeColor(C.orangeStroke).lineWidth(1.8);
  temps.forEach((t, i) => {
    const px = gx + (i * gw) / (temps.length - 1);
    const py = gy + gh - ((t - 18) / 16) * gh;
    if (i === 0) doc.moveTo(px, py);
    else doc.lineTo(px, py);
  });
  doc.stroke();
  temps.forEach((t, i) => {
    const px = gx + (i * gw) / (temps.length - 1);
    const py = gy + gh - ((t - 18) / 16) * gh;
    doc.circle(px, py, 2.5).fill(C.orangeStroke);
  });

  // Plot Humidity
  doc.strokeColor(C.blueStroke).lineWidth(1.8);
  hums.forEach((rh, i) => {
    const px = gx + (i * gw) / (hums.length - 1);
    const py = gy + gh - ((rh - 40) / 40) * gh;
    if (i === 0) doc.moveTo(px, py);
    else doc.lineTo(px, py);
  });
  doc.stroke();
  hums.forEach((rh, i) => {
    const px = gx + (i * gw) / (hums.length - 1);
    const py = gy + gh - ((rh - 40) / 40) * gh;
    doc.rect(px - 2.2, py - 2.2, 4.4, 4.4).fill(C.blueStroke);
  });

  // Top legend
  doc.strokeColor(C.orangeStroke).lineWidth(2).moveTo(gx + 35, y + 12).lineTo(gx + 55, y + 12).stroke();
  doc.fillColor(C.ink).font("Times-Bold").fontSize(7).text("Temperature (°C, Left Axis)", gx + 60, y + 9);
  doc.strokeColor(C.blueStroke).lineWidth(2).moveTo(gx + 195, y + 12).lineTo(gx + 215, y + 12).stroke();
  doc.fillColor(C.ink).font("Times-Bold").fontSize(7).text("Relative Humidity (%, Right Axis)", gx + 220, y + 9);
  doc.restore();
}

// Fig 6.3: 7-Day Potted Plant Soil Moisture Drying & Re-Watering Curve
function draw7DayMoistureChart(doc, x, y, w, h) {
  const gx = x + 42;
  const gy = y + 22;
  const gw = w - 64;
  const gh = h - 56;

  // Shaded optimal band (40% - 65%)
  const yOptTop = gy + gh - (65 / 100) * gh;
  const yOptBot = gy + gh - (40 / 100) * gh;
  doc.save();
  doc.rect(gx, yOptTop, gw, yOptBot - yOptTop).fill("#EBF5E8");

  // Axes
  doc.strokeColor(C.ink).lineWidth(1).moveTo(gx, gy).lineTo(gx, gy + gh).lineTo(gx + gw, gy + gh).stroke();

  // Y grid
  [0, 20, 40, 60, 80, 100].forEach((m) => {
    const py = gy + gh - (m / 100) * gh;
    doc.strokeColor("#DFE8DE").lineWidth(0.5).moveTo(gx, py).lineTo(gx + gw, py).stroke();
    doc.fillColor(C.muted).font("Times-Roman").fontSize(6.8).text(`${m}%`, gx - 30, py - 3, { width: 25, align: "right" });
  });

  // Threshold dashed line at 35%
  const yThresh = gy + gh - (35 / 100) * gh;
  doc.strokeColor(C.red).lineWidth(1).dash(4, { space: 3 }).moveTo(gx, yThresh).lineTo(gx + gw, yThresh).stroke();
  doc.undash();
  doc.fillColor(C.red).font("Times-Italic").fontSize(6.5).text("Alert Threshold (35%)", gx + gw - 74, yThresh + 2);

  // 7-day data (half-day intervals = 15 points, watered on Day 3.5 and Day 6.5)
  const pts = [
    [0, 72], [0.5, 66], [1, 61], [1.5, 55], [2, 49], [2.5, 43], [3, 37],
    [3.3, 32], [3.5, 74], [4, 67], [4.5, 60], [5, 53], [5.5, 46], [6, 39],
    [6.3, 33], [6.5, 75], [7, 68],
  ];
  for (let d = 0; d <= 7; d++) {
    const px = gx + (d / 7) * gw;
    doc.fillColor(C.muted).font("Times-Roman").fontSize(6.8).text(`Day ${d}`, px - 12, gy + gh + 4, { width: 24, align: "center" });
  }
  doc.fillColor(C.ink).font("Times-Bold").fontSize(7.5)
    .text("Observation Window (Days) — Potted Money Plant (Epipremnum aureum)", gx, gy + gh + 16, { width: gw, align: "center" });

  doc.strokeColor(C.greenStroke).lineWidth(1.8);
  pts.forEach(([day, m], i) => {
    const px = gx + (day / 7) * gw;
    const py = gy + gh - (m / 100) * gh;
    if (i === 0) doc.moveTo(px, py);
    else doc.lineTo(px, py);
  });
  doc.stroke();
  pts.forEach(([day, m]) => {
    const px = gx + (day / 7) * gw;
    const py = gy + gh - (m / 100) * gh;
    doc.circle(px, py, 2.2).fill(C.greenStroke);
  });

  // Watering annotations
  const w1x = gx + (3.5 / 7) * gw;
  const w2x = gx + (6.5 / 7) * gw;
  doc.fillColor(C.blueStroke).font("Times-Bold").fontSize(6.6)
    .text("Watered (250 ml)", w1x - 24, gy + 12)
    .text("Watered (250 ml)", w2x - 36, gy + 12);

  doc.fillColor(C.greenStroke).font("Times-Italic").fontSize(6.5)
    .text("Target Optimal Band (40-65%)", gx + 8, yOptTop + 3);
  doc.restore();
}
