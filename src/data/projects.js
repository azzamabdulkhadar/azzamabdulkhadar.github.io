// Non-translatable project metadata. Text content (title, description, highlights)
// comes from locale files via i18n keys: projects.staffsuite, projects.studydesk, projects.bloodhub
// Screenshots are WebP copies resized from the originals in the same folders.

// StaffSuite (formerly EMS) - Mobile App (Flutter); images stay in the ems/ folder
import emsAdminDash from '../assets/images/ems/ad_dash.webp';
import emsEmpHome from '../assets/images/ems/emp_home.webp';
import emsAdminAttendance from '../assets/images/ems/ad_attendance.webp';
import emsEmpCalendar from '../assets/images/ems/emp_calendar.webp';
import emsEmpVacation from '../assets/images/ems/emp_vacation.webp';
import emsAdminProfile from '../assets/images/ems/ad_profile.webp';

// StudyDesk - Web App (formerly TaskHive)
import studydeskMyDay from '../assets/images/studyDesk/myday.webp';
import studydeskDashboard from '../assets/images/studyDesk/dashboard.webp';
import studydeskNotes from '../assets/images/studyDesk/notes.webp';
import studydeskActivity from '../assets/images/studyDesk/activity.webp';
import studydeskSettings from '../assets/images/studyDesk/settings.webp';

export const projects = [
  {
    id: 'staffsuite',
    i18nKey: 'projects.staffsuite',
    type: 'mobile', // Flutter mobile app
    stack: ['Flutter', 'Dart', 'Provider', 'REST APIs', 'Firebase Cloud Messaging', 'SharedPreferences', 'fl_chart', 'Google Maps', 'PDF'],
    color: '#7c3aed',
    emoji: '👥',
    images: [emsAdminDash, emsEmpHome, emsAdminAttendance, emsEmpCalendar, emsEmpVacation, emsAdminProfile],
    stores: [
      { label: 'Admin App', url: 'https://play.google.com/store/apps/details?id=com.atmezai.admin.admin' },
      { label: 'Employee App', url: 'https://play.google.com/store/apps/details?id=com.atmezai.employee.atmezai_employee' },
    ],
  },
  {
    id: 'studydesk',
    i18nKey: 'projects.studydesk',
    type: 'web', // React web app
    stack: ['React.js', 'Redux Toolkit', 'Node.js', 'Express.js', 'MongoDB', 'Mongoose', 'JWT', 'Multer', 'Recharts', 'Framer Motion'],
    color: '#3b82f6',
    emoji: '📚',
    github: 'https://github.com/azzamabdulkhadar/StudyDesk.git',
    images: [studydeskDashboard, studydeskMyDay, studydeskNotes, studydeskActivity, studydeskSettings],
  },
  {
    id: 'bloodhub',
    i18nKey: 'projects.bloodhub',
    type: 'web', // React web app
    stack: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'JWT', 'REST APIs', 'Bootstrap'],
    color: '#ef4444',
    emoji: '🩸',
    github: 'https://github.com/azzamabdulkhadar/BloodHub.git',
    images: [
      // Add your BloodHub screenshots to src/assets/images/bloodHud/ folder
      // Recommended: 1280x800px or 1440x900px PNG screenshots
      'https://images.unsplash.com/photo-1615461066841-6116e61058f4?w=800&h=500&fit=crop',
      'https://images.unsplash.com/photo-1579154204601-01588f351e67?w=800&h=500&fit=crop',
      'https://images.unsplash.com/photo-1536856136534-bb679c52a9aa?w=800&h=500&fit=crop',
    ],
  },
];
