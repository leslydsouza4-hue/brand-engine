// Product mock-ups that show what the post says. The words inside come from the post (field "vdata"),
// so a "text the review link" slide shows a message with a review link, not a random chat.
import type { CSSProperties, ReactNode } from "react";

export const VISUALS = ["dashboard", "qr", "chat", "payment", "calendar", "workflow", "reviews", "contacts", "email", "ai", "funnel"] as const;
export type Visual = (typeof VISUALS)[number];

/** Shape the planner fills for each visual (all optional, short strings). */
export const VDATA_HINT = `vdata (short words that appear INSIDE the product screen, matching the post):
qr: {"app":"Calendars","title":"Strategy call · 30 min","cta":"Scan to book"}
chat: {"app":"Conversations","contact":"Sarah Lee","msgs":[{"me":false,"text":"..."},{"me":true,"text":"..."}],"tag":"Sent automatically"}  (2-4 msgs, me=true is the business)
payment: {"app":"Payments","label":"Invoice #1042","amount":"$249.00","sms":"Pay securely here: pay.link/1042","tag":"Paid"}
calendar: {"app":"Calendar","events":["Strategy call","Demo","Follow-up"]}
workflow: {"app":"Workflows","name":"Review request","steps":[{"t":"Trigger","s":"Appointment completed"},{"t":"Wait","s":"1 hour"},{"t":"Send SMS","s":"Thanks for visiting! Leave us a review"}]}  (3-4 steps, the real logic of the post)
reviews: {"app":"Reputation","rating":"4.9","count":"250 reviews","quotes":["...","..."]}
contacts: {"app":"Companies","rows":["Acme Dental","Bright Roofing","Nova Fitness","Peak Realty"],"tag":"SMS"}
email: {"app":"Email builder","subject":"...","heading":"...","cta":"Book now"}
funnel: {"app":"Funnels","page":"Free consultation","heading":"Grow your business","cta":"Book a call","steps":["Opt-in","Thank you","Booking"]}
ai: {"app":"AI Employee","msgs":[{"me":false,"text":"..."},{"me":true,"text":"..."}],"stats":[["Booked","128"],["Replies","2,340"],["Avg reply","3s"]]}`;

const F = "Poppins, sans-serif";
const NAVY = "#0E1B36", BLUE = "#2896FB", LINE = "#E3EAF5", SOFT = "#F3F6FB", MUTED = "#7D8AA3", INK = "#0B1B3F", GREEN = "#17D94B";

type Msg = { me?: boolean; text: string };
type VD = {
  app?: string; title?: string; cta?: string; contact?: string; msgs?: Msg[]; tag?: string; label?: string; amount?: string; sms?: string;
  events?: string[]; name?: string; steps?: { t: string; s?: string }[]; rating?: string; count?: string; quotes?: string[]; rows?: string[];
  subject?: string; heading?: string; stats?: [string, string][]; page?: string;
};

const Bar = ({ w, c = "#D5DEEC", h = 10, style }: { w: number | string; c?: string; h?: number; style?: CSSProperties }) => <div style={{ width: w, height: h, borderRadius: 5, background: c, flex: "none", ...style }} />;
const T = ({ children, s = 18, w = 600, c = INK, style }: { children: ReactNode; s?: number; w?: number; c?: string; style?: CSSProperties }) => <div style={{ fontFamily: F, fontSize: s, fontWeight: w, color: c, lineHeight: 1.28, ...style }}>{children}</div>;
const Card = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <div style={{ background: "#fff", border: `1.5px solid ${LINE}`, borderRadius: 18, padding: 18, ...style }}>{children}</div>;
const Pill = ({ children, bg = SOFT, c = INK }: { children: ReactNode; bg?: string; c?: string }) => <div style={{ display: "inline-flex", alignItems: "center", height: 34, padding: "0 14px", borderRadius: 10, background: bg, fontFamily: F, fontSize: 15, fontWeight: 600, color: c, whiteSpace: "nowrap" }}>{children}</div>;

