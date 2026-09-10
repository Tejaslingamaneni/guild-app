import React, {
  useState,
  useLayoutEffect,
  useEffect,
  useRef,
  useContext,
  createContext,
  FormEvent,
  ReactNode,
} from "react";
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  Plus,
  Search,
  Bell,
  MessageCircle,
  MapPin,
  ChevronDown,
  ChevronRight,
  X,
  Heart,
  Bookmark,
  MoreHorizontal,
  Send,
  Image as ImageIcon,
  CalendarDays,
  Clock,
  Users,
  Check,
  CheckCheck,
  SlidersHorizontal,
  Navigation,
  Compass,
  Coffee,
  Camera,
  Mountain,
  Gamepad2,
  BookOpen,
  Music,
  Dumbbell,
  Activity,
  LayoutList,
  Map as MapIcon,
  Globe,
  Lock,
  Flag,
  UserPlus,
  LogOut,
  Settings,
  Pin,
  Volume2,
  Link,
  Repeat2,
  LoaderCircle,
  ShieldCheck,
  Smile,
  Orbit,
  Sun,
  CheckCircle2,
  Target,
  PanelTop,
  Hash,
} from "lucide-react";
import {
  seed,
  transition,
  me,
  blocked,
  isMember,
  visibleCircle,
  visiblePlan,
  seats,
  planPhase,
  planOpen,
  canChat,
  conversation,
  publicPosts,
  dmKey,
  activityList,
  State,
  Action,
  Plan,
  Circle,
  Post,
  Message,
} from "../src/social/model";
import NearbyMap from "./Map";
const STORAGE = "guild.social.v1";
const Ctx = createContext<any>(null);
const useGuild = () =>
  useContext(Ctx) as {
    s: State;
    act: (a: Action) => Promise<boolean>;
    go: (r: string) => void;
    toast: (t: string) => void;
    close: () => void;
    theme: "light" | "dark";
    setTheme: React.Dispatch<React.SetStateAction<"light" | "dark">>;
  };
