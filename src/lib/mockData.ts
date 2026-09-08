// ── Date helpers (computed once at module load so events land in current week) ──

function getMondayOfCurrentWeek(): Date {
  const today = new Date();
  const dow = today.getDay(); // 0 = Sun
  const monday = new Date(today);
  monday.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function weekDay(dayIndex: number, hour: number, minute = 0): string {
  const d = new Date(getMondayOfCurrentWeek());
  d.setDate(d.getDate() + dayIndex);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function daysFromNow(n: number, hour = 12, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

// ── Map pins ───────────────────────────────────────────────────────────────────

export const MOCK_PINS = [
  { id: 'mq1', title: 'Golden Gate Sunrise Run',  latitude: 37.8199, longitude: -122.4783, colorHex: '#e63946', guildName: 'Trail Blazers'   },
  { id: 'mq2', title: 'Coit Tower Sketch Session', latitude: 37.8024, longitude: -122.4058, colorHex: '#2d7a4f', guildName: 'Urban Explorers' },
  { id: 'mq3', title: 'Mission Murals Walk',        latitude: 37.7599, longitude: -122.4148, colorHex: '#2d7a4f', guildName: 'Urban Explorers' },
  { id: 'mq4', title: 'Twin Peaks Night Hike',      latitude: 37.7525, longitude: -122.4477, colorHex: '#8338ec', guildName: 'Night Owls'      },
  { id: 'mq5', title: 'Ferry Building Market',      latitude: 37.7956, longitude: -122.3935, colorHex: '#e63946', guildName: 'Trail Blazers'   },
  { id: 'mq6', title: 'Dolores Park Yoga',          latitude: 37.7596, longitude: -122.4269, colorHex: '#f59e0b', guildName: 'Morning Movers'  },
];

// ── Map avatar ─────────────────────────────────────────────────────────────────

export const MOCK_MAP_PROFILE = { photo_url: null as string | null, verified: false, name: 'Alex Rivera' };

// ── Guilds ─────────────────────────────────────────────────────────────────────

export const MOCK_GUILDS = [
  { id: 'gg1', name: 'Trail Blazers',   color_hex: '#e63946', member_count: 12, joined_at: daysFromNow(0),    unread: 3 },
  { id: 'gg2', name: 'Urban Explorers', color_hex: '#2d7a4f', member_count: 8,  joined_at: daysFromNow(-1),   unread: 0 },
  { id: 'gg3', name: 'Night Owls',      color_hex: '#8338ec', member_count: 5,  joined_at: daysFromNow(-7),   unread: 1 },
];

// ── Board (trial quests from guilds the user hasn't joined) ───────────────────

export const MOCK_TRIAL_CARDS = [
  {
    id: 'tc1', guild_id: 'tg1', guild_name: 'Morning Movers', guild_color: '#f59e0b',
    title: 'Sunrise Yoga at Dolores Park',
    scheduled_at: daysFromNow(1, 7, 0), location: 'Dolores Park, SF', member_count: 6,
  },
  {
    id: 'tc2', guild_id: 'tg2', guild_name: 'Art Collective', guild_color: '#e76f51',
    title: 'Watercolor Painting Session',
    scheduled_at: daysFromNow(2, 14, 30), location: 'Yerba Buena Gardens', member_count: 4,
  },
  {
    id: 'tc3', guild_id: 'tg3', guild_name: 'SF Founders', guild_color: '#457b9d',
    title: 'Tech Talks & Coffee',
    scheduled_at: daysFromNow(3, 10, 0), location: 'Blue Bottle, SoMa', member_count: 11,
  },
  {
    id: 'tc4', guild_id: 'tg4', guild_name: 'Readers Circle', guild_color: '#06b6d4',
    title: 'Book Swap & Discussion',
    scheduled_at: daysFromNow(5, 11, 0), location: 'City Lights Bookstore', member_count: 8,
  },
];

// ── Schedule (events in the current week from user's guilds) ──────────────────

export const MOCK_CAL_EVENTS = [
  { id: 'ce1', title: 'Trail Run',          guild_color: '#e63946', scheduled_at: weekDay(0, 8, 0)  },
  { id: 'ce2', title: 'City Walk',          guild_color: '#2d7a4f', scheduled_at: weekDay(1, 16, 0) },
  { id: 'ce3', title: 'Night Photo Walk',   guild_color: '#8338ec', scheduled_at: weekDay(3, 20, 30)},
  { id: 'ce4', title: 'Weekend Hike',       guild_color: '#e63946', scheduled_at: weekDay(5, 9, 0)  },
  { id: 'ce5', title: 'Explore the Marina', guild_color: '#2d7a4f', scheduled_at: weekDay(6, 14, 0) },
];

// ── Profile ────────────────────────────────────────────────────────────────────

export const MOCK_PROFILE = {
  id:        'guest',
  name:      'Alex Rivera',
  age:       27,
  location:  'San Francisco, CA',
  photo_url: null as string | null,
  verified:  false,
};

export const MOCK_STATS = { guildCount: 3, questCount: 14, streak: 5 };

export const MOCK_USER_PASSIONS = [
  { id: 'up1', label: 'Hiking'       },
  { id: 'up2', label: 'Photography'  },
  { id: 'up3', label: 'Coffee'       },
];

// ── Guild chat ─────────────────────────────────────────────────────────────────

function minutesAgo(n: number): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - n);
  return d.toISOString();
}

export const MOCK_CHAT_MESSAGES = [
  { id: 'cm1', guild_id: 'gg1', user_id: 'u2',    content: 'Anyone up for the Golden Gate run Saturday?',          created_at: minutesAgo(42) },
  { id: 'cm2', guild_id: 'gg1', user_id: 'u3',    content: "I'm in! What time?",                                   created_at: minutesAgo(39) },
  { id: 'cm3', guild_id: 'gg1', user_id: 'u2',    content: "Let's do 7am -- beat the crowds",                      created_at: minutesAgo(38) },
  { id: 'cm4', guild_id: 'gg1', user_id: 'guest', content: 'Sounds perfect, see you there!',                       created_at: minutesAgo(35) },
  { id: 'cm5', guild_id: 'gg1', user_id: 'u3',    content: "I'll bring extra water this time",                     created_at: minutesAgo(30) },
  { id: 'cm6', guild_id: 'gg1', user_id: 'u4',    content: "Can I join even though I haven't done the trail before?", created_at: minutesAgo(18) },
  { id: 'cm7', guild_id: 'gg1', user_id: 'u2',    content: "Absolutely, it's beginner-friendly",                   created_at: minutesAgo(16) },
  { id: 'cm8', guild_id: 'gg1', user_id: 'u4',    content: 'Awesome, adding it to my calendar now',                created_at: minutesAgo(12) },
  { id: 'cm9', guild_id: 'gg1', user_id: 'guest', content: 'See everyone Saturday!',                               created_at: minutesAgo(5)  },
];

export const MOCK_CHAT_SENDERS: Record<string, { name: string }> = {
  guest: { name: 'Alex Rivera' },
  u2:    { name: 'Jordan Lee'  },
  u3:    { name: 'Sam Park'    },
  u4:    { name: 'Casey Morgan' },
};

// ── Quest details ──────────────────────────────────────────────────────────────

export const MOCK_QUEST_DETAILS: Record<string, {
  title: string;
  guild_name: string;
  guild_color: string;
  is_trial: boolean;
  scheduled_at: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
  members: Array<{ user_id: string; name: string }>;
}> = {
  mq1: {
    title: 'Golden Gate Sunrise Run', guild_name: 'Trail Blazers', guild_color: '#e63946',
    is_trial: false, scheduled_at: daysFromNow(2, 7, 0),
    location: 'Golden Gate Bridge, SF', latitude: 37.8199, longitude: -122.4783,
    description: 'An early morning run across the Golden Gate Bridge. Comfortable pace with photo stops along the way. All fitness levels welcome.',
    members: [{ user_id: 'u2', name: 'Jordan Lee' }, { user_id: 'u3', name: 'Sam Park' }, { user_id: 'u5', name: 'Riley Kim' }],
  },
  mq2: {
    title: 'Coit Tower Sketch Session', guild_name: 'Urban Explorers', guild_color: '#2d7a4f',
    is_trial: false, scheduled_at: daysFromNow(3, 10, 0),
    location: 'Coit Tower, Telegraph Hill', latitude: 37.8024, longitude: -122.4058,
    description: 'Bring your sketchbook and capture the iconic views from Coit Tower. No artistic experience necessary.',
    members: [{ user_id: 'u3', name: 'Sam Park' }, { user_id: 'u6', name: 'Morgan Chen' }],
  },
  mq3: {
    title: 'Mission Murals Walk', guild_name: 'Urban Explorers', guild_color: '#2d7a4f',
    is_trial: false, scheduled_at: daysFromNow(4, 14, 0),
    location: 'Mission District, SF', latitude: 37.7599, longitude: -122.4148,
    description: "A guided walk through the Mission's most vibrant murals and street art. Ends with tacos at a local spot.",
    members: [{ user_id: 'u3', name: 'Sam Park' }, { user_id: 'u4', name: 'Casey Morgan' }, { user_id: 'u6', name: 'Morgan Chen' }, { user_id: 'u7', name: 'Devon Park' }],
  },
  mq4: {
    title: 'Twin Peaks Night Hike', guild_name: 'Night Owls', guild_color: '#8338ec',
    is_trial: false, scheduled_at: daysFromNow(5, 20, 0),
    location: 'Twin Peaks, SF', latitude: 37.7525, longitude: -122.4477,
    description: 'A night hike up Twin Peaks for stunning city lights views. Bring a jacket and a headlamp.',
    members: [{ user_id: 'u4', name: 'Casey Morgan' }],
  },
  mq5: {
    title: 'Ferry Building Market', guild_name: 'Trail Blazers', guild_color: '#e63946',
    is_trial: false, scheduled_at: daysFromNow(6, 9, 0),
    location: 'Ferry Building Marketplace', latitude: 37.7956, longitude: -122.3935,
    description: "Explore the Saturday farmers market at the Ferry Building. We'll sample local food and check out the artisan vendors.",
    members: [{ user_id: 'u2', name: 'Jordan Lee' }, { user_id: 'u5', name: 'Riley Kim' }, { user_id: 'u7', name: 'Devon Park' }],
  },
  mq6: {
    title: 'Dolores Park Yoga', guild_name: 'Morning Movers', guild_color: '#f59e0b',
    is_trial: false, scheduled_at: daysFromNow(1, 8, 30),
    location: 'Dolores Park, SF', latitude: 37.7596, longitude: -122.4269,
    description: 'Outdoor yoga session on the grassy hill at Dolores Park. Bring your mat. Suitable for all levels.',
    members: [{ user_id: 'u5', name: 'Riley Kim' }, { user_id: 'u8', name: 'Taylor Quinn' }],
  },
  tc1: {
    title: 'Sunrise Yoga at Dolores Park', guild_name: 'Morning Movers', guild_color: '#f59e0b',
    is_trial: true, scheduled_at: daysFromNow(1, 7, 0),
    location: 'Dolores Park, SF', latitude: 37.7596, longitude: -122.4269,
    description: "Start your day with a sunrise yoga session at Dolores Park. This is a trial quest — a chance to see if Morning Movers is the right guild for you.",
    members: [
      { user_id: 'u5', name: 'Riley Kim' }, { user_id: 'u8', name: 'Taylor Quinn' },
      { user_id: 'u9', name: 'Jordan Lee' }, { user_id: 'u10', name: 'Casey Lin' },
      { user_id: 'u11', name: 'Sam Chen' }, { user_id: 'u12', name: 'Alex Wu' },
    ],
  },
  tc2: {
    title: 'Watercolor Painting Session', guild_name: 'Art Collective', guild_color: '#e76f51',
    is_trial: true, scheduled_at: daysFromNow(2, 14, 30),
    location: 'Yerba Buena Gardens, SF', latitude: 37.7849, longitude: -122.4018,
    description: 'Try watercolor painting outdoors in Yerba Buena Gardens. All materials provided — no experience needed.',
    members: [
      { user_id: 'u6', name: 'Morgan Chen' }, { user_id: 'u13', name: 'Jamie Park' },
      { user_id: 'u14', name: 'Sam Rivera' }, { user_id: 'u15', name: 'Quinn Davis' },
    ],
  },
  tc3: {
    title: 'Tech Talks & Coffee', guild_name: 'SF Founders', guild_color: '#457b9d',
    is_trial: true, scheduled_at: daysFromNow(3, 10, 0),
    location: 'Blue Bottle Coffee, SoMa', latitude: 37.779, longitude: -122.4061,
    description: 'An informal gathering of builders and founders. Share what you are working on, get feedback, and make connections.',
    members: [
      { user_id: 'u16', name: 'Alex Johnson' }, { user_id: 'u17', name: 'Sam Patel' },
      { user_id: 'u18', name: 'Jordan Lee' }, { user_id: 'u19', name: 'Casey Wang' },
      { user_id: 'u20', name: 'Riley Kim' }, { user_id: 'u21', name: 'Morgan Liu' },
      { user_id: 'u22', name: 'Devon Park' }, { user_id: 'u23', name: 'Taylor Chen' },
      { user_id: 'u24', name: 'Jamie Wu' }, { user_id: 'u25', name: 'Quinn Rivera' },
      { user_id: 'u26', name: 'Avery Davis' },
    ],
  },
  tc4: {
    title: 'Book Swap & Discussion', guild_name: 'Readers Circle', guild_color: '#06b6d4',
    is_trial: true, scheduled_at: daysFromNow(5, 11, 0),
    location: 'City Lights Bookstore, North Beach', latitude: 37.7978, longitude: -122.4068,
    description: 'Bring a book you love and swap it for one you have not read. We discuss picks over coffee.',
    members: [
      { user_id: 'u27', name: 'Sam Park' }, { user_id: 'u28', name: 'Jordan Chen' },
      { user_id: 'u29', name: 'Riley Davis' }, { user_id: 'u30', name: 'Casey Johnson' },
      { user_id: 'u31', name: 'Morgan Kim' }, { user_id: 'u32', name: 'Devon Lee' },
      { user_id: 'u33', name: 'Taylor Wang' }, { user_id: 'u34', name: 'Jamie Lin' },
    ],
  },
};

export const MOCK_ALL_PASSIONS = [
  { id: 'ap1',  label: 'Art'         },
  { id: 'ap2',  label: 'Climbing'    },
  { id: 'up3',  label: 'Coffee'      },
  { id: 'ap3',  label: 'Cooking'     },
  { id: 'ap4',  label: 'Cycling'     },
  { id: 'ap5',  label: 'Gaming'      },
  { id: 'up1',  label: 'Hiking'      },
  { id: 'ap6',  label: 'Music'       },
  { id: 'up2',  label: 'Photography' },
  { id: 'ap7',  label: 'Reading'     },
  { id: 'ap8',  label: 'Running'     },
  { id: 'ap9',  label: 'Surfing'     },
  { id: 'ap10', label: 'Travel'      },
  { id: 'ap11', label: 'Writing'     },
  { id: 'ap12', label: 'Yoga'        },
];