function Shell({ app, active = 1, children }: { app: string; active?: number; children: ReactNode }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#fff", fontFamily: F }}>
      <div style={{ width: 84, flex: "none", background: NAVY, padding: "22px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <div style={{ width: 34, height: 34, borderRadius: 10, background: BLUE }} />
        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} style={{ width: 30, height: 30, borderRadius: 9, background: i === active ? "rgba(93,178,255,.9)" : "rgba(255,255,255,.14)" }} />)}
      </div>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <div style={{ height: 70, flex: "none", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 26px", borderBottom: `1.5px solid ${LINE}` }}>
          <T s={22} w={700}>{app}</T>
          <Pill bg={BLUE} c="#fff">+ New</Pill>
        </div>
        <div style={{ flex: 1, minHeight: 0, padding: 22, display: "flex", gap: 18, background: "#FAFBFE" }}>{children}</div>
      </div>
    </div>
  );
}

function QR({ size = 200 }: { size?: number }) {
  const n = 25, cells: ReactNode[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x > n - 8 && y < 7) || (x < 7 && y > n - 8);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!finder(x, y) && rnd() > .52) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
  const F3 = ({ x, y }: { x: number; y: number }) => <g><rect x={x} y={y} width="7" height="7" /><rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" /><rect x={x + 2} y={y + 2} width="3" height="3" /></g>;
  return <svg width={size} height={size} viewBox={`-1 -1 ${n + 2} ${n + 2}`} style={{ background: "#fff", borderRadius: 12, flex: "none" }} fill={INK}>{cells}<F3 x={0} y={0} /><F3 x={n - 7} y={0} /><F3 x={0} y={n - 7} /></svg>;
}

const Bubble = ({ me, children }: { me?: boolean; children: ReactNode }) => (
  <div style={{ alignSelf: me ? "flex-end" : "flex-start", maxWidth: "78%", padding: "14px 18px", borderRadius: 20, borderBottomRightRadius: me ? 6 : 20, borderBottomLeftRadius: me ? 20 : 6, background: me ? BLUE : "#fff", border: me ? "none" : `1.5px solid ${LINE}`, color: me ? "#fff" : INK, fontFamily: F, fontSize: 18, lineHeight: 1.35 }}>{children}</div>
);
const Avatar = ({ name, size = 40 }: { name: string; size?: number }) => <div style={{ width: size, height: size, borderRadius: 99, background: "#DCEBFF", color: BLUE, display: "grid", placeItems: "center", fontFamily: F, fontWeight: 700, fontSize: size * .4, flex: "none" }}>{name.split(" ").map((p) => p[0]).slice(0, 2).join("")}</div>;

function Thread({ d, defMsgs }: { d: VD; defMsgs: Msg[] }) {
  const msgs = (d.msgs?.length ? d.msgs : defMsgs).slice(0, 4);
  return (
    <Card style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12, padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, paddingBottom: 12, borderBottom: `1.5px solid ${LINE}` }}><Avatar name={d.contact || "Sarah Lee"} /><T s={18}>{d.contact || "Sarah Lee"}</T><div style={{ marginLeft: "auto" }}><Pill>SMS</Pill></div></div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 12 }}>
        {msgs.map((m, i) => <Bubble key={i} me={m.me}>{m.text}</Bubble>)}
      </div>
      {d.tag && <div style={{ alignSelf: "flex-end" }}><Pill bg="rgba(23,217,75,.14)" c="#0E8F35">{d.tag}</Pill></div>}
    </Card>
  );
}

