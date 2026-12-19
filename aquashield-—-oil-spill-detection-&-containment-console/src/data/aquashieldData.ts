export type TabId = 'simulation' | 'hardware' | 'firmware' | 'bom' | 'audit';

export interface TabHeading {
  id: TabId;
  navLabel: string;
  title: string;
  subtitle: string;
}

export const headings: Record<TabId, TabHeading> = {
  simulation: {
    id: 'simulation',
    navLabel: 'Simulation',
    title: 'Live Spill & Containment Simulation',
    subtitle:
      'Click the harbor basin to inject oil, inspect #pipe-flow dynamics, and verify automated boom deployment and cleanup hysteresis.',
  },
  hardware: {
    id: 'hardware',
    navLabel: 'Hardware & Pinout',
    title: 'ESP32 Hardware & Pinout Explorer',
    subtitle:
      'Verified 38-pin DevKit V1 wiring map with strapping-pin safety and 3.3V logic level protection.',
  },
  firmware: {
    id: 'firmware',
    navLabel: 'ESP32 Firmware',
    title: 'Verified ESP32 Arduino Firmware (.ino)',
    subtitle:
      'Configure thresholds, inspect the dual-sensor HC-SR04 + ADC sketch, and download AquaShield.ino safely.',
  },
  bom: {
    id: 'bom',
    navLabel: 'Bill of Materials',
    title: 'Prototype Bill of Materials',
    subtitle:
      'Complete component inventory synchronized with the ESP32 pinout and .ino firmware.',
  },
  audit: {
    id: 'audit',
    navLabel: 'Audit Report',
    title: 'Engineering Audit & Verification Log',
    subtitle:
      'Resolution summary for hardware strapping pins, ultrasonic integration, simulation edge cases, and download stability.',
  },
};

export type PinDomId = 'pin-oil' | 'pin-ultra' | 'pin-servo' | 'pin-alarm';

export interface PinSpec {
  id: PinDomId;
  name: string;
  component: string;
  gpio: string;
  signalType: string;
  voltage: string;
  summary: string;
  wiringNote: string;
  safetyNote: string;
  accentHex: string;
}

export const PINOUT_SPECS: Record<PinDomId, PinSpec> = {
  'pin-oil': {
    id: 'pin-oil',
    name: 'Optical / Turbidity Oil Sensor',
    component: 'Analog Hydrocarbon & Turbidity Probe',
    gpio: 'GPIO 34 (ADC1_CH6)',
    signalType: 'Analog Input (12-bit ADC, 0–4095)',
    voltage: '3.3V VCC · 0–3.3V Analog Out',
    summary:
      'Samples surface light attenuation and refractive oil film scatter at 10 Hz. Triggers alert at ADC >= 1800 and clears below 900.',
    wiringNote:
      'Connect AOUT to GPIO 34 (input-only ADC1 channel so Wi-Fi never interferes with analog readings).',
    safetyNote:
      'If sensor module outputs up to 5V, place a 10kΩ / 20kΩ resistive divider before GPIO 34 to clamp peak input below 3.3V.',
    accentHex: '#f59e0b',
  },
  'pin-ultra': {
    id: 'pin-ultra',
    name: 'HC-SR04 Ultrasonic Surface Sensor',
    component: 'HC-SR04 Ultrasonic Rangefinder',
    gpio: 'GPIO 5 (TRIG) · GPIO 18 (ECHO)',
    signalType: 'Digital Pulse Trigger & Echo Timing',
    voltage: '5V VIN Supply · 3.3V Clamped ECHO',
    summary:
      'Measures distance to the water/oil interface to detect sudden slick thickness swell, floating debris, or containment basin surge.',
    wiringNote:
      'TRIG connects directly to GPIO 5 (3.3V HIGH exceeds HC-SR04 2.0V threshold). ECHO passes through a 1kΩ + 2kΩ divider to GPIO 18.',
    safetyNote:
      'Never feed raw 5V HC-SR04 ECHO directly into GPIO 18; the 1kΩ/2kΩ voltage divider reduces 5V down to a safe 3.33V.',
    accentHex: '#06b6d4',
  },
  'pin-servo': {
    id: 'pin-servo',
    name: 'Containment Boom Servo Actuator',
    component: 'MG995 / SG90 High-Torque Servo',
    gpio: 'GPIO 13 (LEDC PWM 50 Hz)',
    signalType: '50 Hz PWM (500–2400 µs pulse width)',
    voltage: 'External 5V–6V Rail · Shared GND',
    summary:
      'Rotates the floating containment boom arm from 0° (retracted harbor berth) to 90° (full perimeter lock around oil slick).',
    wiringNote:
      'Signal wire to GPIO 13 via ESP32Servo (500 µs = 0°, 2400 µs = 180°). Power V+ from external 5V 2A supply, not ESP32 3.3V regulator.',
    safetyNote:
      'Always tie external 5V supply GND to ESP32 GND and place a 470 µF decoupling capacitor across the servo power rails.',
    accentHex: '#10b981',
  },
  'pin-alarm': {
    id: 'pin-alarm',
    name: 'Acoustic Spill Alarm Buzzer',
    component: 'Passive Piezo / Active 3.3V Buzzer',
    gpio: 'GPIO 26 (or GPIO 27) — Safe Non-Strapping',
    signalType: '2250 Hz Square Wave via tone() / LEDC',
    voltage: '3.3V Logic Drive (12 mA max)',
    summary:
      'Drives a 2250 Hz acoustic alert during active spills. Using tone() ensures compatibility with both passive piezo elements and active buzzers.',
    wiringNote:
      'Connect positive buzzer terminal to GPIO 26 (or GPIO 27) and negative terminal to GND (use a 100Ω series resistor or NPN transistor for high-current buzzers).',
    safetyNote:
      'CRITICAL FIX: Avoid GPIO 12 (MTDI strapping pin). Pulling GPIO 12 HIGH at boot changes flash voltage to 1.8V and causes ESP32 boot failures.',
    accentHex: '#ef4444',
  },
};

