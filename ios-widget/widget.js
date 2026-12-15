// Calories and protein for today, against a daily goal. Quick adds of kcal and protein, no food buttons.
const GOAL_KCAL = 2000, GOAL_PROTEIN = 120;
const KCAL = { name: "+100 kcal", k: 100, p: 0 }, PROT = { name: "+5 ก. โปรตีน", short: "+5 ก.", k: 0, p: 5 };

const P = (light, dark) => ({ light, dark });
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const S = system({ ground: P("#FFD157", "#1C1710"), well: P("#FFC13A", "#2E2514"), ink: P("#2A1C00", "#FFF3D0"), gray: P("#2A1C00B3", "#FFF3D0B3"), accent: P("#2A1C00", "#FFC93C"), muted: P("#2A1C00B0", "#FFF3D082") });
const { t, second, main, quiet, round, hero, root } = S;
const KC = S.accent, PC = P("#B8360F", "#FF8A5C"), LEFT = { maxWidth: "infinity", frameAlign: "leading" };

const DAY = 86400000;
const dayKey = (ms, tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(ms));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const fmt = n => new Intl.NumberFormat("en-US").format(Math.round(n));
const dayOf = (ctx, back = 0) => ctx.state.log[dayKey(ctx.now - back * DAY, ctx.timeZone)] ?? { k: 0, p: 0, e: [] };
const weekday = (ctx, back) => new Intl.DateTimeFormat("th-TH", { timeZone: ctx.timeZone, weekday: "narrow" }).format(new Date(ctx.now - back * DAY));

function sums(ctx) {
  const d = dayOf(ctx), left = GOAL_KCAL - d.k;
  return { ...d, left, over: left < 0, kS: d.k / GOAL_KCAL, pS: d.p / GOAL_PROTEIN,
    label: left < 0 ? "เกินเป้าวันนี้" : "เหลือวันนี้", value: (left < 0 ? "+" : "") + fmt(Math.abs(left)) + " kcal",
    protein: "โปรตีน " + fmt(d.p) + " / " + GOAL_PROTEIN + " ก.", eaten: "กินแล้ว " + fmt(d.k) + " จาก " + fmt(GOAL_KCAL) };
}

// The motif: 2 rings like the rim of a plate. Outer: kcal. Inner: protein.
const arc = (d, lw, share, color) => ZStack({ width: d, height: d },
  Circle({ stroke: { color, opacity: 0.25 }, lineWidth: lw, width: d - lw, height: d - lw }),
  share > 0 ? Circle({ trim: [0, Math.min(share, 1)], stroke: color, lineWidth: lw, lineCap: "round", rotation: -90, width: d - lw, height: d - lw, accentable: true }) : null);
function rings(s, d, icon) {
  const lw = Math.max(6, Math.round(d * 0.11)), gap = Math.max(3, Math.round(d * 0.04)), d2 = d - 2 * (lw + gap);
  return ZStack({ width: d, height: d, privacy: true, label: "แคลอรี่ " + Math.round(s.kS * 100) + "%, โปรตีน " + Math.round(s.pS * 100) + "%" },
    arc(d, lw, s.kS, KC), arc(d2, lw, s.pS, PC),
    icon ? Icon("fork-knife", { font: 28, style: "fill", color: S.gray, label: "อาหาร" }) : null);
}

const undo = (s, o = {}) => Button({ action: "undo", hidden: s.e.length === 0 }, Icon("arrow-bend-up-left", { label: "ย้อนกลับ", font: 17, weight: "semibold", color: S.ink, width: 36, height: 36, border: { color: { color: S.ink, opacity: 0.3 }, width: 1 }, clip: "circle", ...o }));
const addK = (o = {}) => main(KCAL.name, "add", { k: KCAL.k, p: KCAL.p }, { height: 36, ...o });
const addP = (label, o = {}) => quiet(label, "add", { k: PROT.k, p: PROT.p }, { height: 36, ...o });

