import React from 'react';
import {
  Briefcase,
  Globe,
  GraduationCap,
  HeartPulse,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Route,
  Scale,
  ShieldCheck,
  Sprout,
} from 'lucide-react';

const ICON_MAP = {
  Briefcase,
  Globe,
  GraduationCap,
  HeartPulse,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Route,
  Scale,
  ShieldCheck,
  Sprout,
};

export default function Icon({ name, size = 22, className = '', strokeWidth = 1.9 }) {
  const Component = ICON_MAP[name];
  if (!Component) return null;
  return <Component size={size} className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