const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const iconMap: any = {
  Basketball: Target,
  Coffee,
  Photography: Camera,
  Hiking: Mountain,
  Gaming: Gamepad2,
  Studying: BookOpen,
  Fitness: Dumbbell,
  Music,
};
const navs = [
  { name: "Board", icon: LayoutList },
  { name: "Map", icon: MapIcon },
  { name: "Plans", icon: CalendarDays },
  { name: "Circles", icon: Users },
  { name: "Activities", icon: Compass },
];
function Icon({ activity, size = 18 }: { activity?: string; size?: number }) {
  const I = iconMap[activity || ""] || Activity;
  return <I size={size} />;
}
function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
function phaseLabel(p: Plan) {
  return {
    upcoming: "Upcoming",
    active: "Happening now",
    ended: "Ended",
    completed: "Completed",
    cancelled: "Cancelled",
  }[planPhase(p)];
}
function time(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  return `${d.toDateString() === today.toDateString() ? "Today" : d.toDateString() === tomorrow.toDateString() ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}
function ago(iso: string) {
  const n = Math.max(
    1,
    Math.floor((Date.now() - new Date(iso).getTime()) / 60000),
  );
  return n < 60
    ? `${n}m`
    : n < 1440
      ? `${Math.floor(n / 60)}h`
      : `${Math.floor(n / 1440)}d`;
}
function Avatar({
  id,
  size = 40,
  click = true,
}: {
  id: string;
  size?: number;
  click?: boolean;
}) {
  const { s, go } = useGuild();
  const p = s.profiles.find((p) => p.id === id);
  const style = {
    width: size,
    height: size,
    background: p?.color || "#dce4dd",
    fontSize: size / 3,
  };
  const content = p?.photo ? (
    <img
      src={p.photo}
      alt=""
      style={{ width: "100%", height: "100%", objectFit: "cover" }}
    />
  ) : (
    p?.initials || "?"
  );
  return click ? (
    <button
      className="avatar"
      style={style}
      aria-label={p?.name || "Profile"}
      onClick={() => go("/profile/" + id)}
    >
      {content}
    </button>
  ) : (
    <span className="avatar" style={style} aria-label={p?.name}>
      {content}
    </span>
  );
}

function Stack({ users }: { users: string[] }) {
  return (
    <div className="avatar-stack">
      {users.slice(0, 4).map((id) => (
        <Avatar id={id} key={id} size={27} />
      ))}
    </div>
  );
}
function Empty({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <Orbit size={32} />
      <h3>{title}</h3>
      <p>{body}</p>
      {action}
    </div>
  );
}
function Button({
  children,
  onClick,
  secondary = false,
  disabled = false,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  secondary?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`${secondary ? "button secondary" : "button"} ${className}`}
    >
      {children}
    </button>
  );
}
function Modal({
  title,
  children,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const { close } = useGuild();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement;
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        const list = Array.from(
          ref.current?.querySelectorAll<HTMLElement>(
            'button:not(:disabled),a,input,select,textarea,[tabindex="0"]',
          ) || [],
        ).filter((x) => x.offsetParent !== null);
        const first = list[0],
          last = list[list.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === ref.current)
        ) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = scroll;
      document.removeEventListener("keydown", key);
      prev?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={"modal " + (wide ? "wide" : "")}
        ref={ref}
      >
        <div className="modal-header">
          <button className="icon-button" onClick={close} aria-label="Back">
            <ArrowLeft size={21} />
          </button>
          <h2>{title}</h2>
          <button className="icon-button" onClick={close} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
function initial() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE) || "null");
    return data?.version === 1
      ? { ...data, user: sessionStorage.getItem("guild.profile") || data.user }
      : seed();
  } catch {
    return seed();
  }
}
export default function App() {
  const [s, setS] = useState<State>(initial);
  const [route, setRoute] = useState(location.hash.slice(1) || "/board");
  const [base, setBase] = useState(
    route.startsWith("/map/")
      ? "/map"
      : navs.some((n) => route === "/" + n.name.toLowerCase())
        ? route
        : "/board",
  );
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState(false);
  const scrollPositions = useRef<Record<string, number>>({});
  const previousBase = useRef(base);
  useEffect(() => {
    const remember = () => {
      scrollPositions.current[base] = window.scrollY;
    };
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [base]);
  useLayoutEffect(() => {
    if (previousBase.current === base) return;
    previousBase.current = base;
    window.scrollTo({
      top: scrollPositions.current[base] || 0,
      behavior: "instant",
    });
  }, [base]);
  const stateRef = useRef(s);
  stateRef.current = s;
  const timer = useRef<any>(null);
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const stored = localStorage.getItem("guild.theme");
      if (stored === "dark" || stored === "light") return stored;
      return window.matchMedia?.("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    } catch {
      return "light";
    }
  });
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((v) => v + 1), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("guild.theme", theme);
    } catch {
      /* Theme still works for this session. */
    }
  }, [theme]);
  const toast = (text: string, error = false) => {
    setNoteError(error);
    setNote(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(""), 4200);
  };
  const go = (r: string) => {
    if (r === route) return;
    history.pushState({ guild: true }, "", "#" + r);
    setRoute(r);
    if (r.startsWith("/map/")) setBase("/map");
    else if (navs.some((n) => r === "/" + n.name.toLowerCase())) setBase(r);
  };
  const close = () => {
    if (history.state?.guild) history.back();
    else go(base);
  };
  useEffect(() => {
    const f = () => {
      const r = location.hash.slice(1) || "/board";
      setRoute(r);
      if (r.startsWith("/map/")) setBase("/map");
      else if (navs.some((n) => r === "/" + n.name.toLowerCase())) setBase(r);
    };
    const storage = (e: StorageEvent) => {
      if (e.key === STORAGE && e.newValue) {
        try {
          setS({ ...JSON.parse(e.newValue), user: stateRef.current.user });
        } catch {
          toast("Could not sync local demo data.");
        }
      }
    };
    window.addEventListener("popstate", f);
    window.addEventListener("hashchange", f);
    window.addEventListener("storage", storage);
    return () => {
      window.removeEventListener("popstate", f);
      window.removeEventListener("hashchange", f);
      window.removeEventListener("storage", storage);
    };
  }, []);
  const act = async (a: Action) => {
    const apply = () => {
      try {
        let latest = stateRef.current;
        try {
          const stored = JSON.parse(localStorage.getItem(STORAGE) || "null");
          if (stored?.version === 1)
            latest = { ...stored, user: stateRef.current.user };
        } catch {}
        const next = transition(latest, a);
        if (a.type === "account")
          sessionStorage.setItem("guild.profile", next.user);
        localStorage.setItem(STORAGE, JSON.stringify(next));
        stateRef.current = next;
        setS(next);
        return true;
      } catch (e) {
        toast(
          e instanceof Error && e.name === "QuotaExceededError"
            ? "This device is out of storage. Remove a photo or free some browser storage, then try again."
            : e instanceof Error
              ? e.message
              : "Couldn’t save. Please try again.",
          true,
        );
        return false;
      }
    };
    return navigator.locks
      ? navigator.locks.request("guild-local-state", apply)
      : apply();
  };
  useEffect(() => {
    document.title = `${route.startsWith("/plan/") ? "Plan" : base.slice(1).replace(/^./, (c) => c.toUpperCase())} · Guild`;
  }, [route, base]);
  const unread = s.notices.filter(
    (n) => n.user === s.user && !n.read && (!n.actor || !blocked(s, n.actor)),
  ).length;
  const detail = route !== base && !route.startsWith("/map/");
  const type = route.split("/")[1],
    id = safeDecode(route.split("/").slice(2).join("/"));
  return (
    <Ctx.Provider value={{ s, act, go, close, toast, theme, setTheme }}>
      <div className="app-shell">
        <aside className="sidebar">
          <button className="brand" onClick={() => go("/board")}>
            <span className="brand-icon">
              <Orbit size={29} strokeWidth={2.6} />
            </span>
            guild<span className="brand-dot">.</span>
          </button>
          <nav className="main-nav" aria-label="Primary navigation">
            {navs.map(({ name, icon: I }) => (
              <button
                key={name}
                className={base === "/" + name.toLowerCase() ? "active" : ""}
                onClick={() => go("/" + name.toLowerCase())}
              >
                <I size={23} />
                <span>{name}</span>
                {name === "Board" && <span className="nav-dot" />}
              </button>
            ))}
          </nav>
          <div className="sidebar-circles">
            <div className="eyebrow">
              YOUR CIRCLES
              <button
                className="icon-button"
                aria-label="Explore circles"
                onClick={() => go("/circles")}
              >
                <Plus size={16} />
              </button>
            </div>
            {s.circles
              .filter((c) => isMember(c, s.user) && visibleCircle(s, c))
              .map((c) => (
                <button
                  className="side-circle"
                  key={c.id}
                  onClick={() => go("/circle/" + c.id)}
                >
                  <span
                    className="circle-symbol"
                    style={{ background: c.color }}
                  >
                    <Icon activity={c.activity} size={17} />
                  </span>
                  <span>{c.name}</span>
                </button>
              ))}
            <button
              className="subtle add-circle"
              onClick={() => go("/create-circle")}
            >
              <Plus size={17} /> Create a circle
            </button>
          </div>
          <div className="side-bottom">
            <button className="theme-switcher" onClick={() => go("/saved")}>
              <Bookmark size={16} /> Saved posts
            </button>
            <button
              className="theme-switcher"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun size={16} /> : <Orbit size={16} />}
              <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
            </button>
            <button className="demo-note" onClick={() => go("/settings")}>
              <span className="tiny-dot" /> LOCAL DEMO{" "}
              <ArrowUpRight size={14} />
            </button>
            <button
              className="account"
              onClick={() => go("/profile/" + s.user)}
            >
              <Avatar id={s.user} click={false} />
              <span>
                <strong>{me(s).name}</strong>
                <small>@{me(s).username}</small>
              </span>
              <MoreHorizontal size={19} />
            </button>
          </div>
        </aside>
        <div className="workspace">
          <header className="topbar">
            <button className="area-button" onClick={() => go("/area")}>
              <MapPin size={20} />
              <span>
                {s.area}
                <small>San Francisco, CA</small>
              </span>
              <ChevronDown size={15} />
            </button>
            <form
              className="search"
              onSubmit={(e) => {
                e.preventDefault();
                go("/search/" + encodeURIComponent(query));
              }}
            >
              <Search size={18} />
              <input
                aria-label="Search Guild"
                placeholder="Find your people, plans, places..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <kbd>↵</kbd>
            </form>
            <div className="header-actions">
              <button
                className="icon-button mobile-search"
                aria-label="Search Guild"
                onClick={() => go("/search/")}
              >
                <Search size={21} />
              </button>
              <button
                className="icon-button"
                aria-label="Notifications"
                onClick={() => go("/notifications")}
              >
                <Bell size={21} />
                {unread > 0 && <span className="notification-dot" />}
              </button>
              <button
                className="icon-button"
                aria-label="Messages"
                onClick={() => go("/messages")}
              >
                <MessageCircle size={22} />
              </button>
              <div className="mobile-profile">
                <Avatar id={s.user} size={33} />
              </div>
            </div>
          </header>
          <div className="mobile-demo-banner">
            LOCAL DEMO · Sample people & conversations
          </div>
          <div
            className={"main-layout " + (base === "/map" ? "map-layout" : "")}
          >
            <main>
              {navs.map((n) => (
                <div
                  key={n.name}
                  style={{
                    display:
                      base === "/" + n.name.toLowerCase() ? "block" : "none",
                  }}
                >
                  {n.name === "Board" ? (
                    <Board />
                  ) : n.name === "Map" ? (
                    <MapPage
                      active={base === "/map"}
                      target={
                        route.startsWith("/map/")
                          ? safeDecode(route.slice(5))
                          : ""
                      }
                    />
                  ) : n.name === "Plans" ? (
                    <PlansPage />
                  ) : n.name === "Circles" ? (
                    <CirclesPage />
                  ) : (
                    <ActivitiesPage />
                  )}
                </div>
              ))}
            </main>
            {base !== "/map" && <RightRail />}
          </div>
        </div>
        <nav className="bottom-nav" aria-label="Mobile primary navigation">
          {navs.map(({ name, icon: I }) => (
            <button
              key={name}
              className={base === "/" + name.toLowerCase() ? "active" : ""}
              onClick={() => go("/" + name.toLowerCase())}
            >
              <I size={22} />
              <span>{name}</span>
            </button>
          ))}
        </nav>
      </div>
      {detail && (
        <Modal
          title={
            type === "plan"
              ? "The plan"
              : type === "circle"
                ? "Your community"
                : type === "chat"
                  ? "Conversation"
                  : type === "post"
                    ? "Conversation"
                    : type === "create-plan"
                      ? "Invite people"
                      : type === "compose"
                        ? "Share with your neighborhood"
                        : type === "profile"
                          ? "Profile"
                          : type === "activity"
                            ? id
                            : type === "area"
                              ? "Explore an area"
                              : type === "onboarding"
                                ? "Make yourself at home"
                                : type === "notifications"
                                  ? "Notifications"
                                  : type === "messages"
                                    ? "Messages"
                                    : type === "settings"
                                      ? "Your preferences"
                                      : type === "create-circle"
                                        ? "Start a circle"
                                        : type === "report"
                                          ? "Report a concern"
                                          : type === "search"
                                            ? "Search Guild"
                                            : type === "presence"
                                              ? "Your status"
                                              : "Guild"
          }
          wide={["plan", "circle", "post", "chat"].includes(type)}
          key={type + id}
        >
          {type === "plan" ? (
            <PlanDetail id={id} />
          ) : type === "circle" ? (
            <CircleDetail id={id} />
          ) : type === "chat" ? (
            <Chat id={id} />
          ) : type === "post" ? (
            <Thread id={id} />
          ) : type === "create-plan" ? (
            <CreatePlan source={id} />
          ) : type === "compose" ? (
            <Composer editId={id} />
          ) : type === "profile" ? (
            <ProfilePage id={id} />
          ) : type === "activity" ? (
            <ActivityDetail id={id} />
          ) : type === "area" ? (
            <AreaPicker />
          ) : type === "onboarding" ? (
            <Onboarding />
          ) : type === "notifications" ? (
            <Notifications />
          ) : type === "saved" ? (
            <SavedPosts />
          ) : type === "message-request" ? (
            <MessageRequest id={id} />
          ) : type === "messages" ? (
            <Messages />
          ) : type === "settings" ? (
            <Preferences />
          ) : type === "create-circle" ? (
            <CreateCircle />
          ) : type === "report" ? (
            <Report target={id} />
          ) : type === "search" ? (
            <SearchResults query={id} />
          ) : type === "presence" ? (
            <Presence />
          ) : (
            <Empty
              title="This page isn’t here"
              body="It may have moved or been deleted."
              action={<Button onClick={close}>Go back</Button>}
            />
          )}
        </Modal>
      )}
      {note && (
        <div
          className={"toast" + (noteError ? " toast-error" : "")}
          role={noteError ? "alert" : "status"}
        >
          {noteError ? <Flag size={19} /> : <CheckCircle2 size={19} />}
          {note}
          <button
            className="icon-button"
            aria-label="Dismiss"
            onClick={() => setNote("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </Ctx.Provider>
  );
}
function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
function Board() {
  const { s, go, act } = useGuild();
  const status = s.presence[s.user];
  const statusActive = !!status && status.expires > Date.now();
  const [filter, setFilter] = useState("For You");
  const [activity, setActivity] = useState("All");
  const [seen, setSeen] = useState(() => s.posts.map((p) => p.id));
  const posts = publicPosts(s).filter(
    (p) =>
      p.area === s.area &&
      (activity === "All" || p.activity === activity) &&
      (filter !== "Following" ||
        (s.following[s.user] || []).includes(p.author) ||
        (p.circle &&
          isMember(
            s.circles.find((c) => c.id === p.circle)!,
            s.user,
          ))),
  );
  const unseen = posts.filter(
    (p) => !seen.includes(p.id) && p.author !== s.user,
  );
  const visible = posts.filter(
    (p) => seen.includes(p.id) || p.author === s.user,
  );
  if (filter === "For You") {
    const score = (p: Post) =>
      Math.exp(-(Date.now() - Date.parse(p.created)) / 7200000) +
      ((s.following[s.user] || []).includes(p.author) ? 0.12 : 0) +
      ((s.activities[s.user] || []).includes(p.activity || "") ? 0.15 : 0) +
      (p.plan ? 0.1 : 0);
    visible.sort((a, b) => score(b) - score(a));
  }
  return (
    <>
      <PageHeading
        title="The Board"
        description="A little closer to your people."
        action={
          <span className="area-tag">
            <MapPin size={13} /> Your neighborhood
          </span>
        }
      />
      {!s.onboarded && (
        <button className="welcome-banner" onClick={() => go("/onboarding")}>
          <span className="welcome-icon">
            <Sun size={22} />
          </span>
          <span>
            <strong>Hey, welcome to the neighborhood.</strong>
            <small>Make it yours. Add a few activities to your profile.</small>
          </span>
          <ArrowRight size={19} />
        </button>
      )}
      <div className="composer">
        <div className="composer-top">
          <Avatar id={s.user} />
          <button onClick={() => go("/compose")}>
            Ask a question or share something...
          </button>
        </div>
        <div className="composer-actions">
          <button onClick={() => go("/compose")}>
            <MessageCircle size={18} /> Write a post
          </button>
          <button onClick={() => go("/create-plan")}>
            <CalendarDays size={18} /> Invite people
          </button>
        </div>
      </div>
      <button
        className={"personal-status " + (statusActive ? "is-set" : "")}
        onClick={() => go("/presence")}
      >
        <Sun size={17} />
        <span>
          <strong>
            {statusActive
              ? `Open to ${status.activity.toLowerCase()}`
              : "Free for something?"}
          </strong>
          <small>
            {statusActive
              ? `${status.audience} · Until ${new Date(status.expires).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`
              : "Add a temporary status to your profile."}
          </small>
        </span>
        <span className="status-action">
          {statusActive ? "Edit status" : "Set status"}
          <ChevronRight size={14} />
        </span>
      </button>
      <div className="feed-toolbar">
        <div className="tabs" role="tablist" aria-label="Board filter">
          {["For You", "Nearby", "Following"].map((f) => (
            <button
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              key={f}
              className={filter === f ? "active" : ""}
            >
              {f}
            </button>
          ))}
        </div>
        <label className="filter-button">
          <SlidersHorizontal size={17} />
          <select
            aria-label="Filter by activity"
            value={activity}
            onChange={(e) => setActivity(e.target.value)}
          >
            <option value="All">All activities</option>
            {activityList.map((a) => (
              <option key={a.id}>{a.id}</option>
            ))}
          </select>
        </label>
      </div>
      {unseen.length > 0 && (
        <button
          className="new-posts"
          onClick={() => setSeen(s.posts.map((p) => p.id))}
        >
          ↑ {unseen.length} new {unseen.length === 1 ? "post" : "posts"}
        </button>
      )}
      <div className="feed">
        {visible.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
        {!visible.length && (
          <Empty
            title={
              filter === "Following"
                ? "Your familiar faces will show up here"
                : "A little quiet here"
            }
            body={
              filter === "Following"
                ? "Follow someone or join a public circle to keep up with their conversations."
                : "Start a conversation, browse upcoming plans, or explore another area."
            }
            action={
              <Button onClick={() => go("/compose")}>
                Start a conversation
              </Button>
            }
          />
        )}
      </div>
      <div className="feed-end">
        <Orbit size={20} />
        <p>You’re all caught up with this demo neighborhood.</p>
        <button className="text-button" onClick={() => go("/area")}>
          Explore another area <ArrowRight size={15} />
        </button>
      </div>
    </>
  );
}
function PostCard({
  post: p,
  thread = false,
}: {
  post: Post;
  thread?: boolean;
}) {
  const { s, act, go, toast } = useGuild();
  const [menu, setMenu] = useState(false);
  const author = s.profiles.find((x) => x.id === p.author)!;
  const circle = s.circles.find((c) => c.id === p.circle);
  const plan = s.plans.find((x) => x.id === p.plan);
  const replies = (s.replies[p.id] || []).filter((m) => !blocked(s, m.author));
  return (
    <article className="post-card">
      {circle && (
        <button
          className="shared-from"
          onClick={() => go("/circle/" + circle.id)}
        >
          <Users size={13} /> From {circle.name}
          <ChevronRight size={12} />
        </button>
      )}
      <div className="post-head">
        <Avatar id={p.author} />
        <div className="post-author">
          <button onClick={() => go("/profile/" + p.author)}>
            {author.name}
          </button>
          <span>
            {p.place || p.area} <i>·</i> {ago(p.created)}
          </span>
        </div>
        {p.activity && (
          <button
            className={"activity-label " + p.activity.toLowerCase()}
            onClick={() => go("/activity/" + p.activity)}
          >
            <Icon activity={p.activity} size={14} />
            {p.activity}
          </button>
        )}
        <div className="menu-wrap">
          <button
            className="icon-button"
            aria-label="Post options"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <MoreHorizontal size={21} />
          </button>
          {menu && (
            <div className="dropdown">
              <button
                onClick={() => {
                  act({ type: "save", id: p.id });
                  setMenu(false);
                }}
              >
                <Bookmark size={16} />
                {p.saved.includes(s.user) ? "Unsave" : "Save post"}
              </button>
              {p.author === s.user ? (
                <>
                  <button onClick={() => go("/compose/" + p.id)}>
                    Edit post
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Delete this post and its replies?"))
                        act({ type: "deletePost", id: p.id });
                    }}
                  >
                    Delete post
                  </button>
                  {!p.plan && (
                    <button onClick={() => go("/create-plan/" + p.id)}>
                      Turn into a plan
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button onClick={() => go("/report/post:" + p.id)}>
                    <Flag size={16} />
                    Report post
                  </button>
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          `Block ${author.name}? You’ll stop seeing each other’s content and cannot message.`,
                        )
                      ) {
                        act({ type: "block", user: p.author });
                        setMenu(false);
                      }
                    }}
                  >
                    Block {author.name.split(" ")[0]}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <p className="post-body">{p.body}</p>
      {p.photo && (
        <button
          className="post-image"
          onClick={() => go("/post/" + p.id)}
          aria-label="Open photo conversation"
        >
          <img
            src={p.photo}
            alt="A photographer finding a new perspective on a sunny San Francisco street"
            loading="lazy"
          />
          <span>NEIGHBORHOOD MOMENTS</span>
        </button>
      )}
      {plan && visiblePlan(s, plan) && <PlanCard plan={plan} compact />}
      <div className="post-actions">
        <button
          className={p.likes.includes(s.user) ? "reacted" : ""}
          onClick={() => act({ type: "reactPost", id: p.id })}
          aria-label={p.likes.includes(s.user) ? "Remove like" : "Like post"}
        >
          <Heart
            size={19}
            fill={p.likes.includes(s.user) ? "currentColor" : "none"}
          />
          <span>{p.likes.length || "Like"}</span>
        </button>
        <button onClick={() => go("/post/" + p.id)}>
          <MessageCircle size={19} />
          <span>
            {replies.length
              ? `${replies.length} ${replies.length === 1 ? "reply" : "replies"}`
              : "Reply"}
          </span>
        </button>
        <button onClick={() => go("/messages/share:" + p.id)}>
          <Send size={18} />
          <span>Share</span>
        </button>
        <button
          className={
            "save-action " + (p.saved.includes(s.user) ? "reacted" : "")
          }
          onClick={() => act({ type: "save", id: p.id })}
          aria-label={p.saved.includes(s.user) ? "Unsave post" : "Save post"}
        >
          <Bookmark
            size={19}
            fill={p.saved.includes(s.user) ? "currentColor" : "none"}
          />
        </button>
      </div>
      {!thread && replies.length > 0 && (
        <button className="reply-preview" onClick={() => go("/post/" + p.id)}>
          <span
            className="mini-initial"
            style={{
              background: s.profiles.find((p) => p.id === replies[0].author)
                ?.color,
            }}
          >
            {s.profiles.find((p) => p.id === replies[0].author)?.initials}
          </span>
          <span>
            <strong>
              {
                s.profiles
                  .find((p) => p.id === replies[0].author)
                  ?.name.split(" ")[0]
              }
            </strong>{" "}
            {replies[0].body}
          </span>
        </button>
      )}
    </article>
  );
}
function PlanCard({
  plan: p,
  compact = false,
}: {
  plan: Plan;
  compact?: boolean;
}) {
  const { s, go, act } = useGuild();
  const joined = p.participants[s.user] === "joined";
  return (
    <div className={"plan-card " + (compact ? "compact" : "")}>
      <button
        className="plan-picture"
        onClick={() => go("/plan/" + p.id)}
        aria-label={"Open " + p.title}
      >
        {p.photo ? (
          <img
            src={p.photo}
            alt={`${p.activity} inspiration — illustrative demo photo`}
            loading="lazy"
          />
        ) : (
          <div className="plan-art">
            <Icon activity={p.activity} size={36} />
          </div>
        )}
        <span className="plan-picture-label">
          <Icon activity={p.activity} size={13} />
          {p.activity}
        </span>
      </button>
      <div className="plan-card-body">
        <button className="plan-content" onClick={() => go("/plan/" + p.id)}>
          <span className="plan-time">
            <Clock size={14} />
            {planPhase(p) === "active" ? "Happening now · " : ""}
            {time(p.time)}
          </span>
          <h3>{p.title}</h3>
          <span className="plan-place">
            <MapPin size={14} />
            {p.place}
          </span>
        </button>
        <div className="plan-card-bottom">
          <div>
            <Stack
              users={Object.keys(p.participants).filter(
                (u) => p.participants[u] === "joined" && !blocked(s, u),
              )}
            />
            <span className={"spots " + (!seats(p) ? "muted" : "")}>
              {!planOpen(p)
                ? phaseLabel(p)
                : joined
                  ? "You’re going"
                  : seats(p)
                    ? `${seats(p)} spots open`
                    : "Full · Waitlist open"}
            </span>
          </div>
          <button
            className={"button " + (joined ? "secondary" : "")}
            onClick={async () => {
              if (joined) go("/chat/plan:" + p.id);
              else go("/plan/" + p.id);
            }}
          >
            {joined ? (
              <>
                <MessageCircle size={15} />
                Chat
              </>
            ) : planOpen(p) ? (
              <>
                View plan <ArrowUpRight size={15} />
              </>
            ) : (
              "View plan"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
function RightRail() {
  const { s, go } = useGuild();
  const next = s.plans
    .filter(
      (p) =>
        visiblePlan(s, p) && p.participants[s.user] === "joined" && planOpen(p),
    )
    .sort((a, b) => a.time.localeCompare(b.time))[0];
  return (
    <aside className="right-rail">
      <div className="rail-section">
        <div className="section-heading">
          <h3>On your calendar</h3>
          <button
            className="icon-button"
            onClick={() => go("/plans")}
            aria-label="All your plans"
          >
            <ArrowUpRight size={18} />
          </button>
        </div>
        {next ? (
          <>
            <div className="next-plan-image">
              <img
                src={next.photo || "/images/street.jpg"}
                alt="Illustrative photography walk"
              />
              <span className="date-badge">
                <b>
                  {new Date(next.time).toLocaleDateString("en-US", {
                    month: "short",
                  })}
                </b>
                <strong>{new Date(next.time).getDate()}</strong>
              </span>
            </div>
            <button
              className="next-plan-title"
              onClick={() => go("/plan/" + next.id)}
            >
              {next.title}
            </button>
            <p className="muted small">{time(next.time)}</p>
            <div className="rail-plan-footer">
              <Stack
                users={Object.keys(next.participants).filter(
                  (k) => next.participants[k] === "joined" && !blocked(s, k),
                )}
              />
              <span>
                <Check size={14} /> You’re going
              </span>
            </div>
          </>
        ) : (
          <p className="muted">
            A little space for something spontaneous. Find a plan below.
          </p>
        )}
      </div>
      <div className="rail-section">
        <div className="section-heading">
          <h3>Find your circles</h3>
          <button className="text-button" onClick={() => go("/circles")}>
            See all
          </button>
        </div>
        <p className="rail-subtitle">Good people, shared interests.</p>
        {s.circles
          .filter((c) => visibleCircle(s, c) && !isMember(c, s.user))
          .slice(0, 3)
          .map((c) => (
            <button
              className="rail-circle"
              onClick={() => go("/circle/" + c.id)}
              key={c.id}
            >
              <span className="circle-symbol" style={{ background: c.color }}>
                <Icon activity={c.activity} />
              </span>
              <span>
                <strong>{c.name}</strong>
                <small>
                  {c.activity} ·{" "}
                  {
                    Object.values(c.members).filter((v) => v !== "pending")
                      .length
                  }{" "}
                  members
                </small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
      </div>
      <div className="rail-invite">
        <span className="invitation-icon">
          <MessageCircle size={23} />
          <Plus size={12} />
        </span>
        <h3>A hello goes a long way.</h3>
        <p>
          No big plans needed. Ask a question, share a find, or just say hi.
        </p>
        <button className="text-button" onClick={() => go("/compose")}>
          Start a conversation <ArrowRight size={16} />
        </button>
      </div>
      <div className="rail-footer">
        <button onClick={() => go("/settings")}>Privacy & preferences</button>
        <span>·</span>
        <a href="/images/CREDITS.md" target="_blank">
          Photo credits
        </a>
        <p>
          Guild © 2026 <span>Made for being together.</span>
        </p>
        <p className="demo-explanation">
          Demo people and conversations. Changes are saved on this device.
        </p>
      </div>
    </aside>
  );
}
function PlansPage() {
  const { s, go } = useGuild();
  const [filter, setFilter] = useState("Discover");
  const plans = s.plans.filter(
    (p) =>
      visiblePlan(s, p) &&
      (filter === "Discover"
        ? p.area === s.area && planOpen(p)
        : filter === "Upcoming"
          ? p.participants[s.user] === "joined" && planOpen(p)
          : filter === "Requests"
            ? ["pending", "waitlisted", "declined"].includes(
                p.participants[s.user],
              )
            : p.participants[s.user] === "joined" && !planOpen(p)),
  );
  return (
    <>
      <PageHeading
        title="Plans"
        description="An invitation to do something together."
        action={
          <Button onClick={() => go("/create-plan")}>
            <Plus size={17} />
            Invite people
          </Button>
        }
      />
      <div className="tabs standalone">
        {["Discover", "Upcoming", "Requests", "Past"].map((f) => (
          <button
            key={f}
            className={filter === f ? "active" : ""}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="plan-list">
        {plans.map((p) => (
          <PlanCard plan={p} key={p.id} />
        ))}
        {!plans.length && (
          <Empty
            title="Room for a new plan"
            body="The next good thing can start with a simple invitation."
            action={
              <Button onClick={() => go("/create-plan")}>Invite people</Button>
            }
          />
        )}
      </div>
    </>
  );
}
function CirclesPage() {
  const { s, go } = useGuild();
  const [filter, setFilter] = useState("Discover");
  const circles = s.circles.filter(
    (c) =>
      visibleCircle(s, c) &&
      (filter === "Your circles" ? isMember(c, s.user) : c.area === s.area),
  );
  return (
    <>
      <PageHeading
        title="Circles"
        description="Find somewhere you feel like a regular."
        action={
          <button
            className="icon-button bordered"
            aria-label="Create a circle"
            onClick={() => go("/create-circle")}
          >
            <Plus size={21} />
          </button>
        }
      />
      <div className="tabs standalone">
        {["Discover", "Your circles"].map((f) => (
          <button
            key={f}
            className={filter === f ? "active" : ""}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="circle-list">
        {circles.map((c) => (
          <CircleCard circle={c} key={c.id} />
        ))}
        {!circles.length && (
          <Empty
            title="Your people are out there"
            body="Explore a circle or start one around something you love."
            action={
              <Button onClick={() => go("/create-circle")}>
                Start a circle
              </Button>
            }
          />
        )}
      </div>
    </>
  );
}
function CircleCard({ circle: c }: { circle: Circle }) {
  const { s, go } = useGuild();
  return (
    <button className="circle-card" onClick={() => go("/circle/" + c.id)}>
      {c.photo ? (
        <img
          className="circle-cover"
          src={c.photo}
          alt={`${c.activity} — illustrative circle cover`}
        />
      ) : (
        <div
          className="circle-cover solid-cover"
          style={{ background: c.color }}
        >
          <Icon activity={c.activity} size={40} />
        </div>
      )}
      <div className="circle-card-info">
        <div className="row spread">
          <span className="activity-label">
            <Icon activity={c.activity} size={13} />
            {c.activity}
          </span>
          {isMember(c, s.user) && (
            <span className="joined-label">
              <Check size={14} /> Joined
            </span>
          )}
        </div>
        <h3>{c.name}</h3>
        <p>{c.description}</p>
        <div className="circle-meta">
          <Users size={15} />
          {Object.values(c.members).filter((v) => v !== "pending").length}{" "}
          members<span>·</span>
          {c.visibility === "public"
            ? "Public circle"
            : c.visibility === "approval"
              ? "Request to join"
              : "Private circle"}
          <ArrowUpRight size={18} />
        </div>
      </div>
    </button>
  );
}
function ActivitiesPage() {
  const { s, go } = useGuild();
  return (
    <>
      <PageHeading
        title="Activities"
        description="Start with something you love."
      />
      <div className="activity-grid">
        {activityList.map((a) => (
          <button
            key={a.id}
            className="activity-card"
            onClick={() => go("/activity/" + a.id)}
          >
            <span
              className="activity-tile-icon"
              style={{ background: a.color + "1c", color: a.color }}
            >
              <Icon activity={a.id} size={30} />
            </span>
            {(s.activities[s.user] || []).includes(a.id) && (
              <CheckCircle2 size={18} className="activity-followed" />
            )}
            <h3>{a.id}</h3>
            <p>{a.description}</p>
            <span>
              {
                s.plans.filter(
                  (p) =>
                    p.activity === a.id &&
                    p.area === s.area &&
                    visiblePlan(s, p) &&
                    planOpen(p),
                ).length
              }{" "}
              nearby plans <ArrowUpRight size={15} />
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
function PlanDetail({ id }: { id: string }) {
  const { s, act, go, toast } = useGuild();
  const p = s.plans.find((p) => p.id === id);
  const [tab, setTab] = useState("Details");
  const [editing, setEditing] = useState(false);
  if (!p || !visiblePlan(s, p))
    return (
      <Empty
        title="This plan is unavailable"
        body="It may be private, deleted, or unavailable to your profile."
      />
    );
  const c = s.circles.find((c) => c.id === p.circle);
  const joined = p.participants[s.user] === "joined",
    status = p.participants[s.user];
  const participants = Object.keys(p.participants).filter(
    (u) => p.participants[u] === "joined" && !blocked(s, u),
  );
  const host = s.profiles.find((u) => u.id === p.host)!;
  const own = p.host === s.user;
  const label =
    !joined && !planOpen(p)
      ? phaseLabel(p)
      : joined
        ? "Open plan chat"
        : status === "pending"
          ? "Request pending"
          : status === "waitlisted"
            ? "On the waitlist"
            : !seats(p)
              ? "Join waitlist"
              : p.approval
                ? "Request to join"
                : "Join plan";
  return (
    <>
      <div className="detail-cover">
        {p.photo ? (
          <img
            src={p.photo}
            alt={`${p.activity} inspiration — illustrative demo photo`}
          />
        ) : (
          <div className="solid-cover">
            <Icon activity={p.activity} size={60} />
          </div>
        )}
        <span className="cover-tag">
          <Icon activity={p.activity} size={16} />
          {p.activity}
        </span>
      </div>
      <div className="detail-body">
        <div className="row spread">
          <span className="green-meta">
            {planOpen(p)
              ? seats(p)
                ? `${seats(p)} spots open`
                : "Full · Waitlist open"
              : phaseLabel(p)}
          </span>
          <button
            className="icon-button"
            aria-label="Report plan"
            onClick={() => go("/report/plan:" + id)}
          >
            <Flag size={17} />
          </button>
        </div>
        <h1>{p.title}</h1>
        <button className="host-line" onClick={() => go("/profile/" + p.host)}>
          <Avatar id={p.host} size={28} click={false} />
          Hosted by <strong>{host.name}</strong>
        </button>
        <div className="detail-facts">
          <div>
            <CalendarDays size={21} />
            <span>
              <strong>
                {planPhase(p) === "active" ? "Happening now · " : ""}
                {time(p.time)}
              </strong>
              <small>
                {p.end
                  ? `Until ${new Date(p.end).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`
                  : "Open to join for 2 hours after the start"}
              </small>
            </span>
          </div>
          <button onClick={() => go("/map/" + p.id)}>
            <MapPin size={21} />
            <span>
              <strong>{p.place}</strong>
              <small>Public meeting place · {p.area}</small>
            </span>
            <ArrowUpRight size={17} />
          </button>
          <div>
            <Users size={21} />
            <span>
              <strong>
                {participants.length} going · {p.capacity} places
              </strong>
              <small>
                {p.approval ? "Host approval required" : "Open to join"} ·{" "}
                {p.visibility === "private"
                  ? "Private invitation"
                  : "Public plan"}
              </small>
            </span>
          </div>
        </div>
        <div className="tabs standalone">
          {["Details", "People", ...(own ? ["Manage"] : [])].map((t) => (
            <button
              className={tab === t ? "active" : ""}
              key={t}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === "Details" ? (
          <>
            <p className="readable">{p.description}</p>
            <div className="details-inline">
              <span>
                <CheckCircle2 size={16} />
                {p.cost || "Free"}
              </span>
              <span>
                <ShieldCheck size={16} />
                {p.access || "Ask the host about accessibility"}
              </span>
            </div>
            {p.sourcePost && (
              <button
                className="context-link"
                onClick={() => go("/post/" + p.sourcePost)}
              >
                <MessageCircle size={18} /> This started with a conversation{" "}
                <ChevronRight size={16} />
              </button>
            )}
            {c && (
              <div className="hosting-circle">
                <span className="eyebrow">KEEP THE CONNECTION GOING</span>
                <button
                  className="rail-circle"
                  onClick={() => go("/circle/" + c.id)}
                >
                  <span
                    className="circle-symbol"
                    style={{ background: c.color }}
                  >
                    <Icon activity={c.activity} />
                  </span>
                  <span>
                    <strong>{c.name}</strong>
                    <small>{c.description}</small>
                  </span>
                  <ArrowUpRight size={20} />
                </button>
              </div>
            )}
          </>
        ) : tab === "People" ? (
          <>
            <p className="muted">
              People taking part in this plan. Private connections stay private.
            </p>
            {participants.map((u) => (
              <PersonRow
                id={u}
                key={u}
                subtitle={
                  u === p.host
                    ? "Host"
                    : (s.following[s.user] || []).includes(u)
                      ? "You follow this person"
                      : "Participant"
                }
              />
            ))}
          </>
        ) : (
          <div className="form-stack">
            <h3>Host controls</h3>
            {Object.keys(p.participants)
              .filter(
                (u) =>
                  ["pending", "waitlisted"].includes(p.participants[u]) &&
                  !blocked(s, u),
              )
              .map((u) => (
                <div className="approval-row" key={u}>
                  <PersonRow id={u} subtitle={p.participants[u]} />
                  <Button
                    secondary
                    onClick={() =>
                      act({ type: "approvePlan", id, user: u, approve: false })
                    }
                  >
                    Decline
                  </Button>
                  <Button
                    onClick={() =>
                      act({ type: "approvePlan", id, user: u, approve: true })
                    }
                  >
                    Approve
                  </Button>
                </div>
              ))}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                const place = d.get("place") as string;
                const venue = venues.find((v) => v.name === place);
                if (
                  await act({
                    type: "updatePlan",
                    id,
                    patch: {
                      time: new Date(d.get("time") as string).toISOString(),
                      place,
                      capacity: Number(d.get("capacity")),
                      ...(venue
                        ? { lat: venue.lat, lng: venue.lng, area: venue.area }
                        : {}),
                    },
                  })
                )
                  toast("Plan updated. Participants have been notified.");
              }}
              className="form-stack"
            >
              <label>
                Start time
                <input
                  required
                  type="datetime-local"
                  name="time"
                  defaultValue={localDate(p.time)}
                />
              </label>
              <label>
                Public place
                <select name="place" defaultValue={p.place}>
                  {!venues.some((v) => v.name === p.place) && (
                    <option>{p.place}</option>
                  )}
                  {venues.map((v) => (
                    <option key={v.name}>{v.name}</option>
                  ))}
                </select>
              </label>
              <label>
                Capacity
                <input
                  type="number"
                  required
                  min="2"
                  max="100"
                  name="capacity"
                  defaultValue={p.capacity}
                />
              </label>
              <button className="button">Save changes & notify</button>
            </form>
            {p.status === "upcoming" && (
              <>
                <Button
                  secondary
                  onClick={() => {
                    if (confirm("Mark this demo plan completed?"))
                      act({
                        type: "updatePlan",
                        id,
                        patch: { status: "completed" },
                      });
                  }}
                >
                  Mark completed
                </Button>
                <button
                  className="danger-button"
                  onClick={() => {
                    if (
                      confirm(
                        "Cancel this plan? Participants will be notified.",
                      )
                    )
                      act({
                        type: "updatePlan",
                        id,
                        patch: { status: "cancelled" },
                      });
                  }}
                >
                  Cancel plan
                </button>
              </>
            )}
          </div>
        )}
        {status === "declined" && (
          <div className="inline-notice">
            The host declined your request. You can explore another plan.
          </div>
        )}
        {["completed", "ended"].includes(planPhase(p)) && joined && (
          <div className="recap-prompt">
            <h3>Good people, good memories.</h3>
            <p>Share a photo, thank the group, or make it a regular thing.</p>
            <div className="row">
              <Button secondary onClick={() => go("/compose")}>
                Share a recap
              </Button>
              <Button onClick={() => go("/create-plan/repeat:" + p.id)}>
                Plan another
              </Button>
            </div>
          </div>
        )}
      </div>
      <div className="detail-footer">
        <div>
          <Stack users={participants} />
          <span className="small muted">
            {joined
              ? "You’re part of the plan"
              : `${participants.length} people are in`}
          </span>
        </div>
        {p.status === "cancelled" ? (
          <Button disabled>Plan cancelled</Button>
        ) : (
          <Button
            disabled={
              !joined &&
              (!planOpen(p) ||
                ["pending", "waitlisted", "declined"].includes(status))
            }
            onClick={async () => {
              if (joined) go("/chat/plan:" + p.id);
              else if (await act({ type: "joinPlan", id })) {
                toast(
                  p.approval
                    ? "Request sent to the host."
                    : !seats(p)
                      ? "You’re on the waitlist."
                      : "You’re in! Your plan chat is ready.",
                );
              }
            }}
          >
            {joined ? <MessageCircle size={17} /> : <Plus size={17} />} {label}
          </Button>
        )}
        {status && !own && (
          <button
            className="text-button"
            onClick={() => {
              if (confirm("Leave this plan or withdraw your request?"))
                act({ type: "leavePlan", id });
            }}
          >
            Leave
          </button>
        )}
      </div>
      {joined && s.preferences[s.user + ":plan-notifications"] === false && (
        <div className="notification-prompt">
          <Bell size={16} />
          <span>Keep up with changes to your plan.</span>
          <button
            className="text-button"
            onClick={() => {
              act({
                type: "preference",
                key: "plan-notifications",
                value: true,
              });
              toast(
                "In-app plan updates enabled. Push notifications aren’t connected in this demo.",
              );
            }}
          >
            Enable updates
          </button>
        </div>
      )}
    </>
  );
}
function PersonRow({ id, subtitle }: { id: string; subtitle?: string }) {
  const { s, go } = useGuild();
  const p = s.profiles.find((p) => p.id === id);
  return p ? (
    <button className="person-row" onClick={() => go("/profile/" + id)}>
      <Avatar id={id} click={false} />
      <span>
        <strong>
          {p.name}
          {id === s.user ? " (you)" : ""}
        </strong>
        <small>{subtitle || p.activities.join(" · ")}</small>
      </span>
      <ChevronRight size={16} />
    </button>
  ) : null;
}
function CircleDetail({ id }: { id: string }) {
  const { s, act, go, toast } = useGuild();
  const [tab, setTab] = useState("Conversation");
  const c = s.circles.find((c) => c.id === id);
  if (!c || !visibleCircle(s, c))
    return (
      <Empty
        title="This circle is private"
        body="An invitation and membership are required. Private conversations and member details aren’t available."
      />
    );
  const member = isMember(c, s.user);
  const moderate = c.owner === s.user || c.members[s.user] === "moderator";
  const plans = s.plans.filter(
    (p) => p.circle === c.id && visiblePlan(s, p) && planOpen(p),
  );
  return (
    <>
      <div className="circle-detail-head">
        <span className="circle-symbol large" style={{ background: c.color }}>
          <Icon activity={c.activity} size={30} />
        </span>
        <span className="eyebrow">
          {c.area} ·{" "}
          {c.visibility === "public"
            ? "PUBLIC CIRCLE"
            : c.visibility === "private"
              ? "PRIVATE CIRCLE"
              : "REQUEST TO JOIN"}
        </span>
        <h1>{c.name}</h1>
        <p>{c.description}</p>
        <div className="row spread">
          <span className="muted small">
            <Users size={15} />{" "}
            {Object.values(c.members).filter((v) => v !== "pending").length}{" "}
            members · {c.activity}
          </span>
          {member ? (
            <span className="joined-label">
              <Check size={15} /> You’re a member
            </span>
          ) : (
            <Button
              disabled={c.members[s.user] === "pending"}
              onClick={() => act({ type: "joinCircle", id })}
            >
              {c.members[s.user] === "pending"
                ? "Request pending"
                : c.visibility === "approval"
                  ? "Request to join"
                  : "Join circle"}
            </Button>
          )}
        </div>
      </div>
      <div className="tabs circle-tabs">
        {["Conversation", "Plans", "Members", "About"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={tab === t ? "active" : ""}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Conversation" ? (
        member ? (
          <>
            <div className="pin-note">
              <Pin size={17} />
              <p>{c.pinned}</p>
            </div>
            {plans[0] && (
              <button
                className="upcoming-chat-plan"
                onClick={() => go("/plan/" + plans[0].id)}
              >
                <CalendarDays size={19} />
                <span>
                  <small>NEXT UP · {time(plans[0].time)}</small>
                  <strong>{plans[0].title}</strong>
                </span>
                <ChevronRight size={19} />
              </button>
            )}
            <Chat id={"circle:" + id} embedded />
          </>
        ) : (
          <div className="detail-body">
            <Empty
              title="A conversation worth coming back to"
              body={
                c.visibility === "public"
                  ? "Join this circle to enter its conversation. Author-shared public posts appear below."
                  : "The conversation and member details are only available after your request is approved."
              }
              action={
                <Button
                  disabled={c.members[s.user] === "pending"}
                  onClick={() => act({ type: "joinCircle", id })}
                >
                  {c.members[s.user] === "pending"
                    ? "Request pending"
                    : c.visibility === "public"
                      ? "Join the conversation"
                      : "Request to join"}
                </Button>
              }
            />
            {publicPosts(s)
              .filter((p) => p.circle === c.id)
              .map((p) => (
                <PostCard post={p} key={p.id} />
              ))}
          </div>
        )
      ) : tab === "Plans" ? (
        <div className="detail-body plan-list">
          {plans.map((p) => (
            <PlanCard plan={p} key={p.id} />
          ))}
          {member && (
            <Button onClick={() => go("/create-plan/circle:" + id)}>
              <Plus size={17} />
              Invite people
            </Button>
          )}
          {!plans.length && (
            <Empty
              title="The next plan starts with you"
              body="An easy invitation is all it takes."
            />
          )}
        </div>
      ) : tab === "Members" ? (
        <div className="detail-body">
          {member || c.visibility === "public" ? (
            Object.keys(c.members)
              .filter((u) => c.members[u] !== "pending" && !blocked(s, u))
              .map((u) => (
                <PersonRow
                  id={u}
                  key={u}
                  subtitle={
                    u === c.owner
                      ? "Owner"
                      : c.members[u] === "moderator"
                        ? "Moderator"
                        : "Member"
                  }
                />
              ))
          ) : (
            <Empty
              title="Members-only information"
              body="Member details become available when your request is approved."
            />
          )}
          {moderate &&
            Object.keys(c.members)
              .filter((u) => c.members[u] === "pending")
              .map((u) => (
                <div className="approval-row" key={u}>
                  <PersonRow id={u} subtitle="Membership request" />
                  <Button
                    secondary
                    onClick={() =>
                      act({
                        type: "approveCircle",
                        id,
                        user: u,
                        approve: false,
                      })
                    }
                  >
                    Decline
                  </Button>
                  <Button
                    onClick={() =>
                      act({ type: "approveCircle", id, user: u, approve: true })
                    }
                  >
                    Approve
                  </Button>
                </div>
              ))}
        </div>
      ) : (
        <div className="detail-body form-stack">
          <h3>A little about this circle</h3>
          <p>{c.description}</p>
          <p className="pin-note">
            Be welcoming. Respect boundaries. Ask before sharing someone else’s
            photo or words.
          </p>
          <div className="feature-later">
            <Volume2 size={22} />
            <span>
              <strong>Hangouts</strong>
              <small>
                Live voice is a future capability. Text conversations are
                available now.
              </small>
            </span>
          </div>
          {member && (
            <label className="check-row">
              <input
                type="checkbox"
                checked={!!s.preferences[s.user + ":mute:" + id]}
                onChange={(e) =>
                  act({
                    type: "preference",
                    key: "mute:" + id,
                    value: e.target.checked,
                  })
                }
              />
              Mute circle notifications
            </label>
          )}
          <button
            className="text-button"
            onClick={() => go("/report/circle:" + id)}
          >
            Report this circle
          </button>
          {member && c.owner !== s.user && (
            <button
              className="danger-button"
              onClick={() => {
                if (
                  confirm(
                    "Leave this circle? Its conversation will no longer be available.",
                  )
                )
                  act({ type: "leaveCircle", id });
              }}
            >
              Leave circle
            </button>
          )}
        </div>
      )}
    </>
  );
}
function useSavedDraft(key: string, initial: any) {
  const { s, act } = useGuild();
  const [draft, setDraft] = useState<any>(() => {
    try {
      return JSON.parse(s.drafts[s.user + ":rich:" + key] || "null") || initial;
    } catch {
      return initial;
    }
  });
  const current = useRef(draft);
  const [failed, setFailed] = useState(false);
  const update = (patch: any) => {
    const next = { ...current.current, ...patch };
    current.current = next;
    setDraft(next);
    act({
      type: "draft",
      key: "rich:" + key,
      value: JSON.stringify(next),
    }).then((ok) => setFailed(!ok));
  };
  return { draft, update, failed, retry: () => update({}) };
}
function DraftStatus({
  failed,
  retry,
}: {
  failed: boolean;
  retry: () => void;
}) {
  return failed ? (
    <p role="alert" className="inline-notice">
      Your draft couldn’t be saved. Keep this screen open.{" "}
      <button className="text-button" type="button" onClick={retry}>
        Try saving again
      </button>
    </p>
  ) : null;
}
function Chat({ id, embedded = false }: { id: string; embedded?: boolean }) {
  const { s, act, go, toast } = useGuild();
  const saved = useSavedDraft(id, {
    body: s.drafts[s.user + ":" + id] || "",
    reply: null,
    photo: null,
  });
  const { body, reply, photo } = saved.draft;
  const setBody = (body: string) => saved.update({ body });
  const setReply = (reply: Message | null) => saved.update({ reply });
  const setPhoto = (photo?: string) => saved.update({ photo: photo || null });
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  const [newMessages, setNewMessages] = useState(false);
  const [kind, target] = id.split(":");
  const title =
    kind === "plan"
      ? s.plans.find((p) => p.id === target)?.title
      : kind === "circle"
        ? s.circles.find((c) => c.id === target)?.name
        : s.profiles.find(
            (p) => p.id === target?.split("~").find((u) => u !== s.user),
          )?.name;
  const allowed = canChat(s, id);
  const messages = conversation(s, id);
  const latestMessage = messages.at(-1)?.id;
  useEffect(() => {
    if (
      allowed &&
      atBottom &&
      latestMessage &&
      s.drafts[s.user + ":read:" + id] !== latestMessage
    ) {
      act({ type: "draft", key: "read:" + id, value: latestMessage });
    }
  }, [id, s.user, allowed, latestMessage, atBottom]);
  useEffect(() => {
    if (atBottom || messages.at(-1)?.author === s.user) {
      end.current?.scrollIntoView({ block: "nearest" });
      setNewMessages(false);
    } else setNewMessages(true);
  }, [messages.length]);
  if (!allowed)
    return (
      <Empty
        title="Join the conversation first"
        body="Plan chats are for participants, circle chats are for members, and new direct messages need an accepted request."
        action={
          <Button
            onClick={() =>
              go(
                kind === "plan"
                  ? "/plan/" + target
                  : kind === "circle"
                    ? "/circle/" + target
                    : "/messages",
              )
            }
          >
            View {kind === "dm" ? "message requests" : kind}
          </Button>
        }
      />
    );
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    if (
      await act({
        type: "send",
        messageId: uid(),
        key: id,
        body,
        replyTo: reply?.id,
        photo,
      })
    ) {
      saved.update({ body: "", reply: null, photo: null });
      act({ type: "draft", key: id, value: "" });
    }
    sending.current = false;
    setBusy(false);
  };
  return (
    <div className={"chat " + (embedded ? "embedded" : "")}>
      {!embedded && (
        <button
          className="chat-heading"
          onClick={() =>
            go(
              kind === "plan"
                ? "/plan/" + target
                : kind === "circle"
                  ? "/circle/" + target
                  : "/profile/" + target.split("~").find((u) => u !== s.user),
            )
          }
        >
          <span className="circle-symbol">
            <MessageCircle size={20} />
          </span>
          <span>
            <strong>{title}</strong>
            <small>
              {kind === "plan"
                ? "Plan coordination"
                : kind === "circle"
                  ? "Circle conversation"
                  : "Direct conversation"}{" "}
              · Demo
            </small>
          </span>
          <ChevronRight size={17} />
        </button>
      )}
      <div
        className="chat-history"
        onScroll={(e) => {
          const el = e.currentTarget;
          const nearEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
          setAtBottom(nearEnd);
          if (nearEnd) setNewMessages(false);
        }}
      >
        <div className="chat-date">DEMO CONVERSATION</div>
        {messages.map((m, i) => (
          <MessageRow
            key={m.id}
            message={m}
            onReply={() => {
              setReply(m);
              document.getElementById("chat-input")?.focus();
            }}
            react={() => act({ type: "reactMessage", key: id, id: m.id })}
            context={messages}
          />
        ))}
        {!messages.length && (
          <Empty
            title="Say the first hello"
            body="A simple introduction is a good place to start."
          />
        )}
        <div ref={end} />
      </div>
      {newMessages && (
        <button
          className="new-posts"
          onClick={() => {
            end.current?.scrollIntoView({ block: "nearest" });
            setAtBottom(true);
            setNewMessages(false);
          }}
        >
          New messages ↓
        </button>
      )}
      {reply && (
        <div className="replying-to">
          Replying to {s.profiles.find((p) => p.id === reply.author)?.name}
          <button
            className="icon-button"
            aria-label="Cancel reply"
            onClick={() => setReply(null)}
          >
            <X size={15} />
          </button>
        </div>
      )}
      {photo && (
        <div className="attachment-preview">
          <img src={photo} alt="Attachment preview" />
          <button
            onClick={() => setPhoto(undefined)}
            className="icon-button"
            aria-label="Remove photo"
          >
            <X size={17} />
          </button>
        </div>
      )}
      <form className="chat-compose" onSubmit={send}>
        <PhotoInput onPhoto={setPhoto} />
        <input
          id="chat-input"
          aria-label="Message"
          placeholder={reply ? "Write your reply..." : "Say something..."}
          maxLength={2500}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
          }}
        />
        <button
          className="send-button"
          disabled={busy || (!body.trim() && !photo)}
          aria-label="Send message"
        >
          <Send size={19} />
        </button>
      </form>
      <DraftStatus failed={saved.failed} retry={saved.retry} />
      <p className="chat-footnote">
        Local demo · Messages are stored on this device. No live connection.
      </p>
    </div>
  );
}
function MessageRow({
  message: m,
  onReply,
  react,
  context,
}: {
  message: Message;
  onReply: () => void;
  react: () => void;
  context: Message[];
}) {
  const { s, go } = useGuild();
  const p = s.profiles.find((p) => p.id === m.author)!;
  const parent = context.find((x) => x.id === m.replyTo);
  const sharedId =
    m.sharedPost ||
    (m.body.startsWith("Shared a post: ")
      ? m.body.split("/post/").at(-1)
      : undefined);
  const shared = sharedId && publicPosts(s).find((p) => p.id === sharedId);
  return (
    <div
      className={"message-row " + (m.author === s.user ? "own-message" : "")}
    >
      <Avatar id={m.author} size={34} />
      <div className="message-main">
        <div className="message-meta">
          <button onClick={() => go("/profile/" + m.author)}>{p.name}</button>
          <span>
            {new Date(m.created).toLocaleTimeString("en-US", {
              hour: "numeric",
              minute: "2-digit",
            })}
          </span>
        </div>
        {parent && (
          <div className="quoted-message">
            ↳{" "}
            {s.profiles.find((p) => p.id === parent.author)?.name.split(" ")[0]}
            : {parent.body.slice(0, 90)}
          </div>
        )}
        <p>
          {sharedId ? (
            shared ? (
              <button
                className="text-button"
                onClick={() =>
                  go("/post/" + (m.sharedPost || m.body.split("/post/").at(-1)))
                }
              >
                {shared.body.slice(0, 90)} <ArrowUpRight size={15} />
              </button>
            ) : (
              <span className="muted">
                This shared post is no longer available.
              </span>
            )
          ) : (
            <MentionText body={m.body} />
          )}
        </p>
        {m.photo && (
          <img
            className="message-photo"
            src={m.photo}
            alt="Photo shared in conversation"
          />
        )}
        <div className="message-actions">
          <button
            onClick={react}
            className={m.reactions.includes(s.user) ? "reacted" : ""}
            aria-label="React to message"
          >
            <Heart size={13} />
            {m.reactions.length || ""}
          </button>
          <button onClick={onReply}>Reply</button>
          <button
            aria-label="Report message"
            onClick={() => go("/report/message:" + m.id)}
          >
            <Flag size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
function MentionText({ body }: { body: string }) {
  const { s, go } = useGuild();
  return (
    <>
      {body.split(/(@[a-zA-Z0-9_.]+)/g).map((part, i) => {
        const person =
          part.startsWith("@") &&
          s.profiles.find(
            (p) =>
              p.username.toLowerCase() === part.slice(1).toLowerCase() &&
              !blocked(s, p.id),
          );
        return person ? (
          <button
            className="text-button mention"
            key={i}
            onClick={() => go("/profile/" + person.id)}
          >
            {part}
          </button>
        ) : (
          part
        );
      })}
    </>
  );
}
function Thread({ id }: { id: string }) {
  const { s, act, go } = useGuild();
  const post = publicPosts(s).find((p) => p.id === id);
  const saved = useSavedDraft("post:" + id, {
    body: s.drafts[s.user + ":post:" + id] || "",
    reply: null,
  });
  const { body, reply } = saved.draft;
  const setBody = (body: string) => saved.update({ body });
  const setReply = (reply: Message | null) => saved.update({ reply });
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  if (!post)
    return (
      <Empty
        title="This post is unavailable"
        body="It may have been deleted or is no longer visible to you."
      />
    );
  const replies = (s.replies[id] || []).filter((m) => !blocked(s, m.author));
  return (
    <>
      <PostCard post={post} thread />
      <div className="thread-replies">
        <h3>
          The conversation <span>{replies.length}</span>
        </h3>
        {replies.map((m) => (
          <MessageRow
            key={m.id}
            message={m}
            context={replies}
            onReply={() => setReply(m)}
            react={() => act({ type: "reactMessage", post: id, id: m.id })}
          />
        ))}
        {!replies.length && <p className="muted">Be the first to say hello.</p>}
      </div>
      {reply && (
        <div className="replying-to">
          Replying to {s.profiles.find((p) => p.id === reply.author)?.name}
          <button
            className="icon-button"
            onClick={() => setReply(null)}
            aria-label="Cancel reply"
          >
            <X size={15} />
          </button>
        </div>
      )}
      <form
        className="chat-compose"
        onSubmit={async (e) => {
          e.preventDefault();
          if (sending.current) return;
          sending.current = true;
          setBusy(true);
          if (
            await act({
              type: "reply",
              messageId: uid(),
              id,
              body,
              replyTo: reply?.id,
            })
          ) {
            saved.update({ body: "", reply: null });
            act({ type: "draft", key: "post:" + id, value: "" });
          }
          sending.current = false;
          setBusy(false);
        }}
      >
        <Avatar id={s.user} size={32} />
        <input
          aria-label="Write a reply"
          placeholder="Add to the conversation..."
          value={body}
          maxLength={2500}
          onChange={(e) => {
            setBody(e.target.value);
          }}
        />
        <button
          className="send-button"
          disabled={busy || !body.trim()}
          aria-label="Send reply"
        >
          <Send size={18} />
        </button>
      </form>
      <DraftStatus failed={saved.failed} retry={saved.retry} />
    </>
  );
}
const venues = [
  {
    name: "Dolores Park basketball court",
    area: "Mission District",
    lat: 37.7594,
    lng: -122.4267,
  },
  {
    name: "Ritual Coffee Roasters",
    area: "Mission District",
    lat: 37.7565,
    lng: -122.4214,
  },
  {
    name: "Clarion Alley",
    area: "Mission District",
    lat: 37.7632,
    lng: -122.4216,
  },
  {
    name: "Mission Branch Library",
    area: "Mission District",
    lat: 37.7519,
    lng: -122.4197,
  },
  {
    name: "Twin Peaks trailhead",
    area: "Twin Peaks",
    lat: 37.7525,
    lng: -122.4477,
  },
];
const localDate = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
function CreatePlan({ source }: { source?: string }) {
  const { s, act, go, toast } = useGuild();
  const repeat = source?.startsWith("repeat:")
    ? s.plans.find((p) => p.id === source.slice(7) && visiblePlan(s, p))
    : undefined;
  const draftKey = "create-plan:" + (source || "general");
  const post = s.posts.find((p) => p.id === source);
  const circle = source?.startsWith("circle:")
    ? source.split(":")[1]
    : repeat?.circle &&
        s.circles.some((c) => c.id === repeat.circle && isMember(c, s.user))
      ? repeat.circle
      : undefined;
  const activity = source?.startsWith("activity:")
    ? source.split(":")[1]
    : repeat?.activity ||
      post?.activity ||
      s.circles.find((c) => c.id === circle)?.activity ||
      "Basketball";
  const [optional, setOptional] = useState(false);
  const [draft, setDraft] = useState<any>(() => {
    try {
      return (
        JSON.parse(s.drafts[s.user + ":" + draftKey] || "null") ||
        (repeat
          ? {
              title: repeat.title,
              activity: repeat.activity,
              description: repeat.description,
              place: repeat.place,
              capacity: repeat.capacity,
              visibility: repeat.visibility,
              approval: repeat.approval,
              cost: repeat.cost,
              access: repeat.access,
              duration: repeat.end
                ? Math.max(
                    1,
                    Math.round(
                      (Date.parse(repeat.end) - Date.parse(repeat.time)) /
                        60000,
                    ),
                  )
                : 120,
            }
          : {})
      );
    } catch {
      return {};
    }
  });
  const [timing, setTiming] = useState(
    draft.timing === "Later today"
      ? "In 2 hours"
      : draft.timing || "In 2 hours",
  );
  const [preview, setPreview] = useState<Omit<
    Plan,
    "id" | "host" | "participants" | "status"
  > | null>(null);
  const [publishing, setPublishing] = useState(false);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const invitationTitle = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (preview) previewHeading.current?.focus();
  }, [preview]);
  const chosenActivity = draft.activity || activity;
  const defaultVenue =
    s.plans.find((p) => p.activity === chosenActivity)?.place || "";
  const starters = [
    { activity: "Coffee", title: "Coffee and a catch-up", capacity: 4 },
    { activity: "Basketball", title: "A few hoops after work", capacity: 8 },
    {
      activity: "Photography",
      title: "A neighborhood photo walk",
      capacity: 6,
    },
    { activity: "Studying", title: "Study with some company", capacity: 4 },
  ];
  const chooseStarter = (starter: (typeof starters)[number]) => {
    const next = {
      ...draft,
      ...starter,
      place: s.plans.find((p) => p.activity === starter.activity)?.place,
    };
    setDraft(next);
    act({ type: "draft", key: draftKey, value: JSON.stringify(next) });
  };
  const update = (k: string, v: any) => {
    const d = { ...draft, [k]: v };
    setDraft(d);
    act({ type: "draft", key: draftKey, value: JSON.stringify(d) });
  };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (publishing) return;
    if (preview) {
      setPublishing(true);
      const id = uid();
      if (await act({ type: "createPlan", id, plan: preview })) {
        await act({ type: "draft", key: draftKey, value: "" });
        toast("Your invitation is ready. People can now join this demo plan.");
        go("/plan/" + id);
      }
      setPublishing(false);
      return;
    }
    const d = new FormData(e.currentTarget);
    const venue = venues.find((v) => v.name === d.get("place"));
    if (!venue) {
      toast("Choose a public meeting place.");
      return;
    }
    let date = new Date();
    if (timing === "Now") date = new Date(Date.now() + 5 * 60000);
    else if (timing === "In 2 hours") date = new Date(Date.now() + 2 * 3600000);
    else date = new Date(d.get("time") as string);
    if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
      toast("Choose a future start time.");
      return;
    }
    setPreview({
      title: String(d.get("title")),
      activity: String(d.get("activity")),
      description: String(d.get("description") || post?.body || ""),
      time: date.toISOString(),
      end: new Date(
        date.getTime() + Number(d.get("duration") || 120) * 60000,
      ).toISOString(),
      place: venue.name,
      lat: venue.lat,
      lng: venue.lng,
      area: venue.area,
      capacity: Number(d.get("capacity")),
      visibility: d.get("visibility") === "private" ? "private" : "public",
      approval: d.get("approval") === "on",
      cost: String(d.get("cost") || "Free"),
      access: String(d.get("access") || "Ask the host about accessibility"),
      circle,
      sourcePost: post?.id || repeat?.sourcePost,
      photo: repeat?.photo,
    });
  };
  return (
    <form className="detail-body form-stack" onSubmit={submit}>
      <div
        className="invitation-progress"
        aria-label={
          preview
            ? "Step 2 of 2: Review invitation"
            : "Step 1 of 2: Add details"
        }
      >
        <span className={!preview ? "current" : "done"}>
          {preview ? <Check size={14} /> : "1"} The details
        </span>
        <span className={preview ? "current" : ""}>2 Your invitation</span>
      </div>
      <div className="form-intro">
        <strong>
          {preview
            ? "Here’s what people will see."
            : "What would you like to do?"}
        </strong>
        <span>
          {preview
            ? "Check your invitation, then share it when you’re ready."
            : "Pick an idea or write your own. Add a time and place so others can join."}
        </span>
      </div>
      <fieldset
        className="form-stack invitation-fields"
        hidden={!!preview}
        disabled={!!preview}
      >
        {repeat && (
          <div className="inline-notice">
            <Repeat2 size={18} /> A fresh invitation with the same details.
            Choose a new time; everyone joins separately.
          </div>
        )}
        {!post && !circle && !repeat && (
          <div className="invitation-starters" aria-label="Invitation ideas">
            {starters.map((starter) => (
              <button
                key={starter.activity}
                type="button"
                aria-pressed={chosenActivity === starter.activity}
                onClick={() => chooseStarter(starter)}
              >
                <Icon activity={starter.activity} size={20} />
                <span>{starter.activity}</span>
              </button>
            ))}
          </div>
        )}
        {post && (
          <div className="pin-note">
            <MessageCircle size={17} />
            <span>
              From your post: “{post.body.slice(0, 110)}”
              <small>The original conversation stays connected.</small>
            </span>
          </div>
        )}
        <label>
          Give your plan a name
          <input
            required
            name="title"
            ref={invitationTitle}
            maxLength={90}
            placeholder="e.g. Coffee after class"
            value={draft.title || ""}
            onChange={(e) => update("title", e.target.value)}
          />
        </label>
        <label>
          Activity
          <select
            name="activity"
            value={draft.activity || activity}
            onChange={(e) => {
              const next = {
                ...draft,
                activity: e.target.value,
                place: s.plans.find((p) => p.activity === e.target.value)
                  ?.place,
              };
              setDraft(next);
              act({
                type: "draft",
                key: draftKey,
                value: JSON.stringify(next),
              });
            }}
          >
            {activityList.map((a) => (
              <option key={a.id}>{a.id}</option>
            ))}
          </select>
        </label>
        <label>When?</label>
        <div className="segmented">
          {["Now", "In 2 hours", "Pick a time"].map((t) => (
            <button
              type="button"
              className={timing === t ? "active" : ""}
              onClick={() => {
                setTiming(t);
                update("timing", t);
              }}
              key={t}
            >
              {t}
            </button>
          ))}
        </div>
        {timing === "Pick a time" ? (
          <label>
            Start time
            <input
              required
              type="datetime-local"
              name="time"
              min={localDate(new Date().toISOString())}
              defaultValue={draft.time}
              onChange={(e) => update("time", e.target.value)}
            />
          </label>
        ) : (
          <p className="field-hint">
            {timing === "Now"
              ? "Starts in about 5 minutes."
              : "Starts about 2 hours from now."}
          </p>
        )}
        <label>
          Public meeting place
          <select
            required
            name="place"
            value={draft.place || defaultVenue}
            onChange={(e) => update("place", e.target.value)}
          >
            <option value="" disabled>
              Choose a public place
            </option>
            {venues.map((v) => (
              <option key={v.name}>{v.name}</option>
            ))}
          </select>
        </label>
        <p className="field-hint">
          <MapPin size={13} /> Demo venue selection. Your personal location
          isn’t shared.
        </p>
        <label>
          How many people, including you?
          <input
            type="number"
            name="capacity"
            required
            min="2"
            max="100"
            value={draft.capacity ?? 8}
            onChange={(e) => update("capacity", e.target.value)}
          />
        </label>
        <label>
          A little more about it
          <textarea
            name="description"
            maxLength={1500}
            placeholder="All levels welcome. I’ll bring the ball..."
            value={draft.description ?? post?.body ?? ""}
            onChange={(e) => update("description", e.target.value)}
          />
        </label>
        <button
          type="button"
          className="text-button"
          onClick={() => setOptional(!optional)}
        >
          <Plus size={16} />
          {optional
            ? "Hide optional details"
            : "Visibility, cost & accessibility"}
        </button>
        <div hidden={!optional} className="form-stack">
          <label>
            How long?
            <select
              name="duration"
              value={draft.duration || 120}
              onChange={(e) => update("duration", Number(e.target.value))}
            >
              <option value="30">30 minutes</option>
              {draft.duration &&
                ![30, 60, 120, 180, 240, 480].includes(
                  Number(draft.duration),
                ) && (
                  <option value={draft.duration}>
                    {draft.duration} minutes
                  </option>
                )}
              <option value="60">1 hour</option>
              <option value="120">2 hours</option>
              <option value="180">3 hours</option>
              <option value="240">4 hours</option>
              <option value="480">8 hours</option>
            </select>
          </label>
          <label>
            Who can discover this?
            <select
              name="visibility"
              defaultValue={draft.visibility || "public"}
              onChange={(e) => update("visibility", e.target.value)}
            >
              <option value="public">
                Public · People exploring this area
              </option>
              <option value="private">Private · Only participants</option>
            </select>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              name="approval"
              defaultChecked={!!draft.approval}
              onChange={(e) => update("approval", e.target.checked)}
            />
            Approve join requests
          </label>
          <label>
            Cost
            <input
              name="cost"
              placeholder="Free, or cost per person"
              defaultValue={draft.cost || ""}
              onChange={(e) => update("cost", e.target.value)}
            />
          </label>
          <label>
            Accessibility
            <input
              name="access"
              defaultValue={draft.access || ""}
              onChange={(e) => update("access", e.target.value)}
              placeholder="Step-free entrance, quiet space..."
            />
          </label>
        </div>
      </fieldset>
      {preview && (
        <section className="invitation-preview" aria-label="Invitation preview">
          <div className="row">
            <Avatar id={s.user} click={false} />
            <span>
              <strong>{me(s).name}</strong>
              <small>is inviting people to join</small>
            </span>
          </div>
          <span className="activity-label">
            <Icon activity={preview.activity} size={14} />
            {preview.activity}
          </span>
          <h2 tabIndex={-1} ref={previewHeading}>
            {preview.title}
          </h2>
          {preview.description && <p>{preview.description}</p>}
          <dl>
            <div>
              <dt>
                <CalendarDays size={17} />
                When
              </dt>
              <dd>{time(preview.time)}</dd>
            </div>
            <div>
              <dt>
                <MapPin size={17} />
                Where
              </dt>
              <dd>{preview.place}</dd>
            </div>
            <div>
              <dt>
                <Users size={17} />
                Room for
              </dt>
              <dd>
                {preview.capacity - 1} more{" "}
                {preview.capacity === 2 ? "person" : "people"}
              </dd>
            </div>
            <div>
              <dt>
                <Globe size={17} />
                Who can see it
              </dt>
              <dd>
                {preview.visibility === "private"
                  ? "Only participants"
                  : "People exploring this area"}
              </dd>
            </div>
            <div>
              <dt>
                <CheckCircle2 size={17} />
                Joining
              </dt>
              <dd>
                {preview.approval
                  ? "You approve requests"
                  : "Anyone who can see it can join"}
              </dd>
            </div>
            <div>
              <dt>Cost</dt>
              <dd>{preview.cost}</dd>
            </div>
            <div>
              <dt>Accessibility</dt>
              <dd>{preview.access}</dd>
            </div>
          </dl>
          <p className="invitation-chat-note">
            <MessageCircle size={17} />
            Everyone who joins gets a group chat to coordinate.
          </p>
          <Button
            secondary
            disabled={publishing}
            onClick={() => {
              setPreview(null);
              requestAnimationFrame(() => invitationTitle.current?.focus());
            }}
          >
            Edit details
          </Button>
        </section>
      )}
      <button className="button full-width" disabled={publishing}>
        {publishing ? (
          <LoaderCircle size={17} />
        ) : preview ? (
          <Send size={17} />
        ) : (
          <ArrowRight size={17} />
        )}
        {publishing
          ? "Sharing…"
          : preview
            ? "Share invitation"
            : "Preview invitation"}
      </button>
      <p className="form-footnote">This creates a demo plan on this device.</p>
    </form>
  );
}
function PhotoInput({ onPhoto }: { onPhoto: (p: string) => void }) {
  const { toast } = useGuild();
  return (
    <label className="photo-input icon-button" aria-label="Attach a photo">
      <ImageIcon size={20} />
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Attach a photo"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            toast("Choose a JPG, PNG, or WebP photo.");
            return;
          }
          if (file.size > 1500000) {
            toast("Choose an image under 1.5 MB for this local demo.");
            return;
          }
          const reader = new FileReader();
          reader.onload = () => onPhoto(reader.result as string);
          reader.onerror = () =>
            toast("Couldn’t read that photo. Try another.");
          reader.readAsDataURL(file);
        }}
      />
    </label>
  );
}
function Composer({ editId }: { editId?: string }) {
  const { s, act, go, toast } = useGuild();
  const edit = s.posts.find((p) => p.id === editId && p.author === s.user);
  const saved = useSavedDraft("compose:" + (editId || "new"), {
    body: edit?.body || s.drafts[s.user + ":compose"] || "",
    photo: null,
    activity: edit?.activity || "",
    kind: "text",
  });
  const { body, photo, activity, kind } = saved.draft;
  const setBody = (body: string) => saved.update({ body });
  const setPhoto = (photo?: string) => saved.update({ photo: photo || null });
  const setActivity = (activity: string) => saved.update({ activity });
  const setKind = (kind: string) => saved.update({ kind });
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="detail-body form-stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (sending.current) return;
        sending.current = true;
        setBusy(true);
        const id = edit?.id || uid();
        if (
          await act(
            edit
              ? { type: "editPost", id, body }
              : {
                  type: "post",
                  id,
                  body,
                  photo,
                  activity: activity || undefined,
                  kind,
                },
          )
        ) {
          saved.update({ body: "", photo: null, activity: "", kind: "text" });
          if (edit)
            await act({
              type: "draft",
              key: "rich:compose:" + edit.id,
              value: "",
            });
          await act({ type: "draft", key: "compose", value: "" });
          toast(edit ? "Post updated." : "Shared with your demo neighborhood.");
          go("/post/" + id);
        }
        sending.current = false;
        setBusy(false);
      }}
    >
      <div className="row">
        <Avatar id={s.user} />
        <span>
          <strong>{me(s).name}</strong>
          <small className="muted block">Public · {s.area}</small>
        </span>
      </div>
      <textarea
        className="post-textarea"
        required
        autoFocus
        maxLength={2500}
        aria-label="Your post"
        placeholder="A question, a little find, an invitation..."
        value={body}
        onChange={(e) => {
          setBody(e.target.value);
        }}
      />
      {photo && (
        <div className="attachment-preview">
          <img src={photo} alt="Post photo preview" />
          <button
            type="button"
            className="icon-button"
            aria-label="Remove photo"
            onClick={() => setPhoto(undefined)}
          >
            <X size={18} />
          </button>
        </div>
      )}
      {!edit && (
        <>
          <div className="row">
            <PhotoInput onPhoto={setPhoto} />
            <label className="grow">
              <span className="sr-only">Activity</span>
              <select
                value={activity}
                onChange={(e) => setActivity(e.target.value)}
              >
                <option value="">Add an activity (optional)</option>
                {activityList.map((a) => (
                  <option key={a.id}>{a.id}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            What are you sharing?
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="text">A thought or conversation</option>
              <option value="question">A question or recommendation</option>
              <option value="recap">A recap or thank-you</option>
            </select>
          </label>
        </>
      )}
      <button className="button" disabled={busy || !body.trim()}>
        {edit ? "Save changes" : "Share post"}
        <Send size={16} />
      </button>
      <DraftStatus failed={saved.failed} retry={saved.retry} />
      {!edit && (
        <div className="inline-notice">
          Have a time and place in mind?{" "}
          <button
            type="button"
            className="text-button"
            onClick={() => go("/create-plan")}
          >
            Invite people
          </button>
        </div>
      )}
    </form>
  );
}
function ActivityDetail({ id }: { id: string }) {
  const { s, act, go } = useGuild();
  const [pref, setPref] = useState("All");
  const activity = activityList.find((a) => a.id === id);
  if (!activity)
    return (
      <Empty
        title="Activity not found"
        body="Explore the activities tab to find something you enjoy."
      />
    );
  const plans = s.plans.filter(
    (p) =>
      p.activity === id &&
      p.area === s.area &&
      planOpen(p) &&
      visiblePlan(s, p) &&
      (pref !== "Free" || p.cost === "Free"),
  );
  const following = (s.activities[s.user] || []).includes(id);
  return (
    <div className="detail-body">
      <div className="activity-detail-hero">
        <span
          className="activity-tile-icon"
          style={{ background: activity.color + "20", color: activity.color }}
        >
          <Icon activity={id} size={36} />
        </span>
        <h1>{id}</h1>
        <p>{activity.description}</p>
        <div className="row">
          <Button
            secondary
            onClick={() => act({ type: "activity", activity: id })}
          >
            {following ? <Check size={17} /> : <Plus size={17} />}{" "}
            {following ? "Following activity" : "Follow activity"}
          </Button>
          <Button onClick={() => go("/create-plan/activity:" + id)}>
            Invite people
          </Button>
        </div>
      </div>
      <div className="section-heading">
        <h3>Plans around {s.area}</h3>
        <select
          aria-label="Activity plan preference"
          value={pref}
          onChange={(e) => setPref(e.target.value)}
        >
          <option>All</option>
          <option>Free</option>
        </select>
      </div>
      <div className="plan-list">
        {plans.map((p) => (
          <PlanCard plan={p} key={p.id} />
        ))}
        {!plans.length && (
          <Empty
            title="Be the first to make a plan"
            body="There’s no matching plan in this demo area yet."
            action={
              <Button onClick={() => go("/create-plan/activity:" + id)}>
                Start something
              </Button>
            }
          />
        )}
      </div>
      <h3 className="section-title">Find a familiar circle</h3>
      {s.circles
        .filter(
          (c) =>
            c.activity === id &&
            c.area === s.area &&
            c.visibility === "public" &&
            visibleCircle(s, c),
        )
        .map((c) => (
          <CircleCard circle={c} key={c.id} />
        ))}
      <h3 className="section-title">In the conversation</h3>
      {publicPosts(s)
        .filter((p) => p.activity === id && p.area === s.area)
        .map((p) => (
          <PostCard post={p} key={p.id} />
        ))}
      <h3 className="section-title">People who share this activity</h3>
      <p className="small muted">
        These demo profiles opted into activity discovery. Interest doesn’t mean
        availability.
      </p>
      {s.profiles
        .filter(
          (p) =>
            p.id !== s.user &&
            p.discoverable &&
            p.activities.includes(id) &&
            p.area === s.area &&
            !blocked(s, p.id),
        )
        .map((p) => (
          <PersonRow id={p.id} key={p.id} />
        ))}
      <h3 className="section-title">You might also enjoy</h3>
      <div className="row wrap">
        {activityList
          .filter((a) => a.id !== id)
          .slice(0, 3)
          .map((a) => (
            <button
              className="activity-label"
              onClick={() => go("/activity/" + a.id)}
              key={a.id}
            >
              <Icon activity={a.id} size={16} />
              {a.id}
            </button>
          ))}
      </div>
    </div>
  );
}
function ProfilePage({ id }: { id: string }) {
  const { s, act, go, toast } = useGuild();
  const p = s.profiles.find((p) => p.id === id);
  if (!p || blocked(s, id))
    return (
      <Empty
        title="Profile unavailable"
        body="This profile is not visible. Manage blocks in your preferences."
        action={<Button onClick={() => go("/settings")}>Preferences</Button>}
      />
    );
  const own = id === s.user;
  const following = (s.following[s.user] || []).includes(id);
  const presence = s.presence[id];
  const showPresence =
    presence &&
    presence.expires > Date.now() &&
    (own ||
      presence.audience === "Everyone" ||
      (presence.audience === "My circles" &&
        s.circles.some((c) => isMember(c, id) && isMember(c, s.user))));
  return (
    <>
      <div className="profile-top">
        <div className="profile-color" style={{ background: p.color + "70" }} />
        <Avatar id={id} size={88} click={false} />
        <div className="profile-identity">
          <h1>{p.name}</h1>
          <p className="muted">@{p.username}</p>
          <p>{p.bio}</p>
          <span className="profile-area">
            <MapPin size={15} />
            {p.area} · San Francisco
          </span>
          {showPresence && (
            <div className="presence-label">
              <Sun size={16} />
              {presence.activity} ·{" "}
              {presence.place ? "Checked in at " + presence.place : "Available"}{" "}
              · Ends{" "}
              {new Date(presence.expires).toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </div>
          )}
          <div className="row wrap activity-row">
            {p.activities.map((a) => (
              <button
                className="activity-label"
                onClick={() => go("/activity/" + a)}
                key={a}
              >
                <Icon activity={a} size={14} />
                {a}
              </button>
            ))}
          </div>
          <div className="row">
            {own ? (
              <>
                <Button secondary onClick={() => go("/onboarding")}>
                  Edit profile
                </Button>
                <Button secondary onClick={() => go("/presence")}>
                  <Sun size={17} />
                  {showPresence ? "Edit status" : "Set status"}
                </Button>
                <Button secondary onClick={() => go("/settings")}>
                  <Settings size={17} />
                  Preferences
                </Button>
                <Button secondary onClick={() => go("/saved")}>
                  <Bookmark size={17} />
                  Saved posts
                </Button>
              </>
            ) : (
              <>
                <Button onClick={() => act({ type: "follow", user: id })}>
                  {following ? <Check size={17} /> : <UserPlus size={17} />}{" "}
                  {following ? "Following" : "Follow"}
                </Button>
                <Button
                  secondary
                  onClick={async () => {
                    const key = dmKey(s.user, id);
                    if (s.requests[key] === "accepted") go("/chat/" + key);
                    else {
                      go("/message-request/" + id);
                    }
                  }}
                >
                  <MessageCircle size={17} />
                  Message
                </Button>
                <button
                  className="icon-button"
                  aria-label="Report profile"
                  onClick={() => go("/report/profile:" + id)}
                >
                  <Flag size={18} />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="detail-body">
        <h3>Public circles</h3>
        {s.circles
          .filter(
            (c) =>
              c.visibility === "public" &&
              isMember(c, id) &&
              visibleCircle(s, c),
          )
          .map((c) => (
            <button
              className="rail-circle"
              onClick={() => go("/circle/" + c.id)}
              key={c.id}
            >
              <span className="circle-symbol" style={{ background: c.color }}>
                <Icon activity={c.activity} />
              </span>
              <span>
                <strong>{c.name}</strong>
                <small>{c.activity}</small>
              </span>
              <ChevronRight size={17} />
            </button>
          ))}
        <h3 className="section-title">Posts</h3>
        {publicPosts(s)
          .filter((p) => p.author === id)
          .map((p) => (
            <PostCard post={p} key={p.id} />
          ))}
        {!publicPosts(s).some((p) => p.author === id) && (
          <p className="muted">No public posts yet.</p>
        )}
        {!own && (
          <button
            className="danger-button"
            onClick={() => {
              if (
                confirm(
                  `Block ${p.name}? You won’t see each other in discovery or be able to message. Shared conversation messages are hidden from each other.`,
                )
              ) {
                act({ type: "block", user: id });
                go("/board");
              }
            }}
          >
            Block {p.name.split(" ")[0]}
          </button>
        )}
      </div>
    </>
  );
}
function Onboarding() {
  const { s, act, go } = useGuild();
  const p = me(s);
  const [selected, setSelected] = useState(p.activities);
  const [photo, setPhoto] = useState(p.photo);
  return (
    <form
      className="detail-body form-stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        if (
          await act({
            type: "profile",
            name: d.get("name"),
            bio: d.get("bio"),
            area: d.get("area"),
            activities: selected,
            photo,
            discoverable: d.get("discovery") === "on",
          })
        )
          go("/board");
      }}
    >
      <div className="onboarding-intro">
        <Orbit size={35} />
        <h1>A few things that make you, you.</h1>
        <p>Your people might be just around the corner.</p>
      </div>
      <div className="row">
        <Avatar id={s.user} size={54} click={false} />
        <PhotoInput onPhoto={setPhoto} />
        <span className="small muted">
          {photo ? "Profile photo selected" : "Add a profile photo"}
        </span>
      </div>
      <label>
        Your name
        <input name="name" required maxLength={60} defaultValue={p.name} />
      </label>
      <label>
        A little about you
        <textarea name="bio" defaultValue={p.bio} maxLength={240} />
      </label>
      <label>
        Your broad area
        <select name="area" defaultValue={p.area}>
          <option>Mission District</option>
          <option>Twin Peaks</option>
          <option>North Beach</option>
        </select>
      </label>
      <p className="field-hint">
        No location permission needed. Your precise location is never shared.
      </p>
      <label>What do you enjoy?</label>
      <div className="interest-selector">
        {activityList.map((a) => (
          <button
            type="button"
            key={a.id}
            aria-pressed={selected.includes(a.id)}
            className={selected.includes(a.id) ? "selected" : ""}
            onClick={() =>
              setSelected(
                selected.includes(a.id)
                  ? selected.filter((v) => v !== a.id)
                  : [...selected, a.id],
              )
            }
          >
            <Icon activity={a.id} size={18} />
            {a.id}
            {selected.includes(a.id) && <Check size={15} />}
          </button>
        ))}
      </div>
      <label className="check-row">
        <input
          type="checkbox"
          name="discovery"
          defaultChecked={p.discoverable}
        />
        Let people discover my profile through these activities
      </label>
      <button className="button">
        {s.onboarded ? "Save profile" : "Find my people"}{" "}
        <ArrowRight size={17} />
      </button>
    </form>
  );
}
function AreaPicker() {
  const { s, act, go, toast } = useGuild();
  const [name, setName] = useState("");
  return (
    <div className="detail-body form-stack">
      <p className="form-intro">Look around. Your presence stays private.</p>
      <div className="inline-notice">
        <ShieldCheck size={20} />
        <span>
          Exploring an area doesn’t check you in or share your location. Your
          profile’s home area stays the same.
        </span>
      </div>
      <label>
        Search an area
        <input
          value={name}
          placeholder="Neighborhood name"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      {["Mission District", "Twin Peaks", "North Beach"]
        .filter((a) => a.toLowerCase().includes(name.toLowerCase()))
        .map((a) => (
          <button
            className="area-choice"
            key={a}
            onClick={async () => {
              await act({ type: "area", area: a });
              go("/board");
            }}
          >
            <MapPin size={22} />
            <span>
              <strong>{a}</strong>
              <small>San Francisco, CA</small>
            </span>
            {a === s.area ? <Check size={18} /> : <ChevronRight size={18} />}
          </button>
        ))}
      <p className="muted small">
        This demo includes three explorable areas. Most sample conversations are
        in the Mission District.
      </p>
      <Button
        secondary
        onClick={() => {
          if (!navigator.geolocation) {
            toast("Location isn’t supported. Choose an area manually.");
            return;
          }
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const near =
                Math.abs(pos.coords.latitude - 37.76) < 0.15 &&
                Math.abs(pos.coords.longitude + 122.42) < 0.2;
              if (near) {
                act({ type: "area", area: "Mission District" });
                go("/board");
              } else
                toast(
                  "You’re outside this demo’s San Francisco areas. Choose an area to explore.",
                );
            },
            () =>
              toast(
                "Location wasn’t available. You can still choose an area manually.",
              ),
            { timeout: 8000, maximumAge: 300000 },
          );
        }}
      >
        <Navigation size={17} />
        Find an area near me
      </Button>
    </div>
  );
}
function SavedPosts() {
  const { s, go } = useGuild();
  const posts = publicPosts(s).filter((p) => p.saved.includes(s.user));
  return (
    <div className="detail-body">
      <h2>Saved posts</h2>
      <p className="muted">
        Conversations and invitations you want to come back to. Only you can see
        this collection.
      </p>
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
      {!posts.length && (
        <Empty
          title="Keep something for later"
          body="Tap the bookmark on a post to find it here."
          action={
            <Button onClick={() => go("/board")}>Explore the Board</Button>
          }
        />
      )}
    </div>
  );
}
function MessageRequest({ id }: { id: string }) {
  const { s, act, go } = useGuild();
  const key = dmKey(s.user, id);
  const [body, setBody] = useState(s.drafts[s.user + ":request:" + id] || "");
  const [sending, setSending] = useState(false);
  const person = s.profiles.find((p) => p.id === id);
  if (!person || blocked(s, id))
    return (
      <Empty
        title="Profile unavailable"
        body="This conversation isn’t available."
      />
    );
  const status = s.requests[key];
  if (status)
    return (
      <div className="detail-body">
        <Empty
          title={
            status === "pending"
              ? "Request pending"
              : status === "declined"
                ? "Request declined"
                : "You’re connected"
          }
          body={
            status === "pending"
              ? "You can chat after the recipient accepts. Requests in this demo stay on this device."
              : status === "declined"
                ? "You can’t send another request to this person."
                : "Your conversation is ready."
          }
          action={
            <Button
              onClick={() =>
                go(status === "accepted" ? "/chat/" + key : "/messages")
              }
            >
              Open messages
            </Button>
          }
        />
      </div>
    );
  return (
    <form
      className="detail-body"
      onSubmit={async (e) => {
        e.preventDefault();
        if (sending) return;
        setSending(true);
        if (await act({ type: "dmRequest", user: id, body })) {
          await act({ type: "draft", key: "request:" + id, value: "" });
          go("/messages");
        }
        setSending(false);
      }}
    >
      <h2>Say hello to {person.name.split(" ")[0]}</h2>
      <p className="muted">
        Introduce yourself or mention an activity you share. They’ll decide
        whether to accept your message request.
      </p>
      <label>
        Your message
        <textarea
          autoFocus
          required
          maxLength={2500}
          rows={5}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            act({ type: "draft", key: "request:" + id, value: e.target.value });
          }}
          placeholder="Hey! I saw your photography post…"
        />
      </label>
      <button
        type="submit"
        className="button"
        disabled={!body.trim() || sending}
      >
        {sending ? "Sending…" : "Send message request"}
      </button>
      <p className="small muted">
        Local demo: no message is sent outside this device.
      </p>
    </form>
  );
}
function Messages() {
  const { s, act, go, toast } = useGuild();
  const [tab, setTab] = useState("All");
  const route = location.hash.slice(1);
  const share = route.includes("/share:") ? route.split("/share:")[1] : null;
  const items = [
    ...s.plans
      .filter((p) => p.participants[s.user] === "joined" && visiblePlan(s, p))
      .map((p) => ({
        key: "plan:" + p.id,
        title: p.title,
        type: "Plan",
        activity: p.activity,
      })),
    ...s.circles
      .filter((c) => isMember(c, s.user) && visibleCircle(s, c))
      .map((c) => ({
        key: "circle:" + c.id,
        title: c.name,
        type: "Circle",
        activity: c.activity,
      })),
    ...Object.keys(s.requests)
      .filter((key) => canChat(s, key))
      .map((key) => ({
        key,
        title:
          s.profiles.find(
            (p) =>
              p.id ===
              key
                .split(":")[1]
                .split("~")
                .find((u) => u !== s.user),
          )?.name || "Conversation",
        type: "Direct",
        activity: "Coffee",
      })),
  ];
  const requests = Object.keys(s.requests).filter(
    (k) =>
      k.slice(3).split("~").includes(s.user) &&
      s.requests[k] === "pending" &&
      !!s.messages[k]?.[0] &&
      !blocked(
        s,
        k
          .slice(3)
          .split("~")
          .find((u) => u !== s.user)!,
      ),
  );
  return (
    <div className="detail-body">
      {share && (
        <div className="inline-notice">
          <Send size={18} /> Choose a conversation to share this post.
        </div>
      )}
      <div className="tabs standalone">
        {["All", "Plans", "Circles", "Direct", "Requests"].map((t) => (
          <button
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
            key={t}
          >
            {t}
            {t === "Requests" && requests.length > 0
              ? ` (${requests.length})`
              : ""}
          </button>
        ))}
      </div>
      {tab !== "Requests"
        ? items
            .filter(
              (i) =>
                tab === "All" ||
                i.type === (tab === "Direct" ? tab : tab.slice(0, -1)),
            )
            .sort(
              (a, b) =>
                Date.parse(
                  conversation(s, b.key).at(-1)?.created || "1970-01-01",
                ) -
                Date.parse(
                  conversation(s, a.key).at(-1)?.created || "1970-01-01",
                ),
            )
            .map((i) => {
              const messages = conversation(s, i.key),
                last = messages.at(-1);
              const read = s.drafts[s.user + ":read:" + i.key];
              return (
                <button
                  className="conversation-row"
                  key={i.key}
                  onClick={async () => {
                    if (share) {
                      if (
                        await act({
                          type: "send",
                          key: i.key,
                          body: "Shared a post",
                          sharedPost: share,
                          messageId: uid(),
                        })
                      )
                        toast("Shared in the conversation.");
                      else return;
                    }
                    await act({
                      type: "draft",
                      key: "read:" + i.key,
                      value: last?.id || "",
                    });
                    go("/chat/" + i.key);
                  }}
                >
                  <span className="circle-symbol">
                    <Icon activity={i.activity} />
                  </span>
                  <span>
                    <strong>{i.title}</strong>
                    <small>{last?.body || "Say the first hello"}</small>
                    <em>{i.type} conversation</em>
                  </span>
                  {last && last.author !== s.user && last.id !== read && (
                    <span className="unread-dot" />
                  )}
                  <ChevronRight size={16} />
                </button>
              );
            })
        : requests.map((key) => {
            const first = s.messages[key]?.[0];
            const sent = first.author === s.user;
            const other = key
              .split(":")[1]
              .split("~")
              .find((u) => u !== s.user)!;
            return (
              <div className="request-card" key={key}>
                <PersonRow
                  id={other}
                  subtitle={
                    sent ? "Your request is pending" : "Wants to connect"
                  }
                />
                <p>{first.body}</p>
                {!sent && (
                  <div className="row">
                    <Button
                      secondary
                      onClick={() =>
                        act({ type: "acceptRequest", key, accept: false })
                      }
                    >
                      Decline
                    </Button>
                    <Button
                      onClick={async () => {
                        if (
                          await act({
                            type: "acceptRequest",
                            key,
                            accept: true,
                          })
                        )
                          go("/chat/" + key);
                      }}
                    >
                      Accept request
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
      {(tab === "Requests"
        ? !requests.length
        : !items.some(
            (i) =>
              tab === "All" ||
              i.type === (tab === "Direct" ? tab : tab.slice(0, -1)),
          )) && (
        <Empty
          title="A hello starts here"
          body="Join a plan, enter a circle, or send a message request from someone’s profile."
        />
      )}
    </div>
  );
}
function Notifications() {
  const { s, act, go } = useGuild();
  const notices = s.notices.filter(
    (n) => n.user === s.user && (!n.actor || !blocked(s, n.actor)),
  );
  return (
    <div className="detail-body">
      <p className="muted small">
        Your plan and community updates. Demo notifications stay on this device.
      </p>
      {notices.some((n) => !n.read) && (
        <Button secondary onClick={() => act({ type: "readNotices" })}>
          Mark all as read
        </Button>
      )}
      {notices.map((n) => (
        <button
          className="notice-row"
          key={n.id}
          onClick={async () => {
            await act({ type: "readNotices", id: n.id });
            go(n.route);
          }}
        >
          <span className="notice-icon">
            <Bell size={19} />
          </span>
          <span>{n.text}</span>
          {!n.read && <span className="unread-dot" aria-label="Unread" />}
          <ChevronRight size={17} />
        </button>
      ))}
      {!notices.length && (
        <Empty
          title="You’re up to date"
          body="You’ll find join approvals and material plan changes here."
        />
      )}
    </div>
  );
}
function Preferences() {
  const { s, act, toast, go, theme, setTheme } = useGuild();
  const [tab, setTab] = useState("Preferences");
  return (
    <div className="detail-body form-stack">
      <div className="inline-notice">
        <ShieldCheck size={22} />
        <span>
          <strong>You’re exploring a local demo.</strong>
          <br />
          People, plans, and conversations are sample data. Changes are saved on
          this device. Authentication, server permissions, live chat, push
          notifications, and voice aren’t connected to this experience.
        </span>
      </div>
      <h3>Privacy & notifications</h3>
      <label className="preference theme-preference">
        <span>
          <strong>Appearance</strong>
          <small>
            {theme === "dark" ? "Dark mode" : "Light mode"} · saved on this
            device
          </small>
        </span>
        <button
          type="button"
          className="theme-toggle"
          aria-pressed={theme === "dark"}
          aria-label="Toggle dark mode"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          <span>{theme === "dark" ? "Dark" : "Light"}</span>
          <span className="theme-toggle-knob" />
        </button>
      </label>
      {[
        ["plan-notifications", "In-app plan updates"],
        ["message-notifications", "In-app message updates"],
      ].map(([key, title]) => (
        <label className="check-row preference" key={key}>
          <span>{title}</span>
          <input
            type="checkbox"
            checked={s.preferences[s.user + ":" + key] !== false}
            onChange={(e) =>
              act({ type: "preference", key, value: e.target.checked })
            }
          />
        </label>
      ))}
      <button className="context-link" onClick={() => go("/presence")}>
        <Sun size={18} /> Availability and check-ins <ChevronRight size={16} />
      </button>
      <h3>Blocked profiles</h3>
      <p className="small muted">
        Blocking hides each other’s profiles, posts, hosted plans, owned
        circles, and messages. It prevents new direct messages. Existing shared
        memberships remain; message content from a blocked person is hidden.
      </p>
      {(s.blocks[s.user] || []).map((id) => (
        <div className="row spread" key={id}>
          <span>{s.profiles.find((p) => p.id === id)?.name}</span>
          <button
            className="text-button"
            onClick={() => act({ type: "unblock", user: id })}
          >
            Unblock
          </button>
        </div>
      ))}
      {!(s.blocks[s.user] || []).length && (
        <p className="small muted">You haven’t blocked anyone.</p>
      )}
      <h3>Try another demo profile</h3>
      <p className="small muted">
        Use the host’s profile to review join requests, then switch back. These
        are simulated identities, not authenticated accounts.
      </p>
      <label>
        Demo profile
        <select
          value={s.user}
          onChange={(e) => {
            act({ type: "account", user: e.target.value });
            toast("Demo profile switched.");
          }}
        >
          {s.profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {["jordan", "priya", "alex"].includes(p.id) ? " · Host" : ""}
            </option>
          ))}
        </select>
      </label>
      <h3>Your reports</h3>
      {s.reports
        .filter((r) => r.user === s.user)
        .map((r) => (
          <div className="report-row" key={r.id}>
            <Flag size={15} />
            {r.reason}
            <small>Saved locally · No moderation service connected</small>
          </div>
        ))}
      {!s.reports.some((r) => r.user === s.user) && (
        <p className="small muted">No reports saved.</p>
      )}
      <p className="form-footnote">
        Photo covers are illustrative and do not identify actual meetup
        locations or members.
      </p>
    </div>
  );
}
function Presence() {
  const { s, act, toast, close } = useGuild();
  const current = s.presence[s.user];
  const active = current && current.expires > Date.now();
  const [saving, setSaving] = useState(false);
  return (
    <form
      className="detail-body form-stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (saving) return;
        setSaving(true);
        const d = new FormData(e.currentTarget);
        if (
          await act({
            type: "presence",
            activity: d.get("activity"),
            audience: d.get("audience"),
            minutes: Number(d.get("duration")),
            place: d.get("place") || undefined,
          })
        ) {
          toast("Status saved to your profile. It will clear automatically.");
          close();
        }
        setSaving(false);
      }}
    >
      <div className="form-intro">
        <strong>
          {active
            ? "Update your status."
            : "Let your circles know you’re free."}
        </strong>
        <span>
          Add a short status to your profile, like “Open to coffee.” Choose who
          sees it and when it clears.
        </span>
      </div>
      {active && (
        <div className="current-status-summary">
          <Sun size={20} />
          <span>
            <strong>Open to {current.activity.toLowerCase()}</strong>
            <small>
              {current.audience} · Clears at{" "}
              {new Date(current.expires).toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </small>
          </span>
        </div>
      )}
      <label>
        Activity you’re open to
        <select
          name="activity"
          defaultValue={active ? current.activity : "Coffee"}
        >
          <option>Coffee</option>
          <option>Basketball</option>
          <option>Photography</option>
          <option>A conversation</option>
        </select>
      </label>
      <label>
        Who can see it?
        <select
          name="audience"
          defaultValue={active ? current.audience : "My circles"}
        >
          <option>My circles</option>
          <option>Everyone</option>
          <option>Only me</option>
        </select>
      </label>
      <label>
        Clear this status after
        <select name="duration">
          <option value="30">30 minutes</option>
          <option value="60">1 hour</option>
          <option value="120">2 hours</option>
        </select>
      </label>
      <details
        className="venue-disclosure"
        open={active && !!current.place ? true : undefined}
      >
        <summary>
          <MapPin size={16} />
          Add a public place <span>Optional</span>
        </summary>
        <label>
          Where would you like to check in?
          <select name="place" defaultValue={active ? current.place || "" : ""}>
            <option value="">No check-in · Status only</option>
            {venues.map((v) => (
              <option key={v.name}>{v.name}</option>
            ))}
          </select>
        </label>
        <div className="inline-notice">
          <MapPin size={19} />
          This does not share a moving location or home address. Checking in is
          separate from being online.
        </div>
      </details>
      <button className="button" disabled={saving}>
        {saving ? "Saving…" : "Save status"}
      </button>
      {active && (
        <Button
          secondary
          disabled={saving}
          onClick={async () => {
            if (await act({ type: "presence", clear: true })) {
              toast("Status cleared.");
              close();
            }
          }}
        >
          Clear current status
        </Button>
      )}
    </form>
  );
}
function CreateCircle() {
  const { act, go, s } = useGuild();
  const saved = useSavedDraft("create-circle", {
    name: "",
    description: "",
    activity: "Basketball",
    visibility: "public",
  });
  const busy = useRef(false);
  const [sending, setSending] = useState(false);
  return (
    <form
      className="detail-body form-stack"
      onChange={(e) => {
        const data = new FormData(e.currentTarget);
        saved.update(Object.fromEntries(data.entries()));
      }}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy.current) return;
        busy.current = true;
        setSending(true);
        const d = new FormData(e.currentTarget);
        const id = uid();
        if (
          await act({
            type: "createCircle",
            id,
            circle: {
              name: d.get("name"),
              description: d.get("description"),
              activity: d.get("activity"),
              area: s.area,
              visibility: d.get("visibility"),
              color: "#52755b",
            },
          })
        ) {
          saved.update({
            name: "",
            description: "",
            activity: "Basketball",
            visibility: "public",
          });
          go("/circle/" + id);
        }
        busy.current = false;
        setSending(false);
      }}
    >
      <p className="form-intro">
        Start with one conversation. Let the community grow from there.
      </p>
      <label>
        Circle name
        <input
          name="name"
          defaultValue={saved.draft.name}
          required
          maxLength={70}
          placeholder="The neighborhood coffee table"
        />
      </label>
      <label>
        What brings you together?
        <textarea
          name="description"
          defaultValue={saved.draft.description}
          required
          maxLength={500}
          placeholder="Who is this for? What’s the vibe?"
        />
      </label>
      <label>
        Activity
        <select name="activity" defaultValue={saved.draft.activity}>
          {activityList.map((a) => (
            <option key={a.id}>{a.id}</option>
          ))}
        </select>
      </label>
      <label>
        Membership
        <select name="visibility" defaultValue={saved.draft.visibility}>
          <option value="public">Public · Anyone can discover and join</option>
          <option value="approval">
            Request to join · Approve members first
          </option>
          <option value="private">Private · Hidden from discovery</option>
        </select>
      </label>
      <p className="field-hint">
        Private circles in this demo start with you only. Member invitations are
        a later capability.
      </p>
      <DraftStatus failed={saved.failed} retry={saved.retry} />
      <button className="button" disabled={sending}>
        <Users size={17} />
        Create circle
      </button>
    </form>
  );
}
function Report({ target }: { target: string }) {
  const { act, toast, close } = useGuild();
  return (
    <form
      className="detail-body form-stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        if (
          await act({
            type: "report",
            target,
            reason:
              d.get("reason") +
              (d.get("details") ? ": " + d.get("details") : ""),
          })
        ) {
          toast(
            "Report saved locally. This demo has no connected moderation team.",
          );
          close();
        }
      }}
    >
      <p>Help keep Guild welcoming.</p>
      <label>
        What’s the concern?
        <select name="reason" required>
          <option>Harassment or bullying</option>
          <option>Unsafe behavior</option>
          <option>Spam or misleading content</option>
          <option>Privacy concern</option>
          <option>Something else</option>
        </select>
      </label>
      <label>
        Anything else we should know?
        <textarea name="details" maxLength={1000} />
      </label>
      <div className="inline-notice">
        Reports are saved only on this device in the demo. No moderation team
        receives them.
      </div>
      <button className="button">Save report</button>
    </form>
  );
}
function SearchResults({ query }: { query: string }) {
  const { s, go } = useGuild();
  const [value, setValue] = useState(query);
  const q = query.toLowerCase();
  const plans = s.plans.filter(
    (p) =>
      visiblePlan(s, p) &&
      (p.title + " " + p.activity + " " + p.place).toLowerCase().includes(q),
  );
  const circles = s.circles.filter(
    (c) =>
      visibleCircle(s, c) &&
      c.visibility !== "private" &&
      (c.name + " " + c.activity).toLowerCase().includes(q),
  );
  const posts = publicPosts(s).filter((p) => p.body.toLowerCase().includes(q));
  return (
    <div className="detail-body">
      <form
        className="search modal-search"
        onSubmit={(e) => {
          e.preventDefault();
          go("/search/" + encodeURIComponent(value));
        }}
      >
        <Search size={18} />
        <input
          autoFocus
          aria-label="Search"
          placeholder="People, plans, conversations..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button className="icon-button" aria-label="Search">
          <ArrowRight size={18} />
        </button>
      </form>
      <p className="small muted">
        Public results across demo areas. Restricted conversations are never
        included.
      </p>
      <h3 className="section-title">Plans</h3>
      <div className="plan-list">
        {plans.map((p) => (
          <PlanCard plan={p} key={p.id} />
        ))}
      </div>
      <h3 className="section-title">Circles</h3>
      {circles.map((c) => (
        <CircleCard circle={c} key={c.id} />
      ))}
      <h3 className="section-title">People</h3>
      {s.profiles
        .filter(
          (p) =>
            p.discoverable &&
            !blocked(s, p.id) &&
            p.name.toLowerCase().includes(q),
        )
        .map((p) => (
          <PersonRow id={p.id} key={p.id} />
        ))}
      <h3 className="section-title">Conversations</h3>
      {posts.map((p) => (
        <PostCard post={p} key={p.id} />
      ))}
      {!plans.length && !circles.length && !posts.length && (
        <Empty
          title="Try a different search"
          body="Search an activity like coffee, or a name you recognize."
        />
      )}
    </div>
  );
}
const areaCenters: Record<string, [number, number]> = {
  "Mission District": [37.7594, -122.424],
  "Twin Peaks": [37.7544, -122.4477],
  "North Beach": [37.8003, -122.409],
};
function MapPage({ active, target }: { active: boolean; target: string }) {
  const { s, go, toast, theme } = useGuild();
  const [activity, setActivity] = useState("All");
  const [timing, setTiming] = useState("Any time");
  const [room, setRoom] = useState(false);
  const [radius, setRadius] = useState("5");
  const [selected, setSelected] = useState<string>("");
  const [center, setCenter] = useState<[number, number]>(
    areaCenters[s.area] || areaCenters["Mission District"],
  );
  const [locating, setLocating] = useState(false);
  const lastTarget = useRef("");
  const [moved, setMoved] = useState(false);
  const [pending, setPending] = useState<[number, number]>(center);
  useEffect(() => {
    setCenter(areaCenters[s.area] || areaCenters["Mission District"]);
    setSelected("");
    setMoved(false);
    lastTarget.current = "";
  }, [s.area]);
  useEffect(() => {
    if (!target || target === lastTarget.current) return;
    lastTarget.current = target;
    const p = s.plans.find((p) => p.id === target && visiblePlan(s, p));
    if (!p) {
      toast("This plan’s location is unavailable.");
      return;
    }
    setCenter([p.lat, p.lng]);
    setSelected(p.id);
    setMoved(false);
  }, [target, s.area]);
  const distance = (p: Plan) =>
    Math.hypot((p.lat - center[0]) * 111, (p.lng - center[1]) * 88);
  const plans = s.plans.filter(
    (p) =>
      visiblePlan(s, p) &&
      planOpen(p) &&
      (activity === "All" || p.activity === activity) &&
      (!room || seats(p) > 0) &&
      (timing !== "Today" ||
        new Date(p.time).toDateString() === new Date().toDateString()) &&
      distance(p) <= Number(radius),
  );
  const item = s.plans.find((p) => p.id === selected && visiblePlan(s, p));
  const mapPlans =
    item && !plans.some((p) => p.id === item.id) ? [item, ...plans] : plans;
  return (
    <>
      <PageHeading
        title="Around you"
        description="Find a place to be part of something."
      />
      <div className="map-filters">
        <label>
          <Icon activity={activity} size={16} />
          <select
            aria-label="Map activity"
            value={activity}
            onChange={(e) => setActivity(e.target.value)}
          >
            <option value="All">All activities</option>
            {activityList.map((a) => (
              <option key={a.id}>{a.id}</option>
            ))}
          </select>
        </label>
        <label>
          <Clock size={16} />
          <select
            aria-label="Map time"
            value={timing}
            onChange={(e) => setTiming(e.target.value)}
          >
            <option>Any time</option>
            <option>Today</option>
          </select>
        </label>
        <label>
          <Navigation size={16} />
          <select
            aria-label="Distance from map center"
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
          >
            <option value="1">Within 1 km</option>
            <option value="3">Within 3 km</option>
            <option value="5">Within 5 km</option>
          </select>
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={room}
            onChange={(e) => setRoom(e.target.checked)}
          />
          Room to join
        </label>
      </div>
      <div className="map-canvas">
        <NearbyMap
          theme={theme}
          plans={mapPlans}
          selected={selected}
          onSelect={setSelected}
          active={active}
          center={center}
          onMove={(c) => {
            setPending(c);
            setMoved(true);
          }}
        />
        {moved && (
          <button
            className="button map-search-area"
            onClick={() => {
              setCenter(pending);
              setMoved(false);
            }}
          >
            <Search size={16} />
            Search this area
          </button>
        )}
        <button
          className="map-near-me icon-button"
          aria-label="Center map near me"
          disabled={locating}
          onClick={() => {
            if (!navigator.geolocation) {
              toast("Location is unavailable. Choose an area or move the map.");
              return;
            }
            setLocating(true);
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                setLocating(false);
                setCenter([pos.coords.latitude, pos.coords.longitude]);
                setSelected("");
                setMoved(false);
              },
              () => {
                setLocating(false);
                toast(
                  "Location is unavailable. You can move the map or choose an area.",
                );
              },
              { timeout: 8000 },
            );
          }}
        >
          {locating ? (
            <LoaderCircle size={20} className="spin" />
          ) : (
            <Navigation size={20} />
          )}
        </button>
        <div className="map-legend">
          <span>
            <i style={{ background: "#214f3e" }} />
            Plans
          </span>
          <span>
            <i style={{ background: "#7b8178" }} />
            Public venues
          </span>
          <span>
            <Users size={12} />
            Circle meetups
          </span>
        </div>
      </div>
      <div className="map-list-head">
        <h3>{plans.length} plans in this search area</h3>
        <span>Exploring doesn’t share your presence</span>
      </div>
      {item && (
        <div className="selected-map-plan">
          {!plans.some((p) => p.id === item.id) && (
            <p className="small muted">
              Showing your selected plan separately from the current filters.
            </p>
          )}
          <button className="text-button" onClick={() => setSelected("")}>
            Clear selected plan
          </button>
          <PlanCard plan={item} compact />
        </div>
      )}
      <div className="map-results">
        {plans
          .filter((p) => p.id !== item?.id)
          .map((p) => (
            <button
              key={p.id}
              className="map-result"
              onClick={() => setSelected(p.id)}
            >
              <span className="circle-symbol">
                <Icon activity={p.activity} />
              </span>
              <span>
                <strong>{p.title}</strong>
                <small>
                  {planPhase(p) === "active" ? "Happening now · " : ""}
                  {time(p.time)} · {seats(p)} spots · about{" "}
                  {distance(p).toFixed(1)} km from search center
                </small>
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
        {!plans.length && (
          <Empty
            title="No plans in this area yet"
            body="Try another activity, expand your distance, or start something."
            action={
              <Button onClick={() => go("/create-plan")}>Invite people</Button>
            }
          />
        )}
      </div>
    </>
  );
}
