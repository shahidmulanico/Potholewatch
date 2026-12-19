import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import 'leaflet/dist/leaflet.css';
import 'react-leaflet-cluster/lib/assets/MarkerCluster.css';
import 'react-leaflet-cluster/lib/assets/MarkerCluster.Default.css';
import { ExternalLink, Car, Calendar, MapPin } from 'lucide-react';
import { INDIA_CENTER, INDIA_ZOOM, STATUS_COLORS, formatDateTime } from '../lib/constants';
import StatusBadge from './StatusBadge';

// Circular marker icon matching status colors (red = Reported, orange = In progress, green = Fixed)
function createStatusIcon(status) {
  const color = STATUS_COLORS[status] || '#E53935';
  return L.divIcon({
    className: 'pw-circle-marker',
    html: `<span style="
      display:block;
      width:16px;
      height:16px;
      border-radius:9999px;
      background:${color};
      border:2.5px solid #ffffff;
      box-shadow:0 1px 6px rgba(20,18,43,0.35);
    "></span>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
    popupAnchor: [0, -10],
  });
}

function MapViewportController({ center, zoom, fitPoints }) {
  const map = useMap();

  useEffect(() => {
    if (fitPoints && fitPoints.length > 0) {
      if (fitPoints.length === 1) {
        map.setView([fitPoints[0].latitude, fitPoints[0].longitude], Math.max(zoom || 11, 10), {
          animate: true,
        });
      } else {
        const bounds = L.latLngBounds(fitPoints.map((p) => [p.latitude, p.longitude]));
        map.fitBounds(bounds, { padding: [48, 48], maxZoom: 13 });
      }
    } else if (center) {
      map.setView(center, zoom || INDIA_ZOOM, { animate: true });
    }
  }, [map, center?.[0], center?.[1], zoom, fitPoints]);

  return null;
}

export default function PotholeMap({
  potholes = [],
  center = INDIA_CENTER,
  zoom = INDIA_ZOOM,
  height = '560px',
  fitToPotholes = false,
}) {
  const icons = useMemo(
    () => ({
      Reported: createStatusIcon('Reported'),
      'In progress': createStatusIcon('In progress'),
      Fixed: createStatusIcon('Fixed'),
    }),
    []
  );

  const fitPoints = useMemo(
    () => (fitToPotholes && potholes.length > 0 ? potholes : null),
    [fitToPotholes, potholes]
  );

  return (
    <div
      className="relative w-full rounded-card overflow-hidden border border-brand-border bg-brand-tintPurple/30"
      style={{ height }}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <MapViewportController center={center} zoom={zoom} fitPoints={fitPoints} />

        <MarkerClusterGroup chunkedLoading maxClusterRadius={46} showCoverageOnHover={false}>
          {potholes.map((p) => (
            <Marker
              key={p.id}
              position={[p.latitude, p.longitude]}
              icon={icons[p.status] || icons.Reported}
            >
              <Popup minWidth={230} maxWidth={280}>
                <div className="space-y-2.5 text-brand-body">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-brand-heading">
                      Pothole #{p.id}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>

                  {p.photo_url && (
                    <img
                      src={p.photo_url}
                      alt={`Pothole #${p.id}`}
                      className="w-full h-28 object-cover rounded-lg border border-brand-border"
                    />
                  )}

                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-brand-purple shrink-0" />
                      <span className="font-medium text-brand-heading">{p.state}</span>
                    </div>
                    <div className="text-brand-muted font-mono text-[11px]">
                      {Number(p.latitude).toFixed(6)}, {Number(p.longitude).toFixed(6)}
                    </div>
                    <div className="flex items-center gap-1.5 text-brand-muted">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>{formatDateTime(p.recorded_at)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-brand-muted">
                      <Car className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {p.car_name || 'Unknown car'}
                        {p.device_id ? ` (${p.device_id})` : ''}
                      </span>
                    </div>
                  </div>

                  <a
                    href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 w-full mt-1 py-1.5 px-3 rounded-lg bg-brand-tintPurple text-brand-purple hover:bg-brand-purple hover:text-white text-xs font-medium transition-colors"
                  >
                    Open in Google Maps
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </Popup>
            </Marker>
          ))}
        </MarkerClusterGroup>
      </MapContainer>

      {/* Compact legend overlay */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[500] bg-white/95 backdrop-blur-sm border border-brand-border rounded-[10px] px-3 py-2 flex items-center gap-4 text-xs text-brand-heading">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-status-reported" /> Reported
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-status-progress" /> In progress
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-status-fixed" /> Fixed
        </span>
      </div>
    </div>
  );
}
