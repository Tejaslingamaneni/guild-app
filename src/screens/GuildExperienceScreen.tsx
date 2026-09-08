import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import MapView, { Marker } from "react-native-maps";
import {
  seed,
  transition,
  me,
  canChat,
  conversation,
  publicPosts,
  visiblePlan,
  visibleCircle,
  isMember,
  seats,
  State,
  Action,
  Plan,
} from "../social/model";
const tabs = ["Board", "Map", "Plans", "Circles", "Activities"];
const symbols: Record<string, string> = {
  Board: "▤",
  Map: "⌖",
  Plans: "▦",
  Circles: "◎",
  Activities: "✧",
};
const photos: Record<string, any> = {
  "/images/basketball.jpg": require("../../public/images/basketball.jpg"),
  "/images/street.jpg": require("../../public/images/street.jpg"),
  "/images/coffee.jpg": require("../../public/images/coffee.jpg"),
};
const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
export default function GuildExperienceScreen() {
  const [s, setS] = useState<State>(seed);
  const [tab, setTab] = useState("Board");
  const [route, setRoute] = useState("");
  const [stack, setStack] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [ready, setReady] = useState(false);
  const ref = useRef(s);
  ref.current = s;
  const scroll = useRef<ScrollView>(null);
  const { width } = useWindowDimensions();
  useEffect(() => {
    AsyncStorage.getItem("guild.native.social.v1")
      .then((raw) => {
        if (raw) {
          try {
            const data = JSON.parse(raw);
            if (data.version === 1) setS(data);
          } catch {
            Alert.alert("Local data unavailable", "Starting a fresh demo.");
          }
        }
        setReady(true);
      })
      .catch(() => {
        setReady(true);
        Alert.alert("Storage unavailable", "Changes may not be saved.");
      });
  }, []);
  const act = async (a: Action) => {
    try {
      const next = transition(ref.current, a);
      await AsyncStorage.setItem(
        "guild.native.social.v1",
        JSON.stringify(next),
      );
      ref.current = next;
      setS(next);
      return true;
    } catch (e) {
      Alert.alert(
        "Couldn’t complete that",
        e instanceof Error ? e.message : "Please try again.",
      );
      return false;
    }
  };
  const go = (r: string) => {
    setStack((v) => [...v, route]);
    setRoute(r);
    setBody("");
  };
  const back = () => {
    setRoute(stack.at(-1) || "");
    setStack((v) => v.slice(0, -1));
    setBody("");
  };
  const button = (
    label: string,
    fn: () => void,
    secondary = false,
    disabled = false,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={fn}
      style={[
        styles.button,
        secondary && styles.secondary,
        disabled && { opacity: 0.5 },
      ]}
    >
      <Text style={[styles.buttonText, secondary && { color: "#214f3e" }]}>
        {label}
      </Text>
    </Pressable>
  );
  const avatar = (id: string, size = 40) => {
    const p = s.profiles.find((p) => p.id === id);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={p?.name}
        onPress={() => go("profile:" + id)}
        style={[
          styles.avatar,
          { width: size, height: size, backgroundColor: p?.color },
        ]}
      >
        <Text style={styles.initials}>{p?.initials}</Text>
      </Pressable>
    );
  };
  const planCard = (p: Plan) => (
    <Pressable
      key={p.id}
      accessibilityRole="button"
      accessibilityLabel={p.title}
      onPress={() => go("plan:" + p.id)}
      style={styles.planCard}
    >
      {p.photo && (
        <Image
          source={photos[p.photo]}
          accessibilityLabel="Illustrative activity photo"
          style={styles.planImage}
        />
      )}
      <View style={styles.cardPadding}>
        <Text style={styles.meta}>
          {p.activity} · {when(p.time)}
        </Text>
        <Text style={styles.cardTitle}>{p.title}</Text>
        <Text style={styles.subtext}>⌖ {p.place}</Text>
        <View style={styles.spread}>
          <Text style={styles.spots}>
            {p.participants[s.user] === "joined"
              ? "You’re going"
              : seats(p)
                ? `${seats(p)} spots open`
                : "Full · Waitlist open"}
          </Text>
          {button("View plan ↗", () => go("plan:" + p.id), true)}
        </View>
      </View>
    </Pressable>
  );
  const postCard = (p: State["posts"][0]) => (
    <View style={styles.card} key={p.id}>
      <View style={styles.row}>
        {avatar(p.author)}
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>
            {s.profiles.find((u) => u.id === p.author)?.name}
          </Text>
          <Text style={styles.meta}>
            {p.area} · {p.activity}
          </Text>
        </View>
        <Pressable
          accessibilityLabel="Report post"
          onPress={() => go("report:post:" + p.id)}
        >
          <Text style={styles.more}>•••</Text>
        </Pressable>
      </View>
      <Text style={styles.postBody}>{p.body}</Text>
      {p.photo && (
        <Image
          source={photos[p.photo]}
          accessibilityLabel="Illustrative neighborhood photo"
          style={styles.feedPhoto}
        />
      )}{" "}
      {p.plan &&
        s.plans.find((x) => x.id === p.plan) &&
        planCard(s.plans.find((x) => x.id === p.plan)!)}
      <View style={styles.spread}>
        <Pressable
          style={styles.touch}
          onPress={() => act({ type: "reactPost", id: p.id })}
        >
          <Text style={styles.link}>
            {p.likes.includes(s.user) ? "♥" : "♡"} {p.likes.length}
          </Text>
        </Pressable>
        <Pressable style={styles.touch} onPress={() => go("post:" + p.id)}>
          <Text style={styles.link}>
            ◯ {(s.replies[p.id] || []).length} replies
          </Text>
        </Pressable>
        <Pressable
          style={styles.touch}
          onPress={() => act({ type: "save", id: p.id })}
        >
          <Text style={styles.link}>
            {p.saved.includes(s.user) ? "Saved" : "Save"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
  const circleCard = (c: State["circles"][0]) => (
    <Pressable
      key={c.id}
      style={styles.card}
      onPress={() => go("circle:" + c.id)}
    >
      <View style={styles.row}>
        <View style={[styles.circleSymbol, { backgroundColor: c.color }]}>
          <Text style={{ color: "white", fontSize: 25 }}>◎</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{c.name}</Text>
          <Text style={styles.meta}>
            {c.activity} ·{" "}
            {Object.values(c.members).filter((m) => m !== "pending").length}{" "}
            members
          </Text>
        </View>
        <Text style={styles.link}>↗</Text>
      </View>
      <Text style={styles.postBody}>{c.description}</Text>
      <Text style={styles.spots}>
        {isMember(c, s.user)
          ? "✓ You’re a member"
          : c.visibility === "approval"
            ? "Request to join"
            : "Public circle"}
      </Text>
    </Pressable>
  );
  const empty = (title: string, copy: string) => (
    <View style={styles.empty}>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.subtext}>{copy}</Text>
    </View>
  );
  const [kind, ...parts] = route.split(":");
  const id = parts.join(":");
  const p = s.plans.find((p) => p.id === id);
  const c = s.circles.find((c) => c.id === id);
  const profile = s.profiles.find((p) => p.id === id);
  const post = publicPosts(s).find((p) => p.id === id);
  const send = async () => {
    if (
      await act({ type: kind === "post" ? "reply" : "send", id, key: id, body })
    ) {
      setBody("");
      scroll.current?.scrollToEnd({ animated: true });
    }
  };
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => go("area")} style={styles.grow}>
          <Text style={styles.area}>⌖ {s.area} ⌄</Text>
          <Text style={styles.meta}>San Francisco, CA</Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Messages"
          onPress={() => go("messages")}
          style={styles.touch}
        >
          <Text style={styles.headerIcon}>◯</Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Notifications"
          onPress={() => go("notifications")}
          style={styles.touch}
        >
          <Text style={styles.headerIcon}>♧</Text>
        </Pressable>
        {avatar(s.user, 35)}
      </View>
      <View style={styles.demoStrip}>
        <Text style={styles.demoText}>
          LOCAL DEMO · Sample people · Saved on this device
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          width > 700 && { width: 650, alignSelf: "center" },
        ]}
      >
        <View style={styles.spread}>
          <View>
            <Text style={styles.title}>
              {tab === "Board" ? "The Board" : tab}
            </Text>
            <Text style={styles.subtitle}>
              {tab === "Board"
                ? "A little closer to your people."
                : tab === "Plans"
                  ? "An invitation to do something together."
                  : tab === "Circles"
                    ? "Somewhere to feel like a regular."
                    : tab === "Map"
                      ? "Public meeting places, never moving people."
                      : "Start with something you love."}
            </Text>
          </View>
        </View>
        {!s.onboarded && tab === "Board" && (
          <Pressable style={styles.welcome} onPress={() => go("setup")}>
            <Text style={styles.name}>Hey, welcome to the neighborhood.</Text>
            <Text style={styles.subtext}>
              Make it yours. Set up your profile →
            </Text>
          </Pressable>
        )}
        {tab === "Board" && (
          <>
            <View style={styles.card}>
              <View style={styles.row}>
                {avatar(s.user)}
                <Pressable style={styles.grow} onPress={() => go("compose")}>
                  <Text style={styles.subtext}>
                    What’s happening, {me(s).name.split(" ")[0]}?
                  </Text>
                </Pressable>
              </View>
              <View style={[styles.spread, { marginTop: 14 }]}>
                {button("Share a post", () => go("compose"), true)}
                {button("+ Make a plan", () => go("create"))}
              </View>
            </View>
            <Text style={styles.feedLabel}>
              FOR YOU · {s.area.toUpperCase()}
            </Text>
            {publicPosts(s)
              .filter((p) => p.area === s.area)
              .map(postCard)}
          </>
        )}
        {tab === "Plans" && (
          <>
            {button("+ Make a plan", () => go("create"))}
            <Text style={styles.sectionTitle}>Your upcoming plans</Text>
            {s.plans
              .filter(
                (p) => visiblePlan(s, p) && p.participants[s.user] === "joined",
              )
              .map(planCard)}
            <Text style={styles.sectionTitle}>Discover nearby</Text>
            {s.plans
              .filter(
                (p) =>
                  visiblePlan(s, p) &&
                  p.area === s.area &&
                  p.participants[s.user] !== "joined",
              )
              .map(planCard)}
          </>
        )}
        {tab === "Circles" && (
          <>
            {s.circles
              .filter((c) => visibleCircle(s, c) && c.area === s.area)
              .map(circleCard)}
            {button(
              "More community tools ↗",
              () =>
                Linking.openURL(
                  "https://guild-local.tlinga.chatgpt.site/#/circles",
                ),
              true,
            )}
          </>
        )}
        {tab === "Activities" && (
          <View style={styles.activityGrid}>
            {[
              "Basketball",
              "Coffee",
              "Photography",
              "Hiking",
              "Gaming",
              "Studying",
              "Fitness",
              "Music",
            ].map((a) => (
              <Pressable
                key={a}
                style={styles.activityTile}
                onPress={() => go("activity:" + a)}
              >
                <Text style={styles.activityIcon}>
                  {a === "Coffee"
                    ? "☕"
                    : a === "Photography"
                      ? "◎"
                      : a === "Hiking"
                        ? "△"
                        : "✧"}
                </Text>
                <Text style={styles.cardTitle}>{a}</Text>
                <Text style={styles.meta}>
                  {(s.activities[s.user] || []).includes(a)
                    ? "✓ Following"
                    : "Explore activity →"}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
        {tab === "Map" && (
          <>
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: 37.7594,
                longitude: -122.424,
                latitudeDelta: 0.035,
                longitudeDelta: 0.035,
              }}
              showsUserLocation={false}
            >
              {s.plans
                .filter((p) => visiblePlan(s, p) && p.status === "upcoming")
                .map((p) => (
                  <Marker
                    key={p.id}
                    coordinate={{ latitude: p.lat, longitude: p.lng }}
                    title={p.title}
                    description={p.place}
                    pinColor="#214f3e"
                    onCalloutPress={() => go("plan:" + p.id)}
                  />
                ))}
            </MapView>
            <Text style={styles.meta}>
              Public venues · Exploring doesn’t share your location
            </Text>
            <Text style={styles.sectionTitle}>Plans in the area</Text>
            {s.plans
              .filter((p) => visiblePlan(s, p) && p.area === s.area)
              .map(planCard)}
          </>
        )}
        <Text style={styles.endNote}>Guild · Made for being together.</Text>
      </ScrollView>
      <View style={styles.bottomTabs}>
        {tabs.map((t) => (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t }}
            key={t}
            onPress={() => setTab(t)}
            style={styles.tab}
          >
            <Text style={[styles.tabIcon, tab === t && styles.active]}>
              {symbols[t]}
            </Text>
            <Text style={[styles.tabLabel, tab === t && styles.active]}>
              {t}
            </Text>
          </Pressable>
        ))}
      </View>
      <Modal visible={!!route} animationType="slide" onRequestClose={back}>
        <SafeAreaView style={styles.modalRoot}>
          <View style={styles.modalHeader}>
            <Pressable
              accessibilityLabel="Back"
              onPress={back}
              style={styles.touch}
            >
              <Text style={styles.headerIcon}>←</Text>
            </Pressable>
            <Text style={styles.name}>
              {kind === "plan"
                ? "The plan"
                : kind === "circle"
                  ? "Your community"
                  : kind === "chat"
                    ? "Conversation"
                    : kind === "setup"
                      ? "Make yourself at home"
                      : kind.replace(/^./, (x) => x.toUpperCase())}
            </Text>
            <Pressable
              accessibilityLabel="Close"
              onPress={() => {
                setRoute("");
                setStack([]);
              }}
              style={styles.touch}
            >
              <Text style={styles.headerIcon}>×</Text>
            </Pressable>
          </View>
          <ScrollView
            ref={scroll}
            contentContainerStyle={styles.detailContent}
            keyboardShouldPersistTaps="handled"
          >
            {kind === "plan" &&
              (p && visiblePlan(s, p) ? (
                <>
                  {p.photo && (
                    <Image
                      source={photos[p.photo]}
                      style={styles.detailPhoto}
                    />
                  )}
                  <Text style={styles.meta}>
                    {p.activity} · {seats(p)} spots open
                  </Text>
                  <Text style={styles.title}>{p.title}</Text>
                  <Text style={styles.subtext}>
                    Hosted by {s.profiles.find((u) => u.id === p.host)?.name}
                  </Text>
                  <Text style={styles.fact}>▦ {when(p.time)}</Text>
                  <Text style={styles.fact}>⌖ {p.place}</Text>
                  <Text style={styles.postBody}>{p.description}</Text>
                  <Text style={styles.subtext}>
                    {p.cost} · {p.access}
                  </Text>
                  <Text style={styles.sectionTitle}>People going</Text>
                  {Object.keys(p.participants)
                    .filter((u) => p.participants[u] === "joined")
                    .map((u) => (
                      <View style={styles.person} key={u}>
                        {avatar(u)}
                        <Text style={styles.name}>
                          {s.profiles.find((p) => p.id === u)?.name}
                        </Text>
                      </View>
                    ))}
                  {p.participants[s.user] === "joined"
                    ? button("Open plan chat", () => go("chat:plan:" + p.id))
                    : button(
                        p.participants[s.user] === "pending"
                          ? "Request pending"
                          : p.participants[s.user] === "waitlisted"
                            ? "On the waitlist"
                            : p.approval
                              ? "Request to join"
                              : seats(p)
                                ? "Join plan"
                                : "Join waitlist",
                        () => act({ type: "joinPlan", id }),
                        false,
                        ["pending", "waitlisted", "declined"].includes(
                          p.participants[s.user],
                        ) || p.status !== "upcoming",
                      )}
                  {p.participants[s.user] &&
                    p.host !== s.user &&
                    button(
                      "Leave plan",
                      () => act({ type: "leavePlan", id }),
                      true,
                    )}
                  {p.circle && (
                    <>
                      <Text style={styles.sectionTitle}>
                        Keep the connection going
                      </Text>
                      {circleCard(s.circles.find((c) => c.id === p.circle)!)}
                    </>
                  )}
                  {p.host === s.user &&
                    Object.keys(p.participants)
                      .filter((u) => p.participants[u] === "pending")
                      .map((u) => (
                        <View style={styles.card} key={u}>
                          <Text>
                            {s.profiles.find((p) => p.id === u)?.name} requested
                            to join
                          </Text>
                          {button("Approve", () =>
                            act({
                              type: "approvePlan",
                              id,
                              user: u,
                              approve: true,
                            }),
                          )}
                          {button(
                            "Decline",
                            () =>
                              act({
                                type: "approvePlan",
                                id,
                                user: u,
                                approve: false,
                              }),
                            true,
                          )}
                        </View>
                      ))}
                </>
              ) : (
                empty(
                  "Plan unavailable",
                  "This plan is restricted or no longer available.",
                )
              ))}
            {kind === "circle" &&
              (c && visibleCircle(s, c) ? (
                <>
                  <View
                    style={[styles.circleSymbol, { backgroundColor: c.color }]}
                  >
                    <Text style={{ color: "white", fontSize: 25 }}>◎</Text>
                  </View>
                  <Text style={styles.title}>{c.name}</Text>
                  <Text style={styles.meta}>
                    {c.area} ·{" "}
                    {c.visibility === "public"
                      ? "Public circle"
                      : "Request to join"}
                  </Text>
                  <Text style={styles.postBody}>{c.description}</Text>
                  {isMember(c, s.user) ? (
                    <>
                      <View style={styles.welcome}>
                        <Text style={styles.subtext}>⌖ {c.pinned}</Text>
                      </View>
                      {button("Enter the conversation", () =>
                        go("chat:circle:" + id),
                      )}
                    </>
                  ) : (
                    button(
                      c.members[s.user] === "pending"
                        ? "Request pending"
                        : c.visibility === "approval"
                          ? "Request to join"
                          : "Join circle",
                      () => act({ type: "joinCircle", id }),
                      false,
                      c.members[s.user] === "pending",
                    )
                  )}
                  <Text style={styles.sectionTitle}>Upcoming plans</Text>
                  {s.plans
                    .filter((p) => p.circle === id && visiblePlan(s, p))
                    .map(planCard)}
                  {isMember(c, s.user) && (
                    <>
                      <Text style={styles.sectionTitle}>The conversation</Text>
                      {conversation(s, "circle:" + id).map((m) => (
                        <View style={styles.message} key={m.id}>
                          {avatar(m.author, 32)}
                          <View style={styles.grow}>
                            <Text style={styles.name}>
                              {s.profiles.find((p) => p.id === m.author)?.name}
                            </Text>
                            <Text style={styles.postBody}>{m.body}</Text>
                          </View>
                        </View>
                      ))}
                    </>
                  )}
                </>
              ) : (
                empty(
                  "Circle unavailable",
                  "Private conversations and restricted members stay private.",
                )
              ))}
            {(kind === "chat" || kind === "post") &&
              (kind === "post" ? (
                post ? (
                  <>
                    {postCard(post)}
                    {(s.replies[id] || []).map((m) => (
                      <View key={m.id} style={styles.message}>
                        {avatar(m.author, 32)}
                        <View style={styles.grow}>
                          <Text style={styles.name}>
                            {s.profiles.find((p) => p.id === m.author)?.name}
                          </Text>
                          <Text style={styles.postBody}>{m.body}</Text>
                        </View>
                      </View>
                    ))}
                  </>
                ) : (
                  empty("Post unavailable", "This post may have been deleted.")
                )
              ) : canChat(s, id) ? (
                <>
                  <Text style={styles.meta}>
                    DEMO CONVERSATION · NO LIVE CONNECTION
                  </Text>
                  {conversation(s, id).map((m) => (
                    <View key={m.id} style={styles.message}>
                      {avatar(m.author, 32)}
                      <View style={styles.grow}>
                        <Text style={styles.name}>
                          {s.profiles.find((p) => p.id === m.author)?.name}
                        </Text>
                        <Text style={styles.postBody}>{m.body}</Text>
                      </View>
                    </View>
                  ))}
                </>
              ) : (
                empty(
                  "Join first",
                  "This conversation is for plan participants or circle members.",
                )
              ))}
            {kind === "activity" && (
              <>
                <Text style={styles.title}>{id}</Text>
                {button(
                  (s.activities[s.user] || []).includes(id)
                    ? "✓ Following activity"
                    : "+ Follow activity",
                  () => act({ type: "activity", activity: id }),
                  true,
                )}
                <Text style={styles.sectionTitle}>Nearby plans</Text>
                {s.plans
                  .filter(
                    (p) =>
                      p.activity === id &&
                      visiblePlan(s, p) &&
                      p.area === s.area,
                  )
                  .map(planCard)}
                <Text style={styles.sectionTitle}>Find your circle</Text>
                {s.circles
                  .filter(
                    (c) =>
                      c.activity === id &&
                      c.visibility === "public" &&
                      visibleCircle(s, c),
                  )
                  .map(circleCard)}
                <Text style={styles.sectionTitle}>In the conversation</Text>
                {publicPosts(s)
                  .filter((p) => p.activity === id)
                  .map(postCard)}
              </>
            )}
            {kind === "profile" && profile && (
              <>
                {avatar(id, 80)}
                <Text style={styles.title}>{profile.name}</Text>
                <Text style={styles.meta}>
                  @{profile.username} · {profile.area}
                </Text>
                <Text style={styles.postBody}>{profile.bio}</Text>
                <Text style={styles.subtext}>
                  {profile.activities.join(" · ")}
                </Text>
                {id === s.user
                  ? button("Edit profile", () => go("setup"), true)
                  : button(
                      (s.following[s.user] || []).includes(id)
                        ? "Following"
                        : "+ Follow",
                      () => act({ type: "follow", user: id }),
                    )}
                <Text style={styles.sectionTitle}>Public circles</Text>
                {s.circles
                  .filter(
                    (c) =>
                      isMember(c, id) &&
                      c.visibility === "public" &&
                      visibleCircle(s, c),
                  )
                  .map(circleCard)}
                <Text style={styles.sectionTitle}>Public posts</Text>
                {publicPosts(s)
                  .filter((p) => p.author === id)
                  .map(postCard)}
                {button(
                  "Privacy and demo profiles",
                  () => go("settings"),
                  true,
                )}
              </>
            )}
            {kind === "area" && (
              <>
                <Text style={styles.title}>Look around. Stay private.</Text>
                <Text style={styles.postBody}>
                  Choose the area you want to explore. This never broadcasts
                  your presence or changes your profile’s home area.
                </Text>
                {["Mission District", "Twin Peaks", "North Beach"].map((a) => (
                  <View key={a}>
                    {button(
                      a,
                      () => {
                        act({ type: "area", area: a });
                        back();
                      },
                      true,
                    )}
                  </View>
                ))}
              </>
            )}
            {kind === "compose" && (
              <>
                <Text style={styles.title}>What’s happening?</Text>
                <TextInput
                  style={styles.textarea}
                  multiline
                  value={body}
                  onChangeText={setBody}
                  accessibilityLabel="Your post"
                  placeholder="A question, a little find, an invitation..."
                  maxLength={2500}
                />
                {button(
                  "Share post",
                  async () => {
                    if (await act({ type: "post", body })) back();
                  },
                  false,
                  !body.trim(),
                )}
              </>
            )}
            {kind === "create" && (
              <NativePlanForm
                state={s}
                act={act}
                onCreated={(id) => go("plan:" + id)}
              />
            )}
            {kind === "setup" && (
              <NativeProfileForm state={s} act={act} done={back} />
            )}
            {kind === "messages" && (
              <>
                <Text style={styles.title}>Your conversations</Text>
                {s.plans
                  .filter(
                    (p) =>
                      p.participants[s.user] === "joined" && visiblePlan(s, p),
                  )
                  .map((p) => (
                    <View style={styles.card} key={p.id}>
                      <Text style={styles.cardTitle}>{p.title}</Text>
                      <Text style={styles.meta}>Plan coordination</Text>
                      {button("Open chat", () => go("chat:plan:" + p.id), true)}
                    </View>
                  ))}
                {s.circles
                  .filter((c) => isMember(c, s.user) && visibleCircle(s, c))
                  .map((c) => (
                    <View style={styles.card} key={c.id}>
                      <Text style={styles.cardTitle}>{c.name}</Text>
                      <Text style={styles.meta}>Circle conversation</Text>
                      {button(
                        "Open chat",
                        () => go("chat:circle:" + c.id),
                        true,
                      )}
                    </View>
                  ))}
              </>
            )}
            {kind === "notifications" && (
              <>
                <Text style={styles.title}>Your updates</Text>
                {s.notices
                  .filter((n) => n.user === s.user)
                  .map((n) => (
                    <Pressable
                      key={n.id}
                      style={styles.card}
                      onPress={() => go(n.route.slice(1).replace("/", ":"))}
                    >
                      <Text style={styles.postBody}>{n.text}</Text>
                    </Pressable>
                  ))}
                {button(
                  "Mark all read",
                  () => act({ type: "readNotices" }),
                  true,
                )}
              </>
            )}
            {kind === "settings" && (
              <>
                <Text style={styles.title}>Local demo</Text>
                <Text style={styles.postBody}>
                  Your native authentication is preserved. This new social
                  experience uses separate local demo identities and data. It is
                  not connected to live Supabase social services.
                </Text>
                <Text style={styles.sectionTitle}>
                  Try another demo profile
                </Text>
                {s.profiles.map((p) => (
                  <View key={p.id}>
                    {button(
                      p.name,
                      () => act({ type: "account", user: p.id }),
                      true,
                    )}
                  </View>
                ))}
                {button("Full web experience ↗", () =>
                  Linking.openURL("https://guild-local.tlinga.chatgpt.site/"),
                )}
                <Text style={styles.subtext}>
                  Advanced privacy, message requests, circle creation, and photo
                  posting are available in the web demo. Native and web local
                  storage are independent.
                </Text>
              </>
            )}
            {kind === "report" && (
              <>
                <Text style={styles.title}>Report a concern</Text>
                <Text style={styles.postBody}>
                  Reports are saved locally. This demo has no connected
                  moderation team.
                </Text>
                <TextInput
                  style={styles.textarea}
                  multiline
                  value={body}
                  onChangeText={setBody}
                  placeholder="What happened?"
                  accessibilityLabel="Report reason"
                />
                {button(
                  "Save report",
                  async () => {
                    if (
                      await act({ type: "report", target: id, reason: body })
                    ) {
                      Alert.alert(
                        "Saved locally",
                        "No moderation team receives demo reports.",
                      );
                      back();
                    }
                  },
                  false,
                  !body.trim(),
                )}
              </>
            )}
          </ScrollView>
          {((kind === "post" && post) ||
            (kind === "chat" && canChat(s, id))) && (
            <View style={styles.chatComposer}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={body}
                onChangeText={setBody}
                placeholder="Say something..."
                accessibilityLabel="Message"
                maxLength={2500}
              />
              {button("Send", send, false, !body.trim())}
            </View>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
function NativePlanForm({
  state: s,
  act,
  onCreated,
}: {
  state: State;
  act: (a: Action) => Promise<boolean>;
  onCreated: (id: string) => void;
}) {
  const [title, setTitle] = useState(""),
    [description, setDescription] = useState(""),
    [activity, setActivity] = useState("Basketball"),
    [capacity, setCapacity] = useState("8");
  return (
    <View style={{ gap: 18 }}>
      <Text style={styles.title}>A simple invitation.</Text>
      <TextInput
        style={styles.input}
        placeholder="What do you have in mind?"
        accessibilityLabel="Plan title"
        value={title}
        onChangeText={setTitle}
      />
      <View style={styles.activityGrid}>
        {["Basketball", "Coffee", "Photography"].map((a) => (
          <Pressable
            key={a}
            style={[styles.chip, activity === a && styles.selectedChip]}
            onPress={() => setActivity(a)}
          >
            <Text style={styles.link}>{a}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.subtext}>
        Starts in 2 hours · Public · Open to join
      </Text>
      <TextInput
        style={styles.input}
        accessibilityLabel="Capacity including host"
        keyboardType="number-pad"
        value={capacity}
        onChangeText={setCapacity}
      />
      <TextInput
        style={styles.textarea}
        multiline
        placeholder="All levels welcome..."
        accessibilityLabel="Description"
        value={description}
        onChangeText={setDescription}
      />
      <Text style={styles.subtext}>
        Public meeting place:{" "}
        {activity === "Basketball"
          ? "Dolores Park basketball court"
          : activity === "Coffee"
            ? "Ritual Coffee Roasters"
            : "Clarion Alley"}
      </Text>
      <Pressable
        style={styles.button}
        onPress={async () => {
          const base = s.plans.find((p) => p.activity === activity)!;
          const id = Date.now().toString(36);
          if (
            await act({
              type: "createPlan",
              id,
              plan: {
                ...base,
                circle: undefined,
                title,
                description,
                capacity: Number(capacity),
                time: new Date(Date.now() + 7200000).toISOString(),
              },
            })
          )
            onCreated(id);
        }}
      >
        <Text style={styles.buttonText}>Create plan</Text>
      </Pressable>
      <Text style={styles.meta}>
        More time and visibility options are available in the web experience.
      </Text>
    </View>
  );
}
function NativeProfileForm({
  state: s,
  act,
  done,
}: {
  state: State;
  act: (a: Action) => Promise<boolean>;
  done: () => void;
}) {
  const p = me(s);
  const [name, setName] = useState(p.name),
    [bio, setBio] = useState(p.bio),
    [selected, setSelected] = useState(p.activities);
  return (
    <View style={{ gap: 20 }}>
      <Text style={styles.title}>Make yourself at home.</Text>
      <Text style={styles.subtext}>
        No location permission needed. Explore an area and choose a few things
        you enjoy.
      </Text>
      <TextInput
        style={styles.input}
        accessibilityLabel="Your name"
        value={name}
        onChangeText={setName}
      />
      <TextInput
        multiline
        style={styles.textarea}
        accessibilityLabel="Your bio"
        value={bio}
        onChangeText={setBio}
      />
      <Text style={styles.name}>Your activities</Text>
      <View style={styles.activityGrid}>
        {[
          "Basketball",
          "Coffee",
          "Photography",
          "Hiking",
          "Gaming",
          "Music",
        ].map((a) => (
          <Pressable
            key={a}
            style={[styles.chip, selected.includes(a) && styles.selectedChip]}
            onPress={() =>
              setSelected(
                selected.includes(a)
                  ? selected.filter((v) => v !== a)
                  : [...selected, a],
              )
            }
          >
            <Text style={styles.link}>
              {selected.includes(a) ? "✓ " : ""}
              {a}
            </Text>
          </Pressable>
        ))}
      </View>
      <Pressable
        style={styles.button}
        onPress={async () => {
          if (await act({ type: "profile", name, bio, activities: selected }))
            done();
        }}
      >
        <Text style={styles.buttonText}>Find my people →</Text>
      </Pressable>
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#f7f8f4" },
  header: {
    paddingHorizontal: 19,
    paddingVertical: 15,
    backgroundColor: "#fffefb",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e7da",
  },
  area: { fontSize: 16, fontWeight: "700", color: "#214f3e" },
  headerIcon: { fontSize: 24, color: "#315b40" },
  grow: { flex: 1 },
  meta: { fontSize: 12, color: "#7d8972", lineHeight: 19 },
  demoStrip: { backgroundColor: "#eef2e7", padding: 7 },
  demoText: {
    textAlign: "center",
    fontSize: 10,
    letterSpacing: 1,
    color: "#82926e",
  },
  content: { padding: 19, gap: 18, paddingBottom: 35 },
  title: {
    fontSize: 29,
    fontWeight: "700",
    letterSpacing: -1,
    color: "#283f2d",
    lineHeight: 37,
  },
  subtitle: { fontSize: 14, color: "#7f8e72", marginTop: 5 },
  row: { flexDirection: "row", alignItems: "center", gap: 11 },
  spread: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  avatar: { borderRadius: 99, alignItems: "center", justifyContent: "center" },
  initials: { fontSize: 13, fontWeight: "700", color: "#45533d" },
  welcome: {
    backgroundColor: "#edf2e3",
    borderWidth: 1,
    borderColor: "#dce6ce",
    padding: 17,
    borderRadius: 12,
    gap: 7,
  },
  name: { fontSize: 15, fontWeight: "700", color: "#4b6240" },
  subtext: { fontSize: 14, lineHeight: 23, color: "#78866b" },
  card: {
    backgroundColor: "#fff",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#e1e7d8",
    padding: 17,
    gap: 6,
  },
  planCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#dfe7d6",
    overflow: "hidden",
    marginVertical: 9,
  },
  cardPadding: { padding: 15, gap: 9 },
  planImage: { height: 160, width: "100%", resizeMode: "cover" },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.4,
    color: "#415c36",
  },
  postBody: {
    fontSize: 16,
    lineHeight: 26,
    color: "#65765a",
    marginVertical: 10,
  },
  button: {
    backgroundColor: "#214f3e",
    borderRadius: 9,
    paddingVertical: 12,
    paddingHorizontal: 15,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 43,
    marginVertical: 4,
  },
  secondary: {
    backgroundColor: "#f9fbf5",
    borderWidth: 1,
    borderColor: "#dde7d1",
  },
  buttonText: { fontSize: 14, fontWeight: "700", color: "white" },
  spots: { fontSize: 12, color: "#779060" },
  touch: {
    minWidth: 42,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  link: { fontSize: 14, fontWeight: "600", color: "#5e7c46" },
  more: { fontSize: 16, color: "#879a75" },
  feedPhoto: {
    width: "100%",
    height: 290,
    borderRadius: 9,
    resizeMode: "cover",
  },
  feedLabel: {
    fontSize: 11,
    letterSpacing: 1.2,
    color: "#799362",
    fontWeight: "700",
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#456638",
    marginTop: 14,
    marginBottom: 6,
  },
  circleSymbol: {
    height: 46,
    width: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  activityGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  activityTile: {
    width: "47%",
    padding: 20,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#e1e8d7",
    backgroundColor: "white",
    gap: 13,
  },
  activityIcon: { fontSize: 31, color: "#8b9e77" },
  empty: { padding: 30, gap: 13, alignItems: "center" },
  map: { height: 410, borderRadius: 12 },
  endNote: { textAlign: "center", fontSize: 12, color: "#a0af8d", padding: 15 },
  bottomTabs: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#dce5d0",
    backgroundColor: "#fffefb",
    paddingTop: 8,
    paddingBottom: 7,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    gap: 3,
    minHeight: 52,
  },
  tabIcon: { fontSize: 24, color: "#9bad86" },
  tabLabel: { fontSize: 11, color: "#899d73" },
  active: { color: "#214f3e", fontWeight: "700" },
  modalRoot: { flex: 1, backgroundColor: "#fff" },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e8d4",
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  detailContent: { padding: 22, gap: 14 },
  detailPhoto: { height: 220, width: "100%", borderRadius: 12 },
  fact: { fontSize: 15, color: "#6b8753", paddingVertical: 7 },
  person: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  message: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginVertical: 10,
  },
  input: {
    padding: 14,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#dfe7d6",
    backgroundColor: "#fafcf7",
    fontSize: 16,
    color: "#506b3e",
    minHeight: 48,
  },
  textarea: {
    minHeight: 160,
    textAlignVertical: "top",
    padding: 16,
    borderWidth: 1,
    borderColor: "#dce7d1",
    borderRadius: 11,
    fontSize: 16,
    color: "#506b3e",
  },
  chatComposer: {
    flexDirection: "row",
    gap: 10,
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: "#e0e8d5",
    alignItems: "center",
  },
  chip: {
    padding: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#e2e9d9",
  },
  selectedChip: { backgroundColor: "#edf4e4", borderColor: "#9cb786" },
});
