/**
 * PotholeWatch India — ESP32 Robot Car Sketch
 * College Project: MGMCET, Panvel, Navi Mumbai
 *
 * Hardware:
 *   - ESP32 DevKit V1
 *   - NEO-6M GPS Module (TX -> GPIO 16 / RX2, RX -> GPIO 17 / TX2)
 *   - HC-SR04 Ultrasonic Sensor pointing downward (TRIG -> GPIO 5, ECHO -> GPIO 18 via 1k/2k divider)
 *   - Optional: push button on GPIO 14 to trigger an immediate Wi-Fi batch upload
 *
 * Required Arduino Libraries (Library Manager):
 *   - TinyGPSPlus (by Mikal Hart)
 *   - ArduinoJson (by Benoit Blanchon, v7.x or v6.x)
 *
 * Flow:
 *   1. Continuously reads NEO-6M GPS coordinates & ultrasonic road depth.
 *   2. Whenever a pothole is detected (depth >= POTHOLE_THRESHOLD_CM), it buffers
 *      { latitude, longitude, timestamp } in memory (so it works even without cellular).
 *   3. Periodically (or when buffer fills / upload button pressed), connects to Wi-Fi
 *      and POSTs all buffered potholes as ONE batch to /api/potholes with x-api-key header.
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <TinyGPS++.h>
#include <ArduinoJson.h>

// ==========================================
// 1. CONFIGURATION (EDIT THESE VALUES)
// ==========================================
const char* WIFI_SSID     = "YOUR_WIFI_OR_HOTSPOT_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Your deployed PotholeWatch India backend URL (NO trailing slash)
// For local LAN testing use: "http://192.168.x.x:5000/api/potholes"
// For deployed Render server use: "https://potholewatch-india-api.onrender.com/api/potholes"
const char* API_URL       = "https://potholewatch-india-api.onrender.com/api/potholes";

// Copy this from your PotholeWatch India Dashboard after registering your car
const char* CAR_API_KEY   = "pw_demo_mgmcet_panvel_rover_001";

// ==========================================
// 2. HARDWARE PINS & THRESHOLDS
// ==========================================
#define GPS_RX_PIN        16   // Connect to NEO-6M TX
#define GPS_TX_PIN        17   // Connect to NEO-6M RX
#define TRIG_PIN           5   // HC-SR04 TRIG
#define ECHO_PIN          18   // HC-SR04 ECHO (use voltage divider to 3.3V!)
#define UPLOAD_BTN_PIN    14   // Optional button (to GND) for manual batch upload

const float ROAD_BASELINE_CM     = 15.0;  // Distance from sensor to flat road
const float POTHOLE_THRESHOLD_CM =  2.5;  // Extra depth needed to trigger detection
const unsigned long DEBOUNCE_MS  = 3000;  // Ignore repeated triggers within 3s
const unsigned long AUTO_UPLOAD_INTERVAL_MS = 60000; // Try uploading every 60s

// ==========================================
// 3. DATA BUFFER
// ==========================================
struct PotholeRecord {
  double latitude;
  double longitude;
  char timestamp[25]; // ISO-8601 UTC string e.g. "2026-12-19T10:30:00Z"
};

const int MAX_BUFFER = 50;
PotholeRecord buffer[MAX_BUFFER];
int bufferCount = 0;

TinyGPSPlus gps;
HardwareSerial gpsSerial(2);

unsigned long lastDetectionMs = 0;
unsigned long lastUploadAttemptMs = 0;

// ==========================================
// 4. HELPERS
// ==========================================
float readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH, 30000); // 30ms timeout
  if (duration == 0) return -1.0;
  return (duration * 0.0343f) / 2.0f;
}

void formatGpsTimestamp(char* out, size_t outSize) {
  if (gps.date.isValid() && gps.time.isValid()) {
    snprintf(
      out,
      outSize,
      "%04d-%02d-%02dT%02d:%02d:%02dZ",
      gps.date.year(),
      gps.date.month(),
      gps.date.day(),
      gps.time.hour(),
      gps.time.minute(),
      gps.time.second()
    );
  } else {
    // Server will use current UTC time if timestamp is omitted/empty
    out[0] = '\0';
  }
}

void queuePothole(double lat, double lng) {
  if (bufferCount >= MAX_BUFFER) {
    Serial.println("[BUFFER] Full! Triggering upload before accepting more points.");
    uploadBatch();
    if (bufferCount >= MAX_BUFFER) {
      Serial.println("[BUFFER] Still full (offline). Dropping oldest point.");
      return;
    }
  }

  PotholeRecord& rec = buffer[bufferCount];
  rec.latitude = lat;
  rec.longitude = lng;
  formatGpsTimestamp(rec.timestamp, sizeof(rec.timestamp));
  bufferCount++;

  Serial.printf("[QUEUED #%d] lat=%.6f, lng=%.6f, ts=%s\n",
                bufferCount, lat, lng, rec.timestamp[0] ? rec.timestamp : "auto");
}

bool connectWiFi(unsigned long timeoutMs = 12000) {
  if (WiFi.status() == WL_CONNECTED) return true;
  Serial.printf("[WiFi] Connecting to %s", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < timeoutMs) {
    delay(400);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("[WiFi] Connected. IP: ");
    Serial.println(WiFi.localIP());
    return true;
  }
  Serial.println("[WiFi] Could not connect. Keeping potholes buffered.");
  return false;
}

void uploadBatch() {
  if (bufferCount == 0) {
    Serial.println("[UPLOAD] Buffer empty, nothing to send.");
    return;
  }

  if (!connectWiFi()) return;

  // Build JSON payload: {"potholes":[{"latitude":...,"longitude":...,"timestamp":"..."}]}
  JsonDocument doc;
  JsonArray arr = doc["potholes"].to<JsonArray>();

  for (int i = 0; i < bufferCount; i++) {
    JsonObject obj = arr.add<JsonObject>();
    obj["latitude"] = buffer[i].latitude;
    obj["longitude"] = buffer[i].longitude;
    if (buffer[i].timestamp[0] != '\0') {
      obj["timestamp"] = buffer[i].timestamp;
    }
  }

  String body;
  serializeJson(doc, body);

  HTTPClient http;
  bool isHttps = String(API_URL).startsWith("https://");
  int httpCode = -1;

  if (isHttps) {
    WiFiClientSecure client;
    client.setInsecure(); // Simple demo TLS (load root CA for strict production verification)
    if (http.begin(client, API_URL)) {
      http.addHeader("Content-Type", "application/json");
      http.addHeader("x-api-key", CAR_API_KEY);
      Serial.printf("[UPLOAD] POSTing %d pothole(s) to %s...\n", bufferCount, API_URL);
      httpCode = http.POST(body);
    }
  } else {
    WiFiClient client;
    if (http.begin(client, API_URL)) {
      http.addHeader("Content-Type", "application/json");
      http.addHeader("x-api-key", CAR_API_KEY);
      Serial.printf("[UPLOAD] POSTing %d pothole(s) to %s...\n", bufferCount, API_URL);
      httpCode = http.POST(body);
    }
  }

  if (httpCode == 201 || httpCode == 200) {
    String resp = http.getString();
    Serial.printf("[SUCCESS] HTTP %d: %s\n", httpCode, resp.c_str());
    bufferCount = 0; // Clear buffer only after confirmed server acceptance
  } else if (httpCode > 0) {
    String resp = http.getString();
    Serial.printf("[WARN] Server returned HTTP %d: %s\n", httpCode, resp.c_str());
  } else {
    Serial.printf("[ERROR] HTTP request failed: %s\n", http.errorToString(httpCode).c_str());
  }

  http.end();
}

// ==========================================
// 5. SETUP & MAIN LOOP
// ==========================================
void setup() {
  Serial.begin(115200);
  gpsSerial.begin(9600, SERIAL_8N1, GPS_RX_PIN, GPS_TX_PIN);

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(UPLOAD_BTN_PIN, INPUT_PULLUP);

  Serial.println("\n==========================================");
  Serial.println("  PotholeWatch India — ESP32 Robot Car");
  Serial.println("  MGMCET, Panvel, Navi Mumbai");
  Serial.println("==========================================");
}

void loop() {
  // 1. Feed incoming GPS NMEA sentences continuously
  while (gpsSerial.available() > 0) {
    gps.encode(gpsSerial.read());
  }

  // 2. Check downward ultrasonic sensor for potholes
  float distanceCm = readDistanceCm();
  if (distanceCm > 0) {
    float depthCm = distanceCm - ROAD_BASELINE_CM;
    if (depthCm >= POTHOLE_THRESHOLD_CM && millis() - lastDetectionMs >= DEBOUNCE_MS) {
      lastDetectionMs = millis();
      Serial.printf("[DETECTED] Depth: %.1f cm\n", depthCm);

      if (gps.location.isValid()) {
        queuePothole(gps.location.lat(), gps.location.lng());
      } else {
        Serial.println("[GPS] No fix yet — move car outdoors with clear sky view.");
      }
    }
  }

  // 3. Upload immediately if manual button pressed
  if (digitalRead(UPLOAD_BTN_PIN) == LOW) {
    delay(50);
    if (digitalRead(UPLOAD_BTN_PIN) == LOW) {
      uploadBatch();
      delay(500);
    }
  }

  // 4. Periodic automatic batch upload
  if (bufferCount > 0 && millis() - lastUploadAttemptMs >= AUTO_UPLOAD_INTERVAL_MS) {
    lastUploadAttemptMs = millis();
    uploadBatch();
  }

  delay(80);
}