export interface BomItem {
  id: string;
  part: string;
  category: 'Compute' | 'Sensors' | 'Actuators' | 'Power & Mechanical';
  gpioRef: string;
  qty: number;
  unitCostInr: number;
  unitCostUsd: number;
  notes: string;
}

export const BOM_PRICE_META = {
  asOf: 'November 20, 2026',
  usdToInr: 92.65,
  inrSource: 'Robu.in / Quartz Components / ElectronicsComp (incl. GST)',
  usdSource: 'Amazon US / North American Hobby Retail',
};

export const INITIAL_BOM_ITEMS: BomItem[] = [
  {
    id: 'esp32',
    part: 'ESP32 DevKit V1 (38-Pin WROOM-32)',
    category: 'Compute',
    gpioRef: 'Main MCU',
    qty: 1,
    unitCostInr: 389,
    unitCostUsd: 6.5,
    notes: 'Dual-core 240 MHz MCU with ADC1 & hardware LEDC PWM (Nov 2026: ₹300–₹450 IN / $5–$9 US).',
  },
  {
    id: 'oil-sensor',
    part: 'TS-300B Optical Turbidity / Oil Film Sensor Module',
    category: 'Sensors',
    gpioRef: 'GPIO 34 (ADC1)',
    qty: 1,
    unitCostInr: 549,
    unitCostUsd: 11.9,
    notes: 'Analog output mapped 0–4095 for hydrocarbon sheen detection (Nov 2026: ₹450–₹850 IN / $10–$16 US).',
  },
  {
    id: 'hcsr04',
    part: 'HC-SR04 Ultrasonic Distance Sensor',
    category: 'Sensors',
    gpioRef: 'GPIO 5 / GPIO 18',
    qty: 1,
    unitCostInr: 75,
    unitCostUsd: 1.65,
    notes: 'Matches Tab 2 & firmware readUltrasonicCm() loop check (Nov 2026: ₹65–₹80 IN / $1–$2 US).',
  },
  {
    id: 'divider',
    part: '1kΩ & 2kΩ Resistor Pack (1/4W Metal Film)',
    category: 'Sensors',
    gpioRef: 'GPIO 18 ECHO',
    qty: 2,
    unitCostInr: 10,
    unitCostUsd: 0.25,
    notes: 'Steps down 5V HC-SR04 ECHO pulse to safe 3.33V logic.',
  },
  {
    id: 'servo',
    part: 'MG995 Metal-Gear Servo (180° TowerPro Standard)',
    category: 'Actuators',
    gpioRef: 'GPIO 13 (PWM)',
    qty: 1,
    unitCostInr: 349,
    unitCostUsd: 7.5,
    notes: 'Configured at 50 Hz, 500–2400 µs via ESP32Servo (Nov 2026: ₹349 Robu IN / $6–$10 US).',
  },
  {
    id: 'buzzer',
    part: 'Piezo / Active 3.3V–5V Buzzer Module',
    category: 'Actuators',
    gpioRef: 'GPIO 26 (or 27)',
    qty: 1,
    unitCostInr: 29,
    unitCostUsd: 0.95,
    notes: 'Moved off GPIO 12 strapping pin; driven via 2250 Hz tone() (Nov 2026: ₹15–₹40 IN).',
  },
  {
    id: 'boom',
    part: 'EVA Foam Boom Arm + 3D Printed Pivot Bracket',
    category: 'Power & Mechanical',
    gpioRef: 'Servo Coupler',
    qty: 1,
    unitCostInr: 165,
    unitCostUsd: 3.5,
    notes: 'Floating hydrophobic containment barrier + local PLA bracket print.',
  },
  {
    id: 'psu',
    part: '5V 2A SMPS Adapter + 470µF Cap + Jumper Set',
    category: 'Power & Mechanical',
    gpioRef: 'VIN / GND Rail',
    qty: 1,
    unitCostInr: 245,
    unitCostUsd: 6.9,
    notes: 'Prevents servo brownout resets on ESP32 3.3V regulator (Adapter ₹130–₹250 IN + passives).',
  },
];

