import test from "node:test";
import assert from "node:assert/strict";
import {
  seed,
  transition,
  canChat,
  conversation,
  visibleCircle,
  visiblePlan,
  seats,
  blocked,
  publicPosts,
  dmKey,
  planPhase,
  planOpen,
} from "./model";
const as = (s: ReturnType<typeof seed>, user: string) =>
  transition(s, { type: "account", user });
test("message preferences and circle mute control local delivery", () => {
  let s = seed();
  s.preferences["sofia:message-notifications"] = false;
  s.preferences["sam:mute:photo-club"] = true;
  const before = s.notices.length;
  s = transition(s, { type: "send", key: "circle:photo-club", body: "Hello" });
  assert.ok(
    !s.notices
      .slice(0, s.notices.length - before)
      .some((n) => ["sofia", "sam"].includes(n.user)),
  );
  s.preferences["sofia:message-notifications"] = true;
  s = transition(s, {
    type: "send",
    key: "circle:photo-club",
    body: "Hello again",
  });
  assert.ok(
    s.notices.some(
      (n) => n.user === "sofia" && n.route === "/chat/circle:photo-club",
    ),
  );
});
test("send retry is idempotent and reply targets stay inside their conversation", () => {
  let s = seed();
  const a = {
    type: "send",
    key: "circle:photo-club",
    body: "Hello",
    messageId: "retry-message",
  };
  s = transition(s, a);
  assert.equal(transition(s, a), s);
  assert.throws(
    () =>
      transition(s, {
        ...a,
        messageId: "new-message",
        replyTo: "missing-message",
      }),
    /unavailable/,
  );
});
test("sharing checks post visibility and retains a structured reference", () => {
  let s = seed();
  s = transition(s, {
    type: "send",
    key: "circle:photo-club",
    body: "Shared a post",
    sharedPost: "p1",
  });
  assert.equal(s.messages["circle:photo-club"].at(-1)!.sharedPost, "p1");
  s.posts[0].circle = "private-club";
  assert.throws(
    () =>
      transition(s, {
        type: "send",
        key: "circle:photo-club",
        body: "Shared a post",
        sharedPost: "p1",
      }),
    /no longer available/,
  );
});
test("opening one notification leaves other notifications unread", () => {
  let s = seed();
  s.notices.push(
    { id: "one", user: "maya", text: "One", route: "/board", read: false },
    { id: "two", user: "maya", text: "Two", route: "/board", read: false },
  );
  s = transition(s, { type: "readNotices", id: "one" });
  assert.equal(s.notices.find((n) => n.id === "one")!.read, true);
  assert.equal(s.notices.find((n) => n.id === "two")!.read, false);
});
test("plan phases use exact boundaries and explicit end times", () => {
  const p = seed().plans[0];
  const start = Date.parse(p.time);
  p.end = new Date(start + 3600000).toISOString();
  assert.equal(planPhase(p, start - 1), "upcoming");
  assert.equal(planPhase(p, start), "active");
  assert.equal(planPhase(p, start + 3599999), "active");
  assert.equal(planPhase(p, start + 3600000), "ended");
  assert.equal(planOpen(p, start + 3600000), false);
  p.status = "cancelled";
  assert.equal(planPhase(p, start), "cancelled");
  p.status = "completed";
  assert.equal(planPhase(p, start - 1), "completed");
});
test("legacy plans expire without falsely marking them completed", () => {
  const s = seed();
  const p = s.plans[0];
  p.time = new Date(Date.now() - 3 * 3600000).toISOString();
  delete p.end;
  assert.equal(planPhase(p), "ended");
  assert.equal(p.status, "upcoming");
  assert.throws(
    () => transition(s, { type: "joinPlan", id: p.id }),
    /no longer/,
  );
  assert.ok(canChat(as(s, p.host), "plan:" + p.id));
});
test("rescheduling preserves duration and rejects invalid end times", () => {
  let s = as(seed(), "jordan");
  const p = s.plans[0];
  p.end = new Date(Date.parse(p.time) + 3600000).toISOString();
  const time = new Date(Date.now() + 24 * 3600000).toISOString();
  s = transition(s, { type: "updatePlan", id: p.id, patch: { time } });
  assert.equal(
    Date.parse(s.plans[0].end!) - Date.parse(s.plans[0].time),
    3600000,
  );
  assert.throws(
    () =>
      transition(s, {
        type: "updatePlan",
        id: p.id,
        patch: { end: new Date(Date.parse(time) - 1).toISOString() },
      }),
    /after the start/,
  );
});
test("private circle invitations never publish their text to the area", () => {
  let s = as(seed(), "alex");
  s = transition(s, {
    type: "createPlan",
    id: "private-meet",
    plan: {
      ...s.plans[1],
      circle: "private-club",
      visibility: "public",
      time: new Date(Date.now() + 3600000).toISOString(),
    },
  });
  assert.ok(!s.posts.some((p) => p.plan === "private-meet"));
  s.posts.push({
    ...s.posts[0],
    id: "legacy-leak",
    plan: "private-meet",
    circle: undefined,
  });
  assert.ok(!publicPosts(as(s, "maya")).some((p) => p.id === "legacy-leak"));
});
test("hidden replies cannot be reacted to by identifier", () => {
  const s = seed();
  s.posts[0].circle = "private-club";
  s.replies[s.posts[0].id] = [
    {
      id: "hidden",
      author: "alex",
      body: "Private",
      created: new Date().toISOString(),
      reactions: [],
    },
  ];
  assert.throws(
    () =>
      transition(s, {
        type: "reactMessage",
        post: s.posts[0].id,
        id: "hidden",
      }),
    /unavailable/,
  );
});
test("capacity increases promote waitlisted people without overfilling", () => {
  let s = transition(seed(), { type: "joinPlan", id: "study" });
  s = transition(as(s, "ava"), {
    type: "updatePlan",
    id: "study",
    patch: { capacity: 3 },
  });
  assert.equal(
    s.plans.find((p) => p.id === "study")!.participants.maya,
    "joined",
  );
  assert.equal(seats(s.plans.find((p) => p.id === "study")!), 0);
});
test("request identity uses exact participants and declined requests stay closed", () => {
  let s = transition(seed(), {
    type: "dmRequest",
    user: "alex",
    body: "Hello",
  });
  const key = dmKey("maya", "alex");
  s = transition(as(s, "alex"), { type: "acceptRequest", key, accept: false });
  assert.throws(
    () => transition(s, { type: "acceptRequest", key, accept: true }),
    /recipient/,
  );
  assert.throws(
    () => transition(as(s, "maya"), { type: "dmRequest", user: "alex" }),
    /declined/,
  );
});
test("core journey: same plan, chat, circle, and ongoing community", () => {
  let s = seed();
  assert.equal(canChat(s, "plan:basketball"), false);
  s = transition(s, { type: "joinPlan", id: "basketball" });
  assert.equal(
    s.plans.find((p) => p.id === "basketball")!.participants.maya,
    "joined",
  );
  assert.equal(seats(s.plans[0]), 1);
  assert.equal(canChat(s, "plan:basketball"), true);
  s = transition(s, {
    type: "send",
    key: "plan:basketball",
    body: "Looking forward to it!",
  });
  assert.equal(conversation(s, "plan:basketball").at(-1)!.author, "maya");
  assert.equal(canChat(s, "circle:hoops"), false);
  s = transition(s, { type: "joinCircle", id: "hoops" });
  s = transition(s, {
    type: "send",
    key: "circle:hoops",
    body: "Thanks for the game. Same time next week?",
  });
  assert.equal(
    conversation(s, "circle:hoops").at(-1)!.body,
    "Thanks for the game. Same time next week?",
  );
  assert.equal(
    s.posts.find((p) => p.plan === "basketball")!.plan,
    s.plans.find((p) => p.circle === "hoops")!.id,
  );
});
test("last spots are serialized without overfilling; duplicate joins are idempotent", () => {
  let s = seed();
  for (const user of ["maya", "sofia", "alex"])
    s = transition(as(s, user), { type: "joinPlan", id: "basketball" });
  const p = s.plans.find((p) => p.id === "basketball")!;
  assert.equal(
    Object.values(p.participants).filter((x) => x === "joined").length,
    8,
  );
  assert.equal(p.participants.alex, "waitlisted");
  assert.equal(seats(p), 0);
  const again = transition(s, { type: "joinPlan", id: "basketball" });
  assert.equal(again, s);
});
test("leaving promotes the next waitlisted participant and notifies them", () => {
  let s = seed();
  for (const user of ["maya", "sofia", "alex"])
    s = transition(as(s, user), { type: "joinPlan", id: "basketball" });
  s = transition(as(s, "maya"), { type: "leavePlan", id: "basketball" });
  assert.equal(s.plans[0].participants.alex, "joined");
  assert.ok(
    s.notices.some((n) => n.user === "alex" && n.text.includes("spot opened")),
  );
  assert.equal(canChat(s, "plan:basketball"), false);
});
test("approval separates pending from approved chat access", () => {
  let s = transition(seed(), { type: "joinPlan", id: "hike" });
  assert.equal(
    s.plans.find((p) => p.id === "hike")!.participants.maya,
    "pending",
  );
  assert.equal(canChat(s, "plan:hike"), false);
  assert.throws(
    () =>
      transition(s, {
        type: "approvePlan",
        id: "hike",
        user: "maya",
        approve: true,
      }),
    /Only the host/,
  );
  s = transition(as(s, "priya"), {
    type: "approvePlan",
    id: "hike",
    user: "maya",
    approve: true,
  });
  s = as(s, "maya");
  assert.equal(canChat(s, "plan:hike"), true);
  assert.ok(
    s.notices.some((n) => n.user === "maya" && n.text.includes("approved")),
  );
});
test("declined request has no access", () => {
  let s = transition(seed(), { type: "joinPlan", id: "hike" });
  s = transition(as(s, "priya"), {
    type: "approvePlan",
    id: "hike",
    user: "maya",
    approve: false,
  });
  s = as(s, "maya");
  assert.equal(
    s.plans.find((p) => p.id === "hike")!.participants.maya,
    "declined",
  );
  assert.equal(canChat(s, "plan:hike"), false);
});
test("private circle messages and private circle metadata cannot be read by id", () => {
  const s = seed();
  const c = s.circles.find((c) => c.id === "private-club")!;
  assert.equal(visibleCircle(s, c), false);
  assert.deepEqual(conversation(s, "circle:private-club"), []);
  assert.throws(
    () => transition(s, { type: "joinCircle", id: c.id }),
    /restricted/,
  );
  assert.throws(
    () =>
      transition(s, { type: "send", key: "circle:private-club", body: "Hi" }),
    /Join this conversation/,
  );
  assert.ok(conversation(as(s, "alex"), "circle:private-club").length > 0);
});
test("requested circle membership reveals conversation only after moderator approval", () => {
  let s = transition(seed(), { type: "joinCircle", id: "trail-club" });
  assert.deepEqual(conversation(s, "circle:trail-club"), []);
  assert.throws(
    () =>
      transition(s, {
        type: "approveCircle",
        id: "trail-club",
        user: "maya",
        approve: true,
      }),
    /moderators/,
  );
  s = transition(as(s, "priya"), {
    type: "approveCircle",
    id: "trail-club",
    user: "maya",
    approve: true,
  });
  assert.ok(conversation(as(s, "maya"), "circle:trail-club").length > 0);
});
test("DM request is accepted by recipient only", () => {
  let s = transition(seed(), {
    type: "dmRequest",
    user: "alex",
    body: "Hi Alex",
  });
  const key = dmKey("maya", "alex");
  assert.equal(canChat(s, key), false);
  assert.throws(
    () => transition(s, { type: "acceptRequest", key, accept: true }),
    /recipient/,
  );
  s = transition(as(s, "alex"), { type: "acceptRequest", key, accept: true });
  assert.equal(canChat(s, key), true);
  assert.equal(canChat(as(s, "maya"), key), true);
  assert.equal(canChat(as(s, "jordan"), key), false);
});
test("blocking is symmetric for discovery and prevents DM access", () => {
  let s = transition(seed(), { type: "dmRequest", user: "alex" });
  const key = dmKey("maya", "alex");
  s = transition(as(s, "alex"), { type: "acceptRequest", key, accept: true });
  s = transition(as(s, "maya"), { type: "block", user: "alex" });
  assert.equal(blocked(s, "alex"), true);
  assert.equal(canChat(s, key), false);
  assert.ok(!publicPosts(s).some((p) => p.author === "alex"));
  assert.ok(
    !visiblePlan(
      s,
      s.plans.find((p) => p.id === "coffee")!,
    ),
  );
  s = as(s, "alex");
  assert.equal(blocked(s, "maya"), true);
  assert.equal(canChat(s, key), false);
  assert.throws(
    () => transition(s, { type: "dmRequest", user: "maya" }),
    /unavailable/,
  );
});
test("non-host edits fail; material edits notify joined participants", () => {
  let s = seed();
  assert.throws(
    () =>
      transition(s, {
        type: "updatePlan",
        id: "basketball",
        patch: { status: "cancelled" },
      }),
    /Only the host/,
  );
  s = transition(as(s, "jordan"), {
    type: "updatePlan",
    id: "basketball",
    patch: { status: "cancelled" },
  });
  assert.ok(
    s.notices.some((n) => n.user === "noah" && n.text.includes("cancelled")),
  );
  assert.throws(
    () => transition(as(s, "maya"), { type: "joinPlan", id: "basketball" }),
    /no longer/,
  );
});
test("capacity cannot drop below confirmed participants", () => {
  let s = as(seed(), "jordan");
  assert.throws(
    () =>
      transition(s, {
        type: "updatePlan",
        id: "basketball",
        patch: { capacity: 2 },
      }),
    /Capacity cannot/,
  );
});
test("only the author edits/deletes a public post", () => {
  let s = seed();
  assert.throws(
    () => transition(s, { type: "deletePost", id: "p1" }),
    /Only the author/,
  );
  s = transition(as(s, "jordan"), {
    type: "editPost",
    id: "p1",
    body: "New meeting details",
  });
  assert.equal(s.posts[0].body, "New meeting details");
  s = transition(s, { type: "deletePost", id: "p1" });
  assert.ok(!s.posts.some((p) => p.id === "p1"));
  assert.equal(s.replies.p1, undefined);
});
test("area exploration does not change profile home area or create presence", () => {
  const s = transition(seed(), { type: "area", area: "North Beach" });
  assert.equal(s.area, "North Beach");
  assert.equal(
    s.profiles.find((p) => p.id === "maya")!.area,
    "Mission District",
  );
  assert.deepEqual(s.presence, {});
});
test("presence is explicit and expires, activity following is separate", () => {
  let s = transition(seed(), { type: "activity", activity: "Music" });
  assert.deepEqual(s.presence, {});
  const before = Date.now();
  s = transition(s, {
    type: "presence",
    activity: "Coffee",
    audience: "My circles",
    minutes: 30,
  });
  assert.ok(s.presence.maya.expires >= before + 30 * 60000);
  assert.equal(s.presence.maya.place, undefined);
});
test("casual post becomes a plan without losing its original context", () => {
  let s = as(seed(), "alex");
  const post = s.posts.find((p) => p.id === "p3")!;
  s = transition(s, {
    type: "createPlan",
    id: "new-coffee",
    plan: {
      ...s.plans[1],
      title: "Coffee after class",
      time: new Date(Date.now() + 600000).toISOString(),
      sourcePost: post.id,
      capacity: 5,
    },
  });
  assert.equal(s.plans[0].sourcePost, "p3");
  assert.equal(s.replies.p3.length, 2);
  assert.equal(s.plans[0].host, "alex");
  assert.deepEqual(s.plans[0].participants, { alex: "joined" });
  assert.equal(s.posts[0].plan, "new-coffee");
});
