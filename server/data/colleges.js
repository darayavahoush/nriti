/**
 * Seed pilot colleges with campus help maps and exam schedules (F1, F11, Campus help map).
 */
export const COLLEGES = [
  {
    code: 'INDEPENDENT',
    name: 'Independent Student (No college linked)',
    city: 'All India',
    examStart: null,
    examEnd: null,
    helpMap: null,
  },
  {
    code: 'PILOT01',
    name: 'Shanti Arts & Science College',
    city: 'Pune',
    examStart: '2026-12-01',
    examEnd: '2026-12-22',
    helpMap: {
      counsellor: {
        name: 'Dr. Meera Kulkarni (Campus Counsellor)',
        location: 'Student Wellness Room, Ground Floor, Admin Block B',
        hours: 'Mon–Sat, 10:00 AM – 5:30 PM',
        phone: '+91-20-2550-0114',
        email: 'counsellor@shanticollege.edu.in',
      },
      committee: {
        name: 'Internal Complaints & Anti-Harassment Committee (ICC)',
        location: 'Room 204, Main Building (Confidential Drop-box outside)',
        hours: 'Mon–Fri, 10:00 AM – 4:30 PM',
        phone: '+91-20-2550-0199',
        email: 'icc@shanticollege.edu.in',
      },
      peerSupport: {
        name: 'Saathi Student Listening Circle & Clubs',
        location: 'Library Courtyard / Arts Studio 3',
        hours: 'Wed & Fri, 5:00 PM – 6:30 PM',
        notes: 'Open tea & board games evening, student-led.',
      },
      nearby: [
        {
          name: 'Sassoon General Hospital Psychiatry OPD',
          distance: '3.2 km',
          cost: 'Free / nominal govt fee',
          hours: 'Mon–Sat, 9:00 AM – 1:00 PM',
        },
        {
          name: 'iCall Psychosocial Helpline (TISS)',
          distance: 'Phone / Email',
          cost: 'Free',
          hours: 'Mon–Sat, 8:00 AM – 10:00 PM (9152987821)',
        },
      ],
    },
  },
  {
    code: 'PILOT02',
    name: 'Narmada Institute of Technology',
    city: 'Bhopal',
    examStart: '2026-12-05',
    examEnd: '2026-12-28',
    helpMap: {
      counsellor: {
        name: 'Raghavendra Tiwari, M.Phil (Student Counsellor)',
        location: 'Health & Counselling Centre, Hostel Road',
        hours: 'Mon–Fri, 9:30 AM – 6:00 PM',
        phone: '+91-755-267-0210',
        email: 'wellness@narmadatech.ac.in',
      },
      committee: {
        name: 'Gender Sensitisation & Internal Complaints Committee',
        location: 'Dean of Students Office, Wing A',
        hours: 'Mon–Fri, 10:00 AM – 5:00 PM',
        phone: '+91-755-267-0255',
        email: 'icc@narmadatech.ac.in',
      },
      peerSupport: {
        name: 'Hostel Peer Mentors & Music/Sports Clubs',
        location: 'SAC Hall, Ground Floor',
        hours: 'Tue & Thu, 6:00 PM – 7:30 PM',
        notes: 'No registration needed; drop by for chai or badminton.',
      },
      nearby: [
        {
          name: 'AIIMS Bhopal Psychiatry & Behavioural Medicine',
          distance: '6.5 km',
          cost: 'Free / nominal ₹10 OPD',
          hours: 'Mon–Sat, 8:30 AM – 1:00 PM',
        },
      ],
    },
  },
  {
    code: 'DEMO18',
    name: 'Nriti Demo Campus',
    city: 'Bengaluru',
    examStart: '2026-12-01',
    examEnd: '2026-12-24',
    helpMap: {
      counsellor: {
        name: 'Ananya Deshmukh (Campus Counsellor)',
        location: 'Counselling Room 12, Student Centre',
        hours: 'Mon–Sat, 9:30 AM – 5:30 PM',
        phone: '+91-80-2293-0100',
        email: 'counsellor@demo-campus.edu.in',
      },
      committee: {
        name: 'Campus Harassment & Grievance Committee',
        location: 'Student Affairs Desk, Block 1',
        hours: 'Mon–Fri, 10:00 AM – 5:00 PM',
        phone: '+91-80-2293-0144',
        email: 'icc@demo-campus.edu.in',
      },
      peerSupport: {
        name: 'Campus Clubs, Reading Circle & Peer Support',
        location: 'Amphitheatre Lawn & Library Annex',
        hours: 'Daily evenings 5:00 PM – 7:00 PM',
        notes: 'Open student clubs: sketching, chess, running, film circle.',
      },
      nearby: [
        {
          name: 'NIMHANS Walk-in Screening Clinic',
          distance: '5.0 km',
          cost: 'Free / nominal govt fee',
          hours: 'Mon–Sat, 9:00 AM – 12:30 PM',
        },
      ],
    },
  },
];

export function findCollege(code) {
  const norm = String(code || '').trim().toUpperCase();
  return COLLEGES.find((c) => c.code === norm) || null;
}