export interface FirmwareConfig {
  buzzerPin: 26 | 27;
  adcTrigger: number;
  adcClean: number;
  ultraAnomalyCm: number;
  servoMinUs: number;
  servoMaxUs: number;
  autoRetract: boolean;
}

export function generateInoSketch(cfg: FirmwareConfig): string {
  return `/*
 * AquaShield ESP32 Oil Spill Detection & Containment Firmware
 * Audited Hardware Configuration:
 *  - Oil / Turbidity Sensor (Analog) : GPIO 34 (ADC1_CH6)
 *  - HC-SR04 Ultrasonic TRIG / ECHO  : GPIO 5 (TRIG), GPIO 18 (ECHO via 1k/2k divider)
 *  - Containment Boom Servo          : GPIO 13 (50Hz PWM, ${cfg.servoMinUs}-${cfg.servoMaxUs} us)
 *  - Acoustic Alarm Buzzer           : GPIO ${cfg.buzzerPin} (Safe non-strapping pin; avoids GPIO 12)
 */

#include <Arduino.h>
#include <ESP32Servo.h>

// --- Verified Pin Definitions ---
constexpr int OIL_SENSOR_PIN = 34; // ADC1 input-only (Wi-Fi safe)
constexpr int ULTRA_TRIG_PIN = 5;  // HC-SR04 Trigger
constexpr int ULTRA_ECHO_PIN = 18; // HC-SR04 Echo (3.3V clamped)
constexpr int SERVO_PIN      = 13; // Containment boom actuator
constexpr int BUZZER_PIN     = ${cfg.buzzerPin}; // Safe GPIO (avoids GPIO 12 MTDI strapping pin)

// --- Calibration & Hysteresis Thresholds ---
constexpr int   ADC_TRIGGER_THRESHOLD = ${cfg.adcTrigger}; // Spill detected
constexpr int   ADC_CLEAN_THRESHOLD   = ${cfg.adcClean}; // Clean water hysteresis (< ${cfg.adcClean})
constexpr float ULTRA_ANOMALY_CM      = ${cfg.ultraAnomalyCm.toFixed(1)}; // Surface swell / oil slick anomaly
constexpr int   BUZZER_FREQ_HZ        = 2250; // Drives both passive piezo & active buzzers

constexpr int BOOM_RETRACT_DEG = 0;
constexpr int BOOM_DEPLOY_DEG  = 90;

Servo boomServo;
bool deployed = false;
bool alarmActive = false;

// Read HC-SR04 Ultrasonic distance in centimeters (timeout 25 ms ~ 4.3 m max)
float readUltrasonicCm() {
  digitalWrite(ULTRA_TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(ULTRA_TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(ULTRA_TRIG_PIN, LOW);

  long durationUs = pulseIn(ULTRA_ECHO_PIN, HIGH, 25000);
  if (durationUs == 0) {
    return 999.0f; // Out of range / echo timeout
  }
  return (durationUs * 0.0343f) * 0.5f;
}

void setup() {
  Serial.begin(115200);
  delay(200);

  pinMode(OIL_SENSOR_PIN, INPUT);
  pinMode(ULTRA_TRIG_PIN, OUTPUT);
  pinMode(ULTRA_ECHO_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(ULTRA_TRIG_PIN, LOW);
  noTone(BUZZER_PIN);

  // ESP32Servo best practice for SG90 / MG995
  ESP32PWM::allocateTimer(0);
  boomServo.setPeriodHertz(50);
  boomServo.attach(SERVO_PIN, ${cfg.servoMinUs}, ${cfg.servoMaxUs});
  boomServo.write(BOOM_RETRACT_DEG);

  Serial.println("[AquaShield] System initialized. Monitoring ADC + HC-SR04...");
}

void loop() {
  const int adcVal = analogRead(OIL_SENSOR_PIN);
  const float distCm = readUltrasonicCm();

  const bool oilDetected = (adcVal >= ADC_TRIGGER_THRESHOLD);
  const bool ultraAnomaly = (distCm > 0.5f && distCm <= ULTRA_ANOMALY_CM);

  if ((oilDetected || ultraAnomaly) && (!deployed || !alarmActive)) {
    deployed = true;
    alarmActive = true;
    boomServo.write(BOOM_DEPLOY_DEG);
    // tone() drives passive piezo buzzers and also vibrates active buzzers cleanly
    tone(BUZZER_PIN, BUZZER_FREQ_HZ);

    Serial.printf("[ALERT] Spill detected (ADC=%d, Ultra=%.1f cm). Boom DEPLOYED (%d deg).\\n",
                  adcVal, distCm, BOOM_DEPLOY_DEG);
  } else if (deployed && adcVal < ADC_CLEAN_THRESHOLD && !ultraAnomaly) {
    ${
      cfg.autoRetract
        ? `// Hysteresis clean check: retract boom once water returns below clean threshold
    deployed = false;
    alarmActive = false;
    boomServo.write(BOOM_RETRACT_DEG);
    noTone(BUZZER_PIN);
    Serial.printf("[CLEAN] Water nominal (ADC=%d < %d, Ultra=%.1f cm). CLEAN - Boom retracted.\\n",
                  adcVal, ADC_CLEAN_THRESHOLD, distCm);`
        : `// Auto-retract disabled: keep boom deployed until manual reset, silence alarm when clean
    alarmActive = false;
    noTone(BUZZER_PIN);
    Serial.printf("[CLEAN] Water clean (ADC=%d < %d). Awaiting manual boom retraction.\\n",
                  adcVal, ADC_CLEAN_THRESHOLD);`
    }
  } else {
    Serial.printf("[TELEMETRY] ADC=%d | Ultra=%.1f cm | Boom=%s\\n",
                  adcVal, distCm, deployed ? "DEPLOYED" : "RETRACTED");
  }

  delay(250);
}
`;
}

