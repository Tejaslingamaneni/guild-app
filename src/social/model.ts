export type Visibility = "public" | "approval" | "private";
export type Participation = "joined" | "pending" | "declined" | "waitlisted";
export type Profile = {
  id: string;
  name: string;
  username: string;
  bio: string;
  area: string;
  activities: string[];
  color: string;
  initials: string;
  discoverable: boolean;
  photo?: string;
};
export type Plan = {
  id: string;
  title: string;
  activity: string;
  host: string;
  circle?: string;
  description: string;
  time: string;
  end?: string;
  place: string;
  lat: number;
  lng: number;
  area: string;
  capacity: number;
  visibility: Visibility;
  approval: boolean;
  status: "upcoming" | "cancelled" | "completed";
  participants: Record<string, Participation>;
  cost: string;
  access: string;
  photo?: string;
  sourcePost?: string;
};
export type Circle = {
  id: string;
  name: string;
  activity: string;
  area: string;
  description: string;
  visibility: Visibility;
  owner: string;
  members: Record<string, "member" | "pending" | "moderator">;
  pinned: string;
  color: string;
  photo?: string;
};
export type Post = {
  id: string;
  author: string;
  body: string;
  activity?: string;
  area: string;
  place?: string;
  created: string;
  kind: "text" | "question" | "photo" | "plan" | "recap";
  plan?: string;
  circle?: string;
  photo?: string;
  likes: string[];
  saved: string[];
};
export type Message = {
  sharedPost?: string;
  id: string;
  author: string;
  body: string;
  created: string;
  replyTo?: string;
  photo?: string;
  reactions: string[];
};
export type Notice = {
  actor?: string;
  id: string;
  user: string;
  text: string;
  route: string;
  read: boolean;
};
export type State = {
  version: 1;
  user: string;
  onboarded: boolean;
  area: string;
  profiles: Profile[];
  plans: Plan[];
  circles: Circle[];
  posts: Post[];
  replies: Record<string, Message[]>;
  messages: Record<string, Message[]>;
  following: Record<string, string[]>;
  activities: Record<string, string[]>;
  blocks: Record<string, string[]>;
  requests: Record<string, "pending" | "accepted" | "declined">;
  notices: Notice[];
  reports: { id: string; user: string; target: string; reason: string }[];
  presence: Record<
    string,
    { activity: string; audience: string; expires: number; place?: string }
  >;
  preferences: Record<string, boolean>;
  drafts: Record<string, string>;
};
export const activityList = [
  {
    id: "Basketball",
    icon: "basketball",
    color: "#d67845",
    description: "Good runs. Better company.",
  },
  {
    id: "Coffee",
    icon: "coffee",
    color: "#936b48",
    description: "A familiar face over a flat white.",
  },
  {
    id: "Photography",
    icon: "camera",
    color: "#577c86",
    description: "See your neighborhood a little differently.",
  },
  {
    id: "Hiking",
    icon: "mountain",
    color: "#558266",
    description: "Fresh air, shared trails.",
  },
  {
    id: "Gaming",
    icon: "gamepad",
    color: "#7972ac",
    description: "Find your next favorite teammates.",
  },
  {
    id: "Studying",
    icon: "book",
    color: "#b69a4a",
    description: "A little focus, a little company.",
  },
  {
    id: "Fitness",
    icon: "fitness",
    color: "#ae675e",
    description: "Move at your own pace, together.",
  },
  {
    id: "Music",
    icon: "music",
    color: "#657dad",
    description: "Something good is playing nearby.",
  },
];
const later = (days: number, hour: number, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  if (days === 0 && d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
  return d.toISOString();
};
const ago = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();
const p = (
  id: string,
  name: string,
  initials: string,
  color: string,
  activities: string[],
  bio: string,
): Profile => ({
  id,
  name,
  initials,
  color,
  activities,
  bio,
  username: name.toLowerCase().replace(" ", "."),
  area: "Mission District",
  discoverable: true,
});
const m = (id: string, author: string, body: string, mins = 15): Message => ({
  id,
  author,
  body,
  created: ago(mins),
  reactions: [],
});
export function seed(): State {
  return {
    version: 1,
    user: "maya",
    onboarded: false,
    area: "Mission District",
    profiles: [
      p(
        "maya",
        "Maya Chen",
        "MC",
        "#e7b7a3",
        ["Photography", "Coffee", "Basketball"],
        "Usually carrying a camera. Always up for a good coffee and a new perspective.",
      ),
      p(
        "jordan",
        "Jordan Lee",
        "JL",
        "#a9c0aa",
        ["Basketball", "Coffee"],
        "A decent jump shot, an excellent playlist. Hosting a weekly run at Dolores.",
      ),
      p(
        "sofia",
        "Sofia Martinez",
        "SM",
        "#d4b4cf",
        ["Photography", "Hiking"],
        "Finding the little things in the city. Film, long walks, and golden hour.",
      ),
      p(
        "alex",
        "Alex Rivera",
        "AR",
        "#c2ba97",
        ["Coffee", "Studying"],
        "New to the neighborhood. On a very unofficial mission to try every café.",
      ),
      p(
        "noah",
        "Noah Williams",
        "NW",
        "#b2b9d4",
        ["Basketball", "Gaming"],
        "Pickup games and low-key weekends. Happy to meet new people.",
      ),
      p(
        "priya",
        "Priya Shah",
        "PS",
        "#dfc282",
        ["Hiking", "Coffee"],
        "Weekend trails, weekday coffee. Everyone is welcome on my hikes.",
      ),
      p(
        "eli",
        "Eli Brooks",
        "EB",
        "#acd0ce",
        ["Basketball", "Music"],
        "Here for the music, staying for the people.",
      ),
      p(
        "sam",
        "Sam Taylor",
        "ST",
        "#d9ada1",
        ["Basketball", "Photography"],
        "Big fan of a spontaneous plan.",
      ),
      p(
        "leo",
        "Leo Kim",
        "LK",
        "#bfc6a0",
        ["Basketball", "Fitness"],
        "Let’s get outside.",
      ),
      p(
        "ava",
        "Ava Johnson",
        "AJ",
        "#c6b7de",
        ["Basketball", "Studying"],
        "One more game?",
      ),
    ],
    plans: [
      {
        id: "basketball",
        title: "A few hoops after work",
        activity: "Basketball",
        host: "jordan",
        circle: "hoops",
        description:
          "Need two more for a friendly 4-on-4 at Dolores. Nothing too serious — just a good run before sunset. I’ll bring the ball. First timers are very welcome!",
        time: later(0, 18),
        end: later(0, 19, 30),
        place: "Dolores Park basketball court",
        lat: 37.7594,
        lng: -122.4267,
        area: "Mission District",
        capacity: 8,
        visibility: "public",
        approval: false,
        status: "upcoming",
        participants: {
          jordan: "joined",
          noah: "joined",
          eli: "joined",
          sam: "joined",
          leo: "joined",
          ava: "joined",
        },
        cost: "Free",
        access: "Public outdoor court · Step-free entrance on 19th Street",
        photo: "/images/basketball.jpg",
      },
      {
        id: "coffee",
        title: "Coffee, company, no agenda",
        activity: "Coffee",
        host: "alex",
        circle: "coffee-club",
        description:
          "Taking a screen break at Ritual. Come say hi, bring a book, or just hang out. No need to stay the whole time.",
        time: later(0, 16, 30),
        place: "Ritual Coffee Roasters",
        lat: 37.7565,
        lng: -122.4214,
        area: "Mission District",
        capacity: 5,
        visibility: "public",
        approval: false,
        status: "upcoming",
        participants: { alex: "joined", sofia: "joined" },
        cost: "Buy your own drink",
        access: "Indoor seating · Ask venue about accessibility",
        photo: "/images/coffee.jpg",
      },
      {
        id: "photowalk",
        title: "Chasing the last light",
        activity: "Photography",
        host: "sofia",
        circle: "photo-club",
        description:
          "A slow walk through the Mission, finding murals and little pockets of evening light. Phone cameras absolutely count. Meet outside the alley entrance.",
        time: later(1, 17, 30),
        place: "Clarion Alley",
        lat: 37.7632,
        lng: -122.4216,
        area: "Mission District",
        capacity: 8,
        visibility: "public",
        approval: false,
        status: "upcoming",
        participants: { sofia: "joined", sam: "joined", maya: "joined" },
        cost: "Free",
        access: "Outdoor city walk · Some uneven pavement",
        photo: "/images/street.jpg",
      },
      {
        id: "hike",
        title: "A slower Sunday on the trails",
        activity: "Hiking",
        host: "priya",
        circle: "trail-club",
        description:
          "An easy loop, plenty of breaks, and snacks with a view. Request a spot so we can coordinate transport together.",
        time: later(5, 9),
        place: "Twin Peaks trailhead",
        lat: 37.7525,
        lng: -122.4477,
        area: "Twin Peaks",
        capacity: 6,
        visibility: "public",
        approval: true,
        status: "upcoming",
        participants: { priya: "joined", sofia: "joined" },
        cost: "Free",
        access: "Uneven terrain · Moderate inclines",
      },
      {
        id: "study",
        title: "Quiet study, good company",
        activity: "Studying",
        host: "ava",
        description:
          "Two focused hours in the library study room. Add yourself to the waitlist if a seat opens up.",
        time: later(1, 14),
        place: "Mission Branch Library",
        lat: 37.7519,
        lng: -122.4197,
        area: "Mission District",
        capacity: 2,
        visibility: "public",
        approval: false,
        status: "upcoming",
        participants: { ava: "joined", alex: "joined" },
        cost: "Free",
        access: "Accessible entrance and elevator",
      },
    ],
    circles: [
      {
        id: "hoops",
        name: "Mission Pickup",
        activity: "Basketball",
        area: "Mission District",
        description:
          "Same court. Familiar faces. Casual basketball around the Mission — come for a game, stay for the people.",
        visibility: "public",
        owner: "jordan",
        members: {
          jordan: "moderator",
          noah: "member",
          eli: "member",
          sam: "member",
          leo: "member",
          ava: "member",
        },
        pinned:
          "Welcome! We usually play Tuesdays at 6 at Dolores. All levels welcome. Be kind, call your own fouls, and say hello 👋",
        color: "#d87947",
        photo: "/images/basketball.jpg",
      },
      {
        id: "photo-club",
        name: "Through the Viewfinder",
        activity: "Photography",
        area: "Mission District",
        description:
          "Photo walks, favorite corners, and a place to share what caught your eye. Every camera welcome.",
        visibility: "public",
        owner: "sofia",
        members: { sofia: "moderator", maya: "member", sam: "member" },
        pinned:
          "Introduce yourself and share something you’ve photographed lately. Please ask before photographing other members.",
        color: "#6a8d90",
        photo: "/images/street.jpg",
      },
      {
        id: "coffee-club",
        name: "The Coffee Regulars",
        activity: "Coffee",
        area: "Mission District",
        description:
          "Your neighborhood table. Café recommendations, afternoon breaks, and conversations that go nowhere in the best way.",
        visibility: "public",
        owner: "alex",
        members: { alex: "moderator", sofia: "member", priya: "member" },
        pinned:
          "No agenda needed. Pick a café, post a plan, and pull up a chair.",
        color: "#a3835d",
        photo: "/images/coffee.jpg",
      },
      {
        id: "trail-club",
        name: "The Sunday Trail",
        activity: "Hiking",
        area: "Twin Peaks",
        description:
          "Unhurried hikes and a little room to breathe. Request to join and tell us about your favorite trail.",
        visibility: "approval",
        owner: "priya",
        members: { priya: "moderator", sofia: "member" },
        pinned: "Leave no trace. Check the route details and bring water.",
        color: "#5f8063",
      },
      {
        id: "private-club",
        name: "Friends’ table",
        activity: "Cooking",
        area: "Mission District",
        description: "Private circle",
        visibility: "private",
        owner: "alex",
        members: { alex: "moderator", priya: "member" },
        pinned: "Private dinner details",
        color: "#b27965",
      },
    ],
    posts: [
      {
        id: "p1",
        author: "jordan",
        body: "Anyone up for a few hoops tonight? 🏀\nWe need two more for a friendly 4-on-4. All levels welcome — just bring yourself.",
        activity: "Basketball",
        area: "Mission District",
        place: "Dolores Park",
        created: ago(12),
        kind: "plan",
        plan: "basketball",
        likes: ["noah", "eli", "sam"],
        saved: [],
      },
      {
        id: "p2",
        author: "sofia",
        body: "A little frame from yesterday’s walk across the city. San Francisco never gets old. ☀️\nAnyone have a favorite little corner to photograph?",
        activity: "Photography",
        area: "Mission District",
        place: "Mission District",
        created: ago(38),
        kind: "photo",
        photo: "/images/street.jpg",
        circle: "photo-club",
        likes: ["maya", "sam", "alex", "priya"],
        saved: [],
      },
      {
        id: "p3",
        author: "alex",
        body: "Very important neighborhood research: where’s your go-to spot for a coffee and a quiet hour with a book? Bonus points for a sunny window.",
        activity: "Coffee",
        area: "Mission District",
        created: ago(56),
        kind: "question",
        likes: ["sofia", "priya"],
        saved: [],
      },
      {
        id: "p4",
        author: "priya",
        body: "A little reminder that you don’t need a big plan to get outside. Yesterday’s walk turned into two hours of talking and a new favorite bakery.",
        activity: "Hiking",
        area: "Mission District",
        created: ago(130),
        kind: "recap",
        likes: ["sofia", "alex"],
        saved: [],
      },
      {
        id: "p5",
        author: "sam",
        body: "Anyone else still learning to shoot on film? Would love to swap tips. I just got my first roll back and, well… we’re calling it experimental.",
        activity: "Photography",
        area: "Mission District",
        created: ago(185),
        kind: "text",
        likes: ["sofia"],
        saved: [],
      },
    ],
    replies: {
      p1: [
        m("r1", "noah", "I’m in! Bringing an extra ball too.", 8),
        m("r2", "jordan", "Perfect. We’ll be on the court closest to 19th.", 6),
      ],
      p2: [
        m(
          "r3",
          "sam",
          "The light down Balmy Alley in the afternoon is unreal.",
          20,
        ),
        m("r4", "sofia", "@sam Adding that to our next walk!", 18),
      ],
      p3: [
        m(
          "r5",
          "priya",
          "The back garden at Stable is my favorite. So peaceful.",
          30,
        ),
        m(
          "r6",
          "sofia",
          "Ritual on Valencia! Grab the table by the window.",
          24,
        ),
      ],
    },
    messages: {
      "plan:basketball": [
        m(
          "b1",
          "jordan",
          "Hey everyone! Court closest to 19th Street. I’ll be there a few minutes early.",
          25,
        ),
        m("b2", "noah", "I’ve got an extra ball if we need it.", 19),
        m("b3", "sam", "Perfect. Looking forward to meeting everyone!", 12),
      ],
      "plan:photowalk": [
        m(
          "ph1",
          "sofia",
          "Let’s meet at the Valencia end of Clarion Alley. Bring whatever camera you like!",
          42,
        ),
        m("ph2", "sam", "Phone camera crew reporting for duty 📱", 35),
      ],
      "circle:hoops": [
        m("h1", "jordan", "Last week was a good one. Same time this week?", 80),
        m("h2", "eli", "Absolutely. That last game was so close.", 65),
        m(
          "h3",
          "noah",
          "If anyone’s new, come along! Very friendly crowd.",
          40,
        ),
      ],
      "circle:photo-club": [
        m(
          "c1",
          "sofia",
          "What’s one photo you’re glad you stopped to take this week?",
          60,
        ),
        m("c2", "sam", "A tiny dog in a very large sweater. Zero regrets.", 44),
        m("c3", "sofia", "That is exactly the energy we need here.", 38),
      ],
      "circle:coffee-club": [
        m(
          "co1",
          "alex",
          "Found a free table at Ritual yesterday. Should we make coffee a weekly thing?",
          95,
        ),
        m(
          "co2",
          "priya",
          "Yes please. A standing invitation sounds lovely.",
          80,
        ),
      ],
      "circle:trail-club": [
        m(
          "t1",
          "priya",
          "Members: meet at the trailhead, and bring water.",
          50,
        ),
      ],
      "circle:private-club": [
        m("private1", "alex", "Private dinner planning.", 20),
      ],
    },
    following: { maya: ["sofia"], jordan: ["noah"] },
    activities: { maya: ["Photography", "Coffee", "Basketball"] },
    blocks: {},
    requests: {},
    notices: [
      {
        id: "n1",
        user: "maya",
        text: "Sofia shared the meeting spot for Chasing the last light.",
        route: "/chat/plan:photowalk",
        read: false,
      },
    ],
    reports: [],
    presence: {},
    preferences: {},
    drafts: {},
  };
}
export const me = (s: State) => s.profiles.find((p) => p.id === s.user)!;
export const blocked = (s: State, a: string, b = s.user) =>
  !!s.blocks[a]?.includes(b) || !!s.blocks[b]?.includes(a);
export const isMember = (c: Circle, u: string) =>
  !!c.members[u] && c.members[u] !== "pending";
export const visibleCircle = (s: State, c: Circle | undefined) =>
  !!c &&
  !blocked(s, c.owner) &&
  (c.visibility !== "private" || isMember(c, s.user));
export const visiblePlan = (s: State, p: Plan) =>
  !blocked(s, p.host) &&
  (p.visibility !== "private" ||
    p.host === s.user ||
    p.participants[s.user] === "joined") &&
  (!p.circle ||
    visibleCircle(
      s,
      s.circles.find((c) => c.id === p.circle)!,
    ));
export const seats = (p: Plan) =>
  Math.max(
    0,
    p.capacity -
      Object.values(p.participants).filter((v) => v === "joined").length,
  );
// An unspecified end uses a two-hour discovery window, not an attendance claim.
export const planPhase = (
  p: Plan,
  now = Date.now(),
): "upcoming" | "active" | "ended" | "cancelled" | "completed" => {
  if (p.status !== "upcoming") return p.status;
  const start = Date.parse(p.time);
  const end = p.end ? Date.parse(p.end) : start + 2 * 3600000;
  if (!Number.isFinite(start) || !Number.isFinite(end) || now >= end)
    return "ended";
  return now >= start ? "active" : "upcoming";
};
export const planOpen = (p: Plan, now = Date.now()) =>
  ["upcoming", "active"].includes(planPhase(p, now));
export const canChat = (s: State, key: string) => {
  const [kind, id] = key.split(":");
  if (kind === "plan") {
    const p = s.plans.find((p) => p.id === id);
    return !!p && visiblePlan(s, p) && p.participants[s.user] === "joined";
  }
  if (kind === "circle") {
    const c = s.circles.find((c) => c.id === id);
    return !!c && visibleCircle(s, c) && isMember(c, s.user);
  }
  const users = id?.split("~") || [];
  return (
    kind === "dm" &&
    users.includes(s.user) &&
    users.length === 2 &&
    !blocked(
      s,
      users.find((u) => u !== s.user)!,
    ) &&
    s.requests[key] === "accepted"
  );
};
export const conversation = (s: State, key: string) =>
  canChat(s, key)
    ? (s.messages[key] || []).filter((m) => !blocked(s, m.author))
    : [];
export const publicPosts = (s: State) =>
  s.posts.filter(
    (p) =>
      !blocked(s, p.author) &&
      (!p.plan ||
        s.plans.some(
          (plan) =>
            plan.id === p.plan &&
            plan.visibility === "public" &&
            visiblePlan(s, plan),
        )) &&
      (!p.circle ||
        s.circles.some(
          (c) =>
            c.id === p.circle &&
            c.visibility === "public" &&
            visibleCircle(s, c),
        )),
  );
export function dmKey(a: string, b: string) {
  return "dm:" + [a, b].sort().join("~");
}
export type Action = { type: string; [key: string]: any };
export function transition(state: State, a: Action): State {
  const s: State = JSON.parse(JSON.stringify(state));
  const u = s.user;
  const id = () =>
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  const notice = (user: string, text: string, route: string) => {
    const category = route.startsWith("/plan/")
      ? "plan-notifications"
      : "message-notifications";
    if (s.preferences[user + ":" + category] === false || blocked(s, user, u))
      return;
    s.notices.unshift({ id: id(), user, text, route, read: false, actor: u });
  };
  const fail = (message: string): never => {
    throw new Error(message);
  };
  switch (a.type) {
    case "profile": {
      const p = me(s);
      p.name = String(a.name || p.name)
        .trim()
        .slice(0, 60);
      p.bio = String(a.bio ?? p.bio).slice(0, 240);
      p.area = a.area || p.area;
      p.activities = a.activities || p.activities;
      p.discoverable = a.discoverable ?? p.discoverable;
      p.photo = a.photo ?? p.photo;
      s.area = p.area;
      s.activities[u] = p.activities;
      s.onboarded = true;
      break;
    }
    case "account":
      if (!s.profiles.some((p) => p.id === a.user)) fail("Profile not found.");
      s.user = a.user;
      break;
    case "area":
      s.area = a.area;
      break;
    case "follow":
      if (blocked(s, a.user)) fail("This profile is unavailable.");
      s.following[u] = (s.following[u] || []).includes(a.user)
        ? s.following[u].filter((x) => x !== a.user)
        : [...(s.following[u] || []), a.user];
      break;
    case "activity":
      s.activities[u] = (s.activities[u] || []).includes(a.activity)
        ? s.activities[u].filter((x) => x !== a.activity)
        : [...(s.activities[u] || []), a.activity];
      break;
    case "joinPlan": {
      const p = s.plans.find((p) => p.id === a.id);
      if (!p || !visiblePlan(s, p)) fail("This plan is unavailable.");
      if (!planOpen(p!)) fail("This plan is no longer accepting participants.");
      if (["joined", "pending", "waitlisted"].includes(p!.participants[u]))
        return state;
      p!.participants[u] = p!.approval
        ? "pending"
        : seats(p!)
          ? "joined"
          : "waitlisted";
      notice(
        u,
        p!.participants[u] === "joined"
          ? `You’re in! ${p!.title}`
          : p!.participants[u] === "pending"
            ? "Your request is with the host."
            : "You’re on the waitlist.",
        `/plan/${p!.id}`,
      );
      if (p!.approval)
        notice(
          p!.host,
          `${me(s).name} requested to join ${p!.title}.`,
          `/plan/${p!.id}`,
        );
      break;
    }
    case "leavePlan": {
      const p = s.plans.find((p) => p.id === a.id);
      if (!p) fail("Plan not found.");
      if (p!.host === u) fail("Hosts can cancel their plan from Manage plan.");
      const was = p!.participants[u] === "joined";
      delete p!.participants[u];
      if (was && planOpen(p!)) {
        const waiting = Object.keys(p!.participants).find(
          (k) => p!.participants[k] === "waitlisted" && !blocked(s, k, p!.host),
        );
        if (waiting) {
          p!.participants[waiting] = "joined";
          notice(
            waiting,
            `A spot opened up — you’re in ${p!.title}.`,
            `/plan/${p!.id}`,
          );
        }
      }
      break;
    }
    case "approvePlan": {
      const p = s.plans.find((p) => p.id === a.id);
      if (!p || p.host !== u) fail("Only the host can manage requests.");
      if (!planOpen(p!)) fail("This plan is closed.");
      if (!["pending", "waitlisted"].includes(p!.participants[a.user]))
        fail("This request is no longer pending.");
      if (a.approve && seats(p!) === 0) fail("This plan is full.");
      p!.participants[a.user] = a.approve ? "joined" : "declined";
      notice(
        a.user,
        a.approve
          ? `You’re approved for ${p!.title}.`
          : `Your request for ${p!.title} was declined.`,
        `/plan/${p!.id}`,
      );
      break;
    }
    case "updatePlan": {
      const p = s.plans.find((p) => p.id === a.id);
      if (!p || p.host !== u) fail("Only the host can edit this plan.");
      const update = { ...a.patch };
      const allowed = [
        "time",
        "place",
        "description",
        "status",
        "capacity",
        "lat",
        "lng",
        "area",
        "end",
      ];
      Object.keys(update).forEach((k) => {
        if (!allowed.includes(k)) fail("Unsupported plan change.");
      });
      if (
        update.status &&
        !["upcoming", "cancelled", "completed"].includes(update.status)
      )
        fail("Choose a valid plan status.");
      if (
        update.capacity !== undefined &&
        (!Number.isInteger(update.capacity) ||
          update.capacity < 2 ||
          update.capacity > 100)
      )
        fail("Choose a capacity between 2 and 100.");
      if (
        update.time &&
        Date.parse(update.time) !== Date.parse(p!.time) &&
        (!Number.isFinite(Date.parse(update.time)) ||
          Date.parse(update.time) <= Date.now())
      )
        fail("Choose a valid future start time.");
      if (
        update.capacity &&
        update.capacity <
          Object.values(p!.participants).filter((v) => v === "joined").length
      )
        fail("Capacity cannot be less than the people already joined.");
      if (update.time && p!.end && update.end === undefined) {
        update.end = new Date(
          Date.parse(update.time) + Date.parse(p!.end) - Date.parse(p!.time),
        ).toISOString();
      }
      if (
        update.end &&
        (!Number.isFinite(Date.parse(update.end)) ||
          Date.parse(update.end) <= Date.parse(update.time || p!.time))
      )
        fail("End time must be after the start.");
      Object.assign(p!, update);
      if (planOpen(p!) && update.capacity) {
        for (const waiting of Object.keys(p!.participants)) {
          if (!seats(p!)) break;
          if (
            p!.participants[waiting] === "waitlisted" &&
            !blocked(s, waiting, p!.host)
          ) {
            p!.participants[waiting] = "joined";
            notice(
              waiting,
              `A spot opened up — you’re in ${p!.title}.`,
              `/plan/${p!.id}`,
            );
          }
        }
      }
      Object.keys(p!.participants)
        .filter(
          (k) =>
            k !== u &&
            ["joined", "pending", "waitlisted"].includes(p!.participants[k]),
        )
        .forEach((k) =>
          notice(
            k,
            `${p!.title}: ${update.status || "details updated. Check the time and meeting place."}`,
            `/plan/${p!.id}`,
          ),
        );
      break;
    }
    case "createPlan": {
      if (
        a.plan.end &&
        (!Number.isFinite(Date.parse(a.plan.end)) ||
          Date.parse(a.plan.end) <= Date.parse(a.plan.time))
      )
        fail("End time must be after the start.");
      if (!a.plan.title?.trim() || !a.plan.place?.trim() || !a.plan.activity)
        fail("Add a title, activity, and public meeting place.");
      if (
        !Number.isFinite(Date.parse(a.plan.time)) ||
        new Date(a.plan.time).getTime() <= Date.now()
      )
        fail("Choose a future start time.");
      if (!(
        Number.isInteger(a.plan.capacity) &&
        a.plan.capacity >= 2 &&
        a.plan.capacity <= 100
      ))
        fail("Choose a capacity between 2 and 100.");
      if (a.plan.circle) {
        const c = s.circles.find((c) => c.id === a.plan.circle);
        if (!c || !isMember(c, u))
          fail("Join this circle before hosting a plan.");
      }
      const plan: Plan = {
        ...a.plan,
        id: a.id || id(),
        host: u,
        participants: { [u]: "joined" },
        status: "upcoming",
      };
      s.plans.unshift(plan);
      if (s.plans.filter((p) => p.id === plan.id).length > 1)
        fail("This plan already exists.");
      if (
        plan.visibility === "public" &&
        (!plan.circle ||
          s.circles.some(
            (c) => c.id === plan.circle && c.visibility === "public",
          ))
      )
        s.posts.unshift({
          id: id(),
          author: u,
          body: plan.description || plan.title,
          area: plan.area,
          activity: plan.activity,
          kind: "plan",
          plan: plan.id,
          circle: plan.circle,
          created: new Date().toISOString(),
          likes: [],
          saved: [],
        });
      break;
    }
    case "joinCircle": {
      const c = s.circles.find((c) => c.id === a.id);
      if (!c || !visibleCircle(s, c)) fail("This circle is restricted.");
      if (c!.visibility === "private" && !isMember(c!, u))
        fail("You need an invitation.");
      if (!c!.members[u])
        c!.members[u] = c!.visibility === "approval" ? "pending" : "member";
      if (c!.members[u] === "pending")
        notice(
          c!.owner,
          `${me(s).name} requested to join ${c!.name}.`,
          `/circle/${c!.id}`,
        );
      break;
    }
    case "leaveCircle": {
      const c = s.circles.find((c) => c.id === a.id);
      if (c?.owner === u) fail("Owners must keep membership in this demo.");
      if (c) delete c.members[u];
      break;
    }
    case "approveCircle": {
      const c = s.circles.find((c) => c.id === a.id);
      if (!c || !(c.owner === u || c.members[u] === "moderator"))
        fail("Only moderators can manage requests.");
      if (c!.members[a.user] !== "pending")
        fail("This request is no longer pending.");
      if (a.approve) c!.members[a.user] = "member";
      else delete c!.members[a.user];
      notice(
        a.user,
        a.approve
          ? `Welcome to ${c!.name}!`
          : `Your request for ${c!.name} was declined.`,
        `/circle/${c!.id}`,
      );
      break;
    }
    case "createCircle": {
      if (!a.circle.name.trim()) fail("Give your circle a name.");
      s.circles.unshift({
        ...a.circle,
        id: a.id || id(),
        owner: u,
        members: { [u]: "moderator" },
        pinned:
          "Welcome! Introduce yourself and help us make this a welcoming space.",
      });
      break;
    }
    case "post": {
      if (!String(a.body || "").trim()) fail("Write a little something first.");
      if (a.circle) {
        const c = s.circles.find((c) => c.id === a.circle);
        if (!c || c.visibility !== "public" || !isMember(c, u))
          fail(
            "Only members can share their own conversation from a public circle.",
          );
      }
      s.posts.unshift({
        id: a.id || id(),
        author: u,
        body: a.body.trim().slice(0, 2500),
        activity: a.activity,
        area: s.area,
        created: new Date().toISOString(),
        kind: a.photo ? "photo" : a.kind || "text",
        photo: a.photo,
        circle: a.circle,
        likes: [],
        saved: [],
      });
      break;
    }
    case "editPost": {
      const p = s.posts.find((p) => p.id === a.id);
      if (!p || p.author !== u) fail("Only the author can edit this post.");
      if (!a.body.trim()) fail("A post cannot be empty.");
      p!.body = a.body.trim().slice(0, 2500);
      break;
    }
    case "deletePost": {
      const p = s.posts.find((p) => p.id === a.id);
      if (!p || p.author !== u) fail("Only the author can delete this post.");
      s.posts = s.posts.filter((p) => p.id !== a.id);
      delete s.replies[a.id];
      break;
    }
    case "reactPost":
    case "save": {
      const p = publicPosts(s).find((p) => p.id === a.id);
      if (!p) fail("This post is unavailable.");
      const k = a.type === "save" ? "saved" : "likes";
      p![k] = p![k].includes(u) ? p![k].filter((x) => x !== u) : [...p![k], u];
      break;
    }
    case "reply": {
      if (!publicPosts(s).some((p) => p.id === a.id))
        fail("This conversation is unavailable.");
      if (!a.body.trim()) fail("Write a reply first.");
      if (
        a.replyTo &&
        !(s.replies[a.id] || []).some(
          (m) => m.id === a.replyTo && !blocked(s, m.author),
        )
      )
        fail(
          "The message you’re replying to is unavailable. Cancel the reply and try again.",
        );
      if (
        a.messageId &&
        (s.replies[a.id] || []).some((m) => m.id === a.messageId)
      )
        return state;
      (s.replies[a.id] ??= []).push({
        ...m(a.messageId || id(), u, a.body.trim().slice(0, 2500), 0),
        replyTo: a.replyTo,
        photo: a.photo,
      });
      const author = s.posts.find((p) => p.id === a.id)!.author;
      if (author !== u)
        notice(author, `${me(s).name} replied to your post.`, `/post/${a.id}`);
      break;
    }
    case "send": {
      if (!canChat(s, a.key))
        fail("Join this conversation or accept the message request first.");
      if (!a.body.trim() && !a.photo) fail("Write a message first.");
      if (a.replyTo && !conversation(s, a.key).some((m) => m.id === a.replyTo))
        fail(
          "The message you’re replying to is unavailable. Cancel the reply and try again.",
        );
      if (a.sharedPost && !publicPosts(s).some((p) => p.id === a.sharedPost))
        fail("This post is no longer available to share.");
      if (
        a.messageId &&
        (s.messages[a.key] || []).some((m) => m.id === a.messageId)
      )
        return state;
      (s.messages[a.key] ??= []).push({
        ...m(a.messageId || id(), u, a.body.trim().slice(0, 2500), 0),
        sharedPost: a.sharedPost,
        replyTo: a.replyTo,
        photo: a.photo,
      });
      for (const person of s.profiles) {
        if (person.id === u || !canChat({ ...s, user: person.id }, a.key))
          continue;
        if (
          a.key.startsWith("circle:") &&
          s.preferences[person.id + ":mute:" + a.key.slice(7)]
        )
          continue;
        notice(person.id, `${me(s).name} sent a message.`, `/chat/${a.key}`);
      }
      break;
    }
    case "reactMessage": {
      const list = a.post
        ? publicPosts(s).some((p) => p.id === a.post)
          ? s.replies[a.post]
          : null
        : canChat(s, a.key)
          ? s.messages[a.key]
          : null;
      const msg = list?.find((m) => m.id === a.id);
      if (!msg || blocked(s, msg.author)) fail("This message is unavailable.");
      msg!.reactions = msg!.reactions.includes(u)
        ? msg!.reactions.filter((x) => x !== u)
        : [...msg!.reactions, u];
      break;
    }
    case "dmRequest": {
      if (
        a.user === u ||
        !s.profiles.some((p) => p.id === a.user) ||
        blocked(s, a.user)
      )
        fail("This profile is unavailable.");
      const key = dmKey(u, a.user);
      if (s.requests[key] === "declined")
        fail("This message request was declined.");
      if (!s.requests[key]) {
        s.requests[key] = "pending";
        s.messages[key] = [
          m(id(), u, a.body || "Hi! Would love to connect.", 0),
        ];
        notice(
          a.user,
          `${me(s).name} sent you a message request.`,
          `/messages`,
        );
      }
      break;
    }
    case "acceptRequest": {
      const first = s.messages[a.key]?.[0];
      if (
        !a.key.startsWith("dm:") ||
        a.key.slice(3).split("~").length !== 2 ||
        !a.key.slice(3).split("~").includes(u) ||
        s.requests[a.key] !== "pending" ||
        !first ||
        first.author === u ||
        blocked(s, first.author)
      )
        fail("Only the recipient can respond to this request.");
      s.requests[a.key] = a.accept ? "accepted" : "declined";
      break;
    }
    case "block": {
      if (a.user === u) fail("You cannot block yourself.");
      s.blocks[u] = [...new Set([...(s.blocks[u] || []), a.user])];
      s.following[u] = (s.following[u] || []).filter((x) => x !== a.user);
      break;
    }
    case "unblock":
      s.blocks[u] = (s.blocks[u] || []).filter((x) => x !== a.user);
      break;
    case "report":
      s.reports.push({ id: id(), user: u, target: a.target, reason: a.reason });
      break;
    case "readNotices":
      s.notices
        .filter((n) => n.user === u && (!a.id || n.id === a.id))
        .forEach((n) => (n.read = true));
      break;
    case "preference":
      s.preferences[`${u}:${a.key}`] = a.value;
      break;
    case "presence":
      if (a.clear) delete s.presence[u];
      else
        s.presence[u] = {
          activity: a.activity,
          audience: a.audience,
          expires: Date.now() + a.minutes * 60000,
          place: a.place,
        };
      break;
    case "draft":
      s.drafts[`${u}:${a.key}`] = a.value;
      break;
    default:
      fail("That action is not available.");
  }
  return s;
}
