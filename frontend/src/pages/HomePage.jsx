import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Cpu,
  MapPin,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  Clock,
  CloudRain,
  ArrowRight,
  Radio,
} from 'lucide-react';
import { api } from '../lib/api';
import { CITY_TO_STATE, INDIA_STATES_META, slugifyState } from '../lib/constants';
import Spinner from '../components/Spinner';

const FEATURED_TABS = ['All India', 'Maharashtra', 'Kerala', 'Delhi', 'Gujarat', 'Karnataka'];

export default function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('All India');
  const [stats, setStats] = useState(null);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([api.getStats(), api.getStates()])
      .then(([statsData, statesData]) => {
        if (!active) return;
        setStats(statsData);
        setStates(statesData.states || []);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Could not load live statistics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      navigate('/map');
      return;
    }

    // Direct state match
    const stateMatch = INDIA_STATES_META.find((s) => s.name.toLowerCase().includes(q));
    if (stateMatch) {
      navigate(`/states/${slugifyState(stateMatch.name)}`);
      return;
    }

    // City match
    const cityMatchKey = Object.keys(CITY_TO_STATE).find((city) => city.includes(q) || q.includes(city));
    if (cityMatchKey) {
      navigate(`/states/${slugifyState(CITY_TO_STATE[cityMatchKey])}`);
      return;
    }

    // Fallback to map search
    navigate(`/map?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  // Compute displayed metrics for active tab
  const selectedStateRow =
    activeTab !== 'All India'
      ? states.find((s) => s.name.toLowerCase() === activeTab.toLowerCase())
      : null;

  const displayedStats = stats
    ? activeTab === 'All India'
      ? [
          {
            label: 'Potholes recorded',
            value: stats.totalPotholes.toLocaleString('en-IN'),
            tint: 'pw-card-purple',
          },
          {
            label: 'Cars connected',
            value: stats.carsConnected.toLocaleString('en-IN'),
            tint: 'pw-card-blue',
          },
          {
            label: 'States covered',
            value: stats.statesCovered.toLocaleString('en-IN'),
            tint: 'pw-card-purple',
          },
          {
            label: 'Fixed by authorities',
            value: `${stats.percentFixed}%`,
            tint: 'pw-card-blue',
          },
        ]
      : [
          {
            label: `Potholes in ${activeTab}`,
            value: String(selectedStateRow?.total ?? 0),
            tint: 'pw-card-purple',
          },
          {
            label: 'Reported & awaiting',
            value: String(selectedStateRow?.reported ?? 0),
            tint: 'pw-card-blue',
          },
          {
            label: 'Work in progress',
            value: String(selectedStateRow?.inProgress ?? 0),
            tint: 'pw-card-purple',
          },
          {
            label: 'Fixed by authorities',
            value: `${selectedStateRow?.percentFixed ?? 0}%`,
            tint: 'pw-card-blue',
          },
        ]
    : [];

  const steps = [
    {
      num: '01',
      title: 'Robot drives',
      desc: 'An ESP32 robot car equipped with downward-facing sensors patrols local streets and campus roads.',
      icon: Cpu,
      tint: 'pw-card-purple',
    },
    {
      num: '02',
      title: 'GPS tagged',
      desc: 'The NEO-6M GPS module records exact latitude and longitude coordinates the moment a pothole is detected.',
      icon: MapPin,
      tint: 'pw-card-blue',
    },
    {
      num: '03',
      title: 'Auto upload',
      desc: 'When connected to Wi-Fi, the car sends batches via x-api-key. States are auto-detected with GeoJSON.',
      icon: UploadCloud,
      tint: 'pw-card-purple',
    },
    {
      num: '04',
      title: 'Authorities act',
      desc: 'Public maps highlight clusters so civic bodies can prioritize repairs and mark potholes In progress or Fixed.',
      icon: CheckCircle2,
      tint: 'pw-card-blue',
    },
  ];

  const problems = [
    {
      title: 'Road accidents',
      desc: 'Unexpected potholes cause sudden swerving and loss of balance, disproportionately affecting two-wheeler riders and pedestrians.',
      icon: AlertTriangle,
      accent: 'text-status-reported',
    },
    {
      title: 'Vehicle damage',
      desc: 'Repeated impacts bend alloy rims, rupture tyres, wear out shock absorbers, and misalign steering systems prematurely.',
      icon: Wrench,
      accent: 'text-brand-purple',
    },
    {
      title: 'Traffic delays',
      desc: 'Drivers slow down sharply around damaged stretches, creating bottlenecks, wasted fuel, and longer daily commutes.',
      icon: Clock,
      accent: 'text-brand-blue',
    },
    {
      title: 'Water-logging',
      desc: 'During Indian monsoons, rainwater conceals deep potholes entirely, making roads hazardous and accelerating asphalt erosion.',
      icon: CloudRain,
      accent: 'text-status-progress',
    },
  ];

  return (
    <div>
      {/* HERO SECTION */}
      <section className="pw-hero">
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 sm:pt-24 sm:pb-24 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur-sm border border-brand-border text-xs font-medium text-brand-heading">
            <Radio className="w-3.5 h-3.5 text-brand-purple" />
            Live road data from robot cars
          </div>

          <h1 className="mt-6 text-4xl sm:text-[56px] font-light tracking-[-0.03em] leading-[1.08] text-brand-heading">
            Pothole mapping for every Indian road
          </h1>

          <p className="mt-5 text-base sm:text-lg text-brand-body/90 max-w-2xl mx-auto leading-relaxed">
            Open, GPS-verified pothole reports captured automatically by autonomous ESP32 robot
            cars — helping citizens and municipal bodies build safer roads across India.
          </p>

          {/* Search bar */}
          <form
            onSubmit={handleSearch}
            className="mt-9 max-w-2xl mx-auto bg-white rounded-card border border-brand-border p-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          >
            <div className="flex items-center gap-2.5 flex-1 px-3 py-2">
              <Search className="w-5 h-5 text-brand-muted shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by state or city (e.g. Maharashtra, Panvel, Kochi, Delhi)..."
                className="w-full text-sm sm:text-base text-brand-heading placeholder:text-brand-muted/80 bg-transparent focus:outline-none"
                aria-label="Search by state or city"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-btn bg-brand-purple hover:bg-brand-purpleDark text-white text-sm font-medium transition-colors shrink-0"
            >
              Search
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-brand-body/80">
            <Link to="/map" className="inline-flex items-center gap-1 font-medium text-brand-purple hover:underline">
              Explore full India map <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <span className="text-brand-border">•</span>
            <Link to="/register" className="font-medium text-brand-blue hover:underline">
              Connect an ESP32 robot car
            </Link>
          </div>
        </div>
      </section>

      {/* STATE TABS + LIVE STAT CARDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
        <div className="border-b border-brand-border flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-6">
            {FEATURED_TABS.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`relative pb-3 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'text-brand-purple'
                      : 'text-brand-muted hover:text-brand-heading'
                  }`}
                >
                  {tab}
                  {isActive && (
                    <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-brand-purple rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
          <Link
            to="/states"
            className="pb-3 text-xs font-medium text-brand-blue hover:underline whitespace-nowrap shrink-0"
          >
            View all 36 states &amp; UTs →
          </Link>
        </div>

        {loading ? (
          <Spinner label="Fetching live statistics from PotholeWatch API..." />
        ) : error ? (
          <div className="mt-6 pw-card p-6 text-center text-sm text-status-reported bg-red-50/50">
            {error}
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {displayedStats.map((card) => (
              <div key={card.label} className={`${card.tint} p-6`}>
                <div className="text-4xl font-semibold tracking-tight text-brand-purple">
                  {card.value}
                </div>
                <div className="mt-2 text-sm text-brand-body">{card.label}</div>
              </div>
            ))}
          </div>
        )}

        {activeTab !== 'All India' && !loading && !error && (
          <div className="mt-4 flex justify-end">
            <Link
              to={`/states/${slugifyState(activeTab)}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-purple hover:underline"
            >
              Open {activeTab} pothole map <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-purple">
            How it works
          </span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-light tracking-tight text-brand-heading">
            From road surface to public map in four steps
          </h2>
          <p className="mt-3 text-sm sm:text-base text-brand-muted leading-relaxed">
            Built with low-cost open hardware so colleges, civic groups, and municipalities can
            deploy road-scanning cars without expensive commercial APIs.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.num} className={`${step.tint} p-6 flex flex-col`}>
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-[10px] bg-white border border-brand-border flex items-center justify-center text-brand-purple">
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-semibold text-brand-muted">{step.num}</span>
                </div>
                <h3 className="mt-5 text-lg font-medium text-brand-heading">{step.title}</h3>
                <p className="mt-2 text-sm text-brand-body/90 leading-relaxed">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* PROBLEMS POTHOLES CAUSE IN INDIA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-blue">
            Why it matters
          </span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-light tracking-tight text-brand-heading">
            The real cost of unmapped potholes in India
          </h2>
          <p className="mt-3 text-sm sm:text-base text-brand-muted leading-relaxed">
            Accurate, location-stamped reporting turns invisible street hazards into actionable repair
            queues before monsoon wear compounds the damage.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {problems.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.title} className="pw-card p-6">
                <div className={`w-10 h-10 rounded-[10px] bg-brand-tintBlue/70 flex items-center justify-center ${p.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-4 text-lg font-medium text-brand-heading">{p.title}</h3>
                <p className="mt-2 text-sm text-brand-muted leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="pw-card-purple p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-light tracking-tight text-brand-heading">
              Have an ESP32 robot car or campus rover?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-brand-body">
              Create a free account to generate your personal API key and start uploading GPS-tagged
              potholes in real time.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/register"
              className="px-5 py-3 rounded-btn bg-brand-purple hover:bg-brand-purpleDark text-white text-sm font-medium transition-colors"
            >
              Connect your car
            </Link>
            <Link
              to="/about"
              className="px-5 py-3 rounded-btn bg-white border border-brand-border text-brand-heading hover:border-brand-purple text-sm font-medium transition-colors"
            >
              Meet the team
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