export interface AuditRecord {
  id: string;
  area: 'Hardware' | 'Firmware' | 'Simulation' | 'UX & Browser';
  title: string;
  issue: string;
  resolution: string;
}

export const AUDIT_FINDINGS: AuditRecord[] = [
  {
    id: 'gpio12',
    area: 'Hardware',
    title: 'GPIO 12 Strapping Pin Boot Hazard',
    issue:
      'Original buzzer pin assignment used GPIO 12 (MTDI). If a buzzer pulls GPIO 12 HIGH during reset, ESP32 sets flash voltage to 1.8V and fails to boot.',
    resolution:
      'Reassigned BUZZER_PIN to GPIO 26 (with GPIO 27 as an alternate option) across Tab 2 pinout, BOM, and generated .ino sketch.',
  },
  {
    id: 'buzzer-tone',
    area: 'Firmware',
    title: 'Passive vs. Active Buzzer Drive',
    issue:
      'digitalWrite(HIGH) only sounds an active buzzer; passive piezo buzzers remain silent under steady DC.',
    resolution:
      'Replaced digitalWrite with tone(BUZZER_PIN, 2250) / noTone(BUZZER_PIN), which drives passive piezos and vibrates active buzzers on ESP32 Arduino core >= 2.0.0.',
  },
  {
    id: 'ultrasonic',
    area: 'Firmware',
    title: 'Missing HC-SR04 Ultrasonic Sensor Read',
    issue:
      'BOM and Hardware Tab 2 specified an HC-SR04 on GPIO 5 & 18, but the .ino sketch omitted distance reads entirely.',
    resolution:
      'Added readUltrasonicCm() using GPIO 5 (TRIG) and GPIO 18 (ECHO with 1kΩ/2kΩ 3.3V divider) into loop() and dual-sensor trigger logic.',
  },
  {
    id: 'servo-pwm',
    area: 'Firmware',
    title: 'ESP32Servo 50 Hz Pulse Width Configuration',
    issue:
      'Bare boomServo.attach(SERVO_PIN) uses default pulse bounds that can chatter or limit travel on MG995/SG90 actuators.',
    resolution:
      'Configured ESP32PWM::allocateTimer(0), boomServo.setPeriodHertz(50), and boomServo.attach(SERVO_PIN, 500, 2400).',
  },
  {
    id: 'cleanup-hysteresis',
    area: 'Firmware',
    title: 'Clean-Water Hysteresis & Boom Retraction',
    issue:
      'Once deployed became true, the boom stayed locked indefinitely until a hard ESP32 reset even after oil cleanup.',
    resolution:
      'Added hysteresis check (adcVal < 900 vs trigger >= 1800) to retract boom to 0°, silence tone(), and emit "CLEAN - Boom retracted".',
  },
  {
    id: 'inject-oil-reposition',
    area: 'Simulation',
    title: 'injectOil(cx, cy) Boom Relocation Edge Case',
    issue:
      'Clicking a new basin coordinate while sim.boom or sim.leaking was already active moved the oil slick while leaving the boom stranded at the old site.',
    resolution:
      'Updated injectOil(cx, cy) to smoothly relocate the active spill center, re-target the boom arc to the updated coordinates, and preserve timer stability.',
  },
  {
    id: 'pipe-flow-anim',
    area: 'Simulation',
    title: '#pipe-flow Orange Dashed Flow Animation',
    issue:
      'The #pipe-flow SVG path rendered statically because the @keyframes stroke-dashoffset animation was missing.',
    resolution:
      'Added @keyframes pipe-dash-flow animating stroke-dashoffset from 48 to 0 whenever pipeline flow/leak is active.',
  },
  {
    id: 'mobile-mute',
    area: 'UX & Browser',
    title: 'Mobile Mute Button Visibility',
    issue:
      'Hiding .sidebar-footer under mobile @media rules removed the sound toggle on small screens even while sim.alert was actively beeping.',
    resolution:
      'Moved the persistent Audio Mute / Unmute button into the always-visible top control bar so users can silence alerts on any viewport.',
  },
  {
    id: 'download-ino',
    area: 'UX & Browser',
    title: 'downloadIno() Premature Blob URL Revocation',
    issue:
      'Calling URL.revokeObjectURL(a.href) synchronously right after a.click() can cancel or corrupt downloads in some browsers.',
    resolution:
      'Wrapped URL.revokeObjectURL(url) in setTimeout(..., 1000) after triggering anchor click and cleaning up the temporary DOM node.',
  },
];
