export const STATUS_COLORS = {
  Reported: '#E53935',
  'In progress': '#F57C00',
  Fixed: '#16A34A',
};

export const STATUS_OPTIONS = ['Reported', 'In progress', 'Fixed'];

export const INDIA_CENTER = [22.5937, 78.9629];
export const INDIA_ZOOM = 5;

export function slugifyState(name) {
  return encodeURIComponent(
    name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
  );
}

// All 28 States + 8 Union Territories with map centre & zoom for state detail pages
export const INDIA_STATES_META = [
  { name: 'Andhra Pradesh', type: 'State', center: [15.9129, 79.7400], zoom: 7 },
  { name: 'Arunachal Pradesh', type: 'State', center: [28.2180, 94.7278], zoom: 7 },
  { name: 'Assam', type: 'State', center: [26.2006, 92.9376], zoom: 7 },
  { name: 'Bihar', type: 'State', center: [25.0961, 85.3131], zoom: 7 },
  { name: 'Chhattisgarh', type: 'State', center: [21.2787, 81.8661], zoom: 7 },
  { name: 'Goa', type: 'State', center: [15.2993, 74.1240], zoom: 9 },
  { name: 'Gujarat', type: 'State', center: [22.2587, 71.1924], zoom: 7 },
  { name: 'Haryana', type: 'State', center: [29.0588, 76.0856], zoom: 8 },
  { name: 'Himachal Pradesh', type: 'State', center: [31.1048, 77.1734], zoom: 8 },
  { name: 'Jharkhand', type: 'State', center: [23.6102, 85.2799], zoom: 7 },
  { name: 'Karnataka', type: 'State', center: [15.3173, 75.7139], zoom: 7 },
  { name: 'Kerala', type: 'State', center: [10.8505, 76.2711], zoom: 7 },
  { name: 'Madhya Pradesh', type: 'State', center: [22.9734, 78.6569], zoom: 7 },
  { name: 'Maharashtra', type: 'State', center: [19.7515, 75.7139], zoom: 7 },
  { name: 'Manipur', type: 'State', center: [24.6637, 93.9063], zoom: 8 },
  { name: 'Meghalaya', type: 'State', center: [25.4670, 91.3662], zoom: 8 },
  { name: 'Mizoram', type: 'State', center: [23.1645, 92.9376], zoom: 8 },
  { name: 'Nagaland', type: 'State', center: [26.1584, 94.5624], zoom: 8 },
  { name: 'Odisha', type: 'State', center: [20.9517, 85.0985], zoom: 7 },
  { name: 'Punjab', type: 'State', center: [31.1471, 75.3412], zoom: 8 },
  { name: 'Rajasthan', type: 'State', center: [27.0238, 74.2179], zoom: 7 },
  { name: 'Sikkim', type: 'State', center: [27.5330, 88.5122], zoom: 9 },
  { name: 'Tamil Nadu', type: 'State', center: [11.1271, 78.6569], zoom: 7 },
  { name: 'Telangana', type: 'State', center: [18.1124, 79.0193], zoom: 7 },
  { name: 'Tripura', type: 'State', center: [23.9408, 91.9882], zoom: 8 },
  { name: 'Uttar Pradesh', type: 'State', center: [26.8467, 80.9462], zoom: 7 },
  { name: 'Uttarakhand', type: 'State', center: [30.0668, 79.0193], zoom: 8 },
  { name: 'West Bengal', type: 'State', center: [22.9868, 87.8550], zoom: 7 },
  { name: 'Andaman and Nicobar Islands', type: 'Union Territory', center: [11.7401, 92.6586], zoom: 7 },
  { name: 'Chandigarh', type: 'Union Territory', center: [30.7333, 76.7794], zoom: 12 },
  { name: 'Dadra and Nagar Haveli and Daman and Diu', type: 'Union Territory', center: [20.3974, 72.8328], zoom: 10 },
  { name: 'Delhi', type: 'Union Territory', center: [28.6448, 77.2167], zoom: 11 },
  { name: 'Jammu and Kashmir', type: 'Union Territory', center: [33.7782, 76.5762], zoom: 8 },
  { name: 'Ladakh', type: 'Union Territory', center: [34.1526, 77.5771], zoom: 7 },
  { name: 'Lakshadweep', type: 'Union Territory', center: [10.5667, 72.6417], zoom: 8 },
  { name: 'Puducherry', type: 'Union Territory', center: [11.9416, 79.8083], zoom: 10 },
];

export function findStateBySlug(slug) {
  const decoded = decodeURIComponent(slug || '').toLowerCase();
  return (
    INDIA_STATES_META.find(
      (s) =>
        s.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') === decoded ||
        s.name.toLowerCase() === decoded
    ) || null
  );
}

// Helpful city -> state mapping so the hero search bar works nicely for both states & cities
export const CITY_TO_STATE = {
  panvel: 'Maharashtra',
  'navi mumbai': 'Maharashtra',
  kamothe: 'Maharashtra',
  kharghar: 'Maharashtra',
  belapur: 'Maharashtra',
  mumbai: 'Maharashtra',
  pune: 'Maharashtra',
  thane: 'Maharashtra',
  nagpur: 'Maharashtra',
  nashik: 'Maharashtra',
  kolhapur: 'Maharashtra',
  solapur: 'Maharashtra',
  kochi: 'Kerala',
  trivandrum: 'Kerala',
  thiruvananthapuram: 'Kerala',
  kozhikode: 'Kerala',
  thrissur: 'Kerala',
  kollam: 'Kerala',
  alappuzha: 'Kerala',
  kottayam: 'Kerala',
  kannur: 'Kerala',
  delhi: 'Delhi',
  'new delhi': 'Delhi',
  dwarka: 'Delhi',
  rohini: 'Delhi',
  ahmedabad: 'Gujarat',
  surat: 'Gujarat',
  vadodara: 'Gujarat',
  rajkot: 'Gujarat',
  gandhinagar: 'Gujarat',
  bhavnagar: 'Gujarat',
  jamnagar: 'Gujarat',
  bengaluru: 'Karnataka',
  bangalore: 'Karnataka',
  mysuru: 'Karnataka',
  mysore: 'Karnataka',
  mangaluru: 'Karnataka',
  hubballi: 'Karnataka',
  belagavi: 'Karnataka',
  hyderabad: 'Telangana',
  chennai: 'Tamil Nadu',
  jaipur: 'Rajasthan',
  lucknow: 'Uttar Pradesh',
  kolkata: 'West Bengal',
  patna: 'Bihar',
  bhubaneswar: 'Odisha',
  indore: 'Madhya Pradesh',
  bhopal: 'Madhya Pradesh',
  guwahati: 'Assam',
  dehradun: 'Uttarakhand',
  srinagar: 'Jammu and Kashmir',
  leh: 'Ladakh',
  panaji: 'Goa',
  chandigarh: 'Chandigarh',
};

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
