import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-brand-border bg-white mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <Link to="/" className="flex items-center gap-2.5 text-brand-heading font-semibold text-lg">
            <span className="w-8 h-8 rounded-[10px] bg-brand-purple text-white flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </span>
            <span>PotholeWatch India</span>
          </Link>
          <p className="mt-3 text-sm text-brand-muted max-w-md leading-relaxed">
            Open road-condition data collected automatically by ESP32 robot cars equipped with GPS
            and pothole detection sensors. Built as a college engineering project at MGMCET, Panvel,
            Navi Mumbai.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-brand-heading mb-3">Explore</h4>
          <ul className="space-y-2 text-sm text-brand-muted">
            <li><Link to="/map" className="hover:text-brand-purple">Live India Map</Link></li>
            <li><Link to="/states" className="hover:text-brand-purple">All States &amp; UTs</Link></li>
            <li><Link to="/register" className="hover:text-brand-purple">Connect Your Car</Link></li>
            <li><Link to="/dashboard" className="hover:text-brand-purple">Car Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-brand-heading mb-3">Project</h4>
          <ul className="space-y-2 text-sm text-brand-muted">
            <li><Link to="/about" className="hover:text-brand-purple">About &amp; Team</Link></li>
            <li><Link to="/contact" className="hover:text-brand-purple">Contact Us</Link></li>
            <li><Link to="/login" className="hover:text-brand-purple">Login</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-brand-border/70 py-5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-brand-muted">
          <span>&copy; {new Date().getFullYear()} PotholeWatch India &bull; MGMCET, Panvel</span>
          <span>Powered by OpenStreetMap, Leaflet &amp; open-source civic tech</span>
        </div>
      </div>
    </footer>
  );
}