export function Mock({ kind = "dashboard", data }: { kind?: string; data?: VD }) {
  const d: VD = data || {};
  switch (kind as Visual) {
    case "qr":
      return (
        <Shell app={d.app || "Calendars"} active={2}>
          <Card style={{ flex: 1.15, display: "flex", flexDirection: "column", gap: 14 }}>
            <T s={20}>{d.title || "Strategy call · 30 min"}</T>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 8, flex: 1 }}>{Array.from({ length: 21 }, (_, i) => <div key={i} style={{ borderRadius: 8, background: i === 9 ? BLUE : i % 5 === 0 ? SOFT : "#fff", border: `1.5px solid ${i === 9 ? BLUE : LINE}` }} />)}</div>
            <div style={{ display: "flex", gap: 10 }}>{["9:00", "10:30", "1:00"].map((t, i) => <div key={t} style={{ flex: 1, height: 44, borderRadius: 10, border: `2px solid ${i === 1 ? BLUE : LINE}`, display: "grid", placeItems: "center" }}><T s={16} c={i === 1 ? BLUE : INK}>{t}</T></div>)}</div>
          </Card>
          <Card style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
            <QR size={210} />
            <T s={20}>{d.cta || "Scan to book"}</T>
            <div style={{ display: "flex", gap: 10 }}><Pill>Download</Pill><Pill bg={BLUE} c="#fff">Copy link</Pill></div>
          </Card>
        </Shell>
      );
    case "chat":
      return (
        <Shell app={d.app || "Conversations"} active={1}>
          <div style={{ width: 230, flex: "none", display: "flex", flexDirection: "column", gap: 10 }}>
            {[d.contact || "Sarah Lee", "Mike Chen", "Ava Patel", "Leo Brown"].map((n, i) => <div key={n} style={{ display: "flex", gap: 10, alignItems: "center", padding: 10, borderRadius: 14, background: i === 0 ? "#EAF4FF" : "transparent" }}><Avatar name={n} size={36} /><div style={{ minWidth: 0 }}><T s={15}>{n}</T><Bar w={110} h={8} style={{ marginTop: 6 }} /></div></div>)}
          </div>
          <Thread d={d} defMsgs={[{ text: "Hi! Is there a time this week?" }, { me: true, text: "Yes! Thursday 10:30 or Friday 2:00?" }]} />
        </Shell>
      );
    case "payment":
      return (
        <Shell app={d.app || "Payments"} active={3}>
          <Card style={{ flex: 1.1, display: "flex", flexDirection: "column", gap: 14 }}>
            <T s={16} c={MUTED} w={500}>{d.label || "Invoice #1042"}</T>
            <T s={52} w={700}>{d.amount || "$249.00"}</T>
            <Bar w="80%" /><Bar w="62%" /><Bar w="70%" />
            <div style={{ marginTop: "auto", display: "flex", gap: 10 }}><Pill bg={BLUE} c="#fff">Text to pay</Pill>{d.tag && <Pill bg="rgba(23,217,75,.14)" c="#0E8F35">{d.tag}</Pill>}</div>
          </Card>
          <div style={{ flex: 1, borderRadius: 30, background: NAVY, padding: 12 }}>
            <div style={{ height: "100%", borderRadius: 22, background: "#F7F9FD", padding: 16, display: "flex", flexDirection: "column", gap: 10, justifyContent: "flex-end" }}>
              <Bubble me>{d.sms || "Here is your invoice. Pay securely here: pay.link/1042"}</Bubble>
              {d.tag && <Bubble>{d.tag === "Paid" ? "Paid, thanks!" : "Done!"}</Bubble>}
            </div>
          </div>
        </Shell>
      );
    case "calendar": {
      const ev = d.events?.length ? d.events : ["Strategy call", "Demo", "Follow-up"];
      return (
        <Shell app={d.app || "Calendar"} active={2}>
          <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12 }}>
            {["Mon", "Tue", "Wed", "Thu", "Fri"].map((day, i) => (
              <div key={day} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <T s={15} c={MUTED}>{day}</T>
                {[0, 1, 2].map((k) => (k + i) % 3 !== 1
                  ? <div key={k} style={{ flex: 1 + ((i + k) % 2) * .6, borderRadius: 12, background: k === 0 ? "#EAF4FF" : "rgba(23,217,75,.12)", borderLeft: `5px solid ${k === 0 ? BLUE : GREEN}`, padding: 10 }}><T s={14}>{ev[(i + k) % ev.length]}</T></div>
                  : <div key={k} style={{ flex: .6 }} />)}
              </div>
            ))}
          </div>
        </Shell>
      );
    }
    case "workflow": {
      const steps = d.steps?.length ? d.steps.slice(0, 4) : [{ t: "Trigger", s: "Form submitted" }, { t: "Wait", s: "1 hour" }, { t: "Send SMS", s: "Thanks! Book a time here" }];
      const colors = [BLUE, "#FFB020", GREEN, "#8B5CF6"];
      return (
        <Shell app={d.app || "Workflows"} active={4}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 0, borderRadius: 16, backgroundImage: "radial-gradient(#D5DEEC 1.2px, transparent 1.4px)", backgroundSize: "22px 22px" }}>
            {d.name && <T s={15} c={MUTED} style={{ marginBottom: 12 }}>{d.name}</T>}
            {steps.map((st, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "78%" }}>
                {i > 0 && <div style={{ width: 2.5, height: 22, background: "#B7C6DD" }} />}
                <div style={{ width: "100%", background: "#fff", border: `1.5px solid ${LINE}`, borderLeft: `6px solid ${colors[i % 4]}`, borderRadius: 16, padding: "14px 20px", display: "flex", alignItems: "center", gap: 14, boxShadow: "0 6px 16px rgba(11,45,94,.06)" }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: `${colors[i % 4]}22`, color: colors[i % 4], display: "grid", placeItems: "center", fontFamily: F, fontWeight: 700, fontSize: 16, flex: "none" }}>{i + 1}</div>
                  <div style={{ minWidth: 0 }}><T s={19}>{st.t}</T>{st.s && <T s={15} w={500} c={MUTED}>{st.s}</T>}</div>
                </div>
              </div>
            ))}
          </div>
        </Shell>
      );
    }
    case "reviews": {
      const quotes = d.quotes?.length ? d.quotes.slice(0, 2) : ["Fast, friendly and easy to book.", "Best service in town."];
      return (
        <Shell app={d.app || "Reputation"} active={5}>
          <Card style={{ width: "36%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}><T s={64} w={700}>{d.rating || "4.9"}</T><T s={30} c="#FFB020">★★★★★</T><T s={16} c={MUTED} w={500}>{d.count || "250 reviews"}</T></Card>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14 }}>{quotes.map((q, i) => <Card key={i} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 6 }}><div style={{ display: "flex", alignItems: "center", gap: 10 }}><Avatar name={["Ava Patel", "Leo Brown"][i]} size={34} /><T s={18} c="#FFB020">★★★★★</T></div><T s={18} w={500}>{q}</T></Card>)}</div>
        </Shell>
      );
    }
    case "contacts": {
      const rows = d.rows?.length ? d.rows.slice(0, 5) : ["Acme Dental", "Bright Roofing", "Nova Fitness", "Peak Realty", "Blue Spa"];
      return (
        <Shell app={d.app || "Companies"} active={1}>
          <Card style={{ flex: 1, padding: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            {rows.map((c, i) => (
              <div key={i} style={{ flex: 1, display: "flex", alignItems: "center", gap: 16, padding: "0 22px", borderBottom: i < rows.length - 1 ? `1.5px solid ${LINE}` : "none", background: i < 2 ? "#F5FAFF" : "#fff" }}>
                <div style={{ width: 22, height: 22, borderRadius: 6, border: `2.5px solid ${i < 2 ? BLUE : LINE}`, background: i < 2 ? BLUE : "#fff", flex: "none" }} />
                <Avatar name={c} size={38} />
                <T s={19} style={{ flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c}</T>
                <T s={15} w={500} c={MUTED}>{3 + i} contacts</T>
                <Pill bg={i < 2 ? "#EAF4FF" : SOFT} c={i < 2 ? BLUE : MUTED}>{d.tag || "SMS"}</Pill>
              </div>
            ))}
          </Card>
        </Shell>
      );
    }
    case "email":
      return (
        <Shell app={d.app || "Email builder"} active={3}>
          <Card style={{ flex: 1.5, display: "flex", flexDirection: "column", gap: 14 }}>
            <T s={15} c={MUTED} w={500}>Subject: {d.subject || "Your weekly update"}</T>
            <div style={{ height: 90, borderRadius: 14, background: `linear-gradient(135deg,${BLUE},#0A5FD0)` }} />
            <T s={24} w={700}>{d.heading || "Here is what is new"}</T>
            <Bar w="95%" /><Bar w="86%" />
            <div style={{ marginTop: "auto" }}><Pill bg={BLUE} c="#fff">{d.cta || "Book now"}</Pill></div>
          </Card>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>{["Text", "Image", "Button", "Divider"].map((b) => <Card key={b} style={{ flex: 1, display: "flex", alignItems: "center", padding: "0 18px" }}><T s={17}>{b}</T></Card>)}</div>
        </Shell>
      );
    case "ai": {
      const stats = d.stats?.length ? d.stats.slice(0, 3) : [["Booked", "128"], ["Replies", "2,340"], ["Avg reply", "3s"]] as [string, string][];
      return (
        <Shell app={d.app || "AI Employee"} active={0}>
          <Thread d={{ ...d, contact: d.contact || "Website visitor", tag: d.tag || "AI Employee" }} defMsgs={[{ text: "Can I move my appointment to Friday?" }, { me: true, text: "Done! You are booked for Friday at 2:00 PM." }]} />
          <div style={{ width: "30%", display: "flex", flexDirection: "column", gap: 12 }}>{stats.map(([a, b]) => <Card key={a} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}><T s={15} w={500} c={MUTED}>{a}</T><T s={30} w={700}>{b}</T></Card>)}</div>
        </Shell>
      );
    }
    case "funnel": {
      const steps = (d.steps as unknown as string[] | undefined)?.length ? (d.steps as unknown as string[]).slice(0, 4) : ["Opt-in", "Thank you", "Booking"];
      return (
        <Shell app={d.app || "Funnels"} active={2}>
          <div style={{ width: 210, flex: "none", display: "flex", flexDirection: "column", gap: 10 }}>
            <T s={14} c={MUTED}>Steps</T>
            {steps.map((st, i) => <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 12px", borderRadius: 12, background: i === 0 ? "#EAF4FF" : "#fff", border: `1.5px solid ${i === 0 ? BLUE : LINE}` }}><div style={{ width: 26, height: 26, borderRadius: 8, background: i === 0 ? BLUE : SOFT, color: i === 0 ? "#fff" : MUTED, display: "grid", placeItems: "center", fontFamily: F, fontWeight: 700, fontSize: 13 }}>{i + 1}</div><T s={15}>{st}</T></div>)}
          </div>
          <Card style={{ flex: 1, padding: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ height: 40, background: SOFT, display: "flex", alignItems: "center", gap: 8, padding: "0 14px", borderBottom: `1.5px solid ${LINE}` }}>{["#FF6B6B", "#FFB020", GREEN].map((c) => <i key={c} style={{ width: 11, height: 11, borderRadius: 99, background: c }} />)}<T s={13} c={MUTED} w={500} style={{ marginLeft: 8 }}>{(d.page || "Free consultation").toLowerCase().replace(/\s+/g, "-")}.com</T></div>
            <div style={{ flex: 1, background: `linear-gradient(160deg,${NAVY},#173A7A)`, padding: "26px 30px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
              <T s={30} w={700} c="#fff" style={{ textAlign: "center" }}>{d.heading || "Grow your business"}</T>
              <Bar w="60%" c="rgba(255,255,255,.35)" /><Bar w="45%" c="rgba(255,255,255,.25)" />
              <div style={{ display: "flex", gap: 10, width: "70%" }}><div style={{ flex: 1, height: 44, borderRadius: 10, background: "#fff" }} /><div style={{ height: 44, padding: "0 20px", borderRadius: 10, background: BLUE, display: "grid", placeItems: "center" }}><T s={15} c="#fff">{d.cta || "Book a call"}</T></div></div>
            </div>
          </Card>
        </Shell>
      );
    }
    default:
      return null;
  }
}
