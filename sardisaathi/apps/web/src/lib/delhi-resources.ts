import {
  Ambulance, BedDouble, ClipboardList, CloudSun, HeartPulse, LifeBuoy, PhoneCall, ShieldCheck, Users,
  type LucideIcon,
} from 'lucide-react';
import type { UserRole } from '@sardisaathi/shared-contracts';

export const delhiResources: {
  title: string;
  description: string;
  url: string;
  icon: LucideIcon;
  roles: UserRole[];
}[] = [
  {
    title: 'DUSIB Night Shelters',
    description: 'Find official night shelter listings across Delhi.',
    url: 'https://delhishelterboard.in/main/?page_id=3346',
    icon: BedDouble,
    roles: ['PUBLIC', 'CITIZEN', 'VOLUNTEER'],
  },
  {
    title: 'DUSIB Shelter Occupancy',
    description: 'Review reported capacity and day and night occupancy.',
    url: 'https://delhishelterboard.in/occupancy-report/',
    icon: Users,
    roles: ['ADMIN', 'NGO'],
  },
  {
    title: 'IMD Delhi Weather',
    description: 'Check Delhi forecasts and weather warnings from IMD.',
    url: 'https://mausam.imd.gov.in/delhiums/',
    icon: CloudSun,
    roles: ['PUBLIC', 'CITIZEN', 'ADMIN', 'NGO'],
  },
  {
    title: 'Emergency Response 112',
    description: 'Official information on India’s emergency helpline.',
    url: 'https://www.mha.gov.in/emergency-response-support-system-erss/',
    icon: PhoneCall,
    roles: ['PUBLIC', 'CITIZEN'],
  },
  {
    title: 'Delhi Health Cold Wave Advisory',
    description: 'Read the health department’s 2025 cold-weather guidance.',
    url: 'https://dgehs.delhi.gov.in/dghs/public-health-advisory-cold-wave-2025',
    icon: HeartPulse,
    roles: ['PUBLIC', 'CITIZEN'],
  },
  {
    title: 'CATS Ambulance',
    description: 'Find Delhi’s government ambulance service information.',
    url: 'https://cats.delhi.gov.in/',
    icon: Ambulance,
    roles: ['PUBLIC', 'CITIZEN', 'VOLUNTEER'],
  },
  {
    title: 'DUSIB Winter Rescue Teams',
    description: 'Open the 2026–27 rescue team and NGO directory (PDF).',
    url: 'https://delhishelterboard.in/main/wp-content/uploads/2026/11/Rescue-Teams-2026-27.pdf',
    icon: LifeBuoy,
    roles: ['VOLUNTEER'],
  },
  {
    title: 'DUSIB Winter Action Plan',
    description: 'Read the 2026–27 winter shelter and outreach plan (PDF).',
    url: 'https://delhishelterboard.in/main/wp-content/uploads/2026/11/D-636-Winter-Action-Plan-2026-27.pdf',
    icon: ClipboardList,
    roles: ['VOLUNTEER', 'ADMIN', 'NGO'],
  },
  {
    title: 'Delhi Disaster Management',
    description: 'Find DDMA preparedness plans and response resources.',
    url: 'https://ddma.delhi.gov.in/',
    icon: ShieldCheck,
    roles: ['VOLUNTEER', 'ADMIN', 'NGO'],
  },
];