// History: a bar for each of the last 7 days, as full as the day was.
function history(ctx, key, goal, color, h) {
  return HStack({ spacing: 0 }, [6, 5, 4, 3, 2, 1, 0].map((back, i) => {
    const v = dayOf(ctx, back)[key], w = 18;
    return [i ? Spacer({ minLength: 0 }) : null, VStack({ align: "leading", spacing: 4, width: 18 },
      ZStack({ align: "bottom", width: w, height: h }, Capsule({ fill: v > 0 || back === 0 ? color : { color: S.ink, opacity: 0.25 }, width: w, height: Math.max(w, Math.min(v / goal, 1.2) / 1.2 * h), privacy: true })),
      t(weekday(ctx, back), 13, back === 0 ? "semibold" : "regular", { color: back === 0 ? S.ink : S.gray, label: weekday(ctx, back) + " " + fmt(v) }))];
  }));
}
const avg = (ctx, key) => { const days = [1, 2, 3, 4, 5, 6, 7].map(b => dayOf(ctx, b)[key]).filter(v => v > 0); return days.length ? fmt(days.reduce((a, b) => a + b, 0) / days.length) : null; };

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    add(ctx, args) {
      const key = dayKey(ctx.now, ctx.timeZone), d = dayOf(ctx), k = Number(args?.k) || 0, p = Number(args?.p) || 0;
      ctx.state.log[key] = { k: d.k + k, p: d.p + p, e: [...d.e, [k, p]].slice(-30) };
      const keep = Object.keys(ctx.state.log).sort().slice(-60);
      for (const day of Object.keys(ctx.state.log)) if (!keep.includes(day)) delete ctx.state.log[day];
    },
    undo(ctx) {
      const key = dayKey(ctx.now, ctx.timeZone), d = dayOf(ctx);
      if (!d.e.length) return;
      const [k, p] = d.e[d.e.length - 1];
      ctx.state.log[key] = { k: Math.max(0, d.k - k), p: Math.max(0, d.p - p), e: d.e.slice(0, -1) };
    },
  },
  render(ctx) {
    const s = sums(ctx), f = ctx.family, gap = Spacer({ minLength: 8 });
    let body;
    if (f === "small") {
      body = [HStack({ spacing: 10, ...LEFT }, rings(s, 48),
          VStack({ align: "leading", spacing: 6 }, t(s.over ? "+" + fmt(-s.left) : fmt(s.left), 20, "bold", { privacy: true, contentTransition: "numericText", minScale: 0.7, accentable: true }), second(s.over ? "kcal เกิน" : "kcal เหลือ", 15, { minScale: 0.7 }))),
        second("โปรตีน " + fmt(s.p) + " ก.", 13, { privacy: true, padding: { top: 6 } }), gap,
        HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } }, addK({ font: 13, maxWidth: "infinity", padding: { horizontal: 8 } }), undo(s, { width: 32, height: 32 }))];
    } else if (f === "medium") {
      body = [HStack({ spacing: 16, ...FULL, align: "center" }, rings(s, 100, true),
        VStack({ align: "leading", spacing: 0, ...FULL, padding: { top: 4 } },
          HStack({ align: "top", spacing: 8, ...LEFT }, hero(s.label, s.value, 28, { privacy: true, minScale: 0.8 }), Spacer({ minLength: 0 }), undo(s, { width: 32, height: 32, layoutPriority: 1 })),
          second(s.protein, 15, { privacy: true, padding: { top: 4 } }), gap,
          HStack({ spacing: 8, margin: { bottom: -4, trailing: -4 } }, addK({ font: 13, maxWidth: "infinity", padding: { horizontal: 8 } }), addP(PROT.short, { font: 13, padding: { horizontal: 10 } }))))];
    } else {
      const big = f === "extraLarge", a1 = avg(ctx, "k"), a2 = avg(ctx, "p");
      body = [HStack({ spacing: 16, ...LEFT }, rings(s, 120, true),
          VStack({ align: "leading", spacing: 8, ...LEFT }, hero(s.label, s.value, 28, { privacy: true, minScale: 0.8 }),
            second(s.eaten, 15, { privacy: true, minScale: 0.8 }), t(s.protein, 15, "semibold", { privacy: true, color: PC, minScale: 0.8 }))),
        gap,
        HStack({ spacing: 8 }, addK({ maxWidth: "infinity", height: 40 }), addP(PROT.name, { maxWidth: "infinity", height: 40 }), undo(s, { width: 40, height: 40 })),
        gap,
        t(big ? "แคลอรี่ 7 วัน" : "แคลอรี่ 7 วัน · เป้า " + fmt(GOAL_KCAL), 13, "semibold", { ...LEFT, padding: { bottom: 6 } }),
        history(ctx, "k", GOAL_KCAL, KC, big ? 64 : 72),
        big ? [gap, t("โปรตีน 7 วัน · เป้า " + GOAL_PROTEIN + " ก.", 13, "semibold", { ...LEFT, padding: { bottom: 6 } }), history(ctx, "p", GOAL_PROTEIN, PC, 64), gap,
          second(a1 ? "เฉลี่ย 7 วันก่อน " + a1 + " kcal · " + a2 + " ก." : "เป้า " + fmt(GOAL_KCAL) + " kcal · " + GOAL_PROTEIN + " ก. ต่อวัน", 15, { ...LEFT, privacy: !!a1 })] : null];
    }
    return VStack({ ...root, align: "leading", spacing: 0, design: "rounded" }, body);
  },
  lockScreen: {
    circular: ctx => { const s = sums(ctx); return Gauge({ value: Math.min(s.k, GOAL_KCAL), max: GOAL_KCAL, valueLabel: fmt(s.k), label: "kcal", style: "circularCapacity", privacy: true }); },
    rectangular: ctx => { const s = sums(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text("แคลอรี่วันนี้", { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(fmt(s.k) + " / " + fmt(GOAL_KCAL) + " kcal", { font: 15, lineLimit: 1, minScale: 0.6, privacy: true }),
      Text(s.protein, { font: 15, lineLimit: 1, minScale: 0.6, privacy: true })); },
    inline: ctx => { const s = sums(ctx); return Text(fmt(s.k) + " kcal · " + fmt(s.p) + " ก.", { lineLimit: 1, privacy: true }); },
  },
  control: ctx => ({ title: KCAL.name, value: fmt(sums(ctx).k) + " kcal", icon: "plus", action: "add", args: { k: KCAL.k, p: KCAL.p }, privacy: true }),
};
