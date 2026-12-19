import { GraduationCap, Users, Cpu, Globe, ShieldCheck } from 'lucide-react';

const TEAM_MEMBERS = [
  { name: 'Shahid Mulani', role: 'Team Member' },
  { name: 'Bhavik Thali', role: 'Team Member' },
  { name: 'Ronak Mhatare', role: 'Team Member' },
  { name: 'Yash Gawand', role: 'Team Member' },
  { name: 'Om Gawand', role: 'Team Member' },
];

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="max-w-3xl">
        <span className="text-xs font-semibold uppercase tracking-wider text-brand-purple">
          About the project
        </span>
        <h1 className="mt-2 text-3xl sm:text-5xl font-light tracking-tight text-brand-heading">
          PotholeWatch India
        </h1>
        <p className="mt-4 text-base text-brand-body leading-relaxed">
          PotholeWatch India is an open civic-technology project built by students of{' '}
          <strong className="text-brand-heading font-semibold">
            MGMCET, Panvel, Navi Mumbai
          </strong>
          . Autonomous or manually driven robot cars built with an ESP32 microcontroller, NEO-6M
          GPS module, and downward-facing pothole sensor scan roads and upload GPS-tagged road
          hazards directly to this public platform.
        </p>
        <p className="mt-3 text-base text-brand-muted leading-relaxed">
          The entire stack is intentionally free to operate — using OpenStreetMap tiles with
          Leaflet, an offline bundled India states GeoJSON polygon file for automatic state
          detection, and SQLite (ready for PostgreSQL migration) so no paid APIs or billing keys are
          ever required.
        </p>
      </div>

      {/* Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="pw-card-purple p-6 space-y-2">
          <Cpu className="w-5 h-5 text-brand-purple" />
          <h2 className="text-base font-medium text-brand-heading">Low-cost hardware</h2>
          <p className="text-sm text-brand-body">
            Powered by ESP32 DevKit, NEO-6M GPS, and ultrasonic sensing for batch Wi-Fi uploads.
          </p>
        </div>
        <div className="pw-card-blue p-6 space-y-2">
          <Globe className="w-5 h-5 text-brand-blue" />
          <h2 className="text-base font-medium text-brand-heading">Zero paid APIs</h2>
          <p className="text-sm text-brand-body">
            Free OpenStreetMap tiles and offline Turf.js GeoJSON point-in-polygon state detection.
          </p>
        </div>
        <div className="pw-card-purple p-6 space-y-2">
          <ShieldCheck className="w-5 h-5 text-brand-purple" />
          <h2 className="text-base font-medium text-brand-heading">Open &amp; accountable</h2>
          <p className="text-sm text-brand-body">
            Anyone can inspect reported potholes and track whether authorities mark them In progress
            or Fixed.
          </p>
        </div>
      </div>

      {/* Team Section */}
      <section className="space-y-5">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-brand-purple" />
          <h2 className="text-2xl font-light tracking-tight text-brand-heading">Project team</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TEAM_MEMBERS.map((member, idx) => (
            <div
              key={member.name}
              className={`${idx % 2 === 0 ? 'pw-card-purple' : 'pw-card-blue'} p-5 flex items-center gap-4`}
            >
              <div className="w-11 h-11 rounded-full bg-white border border-brand-border flex items-center justify-center text-brand-purple font-semibold text-sm shrink-0">
                {member.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')}
              </div>
              <div>
                <div className="font-medium text-brand-heading">{member.name}</div>
                <div className="text-xs text-brand-muted">{member.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* College & Mentor */}
      <section className="pw-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <span className="w-12 h-12 rounded-card bg-brand-tintPurple border border-brand-border flex items-center justify-center text-brand-purple shrink-0">
            <GraduationCap className="w-6 h-6" />
          </span>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-brand-purple">
              Institution &amp; Guidance
            </div>
            <h3 className="mt-1 text-lg font-medium text-brand-heading">
              MGMCET, Panvel, Navi Mumbai
            </h3>
            <p className="mt-1 text-sm text-brand-muted">
              Class teacher: <strong className="text-brand-heading font-medium">Sharvari More</strong>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
