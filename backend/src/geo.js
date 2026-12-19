const fs = require('fs');
const booleanPointInPolygon = require('@turf/boolean-point-in-polygon').default;
const { point } = require('@turf/helpers');
const config = require('./config');

// Canonical list of all 28 Indian States and 8 Union Territories (36 total)
const ALL_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  // 8 Union Territories
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

let indexedFeatures = null;

function computeBBox(geometry) {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  const visitCoord = (c) => {
    if (c[0] < minLng) minLng = c[0];
    if (c[0] > maxLng) maxLng = c[0];
    if (c[1] < minLat) minLat = c[1];
    if (c[1] > maxLat) maxLat = c[1];
  };

  if (geometry.type === 'Polygon') {
    for (const ring of geometry.coordinates) {
      for (const c of ring) visitCoord(c);
    }
  } else if (geometry.type === 'MultiPolygon') {
    for (const poly of geometry.coordinates) {
      for (const ring of poly) {
        for (const c of ring) visitCoord(c);
      }
    }
  }
  return [minLng, minLat, maxLng, maxLat];
}

function loadGeoJSON() {
  if (indexedFeatures) return indexedFeatures;
  try {
    const raw = fs.readFileSync(config.geojsonPath, 'utf8');
    const geojson = JSON.parse(raw);
    indexedFeatures = geojson.features.map((feature) => ({
      name:
        feature.properties?.name ||
        feature.properties?.NAME_1 ||
        feature.properties?.st_nm ||
        'Unknown',
      feature,
      bbox: computeBBox(feature.geometry),
    }));
    console.log(`[geo] Loaded ${indexedFeatures.length} India state/UT polygons.`);
  } catch (err) {
    console.error('[geo] Failed to load india-states.geojson:', err.message);
    indexedFeatures = [];
  }
  return indexedFeatures;
}

/**
 * Detect Indian state or UT from latitude/longitude using bundled GeoJSON.
 * IMPORTANT: GeoJSON coordinate order is [longitude, latitude].
 * Returns "Unknown" if no state polygon contains the point.
 */
function detectState(latitude, longitude) {
  const features = loadGeoJSON();
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return 'Unknown';
  }
  // GeoJSON order is [longitude, latitude]
  const pt = point([longitude, latitude]);

  for (const item of features) {
    const [minLng, minLat, maxLng, maxLat] = item.bbox;
    if (longitude < minLng || longitude > maxLng || latitude < minLat || latitude > maxLat) {
      continue;
    }
    try {
      if (booleanPointInPolygon(pt, item.feature)) {
        return item.name;
      }
    } catch (_) {
      // Skip invalid polygon if any
    }
  }
  return 'Unknown';
}

/**
 * Compute great-circle distance in metres between two lat/lng points (Haversine).
 */
function distanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth radius in metres
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Check if (lat, lng) is within radiusMeters of any point in candidates.
 * Uses a fast bounding-box pre-filter (~0.0001° ≈ 11m) before Haversine.
 */
function isDuplicatePoint(lat, lng, candidates, radiusMeters = config.duplicateRadiusMeters) {
  const latDegTol = radiusMeters / 111000 + 0.00005;
  const lngDegTol = radiusMeters / (111000 * Math.max(0.2, Math.cos((lat * Math.PI) / 180))) + 0.00005;
  for (const c of candidates) {
    if (Math.abs(c.latitude - lat) > latDegTol) continue;
    if (Math.abs(c.longitude - lng) > lngDegTol) continue;
    if (distanceMeters(lat, lng, c.latitude, c.longitude) <= radiusMeters) {
      return true;
    }
  }
  return false;
}

module.exports = {
  ALL_STATES,
  loadGeoJSON,
  detectState,
  distanceMeters,
  isDuplicatePoint,
};
