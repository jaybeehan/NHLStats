/* NHL Stats front end. Plain JavaScript, no build step.
   Data comes from data/manifest.json and data/<season>/*.json, which the
   GitHub Action rebuilds hourly (scores) and daily (everything). */

"use strict";

// ------------------------------------------------------------------ teams

// code, full name, nickname, NST name, primary colour, secondary colour
const TEAMS = [
  ["ANA", "Anaheim Ducks", "Ducks", "#F47A38", "#111111"],
  ["BOS", "Boston Bruins", "Bruins", "#FFB81C", "#111111"],
  ["BUF", "Buffalo Sabres", "Sabres", "#FFB81C", "#003087"],
  ["CGY", "Calgary Flames", "Flames", "#C8102E", "#3A0A10"],
  ["CAR", "Carolina Hurricanes", "Hurricanes", "#CE1126", "#111111"],
  ["CHI", "Chicago Blackhawks", "Blackhawks", "#CF0A2C", "#111111"],
  ["COL", "Colorado Avalanche", "Avalanche", "#236192", "#6F263D"],
  ["CBJ", "Columbus Blue Jackets", "Blue Jackets", "#CE1126", "#002654"],
  ["DAL", "Dallas Stars", "Stars", "#2FA36B", "#00382A"],
  ["DET", "Detroit Red Wings", "Red Wings", "#CE1126", "#3B0A10"],
  ["EDM", "Edmonton Oilers", "Oilers", "#FF4C00", "#041E42"],
  ["FLA", "Florida Panthers", "Panthers", "#C8102E", "#041E42"],
  ["LAK", "Los Angeles Kings", "Kings", "#A2AAAD", "#111111"],
  ["MIN", "Minnesota Wild", "Wild", "#C8A15E", "#154734"],
  ["MTL", "Montreal Canadiens", "Canadiens", "#AF1E2D", "#192168"],
  ["NSH", "Nashville Predators", "Predators", "#FFB81C", "#041E42"],
  ["NJD", "New Jersey Devils", "Devils", "#CE1126", "#111111"],
  ["NYI", "New York Islanders", "Islanders", "#F47D30", "#00539B"],
  ["NYR", "New York Rangers", "Rangers", "#CE1126", "#0038A8"],
  ["OTT", "Ottawa Senators", "Senators", "#C52032", "#111111"],
  ["PHI", "Philadelphia Flyers", "Flyers", "#F74902", "#111111"],
  ["PIT", "Pittsburgh Penguins", "Penguins", "#FCB514", "#111111"],
  ["SJS", "San Jose Sharks", "Sharks", "#00A3AD", "#003B40"],
  ["SEA", "Seattle Kraken", "Kraken", "#99D9D9", "#001628"],
  ["STL", "St. Louis Blues", "Blues", "#FCB514", "#002F87"],
  ["TBL", "Tampa Bay Lightning", "Lightning", "#4A90E2", "#002868"],
  ["TOR", "Toronto Maple Leafs", "Maple Leafs", "#5B8FD6", "#00205B"],
  ["UTA", "Utah Mammoth", "Mammoth", "#6CACE4", "#0B1622"],
  ["VAN", "Vancouver Canucks", "Canucks", "#00843D", "#00205B"],
  ["VGK", "Vegas Golden Knights", "Golden Knights", "#B4975A", "#333F42"],
  ["WSH", "Washington Capitals", "Capitals", "#C8102E", "#041E42"],
  ["WPG", "Winnipeg Jets", "Jets", "#7BAFD4", "#041E42"],
].map(([code, name, nick, c1, c2]) => ({ code, name, nick, c1, c2 }));
const TEAM = Object.fromEntries(TEAMS.map(t => [t.code, t]));
const team = c => TEAM[c] || { code: c, name: c, nick: c, c1: "#888", c2: "#333" };

// 2026-27 farm teams: [name, league team code, league team id]. Checked against
// the AHL and ECHL team feeds and the ECHL's 2026-27 affiliation list.
const AFFILIATES = {
  ANA: { AHL: ["San Diego Gulls", "SD", 404], ECHL: ["Tulsa Oilers", "TUL", 71] },
  BOS: { AHL: ["Providence Bruins", "PRO", 309], ECHL: ["Maine Mariners", "MNE", 82] },
  BUF: { AHL: ["Rochester Americans", "ROC", 323] },
  CGY: { AHL: ["Calgary Wranglers", "CGY", 444], ECHL: ["Rapid City Rush", "RC", 70] },
  CAR: { AHL: ["Chicago Wolves", "CHI", 330], ECHL: ["Greensboro Gargoyles", "GSO", 108] },
  CHI: { AHL: ["Rockford IceHogs", "RFD", 372], ECHL: ["Indy Fuel", "IND", 65] },
  COL: { AHL: ["Colorado Eagles", "COL", 419], ECHL: ["New Mexico Goatheads", "NM", 114] },
  CBJ: { AHL: ["Cleveland Monsters", "CLE", 373], ECHL: ["Wheeling Nailers", "WHL", 25] },
  DAL: { AHL: ["Texas Stars", "TEX", 380], ECHL: ["Idaho Steelheads", "IDH", 11] },
  DET: { AHL: ["Grand Rapids Griffins", "GR", 328], ECHL: ["Toledo Walleye", "TOL", 21] },
  EDM: { AHL: ["Bakersfield Condors", "BAK", 402], ECHL: ["Fort Wayne Komets", "FW", 60] },
  FLA: { AHL: ["Charlotte Checkers", "CLT", 384], ECHL: ["Savannah Ghost Pirates", "SAV", 102] },
  LAK: { AHL: ["Ontario Reign", "ONT", 403], ECHL: ["Greenville Swamp Rabbits", "GVL", 52] },
  MIN: { AHL: ["Iowa Wild", "IA", 389], ECHL: ["Jacksonville Icemen", "JAX", 79] },
  MTL: { AHL: ["Laval Rocket", "LAV", 415], ECHL: ["Trois-Rivières Lions", "TR", 99] },
  NSH: { AHL: ["Milwaukee Admirals", "MIL", 327], ECHL: ["Atlanta Gladiators", "ATL", 10] },
  NJD: { AHL: ["Utica Comets", "UTC", 390], ECHL: ["Adirondack Thunder", "ADK", 74] },
  NYI: { AHL: ["Hamilton Hammers", "HAM", 457], ECHL: ["Trenton Ironhawks", "TRE", 113] },
  NYR: { AHL: ["Hartford Wolf Pack", "HFD", 307] },
  OTT: { AHL: ["Belleville Senators", "BEL", 413], ECHL: ["Allen Americans", "ALN", 66] },
  PHI: { AHL: ["Lehigh Valley Phantoms", "LV", 313], ECHL: ["Reading Royals", "REA", 17] },
  PIT: { AHL: ["Wilkes-Barre/Scranton Penguins", "WBS", 316], ECHL: ["Florida Everblades", "FLA", 8] },
  SJS: { AHL: ["San Jose Barracuda", "SJ", 405], ECHL: ["Wichita Thunder", "WIC", 72] },
  SEA: { AHL: ["Coachella Valley Firebirds", "CV", 445], ECHL: ["Kansas City Mavericks", "KC", 68] },
  STL: { AHL: ["Springfield Thunderbirds", "SPR", 411], ECHL: ["Worcester Railers", "WOR", 77] },
  TBL: { AHL: ["Syracuse Crunch", "SYR", 324], ECHL: ["Orlando Solar Bears", "ORL", 61] },
  TOR: { AHL: ["Toronto Marlies", "TOR", 335], ECHL: ["Cincinnati Cyclones", "CIN", 5] },
  UTA: { AHL: ["Tucson Roadrunners", "TUC", 412] },
  VAN: { AHL: ["Abbotsford Canucks", "ABB", 440], ECHL: ["Kalamazoo Wings", "KAL", 50] },
  VGK: { AHL: ["Henderson Silver Knights", "HSK", 437], ECHL: ["Tahoe Knight Monsters", "TAH", 106] },
  WSH: { AHL: ["Hershey Bears", "HER", 319], ECHL: ["South Carolina Stingrays", "SC", 18] },
  WPG: { AHL: ["Manitoba Moose", "MB", 321], ECHL: ["Bloomington Bison", "BLM", 107] },
};
const LEAGUES = {
  AHL: { name: "American Hockey League", site: "https://theahl.com", client: "ahl" },
  ECHL: { name: "ECHL", site: "https://echl.com", client: "echl" },
};

// Official team accounts on X.
const X_HANDLES = {
  ANA: "AnaheimDucks", BOS: "NHLBruins", BUF: "BuffaloSabres", CGY: "NHLFlames", CAR: "Canes",
  CHI: "NHLBlackhawks", COL: "Avalanche", CBJ: "BlueJacketsNHL", DAL: "DallasStars",
  DET: "DetroitRedWings", EDM: "EdmontonOilers", FLA: "FlaPanthers", LAK: "LAKings", MIN: "mnwild",
  MTL: "CanadiensMTL", NSH: "PredsNHL", NJD: "NJDevils", NYI: "NYIslanders", NYR: "NYRangers",
  OTT: "Senators", PHI: "NHLFlyers", PIT: "penguins", SJS: "SanJoseSharks", SEA: "SeattleKraken",
  STL: "StLouisBlues", TBL: "TBLightning", TOR: "MapleLeafs", VAN: "Canucks", VGK: "GoldenKnights",
  WSH: "Capitals", WPG: "NHLJets",
};

const VIEWS = [
  ["glance", "Glance"],
  ["team", "Team"],
  ["standings", "Standings"],
  ["schedule", () => `${team(S.team).nick} schedule`],
  ["recent", "Recent NHL games"],
  ["gamelog", () => `${team(S.team).nick} game log`],
  ["skaters", "Skaters"],
  ["goalies", "NHL goalies"],
  ["goalielog", () => `${team(S.team).nick} goalies`],
  ["leaders", "Scoring"],
  ["advanced", "Team stats"],
  ["magic", "Magic number"],
  ["minors", "Minors stats"],
  ["scoreboard", "Scoreboard"],
  ["socials", "Socials"],
  ["links", "Links"],
];

// Top-level tabs. Each holds one or more views, switched with a row of
// buttons under the tab bar; a tab opens on the view used there last.
const nickOf = () => team(S.team).nick;
const GROUPS = [
  ["team", "Team", [["glance", "Glance"], ["team", "Overview"]]],
  ["standings", "Standings", [["standings", "Standings"], ["advanced", "Team stats"], ["magic", "Magic number"]]],
  ["games", "Games", [["schedule", () => `${nickOf()} schedule`], ["gamelog", () => `${nickOf()} game log`], ["recent", "Recent NHL games"]]],
  ["skaters", "Skaters", [["leaders", "Basic stats"], ["skaters", "Advanced stats"]]],
  ["goalies", "Goalies", [["goalielog", () => `${nickOf()} goalies`], ["goalies", "NHL goalies"]]],
  ["minors", "Minors", [["minors", "Minors"]]],
  ["scoreboard", "Scoreboard", [["scoreboard", "Scoreboard"]]],
  ["socials", "Socials", [["socials", "Socials"]]],
  ["links", "Links", [["links", "Links"]]],
];
const groupOf = view => GROUPS.find(g => g[2].some(v => v[0] === view)) || GROUPS[0];

// ------------------------------------------------------------------ state

const S = {
  manifest: null,
  team: "EDM",
  season: null,
  view: "glance",
  data: {},          // season -> {file -> json}
  ui: {},            // per-view control values
  sort: {},          // table id -> {k, dir}
};

const $ = sel => document.querySelector(sel);

// Per-device preferences: tab order and hidden table columns.
const PREFS = (() => { try { return JSON.parse(localStorage.getItem("nhlstats-prefs") || "{}"); } catch (e) { return {}; } })();
PREFS.groups ??= null;    // array of top-level tab keys, or null for the default order
PREFS.sub ??= {};         // top-level tab -> view used there last
delete PREFS.tabs;        // the old one-tab-per-view order no longer applies
PREFS.hidden ??= {};      // table key -> [column keys]
function savePrefs() { try { localStorage.setItem("nhlstats-prefs", JSON.stringify(PREFS)); } catch (e) { /* private mode */ } }

const viewLabel = l => typeof l === "function" ? l() : l;

// Top-level tabs as [key, label] in the user's order.
function tabOrder() {
  const keys = GROUPS.map(g => g[0]);
  const order = (PREFS.groups || keys).filter(k => keys.includes(k));
  // Keep saved order, drop unknown keys, add any new tabs at the end.
  for (const k of keys) if (!order.includes(k)) order.push(k);
  return order.map(k => GROUPS.find(g => g[0] === k)).map(g => [g[0], g[1]]);
}
const groupView = key => {
  const g = GROUPS.find(x => x[0] === key);
  const last = PREFS.sub[key];
  return g[2].some(v => v[0] === last) ? last : g[2][0][0];
};
const esc = s => String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function readHash() {
  const [view, q] = location.hash.replace(/^#\/?/, "").split("?");
  const p = new URLSearchParams(q || "");
  if (VIEWS.some(v => v[0] === view)) S.view = view;
  else if (GROUPS.some(g => g[0] === view)) S.view = groupView(view);
  if (p.get("team") && TEAM[p.get("team")]) S.team = p.get("team");
  if (p.get("season")) S.season = Number(p.get("season"));
}

function writeHash() {
  const h = `#/${S.view}?team=${S.team}&season=${S.season}`;
  if (location.hash !== h) history.replaceState(null, "", h);
  try { localStorage.setItem("nhlstats", JSON.stringify({ team: S.team, season: S.season })); } catch (e) { /* private mode */ }
}

// ------------------------------------------------------------------ data

async function getJSON(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

async function load(season, file) {
  S.data[season] ??= {};
  if (S.data[season][file] !== undefined) return S.data[season][file];
  const entry = S.manifest.seasons.find(s => s.code === season);
  if (!entry || !entry.files.includes(file)) return (S.data[season][file] = null);
  try {
    S.data[season][file] = await getJSON(`data/${season}/${file}.json?v=${encodeURIComponent(S.manifest.generated)}`);
    // Anything derived for this season before this file arrived is stale now.
    for (const k in memo) if (k.includes(String(season))) delete memo[k];
  } catch (e) {
    S.data[season][file] = null;
  }
  return S.data[season][file];
}

const rowsOf = d => d ? (d.rows || d.games || []).map(r => Object.fromEntries(d.cols.map((c, i) => [c, r[i]]))) : [];

function seasonInfo(code = S.season) {
  return S.manifest.seasons.find(s => s.code === code) || { code, games: 82, label: String(code) };
}

// Pre-processed, cached per season.
const memo = {};
function cached(key, fn) { return (memo[key] ??= fn()); }

function standingsMap(st) { return Object.fromEntries((st?.teams || []).map(t => [t.team, t])); }

function games(season) {
  return cached(`games${season}`, () => rowsOf(S.data[season]?.schedule).map(g => ({
    ...g,
    dateObj: new Date(g.start),
    final: g.state === "OFF" || g.state === "FINAL",
    live: g.state === "LIVE" || g.state === "CRIT",
  })));
}

// team-game rows from NST, keyed "date|team|sit"
function teamGames(season) {
  return cached(`tg${season}`, () => {
    const by = {};
    for (const r of rowsOf(S.data[season]?.teamgames)) by[`${r.date}|${r.team}|${r.sit}`] = r;
    return by;
  });
}

const TG_STATS = ["TOI", "CF", "CA", "FF", "FA", "SF", "SA", "GF", "GA", "xGF", "xGA", "SCF", "SCA", "HDCF", "HDCA",
  "HDSF", "HDSA", "HDGF", "HDGA", "MDCF", "MDCA", "LDCF", "LDCA"];
// Team totals for one situation, optionally only each team's last `last` games.
function teamTotals(season, sit = "5v5", last = 0) {
  return cached(`tt${season}${sit}${last || ""}`, () => {
    const t = {};
    let src = rowsOf(S.data[season]?.teamgames).filter(r => r.sit === sit);
    if (last) {
      const by = {};
      for (const r of src) (by[r.team] ??= []).push(r);
      src = Object.values(by).flatMap(list => list.sort((a, b) => a.date.localeCompare(b.date)).slice(-last));
    }
    for (const r of src) {
      const a = (t[r.team] ??= { team: r.team, gp: 0 });
      a.gp++;
      for (const k of TG_STATS) {
        a[k] = (a[k] || 0) + (r[k] || 0);
      }
    }
    for (const a of Object.values(t)) {
      const sh = (f, x) => (a[f] + a[x]) ? 100 * a[f] / (a[f] + a[x]) : null;
      Object.assign(a, {
        cfp: sh("CF", "CA"), ffp: sh("FF", "FA"), sfp: sh("SF", "SA"), gfp: sh("GF", "GA"),
        xgfp: sh("xGF", "xGA"), scfp: sh("SCF", "SCA"), hdcfp: sh("HDCF", "HDCA"),
        shp: a.SF ? 100 * a.GF / a.SF : null,
        svp: a.SA ? 100 * (1 - a.GA / a.SA) : null,
        hdgfp: a.HDGF != null ? sh("HDGF", "HDGA") : null,
        hdshp: a.HDSF ? 100 * a.HDGF / a.HDSF : null,
        hdsvp: a.HDSA ? 100 * (1 - a.HDGA / a.HDSA) : null,
        finish: a.GF - a.xGF,          // goals above expected (shooting)
        gsax: a.xGA - a.GA,            // goals saved above expected (goaltending)
        xgpsf: a.FF ? 100 * a.xGF / a.FF : null,   // xG per 100 unblocked attempts
        xgpsa: a.FA ? 100 * a.xGA / a.FA : null,
      });
      a.pdo = a.shp != null && a.svp != null ? (a.shp + a.svp) / 100 : null;
    }
    return t;
  });
}

function rankOf(map, code, key, desc = true) {
  const vals = Object.values(map).map(x => x[key]).filter(v => v != null);
  const v = map[code]?.[key];
  if (v == null) return null;
  return 1 + vals.filter(x => desc ? x > v : x < v).length;
}

// average opponent points % (all / played / remaining)
function sosTable(season) {
  return cached(`sos${season}`, () => {
    const st = standingsMap(S.data[season]?.standings);
    const out = {};
    for (const code of Object.keys(st)) {
      const acc = { all: [], played: [], left: [] };
      for (const g of games(season)) {
        if (g.home !== code && g.away !== code) continue;
        const opp = g.home === code ? g.away : g.home;
        const p = st[opp]?.pct;
        if (p == null) continue;
        acc.all.push(p);
        (g.final ? acc.played : acc.left).push(p);
      }
      const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
      out[code] = { team: code, all: avg(acc.all), played: avg(acc.played), left: avg(acc.left), gamesLeft: acc.left.length };
    }
    for (const k of ["all", "played", "left"]) {
      for (const code in out) out[code][k + "Rank"] = rankOf(out, code, k);
    }
    return out;
  });
}

const nstGameUrl = (season, id) =>
  `https://www.naturalstattrick.com/game.php?season=${season}&game=${id % 1000000}&view=limited`;

// ------------------------------------------------------------- formatting

const f1 = v => v == null || isNaN(v) ? "" : Number(v).toFixed(1);
const f2 = v => v == null || isNaN(v) ? "" : Number(v).toFixed(2);
const f3 = v => v == null || isNaN(v) ? "" : Number(v).toFixed(3).replace(/^0\./, ".");
const f0 = v => v == null || isNaN(v) ? "" : Math.round(v).toString();
const sgn = (v, d = 2) => v == null || isNaN(v) ? "" : (v > 0 ? "+" : "") + Number(v).toFixed(d);
const ord = n => n == null ? "" : n + (["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
// Every date and time on the site is shown in Alberta Time, which since
// Nov 1, 2026 is UTC-6 all year. A fixed offset is used rather than
// "America/Edmonton" because devices with older time-zone data still fall
// back to UTC-7 for Alberta.
const TZ = "Etc/GMT+6";
const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", timeZone: TZ });
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZone: TZ });
const dateOnly = s => new Date(s + "T12:00:00");
const isoFmt = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: TZ });
const localISO = d => isoFmt.format(d);

// NHL logos from the league's own site, in a light and a dark version; CSS
// shows the one that suits the theme. Teams it doesn't know keep a colour dot.
// Some tables hand over the team's name rather than its code.
// Names are compared without accents, so "Montréal" matches "Montreal".
const plain = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const teamCode = c => TEAM[c] ? c : TEAMS.find(t => t.name === plain(c) || t.nick === plain(c))?.code;
function teamLogo(code) {
  code = teamCode(code) || code;
  // Former teams (Arizona in older seasons) are tried too.
  if (!TEAM[code] && !/^[A-Z]{3}$/.test(code)) return `<span class="dot" style="background:${team(code).c1}"></span>`;
  const src = v => `https://assets.nhle.com/logos/nhl/svg/${code}_${v}.svg`;
  return `<img class="tlogo lg-l" src="${src("light")}" alt="" loading="lazy" onerror="this.remove()"><img class="tlogo lg-d" src="${src("dark")}" alt="" loading="lazy" onerror="this.remove()">`;
}
function teamCell(code, withName = false) {
  const c = teamCode(code) || code;
  return `<span class="teamcell">${teamLogo(c)}${esc(withName ? team(c).name : c)}</span>`;
}
const signCls = (v, eps = 0) => v == null ? "" : v > eps ? "pos" : v < -eps ? "neg" : "";
const shareCls = v => v == null ? "" : v >= 52 ? "pos" : v <= 48 ? "neg" : "";

// ------------------------------------------------------------------ table

/* cols: {k, l, v(row)->value, f(value,row)->html, num, cls(value,row), title, nosort, asc}
   opts: {id, rows, sort:{k,dir}, rowCls(row), limit, click} */
function table(opts) {
  const { id } = opts;
  const key = opts.colKey || id;
  const chooser = opts.cols.length > 8;
  const hidden = new Set(chooser ? (PREFS.hidden[key] || []) : []);
  // The first column (team or player) always stays.
  const cols = opts.cols.filter((c, i) => i === 0 || !hidden.has(c.k));
  let button = "";
  if (chooser) {
    colDefs[key] = opts.cols;
    if (!colButtonsShown.has(key)) {
      colButtonsShown.add(key);
      const n = hidden.size;
      button = `<div class="tbl-tools"><button type="button" class="tool-btn" data-cols="${esc(key)}">Columns${n ? ` (${n} hidden)` : ""}</button></div>`;
    }
  }
  const st = S.sort[id] || opts.sort || {};
  let rows = opts.rows.slice();
  const col = cols.find(c => c.k === st.k);
  if (col) {
    const val = r => (col.v ? col.v(r) : r[col.k]);
    rows.sort((a, b) => {
      const x = val(a), y = val(b);
      if (x == null || x === "") return 1;
      if (y == null || y === "") return -1;
      const c = typeof x === "string" ? x.localeCompare(y) : x - y;
      return st.dir === "asc" ? c : -c;
    });
  }
  if (opts.limit) rows = rows.slice(0, opts.limit);
  // opts.rank: a "#" column on the far left giving each row's place in the
  // current sort (ties share a place; rows with no value get none).
  let ranks = null;
  if (opts.rank && col) {
    const val = r => (col.v ? col.v(r) : r[col.k]);
    ranks = [];
    rows.forEach((r, i) => {
      const v = val(r);
      ranks.push(v == null || v === "" ? "" : i && v === val(rows[i - 1]) && ranks[i - 1] !== "" ? ranks[i - 1] : i + 1);
    });
  }
  const head = (ranks ? `<th class="rank" title="Place in the current sort">#</th>` : "") + cols.map(c => {
    const aria = col === c ? ` aria-sort="${st.dir === "asc" ? "ascending" : "descending"}"` : "";
    const sort = c.nosort ? "" : ` data-sort="${c.k}" data-table="${id}" tabindex="0"`;
    // Short headings stay on one line; long ones wrap onto two even lines.
    const label = String(c.l).replace(/-/g, "‑");
    const long = label.length > 10 && label.includes(" ");
    const cls = c.num === false ? "l" : "";
    let text = esc(label);
    if (long) {  // break at the space nearest the middle: two even lines
      const mid = label.length / 2;
      let at = -1;
      for (let i = 0; i < label.length; i++) if (label[i] === " " && (at < 0 || Math.abs(i - mid) < Math.abs(at - mid))) at = i;
      text = `${esc(label.slice(0, at))}<br>${esc(label.slice(at + 1))}`;
    }
    return `<th class="${cls}"${sort}${aria}${c.title ? ` title="${esc(c.title)}"` : ""}>${text}</th>`;
  }).join("");
  const body = rows.map((r, i) => {
    const cls = [opts.rowCls ? opts.rowCls(r, i) : "", opts.click ? "click" : ""].join(" ").trim();
    const tds = cols.map(c => {
      const v = c.v ? c.v(r) : r[c.k];
      const html = c.f ? c.f(v, r, i) : esc(v ?? "");
      const extra = c.cls ? c.cls(v, r) : "";
      return `<td class="${c.num === false ? "l" : ""} ${extra}">${html}</td>`;
    }).join("");
    const rk = ranks ? `<td class="rank">${ranks[i]}</td>` : "";
    return `<tr class="${cls}"${opts.click ? ` data-click="${i}" data-table="${id}"` : ""}>${rk}${tds}</tr>`;
  }).join("");
  if (opts.click) tableClicks[id] = { rows, fn: opts.click };
  return `${button}<div class="tbl-wrap"><table class="data${ranks ? " ranked" : ""}"><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td class="l" colspan="${cols.length + (ranks ? 1 : 0)}">Nothing to show yet.</td></tr>`}</tbody></table></div>`;
}
const tableClicks = {};
const colDefs = {};               // table key -> full column list
let colButtonsShown = new Set();  // one Columns button per key per render

function openColumns(key) {
  const cols = colDefs[key] || [];
  const hidden = new Set(PREFS.hidden[key] || []);
  $("#prefs-body").innerHTML = `<h3>Columns</h3><p class="tag">Untick a column to hide it. Saved on this device.</p>
    <div class="check-list">${cols.map((c, i) => `<label><input type="checkbox" data-colkey="${esc(key)}" data-col="${esc(c.k)}"${i === 0 ? " disabled" : ""}${hidden.has(c.k) ? "" : " checked"}> ${esc(c.l)}${c.title ? ` <span class="tag">${esc(c.title)}</span>` : ""}</label>`).join("")}</div>
    <div class="sheet-actions"><button type="button" class="btn ghost" data-showall="${esc(key)}">Show all</button></div>`;
  openSheet();
}

function openArrange() {
  const order = tabOrder();
  $("#prefs-body").innerHTML = `<h3>Arrange tabs</h3><p class="tag">Move tabs up or down. Saved on this device.</p>
    <ol class="arrange-list">${order.map(([k, l], i) => `<li><span>${esc(viewLabel(l))}</span>
      <button type="button" class="icon-btn" data-move="${k}" data-dir="-1" aria-label="Move ${esc(viewLabel(l))} up"${i === 0 ? " disabled" : ""}>&#9650;</button>
      <button type="button" class="icon-btn" data-move="${k}" data-dir="1" aria-label="Move ${esc(viewLabel(l))} down"${i === order.length - 1 ? " disabled" : ""}>&#9660;</button></li>`).join("")}</ol>
    <div class="sheet-actions"><button type="button" class="btn ghost" data-resettabs="1">Reset to default</button></div>`;
  openSheet();
}

function openSheet() {
  const d = $("#prefs-sheet");
  if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute("open", ""); }
}

document.addEventListener("click", e => {
  const c = e.target.closest("button[data-cols]");
  if (c) return openColumns(c.dataset.cols);
  if (e.target.closest("button[data-arrange]")) return openArrange();
  const all = e.target.closest("button[data-showall]");
  if (all) { delete PREFS.hidden[all.dataset.showall]; savePrefs(); openColumns(all.dataset.showall); return render(); }
  const mv = e.target.closest("button[data-move]");
  if (mv) {
    const order = tabOrder().map(v => v[0]);
    const i = order.indexOf(mv.dataset.move), j = i + Number(mv.dataset.dir);
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    PREFS.groups = order; savePrefs(); openArrange(); drawTabs();
    const again = document.querySelector(`button[data-move="${mv.dataset.move}"][data-dir="${mv.dataset.dir}"]`);
    if (again && !again.disabled) again.focus();
    return;
  }
  if (e.target.closest("button[data-resettabs]")) { PREFS.groups = null; savePrefs(); openArrange(); drawTabs(); }
});
document.addEventListener("change", e => {
  const cb = e.target.closest("input[data-colkey]");
  if (!cb) return;
  const key = cb.dataset.colkey, set = new Set(PREFS.hidden[key] || []);
  if (cb.checked) set.delete(cb.dataset.col); else set.add(cb.dataset.col);
  PREFS.hidden[key] = [...set];
  if (!set.size) delete PREFS.hidden[key];
  savePrefs(); render();
});

document.addEventListener("click", e => {
  const th = e.target.closest("th[data-sort]");
  if (th) return sortBy(th);
  const tr = e.target.closest("tr[data-click]");
  if (tr && tableClicks[tr.dataset.table]) {
    const { rows, fn } = tableClicks[tr.dataset.table];
    fn(rows[Number(tr.dataset.click)]);
  }
});
document.addEventListener("keydown", e => {
  const th = e.target.closest?.("th[data-sort]");
  if (th && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); sortBy(th); }
});
function sortBy(th) {
  const id = th.dataset.table, k = th.dataset.sort;
  const cur = S.sort[id];
  const firstDir = th.textContent.match(/^(Player|Team|Goalie|Opp|Date|Pos|Name)/) ? "asc" : "desc";
  S.sort[id] = cur && cur.k === k ? { k, dir: cur.dir === "asc" ? "desc" : "asc" } : { k, dir: firstDir };
  render();
}

// ------------------------------------------------------------------ chart

/* series: [{name, color, values:[number|null], width, dots}] over shared x */
function lineChart(series, { yMin, yMax, ref, fmt = f1, xLabels = [], height = 220 } = {}) {
  const all = series.flatMap(s => s.values).filter(v => v != null);
  if (!all.length) return `<p class="empty">Not enough games yet for a chart.</p>`;
  const n = Math.max(...series.map(s => s.values.length));
  const W = 720, H = height, L = 40, R = 12, T = 12, B = 26;
  let lo = yMin ?? Math.min(...all), hi = yMax ?? Math.max(...all);
  if (ref != null) { lo = Math.min(lo, ref); hi = Math.max(hi, ref); }
  if (hi === lo) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  const x = i => L + (n <= 1 ? (W - L - R) / 2 : i * (W - L - R) / (n - 1));
  const y = v => T + (hi - v) * (H - T - B) / (hi - lo);
  const ticks = 4;
  let svg = "";
  for (let t = 0; t <= ticks; t++) {
    const v = lo + (hi - lo) * t / ticks;
    svg += `<line class="gridline" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
  }
  if (ref != null) svg += `<line class="refline" x1="${L}" x2="${W - R}" y1="${y(ref)}" y2="${y(ref)}"/>`;
  const step = Math.max(1, Math.ceil(n / 10));
  for (let i = 0; i < n; i += step) {
    svg += `<text class="axis" x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(xLabels[i] ?? i + 1)}</text>`;
  }
  for (const s of series) {
    let d = "", pen = false;
    s.values.forEach((v, i) => {
      if (v == null) { pen = false; return; }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    svg += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.5}" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (s.dots) s.values.forEach((v, i) => { if (v != null) svg += `<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="${s.color}"><title>${esc(xLabels[i] ?? "")}: ${fmt(v)}</title></circle>`; });
  }
  const legend = series.map(s => `<span style="--c:${s.color}">${esc(s.name)}</span>`).join("")
    + (ref != null ? `<span style="--c:var(--muted)">${fmt(ref)} reference</span>` : "");
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map(s => s.name).join(", "))}">${svg}</svg><div class="legend">${legend}</div></div>`;
}

/* Team scatter: one dot per team. invertY puts low values at the top (for
   "against" stats, so up is always good). Dashed lines mark the league average. */
function teamScatter(points, { xLabel, yLabel, fmt = f2, invertY = false, quad = [] } = {}) {
  const ps = points.filter(p => p.x != null && p.y != null);
  if (ps.length < 2) return `<p class="empty">Not enough games yet for a chart.</p>`;
  const W = 720, H = 460, L = 50, R = 16, T = 16, B = 42;
  const xs = ps.map(p => p.x), ys = ps.map(p => p.y);
  let [x0, x1] = [Math.min(...xs), Math.max(...xs)], [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const px = (x1 - x0 || 1) * 0.08, py = (y1 - y0 || 1) * 0.08;
  x0 -= px; x1 += px; y0 -= py; y1 += py;
  const X = v => L + (v - x0) * (W - L - R) / (x1 - x0);
  const Y = v => invertY ? T + (v - y0) * (H - T - B) / (y1 - y0) : T + (y1 - v) * (H - T - B) / (y1 - y0);
  const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
  const mx = avg(xs), my = avg(ys);
  let svg = "";
  for (let t = 0; t <= 4; t++) {
    const vx = x0 + (x1 - x0) * t / 4, vy = y0 + (y1 - y0) * t / 4;
    svg += `<line class="gridline" x1="${X(vx)}" x2="${X(vx)}" y1="${T}" y2="${H - B}"/><text class="axis" x="${X(vx)}" y="${H - B + 16}" text-anchor="middle">${fmt(vx)}</text>`;
    svg += `<line class="gridline" x1="${L}" x2="${W - R}" y1="${Y(vy)}" y2="${Y(vy)}"/><text class="axis" x="${L - 6}" y="${Y(vy) + 4}" text-anchor="end">${fmt(vy)}</text>`;
  }
  svg += `<line class="refline" x1="${X(mx)}" x2="${X(mx)}" y1="${T}" y2="${H - B}"/><line class="refline" x1="${L}" x2="${W - R}" y1="${Y(my)}" y2="${Y(my)}"/>`;
  // quadrant labels: [top-left, top-right, bottom-left, bottom-right]
  const ql = [[L + 8, T + 16, "start"], [W - R - 8, T + 16, "end"], [L + 8, H - B - 8, "start"], [W - R - 8, H - B - 8, "end"]];
  quad.forEach((q, i) => { if (q) svg += `<text class="quad" x="${ql[i][0]}" y="${ql[i][1]}" text-anchor="${ql[i][2]}">${esc(q)}</text>`; });
  svg += `<text class="axis" x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">${esc(xLabel)}</text>`;
  svg += `<text class="axis ytitle" transform="translate(13 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">${esc(yLabel)}</text>`;
  // selected team last so it sits on top
  for (const p of ps.sort((a, b) => (a.team === S.team) - (b.team === S.team))) {
    const me = p.team === S.team, t = team(p.team), r = me ? 19 : 13;
    const tip = `<title>${esc(t.name)}: ${fmt(p.x)}, ${fmt(p.y)}</title>`;
    const src = v => `https://assets.nhle.com/logos/nhl/svg/${p.team}_${v}.svg`;
    // Each team's logo, centred on its point; the selected team's is bigger
    // and ringed. The colour dot underneath shows if a logo can't load.
    svg += `<g class="dot${me ? " me" : ""}" transform="translate(${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)})">${tip}<g class="lgs">`
      + `<circle r="${me ? r + 3 : 5}" fill="${me ? "var(--paper)" : t.c1}" stroke="${me ? "var(--ink)" : "none"}" stroke-width="2"/>`
      + ["light", "dark"].map(v => `<image class="lg-${v[0]}" href="${src(v)}" x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" onerror="this.remove()"/>`).join("")
      + `</g></g>`;
  }
  return `<div class="chart scatter"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(xLabel)} against ${esc(yLabel)}">${svg}</svg><div class="legend"><span style="--c:var(--muted)">League average</span></div></div>`;
}

// ------------------------------------------------------------- controls

function seg(name, options, value) {
  return `<span class="seg" role="group">${options.map(([v, l]) =>
    `<button type="button" data-ui="${name}" data-val="${esc(v)}" aria-pressed="${String(v) === String(value)}">${esc(l)}</button>`).join("")}</span>`;
}
function select(name, label, options, value) {
  return `<label>${esc(label)}<select data-ui="${name}">${options.map(([v, l]) =>
    `<option value="${esc(v)}"${String(v) === String(value) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
}
function dateInput(name, label, value, min = "", max = "") {
  return `<label>${esc(label)}<input type="date" data-ui="${name}" value="${esc(value)}"${min ? ` min="${min}"` : ""}${max ? ` max="${max}"` : ""}></label>`;
}
function numberInput(name, label, value) {
  return `<label>${esc(label)}<input type="number" min="0" inputmode="numeric" data-ui="${name}" value="${esc(value)}"></label>`;
}
const ui = (k, d) => (S.ui[k] ?? d);

document.addEventListener("click", e => {
  const c = e.target.closest("button[data-clear]");
  if (c) { for (const k of c.dataset.clear.split(",")) delete S.ui[k]; render(); return; }
  const b = e.target.closest("button[data-ui]");
  if (b) { S.ui[b.dataset.ui] = b.dataset.val; render(); }
});
document.addEventListener("change", e => {
  const el = e.target.closest("[data-ui]");
  if (el) { S.ui[el.dataset.ui] = el.value; render(); }
});
let searchTimer;
document.addEventListener("input", e => {
  const el = e.target.closest("input[data-ui-search]");
  if (!el) return;
  S.ui[el.dataset.uiSearch] = el.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { render(); const again = document.querySelector(`input[data-ui-search="${el.dataset.uiSearch}"]`); if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); } }, 250);
});

// ------------------------------------------------------------- theming

function applyTeamColours() {
  const t = team(S.team);
  const root = document.documentElement.style;
  root.setProperty("--accent", t.c1);
  root.setProperty("--accent-2", t.c2);
  root.setProperty("--accent-ink", luminance(t.c1) > 0.5 ? "#111" : "#fff");
  document.querySelector('meta[name="theme-color"]').setAttribute("content", t.c2);
}
function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map(v => v / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// ----------------------------------------------------------------- theme

const darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : { matches: false };
const isDark = () => (document.documentElement.dataset.theme || (darkQuery.matches ? "dark" : "light")) === "dark";
const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

function drawThemeButton() {
  const b = $("#theme-btn");
  if (!b) return;
  // The button shows the theme you'd switch to.
  b.innerHTML = isDark() ? `${SUN}Light` : `${MOON}Dark`;
  b.setAttribute("aria-label", isDark() ? "Switch to light theme" : "Switch to dark theme");
}

function toggleTheme() {
  const next = isDark() ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("nhlstats-theme", next); } catch (e) { /* private mode */ }
  drawThemeButton();
}

// --------------------------------------------------------------- hero

function renderHero() {
  const t = team(S.team);
  const st = standingsMap(S.data[S.season]?.standings)[S.team];
  const gs = games(S.season).filter(g => g.home === S.team || g.away === S.team);
  const next = gs.find(g => !g.final);
  const last = [...gs].reverse().find(g => g.final);
  const info = seasonInfo();
  let record = "", sub = "";
  if (st) {
    const all = Object.values(standingsMap(S.data[S.season]?.standings));
    const divRank = 1 + all.filter(x => x.div === st.div && x.pts > st.pts).length;
    const confRank = 1 + all.filter(x => x.conf === st.conf && x.pts > st.pts).length;
    record = `${st.w}-${st.l}-${st.otl} <b>${st.pts} pts</b> in ${st.gp} games`;
    sub = `${ord(divRank)} in the ${esc(st.div)}, ${ord(confRank)} in the ${esc(st.conf)} Conference. Last 10: ${esc(st.l10)}. ${info.label} season, ${info.games} games.`;
  }
  const card = (k, g) => {
    if (!g) return `<div class="gamecard"><div class="k">${k}</div><div class="v">None</div></div>`;
    const home = g.home === S.team, opp = home ? g.away : g.home;
    const vs = home ? "vs" : "at";
    if (g.final) {
      const us = home ? g.hs : g.as, them = home ? g.as : g.hs;
      const res = us > them ? "W" : (g.ended && g.ended !== "REG" ? "OTL" : "L");
      return `<div class="gamecard"><div class="k">${k}</div><div class="v">${res} ${us}-${them} ${vs} ${esc(opp)}</div><div class="d">${dayFmt.format(dateOnly(g.date))}${g.ended && g.ended !== "REG" ? ` (${esc(g.ended)})` : ""}</div></div>`;
    }
    const live = g.live ? ` <span class="chip live">Live ${g.as ?? ""}-${g.hs ?? ""}</span>` : "";
    return `<div class="gamecard"><div class="k">${k}</div><div class="v">${vs} ${esc(team(opp).nick)}${live}</div><div class="d">${dayFmt.format(g.dateObj)}, ${timeFmt.format(g.dateObj)}</div></div>`;
  };
  setHTML($("#hero"), `
    <div><h1>${esc(t.nick)}</h1><div class="record">${record || "&nbsp;"}</div><div class="sub">${sub}</div></div>
    <div class="games-strip">${card("Last game", last)}${card("Next game", next)}</div>`);
}

/* Redraw a section only if its content changed, and keep the sideways scroll
   of its tables (and the page position) so live updates don't jump around. */
const lastHTML = new WeakMap();
function setHTML(el, html) {
  if (lastHTML.get(el) === html) return;
  const sel = ".tbl-wrap, .box-scroll, .subtabs";
  const xs = [...el.querySelectorAll(sel)].map(n => n.scrollLeft);
  const y = window.scrollY;
  el.innerHTML = html;
  lastHTML.set(el, html);
  if (el.id === "view") restoreBoxes();
  [...el.querySelectorAll(sel)].forEach((n, i) => { if (xs[i]) n.scrollLeft = xs[i]; });
  if (window.scrollY !== y) window.scrollTo(window.scrollX, y);
}

// ---------------------------------------------------------------- views

const V = {};

// Team overview ------------------------------------------------------------
V.team = async () => {
  await Promise.all(["standings", "schedule", "teamgames", "leaders", "goaliegames"].map(f => load(S.season, f)));
  const t = team(S.team);
  const tt = teamTotals(S.season);
  const me = tt[S.team];
  const st = standingsMap(S.data[S.season]?.standings);
  const sos = sosTable(S.season)[S.team];
  const tile = (k, v, r) => `<div class="tile"><div class="k">${k}</div><div class="v">${v}</div><div class="r">${r || "&nbsp;"}</div></div>`;
  const rk = (key, desc = true) => { const r = rankOf(tt, S.team, key, desc); return r ? `${ord(r)} in the NHL` : ""; };
  // League ranks for standings-based numbers.
  const sv = Object.fromEntries(Object.values(st).map(x => [x.team, {
    gfpg: x.gp ? x.gf / x.gp : null, gapg: x.gp ? x.ga / x.gp : null, pct: x.gp ? x.pct : null,
  }]));
  const srk = (key, desc = true) => { const r = rankOf(sv, S.team, key, desc); return r ? `${ord(r)} in the NHL` : ""; };
  const pdoR = rankOf(tt, S.team, "pdo");
  const s = st[S.team];
  let html = `<h2>${esc(t.name)} at a glance</h2>`;
  html += `<div class="tiles">
    ${tile("5v5 expected goals share", me ? f1(me.xgfp) + "%" : "", rk("xgfp"))}
    ${tile("5v5 shot attempts share", me ? f1(me.cfp) + "%" : "", rk("cfp"))}
    ${tile("5v5 high-danger share", me ? f1(me.hdcfp) + "%" : "", rk("hdcfp"))}
    ${tile("5v5 PDO", me ? f3(me.pdo) : "", me ? `${pdoR ? ord(pdoR) + " in the NHL. " : ""}${me.pdo > 1.02 ? "Running hot" : me.pdo < 0.98 ? "Running cold" : "Near average"}` : "")}
    ${tile("Goals for per game", s && s.gp ? f2(s.gf / s.gp) : "", srk("gfpg"))}
    ${tile("Goals against per game", s && s.gp ? f2(s.ga / s.gp) : "", srk("gapg", false))}
    ${tile("Point pace", s && s.gp ? f0(s.pct * 2 * seasonInfo().games) : "", srk("pct"))}
    ${tile("Remaining schedule", sos?.left != null ? f3(sos.left) : "", sos?.leftRank ? `${ord(sos.leftRank)} hardest, ${sos.gamesLeft} games` : "")}
  </div>`;
  if (!S.manifest.nst) html += natNote();

  // rolling xG chart
  const log = teamLog(S.season, S.team);
  if (log.length) {
    html += `<h3>5v5 expected goals share, game by game</h3>`;
    html += lineChart([
      { name: "Each game", color: "color-mix(in srgb, var(--accent) 45%, transparent)", values: log.map(g => g.xg5), width: 1.5, dots: true },
      { name: "Last 5 games", color: t.c1, values: log.map(g => g.roll5), width: 3.5 },
    ], { ref: 50, xLabels: log.map(g => g.opp), fmt: f1 });
  }

  html += `<div class="cols"><div>`;
  // goalies
  const glog = goalieLog(S.season, S.team, "all");
  html += `<h3>Goalies</h3>`;
  html += glog.tally.length ? goalieTallyTable(glog.tally, "team-gt") : `<p class="empty">No goalie games yet.</p>`;
  html += `</div><div>`;
  // top scorers
  const leaders = rowsOf(S.data[S.season]?.leaders).filter(p => lastTeam(p.teams) === S.team).sort((a, b) => b.p - a.p || b.g - a.g).slice(0, 8);
  html += `<h3>Top scorers</h3>`;
  html += table({
    id: "team-lead", rows: leaders, cols: [
      { k: "name", l: "Player", num: false, f: (v, r) => playerBtn(v, r.id) },
      { k: "pos", l: "Pos", num: false }, { k: "gp", l: "GP" }, { k: "g", l: "G" }, { k: "a", l: "A" }, { k: "p", l: "P" },
    ],
  });
  html += `</div></div>`;
  return html;
};

// Glance board ------------------------------------------------------------
/* One-screen summary of the selected team's season: record, every game as a
   bar (height = goal margin), gap to the playoff line over time, results and
   remaining games against every team, the playoff picture, special teams,
   team leaders, and the next and last five games. */
const GL_HOME = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5 1 7.5V15h5v-4.5h4V15h5V7.5z"/></svg>';
const GL_AWAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M15 8.6V7.4L9.5 4.6V1.8C9.5.9 8.8.3 8 .3s-1.5.6-1.5 1.5v2.8L1 7.4v1.2l5.5-1.4v3.6L4.8 12v1.1L8 12.3l3.2.8V12l-1.7-1.2V7.2z"/></svg>';

// Who's in and who's first out in one conference, by points (fewer games
// played breaks ties, then regulation wins).
function playoffSplit(teams, pts, gp, rw = {}) {
  const by = (a, b) => (pts[b] || 0) - (pts[a] || 0) || (gp[a] || 0) - (gp[b] || 0) || (rw[b] || 0) - (rw[a] || 0);
  const divs = [...new Set(teams.map(t => t.div))];
  const top = {};
  for (const d of divs) top[d] = teams.filter(t => t.div === d).map(t => t.team).sort(by).slice(0, 3);
  const topSet = new Set(Object.values(top).flat());
  const rest = teams.map(t => t.team).filter(c => !topSet.has(c)).sort(by);
  return { top, wc: rest.slice(0, 2), out: rest.slice(2), inSet: new Set([...topSet, ...rest.slice(0, 2)]) };
}

function playoffGap(code, split, pts) {
  if (split.inSet.has(code)) return split.out.length ? (pts[code] || 0) - (pts[split.out[0]] || 0) : null;
  return split.wc.length > 1 ? (pts[code] || 0) - (pts[split.wc[1]] || 0) : null;
}

// The selected team's playoff-line gap after each of its games.
function playoffLine(season, code) {
  return cached(`pl${season}${code}`, () => {
    const st = S.data[season]?.standings?.teams || [];
    const meT = st.find(t => t.team === code);
    if (!meT) return [];
    const conf = st.filter(t => t.conf === meT.conf).map(t => ({ team: t.team, div: t.div }));
    const confSet = new Set(conf.map(t => t.team));
    const fin = games(season).filter(g => g.final && g.as != null && g.hs != null).sort((a, b) => a.dateObj - b.dateObj);
    const pts = {}, gp = {}, rw = {}, out = [];
    let i = 0;
    while (i < fin.length) {
      const day = fin[i].date;
      let mine = false;
      for (; i < fin.length && fin[i].date === day; i++) {
        const g = fin[i], ot = g.ended === "OT" || g.ended === "SO";
        const hw = g.hs > g.as;
        for (const [t, won] of [[g.home, hw], [g.away, !hw]]) {
          if (!confSet.has(t)) continue;
          gp[t] = (gp[t] || 0) + 1;
          pts[t] = (pts[t] || 0) + (won ? 2 : ot ? 1 : 0);
          if (won && !ot) rw[t] = (rw[t] || 0) + 1;
        }
        if (g.home === code || g.away === code) mine = true;
      }
      if (mine) out.push(playoffGap(code, playoffSplit(conf, pts, gp, rw), pts));
    }
    return out;
  });
}

function glResult(g, code) {
  const home = g.home === code, us = home ? g.hs : g.as, them = home ? g.as : g.hs;
  const ot = g.ended === "OT" || g.ended === "SO";
  return { us, them, home, opp: home ? g.away : g.home, res: us > them ? "w" : ot ? "o" : "l", ot: ot ? g.ended : "" };
}

const glName = n => { const p = String(n || "").split(" "); return p.length > 1 ? `${p[0][0]}. ${p.slice(1).join(" ")}` : n; };
const glMug = (id, code) => id ? `<img class="gl-mug" src="https://assets.nhle.com/mugs/nhl/${S.season}/${code}/${id}.png" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : `<span class="gl-mug"></span>`;
const glStreak = s => {
  const m = String(s || "").match(/^(W|L|OT)(\d+)$/);
  if (!m) return "";
  const n = +m[2];
  if (m[1] === "W") return n > 1 ? `won ${n} straight` : "won their last game";
  if (m[1] === "L") return n > 1 ? `lost ${n} straight` : "lost their last game";
  return n > 1 ? `${n} straight overtime losses` : "lost their last game in overtime";
};
const glDayFmt = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", timeZone: TZ });
const glWkFmt = new Intl.DateTimeFormat(undefined, { weekday: "short", timeZone: TZ });
const glDFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", timeZone: TZ });
const glMonFmt = new Intl.DateTimeFormat(undefined, { month: "short", timeZone: TZ });

V.glance = async () => {
  await Promise.all(["standings", "schedule", "leaders", "goalies", "teamsummary"].map(f => load(S.season, f)));
  const code = S.team, t = team(code);
  const stRows = S.data[S.season]?.standings?.teams || [];
  const st = standingsMap(S.data[S.season]?.standings);
  const me = st[code];
  if (!me) return `<h2>Glance</h2><p class="empty">Standings aren't available for this season yet.</p>`;
  const N = seasonInfo().games;
  const gs = games(S.season).filter(g => g.home === code || g.away === code).sort((a, b) => a.dateObj - b.dateObj);
  const fin = gs.filter(g => g.final && g.as != null && g.hs != null);
  const ahead = gs.filter(g => !g.final);

  // ---- header
  const divTeams = stRows.filter(x => x.div === me.div);
  const divRank = 1 + divTeams.filter(x => x.pts > me.pts || (x.pts === me.pts && x.gp < me.gp)).length;
  const sos = sosTable(S.season)[code];
  const streak = glStreak(me.streak);
  let html = `<section class="gl">
  <header class="gl-head">
    <div class="gl-logo">${teamLogo(code)}</div>
    <div class="gl-rec"><div class="gl-big">${me.w}-${me.l}-${me.otl}</div>
      <div class="gl-sub"><b>${me.pts} points</b>, ${ord(divRank)} in the ${esc(me.div)}${streak ? `, ${streak}` : ""}</div></div>
    <div class="gl-meta"><div>${glDayFmt.format(new Date())}</div>
      <div>Home ${esc(me.home)} · Road ${esc(me.road)} · Last 10 ${esc(me.l10)}</div>
      ${sos?.leftRank ? `<div>Schedule left: ${ord(sos.leftRank)}-toughest of ${Object.keys(st).length}</div>` : ""}</div>
  </header>`;

  // ---- season bars
  const margins = fin.map(g => { const r = glResult(g, code); return { ...r, m: r.us - r.them, g }; });
  const maxM = Math.max(3, ...margins.map(r => Math.abs(r.m)));
  const slots = [...margins, ...ahead.map(g => ({ g, res: "f", home: g.home === code, opp: g.home === code ? g.away : g.home }))].slice(0, Math.max(N, gs.length));
  const total = Math.max(N, slots.length);
  const pct = v => (100 * Math.min(Math.abs(v), maxM) / maxM).toFixed(1);
  const bars = Array.from({ length: total }, (_, i) => {
    const s = slots[i];
    if (!s) return `<div class="gl-g"><div class="gl-up"></div><div class="gl-dn"></div><span class="gl-ha"></span></div>`;
    const tip = s.res === "f" ? `${dayFmt.format(s.g.dateObj)} ${s.home ? "vs" : "at"} ${s.opp}`
      : `${dayFmt.format(s.g.dateObj)} ${s.home ? "vs" : "at"} ${s.opp}: ${s.res.toUpperCase().replace("O", "OTL")} ${s.us}-${s.them}${s.ot ? " " + s.ot : ""}`;
    const up = s.res === "f" ? "" : s.m > 0 ? `<i class="w" style="height:${pct(s.m)}%"></i>` : "";
    const dn = s.res === "f" ? `<i class="f"></i>` : s.m < 0 ? `<i class="${s.res}" style="height:${pct(s.m)}%"></i>` : "";
    return `<div class="gl-g" title="${esc(tip)}"><div class="gl-up">${up}</div><div class="gl-dn">${dn}</div><span class="gl-ha ${s.home ? "h" : "a"}"></span></div>`;
  }).join("");
  const months = [];
  slots.forEach((s, i) => {
    const m = glMonFmt.format(s.g.dateObj);
    if (!months.length || months[months.length - 1][0] !== m) months.push([m, i]);
  });
  const ticks = [];
  for (let v = maxM; v >= 1; v--) if (maxM <= 4 || v % 2 === 1 || v === maxM) ticks.push(v);
  const yLab = ticks.map(v => `<span style="bottom:${50 + 50 * v / maxM}%">+${v}</span><span style="bottom:${50 - 50 * v / maxM}%">−${v}</span>`).join("");
  html += `<div class="gl-sec"><div class="gl-h"><h3>The season, game by game</h3><span>${fin.length} of ${total} played, bar height = goal margin</span></div>
    <div class="gl-chart"><div class="gl-bars" style="--rows:${maxM}">${bars}</div><div class="gl-y">${yLab}</div></div>
    <div class="gl-months">${months.map(([m, i]) => `<span style="left:${(100 * (i + 0.5) / total).toFixed(2)}%">${esc(m)}</span>`).join("")}</div></div>`;

  // ---- playoff line
  const line = playoffLine(S.season, code);
  const conf = stRows.filter(x => x.conf === me.conf);
  const ptsNow = Object.fromEntries(conf.map(x => [x.team, x.pts])), gpNow = Object.fromEntries(conf.map(x => [x.team, x.gp])), rwNow = Object.fromEntries(conf.map(x => [x.team, x.rw]));
  const split = playoffSplit(conf.map(x => ({ team: x.team, div: x.div })), ptsNow, gpNow, rwNow);
  const gap = playoffGap(code, split, ptsNow);
  const inNow = split.inSet.has(code);
  const gapTxt = gap == null ? "" : inNow ? (gap === 0 ? "level on points with the first team out" : `${gap} point${gap === 1 ? "" : "s"} clear of the first team out`)
    : (gap === 0 ? "level on points with the last playoff spot, but out on tiebreaks" : `${-gap} point${gap === -1 ? "" : "s"} behind the last playoff spot`);
  if (line.length) {
    const lim = Math.max(20, Math.ceil(Math.max(...line.map(v => Math.abs(v ?? 0))) / 10) * 10);
    const X = i => (1000 * (i + 0.5) / total), Y = v => 100 - 100 * (v + lim) / (2 * lim);
    const pts = line.map((v, i) => `${X(i).toFixed(1)},${Y(v ?? 0).toFixed(2)}`);
    const area = `M${X(0).toFixed(1)},50L${pts.join("L")}L${X(line.length - 1).toFixed(1)},50Z`;
    const last = line[line.length - 1] ?? 0;
    html += `<div class="gl-sec"><div class="gl-h"><h3>Playoff line <span class="gl-gap ${last > 0 ? "pos" : last < 0 ? "neg" : ""}">${sgn(gap ?? last, 0) || "0"}</span></h3><span>${esc(gapTxt)}</span></div>
      <div class="gl-chart gl-pl"><div class="gl-plot"><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-label="Points above or below the playoff line after each game">
        <defs><clipPath id="gl-up"><rect x="0" y="0" width="1000" height="50"/></clipPath><clipPath id="gl-dn"><rect x="0" y="50" width="1000" height="50"/></clipPath></defs>
        <line class="gl-zero" x1="0" x2="1000" y1="50" y2="50" vector-effect="non-scaling-stroke"/>
        <path class="gl-area pos" d="${area}" clip-path="url(#gl-up)"/><path class="gl-area neg" d="${area}" clip-path="url(#gl-dn)"/>
        <polyline class="gl-ln" points="${pts.join(" ")}" vector-effect="non-scaling-stroke"/></svg>
        <span class="gl-end" style="left:${(X(line.length - 1) / 10).toFixed(2)}%;top:${Y(last).toFixed(2)}%"></span></div>
        <div class="gl-y">${[lim, lim / 2, 0, -lim / 2, -lim].map(v => `<span style="bottom:${50 + 50 * v / lim}%">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}</span>`).join("")}</div></div></div>`;
  }

  // ---- results and games left against every team, by division
  const vs = {};
  for (const g of gs) (vs[g.home === code ? g.away : g.home] ??= []).push(g);
  // The selected team's conference in the first column, its division on top.
  const confs = [...new Set(stRows.map(x => x.conf))].sort((a, b) => (b === me.conf) - (a === me.conf) || a.localeCompare(b));
  const divsOf = c => [...new Set(stRows.filter(x => x.conf === c).map(x => x.div))].sort((a, b) => (b === me.div) - (a === me.div) || a.localeCompare(b));
  const divBlock = d => {
    const teams = stRows.filter(x => x.div === d && x.team !== code).sort((a, b) => b.pts - a.pts || a.gp - b.gp);
    const rec = { w: 0, l: 0, o: 0 };
    const rows = teams.map(x => {
      const icons = (vs[x.team] || []).map(g => {
        const home = g.home === code;
        const r = g.final && g.as != null ? glResult(g, code) : null;
        const tip = `${dayFmt.format(g.dateObj)} ${home ? "vs" : "at"} ${x.team}${r ? `: ${r.us}-${r.them}${r.ot ? " " + r.ot : ""}` : ""}`;
        if (r) rec[r.res]++;
        return `<span class="gl-ic ${r ? r.res : "f"}" title="${esc(tip)}">${home ? GL_HOME : GL_AWAY}</span>`;
      }).join("");
      return `<div class="gl-vs"><span class="gl-tl">${teamLogo(x.team)}</span>${icons}</div>`;
    }).join("");
    return `<div class="gl-div"><div class="gl-dh"><b>${esc(d)}</b><span>${rec.w}-${rec.l}-${rec.o}</span></div>${rows}</div>`;
  };
  const divGrid = `<div class="gl-divs">${divsOf(confs[0]).map((d, i) => divBlock(d) + (divsOf(confs[1])[i] ? divBlock(divsOf(confs[1])[i]) : "")).join("")}</div>`;

  // ---- playoff picture
  const prow = (lab, c, cls = "") => {
    const x = st[c];
    return `<tr class="${c === code ? "me " : ""}${cls}"><td class="gl-lab">${lab}</td><td>${teamLogo(c)}</td><td class="gl-tc">${esc(c)}</td><td class="n">${x.gp}</td><td class="n">${x.pts}</td></tr>`;
  };
  let pic = `<table class="gl-pic"><thead><tr><th colspan="3">${esc(me.div)}</th><th class="n">GP</th><th class="n">PTS</th></tr></thead><tbody>`;
  (split.top[me.div] || []).forEach((c, i) => { pic += prow(`P${i + 1}`, c); });
  pic += `<tr class="gl-sp"><td colspan="5">Wild card</td></tr>`;
  split.wc.forEach((c, i) => { pic += prow(`WC${i + 1}`, c); });
  const outList = split.out.slice(0, 3);
  if (!inNow && !outList.includes(code)) outList.push(code);
  outList.forEach((c, i) => { pic += prow("", c, i === 0 ? "gl-cut" : ""); });
  pic += `</tbody></table>`;

  // ---- special teams
  const sum = rowsOf(S.data[S.season]?.teamsummary);
  const pctv = v => v == null ? null : v <= 1 ? 100 * v : v;
  const mySum = sum.find(r => r.team === code);
  const stRank = (k, desc) => { const m = Object.fromEntries(sum.map(r => [r.team, { v: pctv(r[k]) }])); return rankOf(m, code, "v", desc); };
  const stTile = (k, l) => mySum && mySum[k] != null
    ? `<div class="gl-st"><div class="k">${l}</div><div class="r">${ord(stRank(k, true))} of ${sum.length}</div><div class="v">${f1(pctv(mySum[k]))}<small>%</small></div></div>` : "";
  const special = mySum ? `<div class="gl-sts">${stTile("pp", "Power play")}${stTile("pk", "Penalty kill")}</div>` : "";

  // ---- team leaders
  const sk = rowsOf(S.data[S.season]?.leaders).filter(p => lastTeam(p.teams) === code);
  const pl = sk.slice().sort((a, b) => b.p - a.p || b.g - a.g)[0];
  const topG = sk.slice().sort((a, b) => b.g - a.g || b.p - a.p)[0];
  const gl = rowsOf(S.data[S.season]?.goalies).filter(r => r.team === code && r.sit === "all").sort((a, b) => b.toi - a.toi)[0];
  const lead = (id, k, name, v, sub) => `<div class="gl-ld">${glMug(id, code)}<div><div class="k">${k}</div><div class="nm">${playerBtn(glName(name), id)}</div><div class="s">${sub}</div></div><div class="v">${v}</div></div>`;
  let leaders = "";
  if (pl) leaders += lead(pl.id, "Points", pl.name, pl.p, `${pl.g} goals, ${pl.a} assists`);
  if (topG && topG.g) leaders += lead(topG.id, "Goals", topG.name, topG.g, `${topG.shots || 0} shots, ${topG.shots ? f1(100 * topG.g / topG.shots) : "0.0"}% shooting`);
  if (gl && gl.sa) leaders += lead(gl.id, "Save percentage", gl.name, f3(1 - gl.ga / gl.sa), `${gl.gp} games, ${f2(gl.toi ? 60 * gl.ga / gl.toi : null)} GAA`);

  // ---- next and last five
  const next = ahead.slice(0, 5).map(g => {
    const home = g.home === code, opp = home ? g.away : g.home;
    const when = g.live ? `<span class="chip live">Live ${home ? g.hs ?? "" : g.as ?? ""}-${home ? g.as ?? "" : g.hs ?? ""}</span>` : timeFmt.format(g.dateObj).replace(" ", "").toLowerCase();
    return `<div class="gl-nx"><span class="gl-wk">${glWkFmt.format(g.dateObj).toUpperCase()}</span><span class="gl-d">${glDFmt.format(g.dateObj)}</span><span class="gl-at">${home ? "vs" : "@"}</span><span class="gl-tl">${teamLogo(opp)}</span><span class="gl-tm">${when}</span></div>`;
  }).join("") || `<p class="empty">No games left.</p>`;
  const lastFive = fin.slice(-5).reverse().map(g => {
    const r = glResult(g, code);
    return `<div class="gl-ls" title="${esc(dayFmt.format(g.dateObj))} ${r.home ? "vs" : "at"} ${esc(r.opp)}"><span class="gl-tl">${teamLogo(r.opp)}</span><span class="gl-badge ${r.res}">${r.res === "o" ? "OT" : r.res.toUpperCase()}</span><span class="gl-sc">${r.us}-${r.them}</span><span class="gl-ot">${r.ot}</span></div>`;
  }).join("") || `<p class="empty">No games played yet.</p>`;

  html += `<div class="gl-grid">
    <div class="gl-sec gl-c1">${divGrid}</div>
    <div class="gl-sec gl-c2"><h3>Playoff picture</h3>${pic}${special}${leaders ? `<h3>Team leaders</h3>${leaders}` : ""}</div>
    <div class="gl-sec gl-c3"><div class="gl-h"><h3>Next 5</h3><span>Alberta time</span></div>${next}<h3>Last 5</h3>${lastFive}</div>
  </div>
  <footer class="gl-key"><span><i class="w"></i>Win</span><span><i class="l"></i>Loss</span><span><i class="o"></i>OT/SO loss</span><span><i class="f"></i>Still to play</span><span>Filled dot or house = home, ring or plane = away</span></footer>
  </section>`;
  return html;
};

function natNote() {
  return `<p class="note">Natural Stat Trick data (expected goals, shot shares, skater stats) isn't loading yet. The site owner needs to add the NST key as a repository secret named NST_KEY.</p>`;
}

const lastTeam = s => String(s || "").split(/[,/]/).map(x => x.trim()).filter(Boolean).pop() || "";

// Standings ---------------------------------------------------------------
V.standings = async () => {
  await Promise.all(["standings", "schedule"].map(f => load(S.season, f)));
  const st = S.data[S.season]?.standings;
  if (!st) return `<h2>Standings</h2><p class="empty">Standings aren't available for this season yet.</p>`;
  const games = seasonInfo().games;
  const rows = st.teams.map(t => {
    const left = games - t.gp;
    const ppg = t.gp ? t.pts / t.gp : 0;
    return {
      ppg,
      ...t, diff: t.gf - t.ga, left, maxPts: t.pts + 2 * left,
      pace: t.pct * 2 * games, proj: t.pts + ppg * left,
      p321: 3 * t.rw + 2 * (t.w - t.rw) + t.otl,
      gfpg: t.gp ? t.gf / t.gp : null, gapg: t.gp ? t.ga / t.gp : null,
    };
  });
  // "Pace for X points", as in the spreadsheet, but X is the second wild card's
  // projected points (points per game x season length) instead of 8th place's.
  // WC2: top three in each division are in; the rest ranked by points per game.
  const byPpg = (a, b) => b.ppg - a.ppg || b.rw - a.rw || b.row - a.row || b.diff - a.diff;
  const cut = {};
  for (const conf of new Set(rows.map(r => r.conf))) {
    const inConf = rows.filter(r => r.conf === conf && r.gp > 0);
    const top = new Set([...new Set(inConf.map(r => r.div))].flatMap(d => inConf.filter(r => r.div === d).sort(byPpg).slice(0, 3)));
    const wc2 = inConf.filter(r => !top.has(r)).sort(byPpg)[1];
    if (wc2) cut[conf] = { team: wc2.team, pts: wc2.ppg * games };
  }
  for (const r of rows) {
    const c = cut[r.conf];
    if (!c) continue;
    r.remain = c.pts - r.pts;                                   // Remaining points for X
    r.paceFor = r.left > 0 ? r.remain / r.left * games : null;  // Pace for X: full-season pace needed from here
  }
  const mine = rows.find(r => r.team === S.team);
  const group = ui("st-group", "division");
  const paceCols = conf => {
    const c = conf && cut[conf];
    const x = c ? f0(c.pts) : "WC2";
    return [
      { k: "paceFor", l: `Pace for ${x} Points`, f: f0, title: `Full-season points pace needed over the remaining games to reach the second wild card's projected ${x} points`,
        cls: v => v == null ? "" : v > 2 * games ? "neg" : v >= games * 130 / 84 ? "mid-txt" : v < games ? "pos" : "" },
      { k: "remain", l: `Remaining points for ${x} Pts`, f: f0, title: "Points still needed to reach the second wild card's projected points" },
    ];
  };
  const cols = [
    { k: "team", l: "Team", num: false, f: (v, r) => teamCell(r.team || v, true), v: r => r.name },
    { k: "gp", l: "GP" }, { k: "w", l: "W" }, { k: "l", l: "L" }, { k: "otl", l: "OTL" },
    { k: "pts", l: "PTS", f: v => `<b>${v}</b>` },
    { k: "pct", l: "P%", f: f3 },
    { k: "rw", l: "RW" }, { k: "row", l: "ROW" },
    { k: "gf", l: "GF" }, { k: "ga", l: "GA" },
    { k: "diff", l: "DIFF", f: v => sgn(v, 0), cls: v => signCls(v) },
    { k: "gfpg", l: "GF/GP", f: f2 }, { k: "gapg", l: "GA/GP", f: f2 },
    { k: "pace", l: "Pace", f: f0, title: "Points % over a full season" },
    { k: "maxPts", l: "Max", title: "Most points still possible" },
    { k: "p321", l: "3-2-1", title: "Points if regulation wins were worth 3 and OT/shootout wins 2" },
    { k: "home", l: "Home", num: false, nosort: true }, { k: "road", l: "Road", num: false, nosort: true },
    { k: "l10", l: "L10", num: false, nosort: true }, { k: "streak", l: "Strk", num: false, nosort: true },
  ];
  const rowCls = r => r.team === S.team ? "hl" : "";
  const byPts = (a, b) => b.pts - a.pts || a.gp - b.gp || b.rw - a.rw || b.row - a.row || b.diff - a.diff;
  let html = `<h2>Standings</h2><p class="lede">${seasonInfo().label} season, ${games} games. Tap a column to sort; it starts sorted by points. Standings date: ${esc(st.date)}.${liveNote()}</p>`;
  html += `<div class="controls">${seg("st-group", [["division", "Division"], ["conference", "Conference"], ["wildcard", "Wild card"], ["league", "League"]], group)}</div>`;
  const block = (title, list, id, cutAfter) => {
    const sorted = list.slice().sort(byPts);
    const confs = new Set(list.map(r => r.conf));
    const conf = confs.size === 1 ? [...confs][0] : null;
    const at = cols.findIndex(c => c.k === "pace") + 1;
    const blockCols = [...cols.slice(0, at), ...paceCols(conf), ...cols.slice(at)];
    const c = conf && cut[conf];
    const line = c ? `<p class="tag">Second wild card in the ${esc(conf)}: ${esc(team(c.team).name)}, projected ${f0(c.pts)} points.</p>` : "";
    // A rank column once sorted by something other than points (the order
    // already is the points ranking); not in wild card view, where it would
    // read as the playoff race.
    const ranked = group !== "wildcard" && S.sort[id] && S.sort[id].k !== "pts";
    return `<h3>${esc(title)}</h3>${line}` + table({ id, colKey: "standings", rank: ranked, rows: sorted, cols: blockCols, rowCls: (r, i) => [rowCls(r), cutAfter != null && i === cutAfter ? "sep" : ""].join(" ") });
  };
  // The selected team's conference comes first, and its division first within it.
  const myConf = mine?.conf, myDiv = mine?.div;
  const confs = [...new Set(rows.map(r => r.conf))].sort((a, b) => (b === myConf) - (a === myConf) || a.localeCompare(b));
  const divOrder = list => [...new Set(list.map(r => r.div))].sort((a, b) => {
    const ca = rows.find(r => r.div === a).conf, cb = rows.find(r => r.div === b).conf;
    return (cb === myConf) - (ca === myConf) || ca.localeCompare(cb) || (b === myDiv) - (a === myDiv) || a.localeCompare(b);
  });
  if (group === "league") {
    html += block("League", rows, "st-league");
  } else if (group === "conference") {
    for (const c of confs) html += block(`${c} Conference`, rows.filter(r => r.conf === c), `st-${c}`, 8);
  } else if (group === "wildcard") {
    for (const c of confs) {
      const inConf = rows.filter(r => r.conf === c);
      const divs = divOrder(inConf);
      const top = divs.flatMap(d => inConf.filter(r => r.div === d).sort(byPts).slice(0, 3));
      for (const d of divs) html += block(`${d} top three`, top.filter(r => r.div === d), `st-wc-${d}`);
      html += block(`${c} wild card`, inConf.filter(r => !top.includes(r)), `st-wc-${c}`, 2);
    }
  } else {
    const divs = divOrder(rows);
    for (const d of divs) html += block(d, rows.filter(r => r.div === d), `st-${d}`);
  }

  html += winsAboveSection(rows, divOrder(rows));
  return html;
};

/* Wins above league average P%: after each game a team moves by
   (points earned / 2) - league P%, so a win is about +0.44, an OT loss about
   -0.06 and a regulation loss about -0.56. Zero is a league-average team. */
function winsAbove(season) {
  return cached(`wa${season}`, () => {
    const fin = games(season).filter(g => g.final && g.as != null && g.hs != null).sort((a, b) => a.dateObj - b.dateObj);
    if (!fin.length) return null;
    const extra = fin.filter(g => g.ended === "OT" || g.ended === "SO").length;
    const avg = (2 * fin.length + extra) / (4 * fin.length);
    const path = {}, res = [];
    for (const g of fin) {
      const ot = g.ended === "OT" || g.ended === "SO";
      const homeWon = g.hs > g.as;
      for (const [me, opp, won] of [[g.home, g.away, homeWon], [g.away, g.home, !homeWon]]) {
        const pts = won ? 2 : ot ? 1 : 0, oppPts = won ? (ot ? 1 : 0) : 2;
        (path[me] ??= [0]).push(path[me].at(-1) + pts / 2 - avg);
        res.push({ me, opp, won, pts, oppPts });
      }
    }
    return { avg, path, res, otShare: extra / fin.length };
  });
}

const WA_COLOURS = ["#E4572E", "#2E86DE", "#E1A400", "#20A464", "#8E44AD", "#13A3B4", "#D63A8A", "#6B7B8C"];

function waChart(title, codes, wa, colour) {
  const W = 720, H = 400, L = 34, R = 46, T = 14, B = 28;
  const paths = codes.filter(c => wa.path[c]).map(c => ({ c, v: wa.path[c] }));
  if (!paths.length) return "";
  const maxGp = Math.max(...paths.map(p => p.v.length - 1));
  const xMax = Math.max(10, Math.ceil((maxGp + 2) / 5) * 5);
  const ext = Math.max(4, Math.ceil(Math.max(...paths.flatMap(p => p.v.map(Math.abs))) + 0.5));
  const x = i => L + i * (W - L - R) / xMax;
  const y = v => T + (ext - v) * (H - T - B) / (2 * ext);
  let svg = "";
  const yStep = ext > 12 ? 3 : ext > 6 ? 2 : 1;
  for (let v = -ext; v <= ext; v++) {
    if (v % yStep) continue;
    svg += `<line class="${v ? "gridline" : "zeroline"}" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v > 0 ? "+" + v : v}</text>`;
  }
  const xStep = xMax > 40 ? 10 : xMax > 20 ? 5 : 2;
  for (let i = 0; i <= xMax; i += xStep) {
    svg += `<line class="gridline faint" x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H - B}"/><text class="axis" x="${x(i)}" y="${H - 8}" text-anchor="middle">${i}</text>`;
  }
  svg += `<text class="axis" x="${W - R}" y="${y(0) - 5}" text-anchor="end">${f3(wa.avg)}</text>`;
  // selected team drawn last so it sits on top
  paths.sort((a, b) => (a.c === S.team) - (b.c === S.team));
  for (const p of paths) {
    const me = p.c === S.team, n = p.v.length - 1, end = p.v[n];
    const d = p.v.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
    svg += `<path class="wa-line${me ? " me" : ""}" d="${d}" stroke="${colour(p.c)}"><title>${esc(team(p.c).name)}: ${sgn(end, 1)} wins after ${n} games</title></path>`;
  }
  // Logos at each line's end, nudged apart so they don't sit on top of each other.
  const gap = 17;
  const labels = paths.map(p => ({ c: p.c, n: p.v.length - 1, py: y(p.v.at(-1)) })).sort((a, b) => a.py - b.py);
  for (let pass = 0; pass < 30; pass++) {
    let moved = false;
    for (let i = 1; i < labels.length; i++) {
      const a = labels[i - 1], b = labels[i];
      if (Math.abs(x(a.n) - x(b.n)) < 22 && b.py - a.py < gap) {
        const push = (gap - (b.py - a.py)) / 2;
        a.py -= push; b.py += push; moved = true;
      }
    }
    if (!moved) break;
  }
  for (const l of labels) {
    const me = l.c === S.team, r = me ? 13 : 9, src = v => `https://assets.nhle.com/logos/nhl/svg/${l.c}_${v}.svg`;
    svg += `<g transform="translate(${(x(l.n) + r + 3).toFixed(1)} ${l.py.toFixed(1)})"><title>${esc(team(l.c).name)}</title>`
      + `<circle r="${me ? r + 2 : 3}" fill="${me ? "var(--paper)" : colour(l.c)}" stroke="${me ? colour(l.c) : "none"}" stroke-width="2"/>`
      + ["light", "dark"].map(v => `<image class="lg-${v[0]}" href="${src(v)}" x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" onerror="this.remove()"/>`).join("")
      + `</g>`;
  }
  return `<h3>${esc(title)}</h3><div class="chart wa"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}: wins above league average">${svg}</svg>`;
}

// Head-to-head totals of one group of teams against another.
function waTally(label, mine, theirs, wa) {
  let w = 0, l = 0, pf = 0, pa = 0;
  for (const r of wa.res) {
    if (!mine.has(r.me) || !theirs.has(r.opp)) continue;
    r.won ? w++ : l++;
    pf += r.pts; pa += r.oppPts;
  }
  if (!w && !l) return "";
  return `<span class="wa-tally"><span>vs. ${esc(label)}</span><span>${w}-${l}</span><span class="${signCls(w - l)}">${sgn(w - l, 0) || "0"} W</span><span class="${signCls(pf - pa)}">${sgn(pf - pa, 0) || "0"} Pts</span></span>`;
}

function winsAboveSection(rows, divs) {
  const wa = winsAbove(S.season);
  if (!wa) return "";
  const all = rows.map(r => r.team);
  let html = `<h2 class="wa-head">Wins above league average</h2><p class="lede">Each line is a team's wins above or below the league-average points % (${f3(wa.avg)} this season), game by game. A win moves a team up about ${f2(1 - wa.avg)}, an overtime or shootout loss down about ${f2(wa.avg - 0.5)}, and a regulation loss down about ${f2(wa.avg)}, so a team at -5 needs roughly ${Math.ceil(5 / (1 - wa.avg))} straight wins to get back to zero. ${f0(wa.otShare * 100)}% of games so far have gone past regulation (normally 22 to 24%). Under each division: its record against the rest of its conference, the other conference and the league, with net wins and net points.</p>`;
  html += waChart("NHL", all, wa, c => team(c).c1) + `</div>`;
  const confOf = Object.fromEntries(rows.map(r => [r.team, r.conf]));
  for (const d of divs) {
    const inDiv = rows.filter(r => r.div === d).map(r => r.team).sort();
    const conf = confOf[inDiv[0]];
    const mine = new Set(inDiv);
    const sameConf = new Set(all.filter(c => confOf[c] === conf && !mine.has(c)));
    const otherConf = new Set(all.filter(c => confOf[c] !== conf));
    const rest = new Set(all.filter(c => !mine.has(c)));
    const otherDiv = rows.find(r => r.conf === conf && r.div !== d)?.div || "conference";
    const colour = c => WA_COLOURS[inDiv.indexOf(c) % WA_COLOURS.length];
    html += waChart(`${d} Division`, inDiv, wa, colour)
      + `<div class="legend wa-tallies">${waTally(otherDiv, mine, sameConf, wa)}${waTally(conf === "Eastern" ? "West" : "East", mine, otherConf, wa)}${waTally("NHL", mine, rest, wa)}</div></div>`;
  }
  return html;
}

// Magic number ---------------------------------------------------------------
/* Same logic as the spreadsheet's Magic Number tab, against every team in the
   chosen team's conference:
     Magic #   other team's max possible points - our points
     Status    "Ahead" when they've clinched finishing ahead of us, "Behind" when
               we've clinched finishing ahead of them. On an exact tie of max
               points, tiebreakers are regulation wins, then regulation + OT wins. */
V.magic = async () => {
  await load(S.season, "standings");
  const st = S.data[S.season]?.standings;
  if (!st) return `<h2>Magic number</h2><p class="empty">Standings aren't available for this season yet.</p>`;
  const games = seasonInfo().games;
  const all = st.teams.map(t => {
    const left = Math.max(0, games - t.gp);
    return { ...t, left, maxPts: t.pts + 2 * left, maxRw: t.rw + left, maxRow: t.row + left, ppg: t.gp ? t.pts / t.gp : 0 };
  });
  const focus = all.find(t => t.team === S.team);
  if (!focus) return `<h2>Magic number</h2><p class="empty">No standings for this team yet.</p>`;
  const conf = all.filter(t => t.conf === focus.conf);
  const pick = conf.some(t => t.team === ui("mg-team")) ? ui("mg-team") : S.team;
  const F = conf.find(t => t.team === pick);
  const nick = team(F.team).nick;

  const rows = conf.map(X => {
    const magic = X.maxPts - F.pts;
    let status = "";
    if (X.team === F.team) status = "self";
    else if (X.pts > F.maxPts) status = "ahead";            // they've clinched finishing ahead
    else if (F.pts > X.maxPts) status = "behind";           // we've clinched finishing ahead
    else if (magic === 0) {                                 // they can only tie us
      if (X.maxRw < F.rw) status = "behind";
      else if (X.maxRw > F.rw) status = "";
      else if (X.maxRow < F.row) status = "behind";
      else if (X.maxRow === F.row) status = "tiebreak3";
    }
    const tragic = F.maxPts - X.pts;                        // points we can still afford to give up to them
    return { ...X, magic, status, tragic };
  });
  // Conference rank by points per game, like the spreadsheet.
  const ranked = conf.slice().sort((a, b) => b.ppg - a.ppg);
  rows.forEach(r => { r.rank = 1 + ranked.filter(x => x.ppg > r.ppg).length; });

  const others = rows.filter(r => r.status !== "self");
  const behind = others.filter(r => r.status === "behind").length;
  const ahead = others.filter(r => r.status === "ahead").length;
  const spots = 8, size = conf.length;
  const clinched = behind >= size - spots;
  const eliminated = ahead >= spots;
  const leftToEliminate = Math.max(0, size - spots - behind);
  // Playoff magic number: points (ours gained plus theirs lost) to be sure of
  // finishing ahead of enough teams for a top-8 spot.
  const mags = others.map(r => r.status === "behind" ? 0 : r.magic + 1).sort((a, b) => a - b);
  const playoffMagic = clinched ? 0 : mags[size - spots - 1];
  const tragics = others.map(r => r.status === "ahead" ? 0 : r.tragic + 1).sort((a, b) => a - b);
  const tragicNumber = eliminated ? 0 : tragics[spots - 1];

  const tile = (k, v, r) => `<div class="tile"><div class="k">${k}</div><div class="v">${v}</div><div class="r">${r || "&nbsp;"}</div></div>`;
  let html = `<h2>${esc(nick)} magic number</h2>
    <p class="lede">The race in the ${esc(F.conf)} Conference, with ${games} games in the ${seasonInfo().label} season. A magic number is the combination of ${esc(nick)} points gained and the other team's points lost that guarantees finishing ahead of them.</p>`;
  html += `<div class="controls">${select("mg-team", "Magic number for", conf.slice().sort((a, b) => a.name.localeCompare(b.name)).map(t => [t.team, t.name]), F.team)}</div>`;
  html += `<div class="tiles">
    ${tile("Clinched a playoff spot?", clinched ? "Yes" : "No", clinched ? "Guaranteed a top-8 finish" : `${leftToEliminate} more team${leftToEliminate === 1 ? "" : "s"} to clinch ahead of`)}
    ${tile("Playoff magic number", clinched ? "Clinched" : (playoffMagic ?? ""), clinched ? "" : "Points gained plus rivals' points lost")}
    ${tile("Eliminated?", eliminated ? "Yes" : "No", `${ahead} team${ahead === 1 ? " has" : "s have"} clinched ahead`)}
    ${tile("Elimination number", eliminated ? "Out" : (tragicNumber ?? ""), eliminated ? "" : "Points lost plus rivals' points gained")}
    ${tile("Points", F.pts, `${F.gp} games played, ${F.left} left`)}
    ${tile("Most possible", F.maxPts, `Regulation wins ${F.rw}, RW + OT wins ${F.row}`)}
  </div>`;
  const statusText = r => ({
    self: "",
    ahead: `Clinched ahead of ${nick}`,
    behind: `${nick} clinched ahead`,
    tiebreak3: "Tied to the 3rd tiebreaker",
  })[r.status] ?? "Still possible";
  html += `<h3>Against each ${esc(F.conf)} team</h3>`;
  html += table({
    id: "magic", rows, sort: { k: "pts", dir: "desc" },
    rowCls: r => r.team === F.team ? "hl" : "",
    cols: [
      { k: "name", l: "Team", num: false, f: (v, r) => teamCell(r.team, true) },
      { k: "gp", l: "GP" }, { k: "left", l: "GR", title: "Games remaining" },
      { k: "pts", l: "PTS", f: v => `<b>${v}</b>` },
      { k: "rw", l: "RW" }, { k: "maxRw", l: "Max RW" },
      { k: "row", l: "ROW" }, { k: "maxRow", l: "Max ROW" },
      { k: "ppg", l: "PPG", f: f3 }, { k: "rank", l: "Conf rank", title: "By points per game" },
      { k: "maxPts", l: "Max PTS" },
      { k: "magic", l: "Magic #", f: (v, r) => r.status === "self" ? "" : r.status === "behind" ? "Clinched" : r.status === "ahead" ? "Out of reach" : String(v) },
      { k: "status", l: `vs ${nick}`, num: false, f: (v, r) => {
          const t = statusText(r);
          return r.status === "behind" ? `<span class="chip good">${esc(t)}</span>` : r.status === "ahead" ? `<span class="chip bad">${esc(t)}</span>` : r.status === "tiebreak3" ? `<span class="chip mid">${esc(t)}</span>` : `<span class="tag">${esc(t)}</span>`;
        } },
    ],
  });
  html += definitions([
    ["Magic #", `Other team's most possible points minus ${nick}'s points. When it reaches zero they can at best tie, and the regulation-wins tiebreaker decides it.`],
    ["Clinched ahead", `${nick} can't be caught by that team, even if they win every remaining game.`],
    ["Playoff magic number", `How many points (${nick} gained plus rivals lost) guarantee finishing ahead of enough teams for a top-8 spot. Like the table, it ignores tiebreakers beyond regulation wins.`],
    ["Elimination number", `How many points (${nick} lost plus rivals gained) before 8 teams are guaranteed to finish ahead.`],
    ["Max RW and Max ROW", "Regulation wins, and regulation plus overtime wins, if the team wins every remaining game in regulation. Used for tiebreakers."],
  ]);
  return html;
};

// Schedule -----------------------------------------------------------------
V.schedule = async () => {
  await Promise.all(["standings", "schedule", "teamgames"].map(f => load(S.season, f)));
  const st = standingsMap(S.data[S.season]?.standings);
  const tg = teamGames(S.season), tt = teamTotals(S.season);
  const sos = sosTable(S.season);
  const mine = games(S.season).filter(g => g.home === S.team || g.away === S.team);
  if (!mine.length) return `<h2>Schedule</h2><p class="empty">No schedule for this season yet.</p>`;
  const nextIdx = mine.findIndex(g => !g.final);
  const rows = mine.map((g, i) => {
    const home = g.home === S.team, opp = home ? g.away : g.home;
    let res = "";
    if (g.final) {
      const us = home ? g.hs : g.as, them = home ? g.as : g.hs;
      res = (us > them ? "W" : g.ended && g.ended !== "REG" ? "OTL" : "L") + ` ${us}-${them}` + (g.ended && g.ended !== "REG" ? ` (${g.ended})` : "");
    } else if (g.live) res = `Live ${home ? g.hs : g.as}-${home ? g.as : g.hs}`;
    const mineRow = tg[`${g.date}|${S.team}|5v5`];
    const share = (f, a) => mineRow && (mineRow[f] + mineRow[a]) ? 100 * mineRow[f] / (mineRow[f] + mineRow[a]) : null;
    const gx = share("xGF", "xGA");
    const played = g.final && gx != null;
    return {
      n: i + 1, g, opp, ha: home ? "H" : "A", res,
      xg: g.final && gx != null ? gx : tt[S.team]?.xgfp,
      oxg: g.final && gx != null ? 100 - gx : tt[opp]?.xgfp,
      fromGame: g.final && gx != null,
      opct: st[opp]?.pct, osos: sos[opp]?.all, oleft: sos[opp]?.left,
      cf: played ? share("CF", "CA") : tt[S.team]?.cfp,
      ocf: played ? 100 - share("CF", "CA") : tt[opp]?.cfp,
      scf: played ? share("SCF", "SCA") : tt[S.team]?.scfp,
      hd: played ? share("HDCF", "HDCA") : tt[S.team]?.hdcfp,
      ohd: played ? 100 - share("HDCF", "HDCA") : tt[opp]?.hdcfp,
      xgfor: played ? mineRow.xGF : null, xgagainst: played ? mineRow.xGA : null,
    };
  });
  const s = sos[S.team] || {};
  let html = `<h2>${esc(team(S.team).nick)} schedule</h2>`;
  html += `<div class="tiles">
    <div class="tile"><div class="k">Strength of schedule, full season</div><div class="v">${f3(s.all)}</div><div class="r">${s.allRank ? ord(s.allRank) + " hardest" : ""}</div></div>
    <div class="tile"><div class="k">Played so far</div><div class="v">${f3(s.played)}</div><div class="r">${s.playedRank ? ord(s.playedRank) + " hardest" : ""}</div></div>
    <div class="tile"><div class="k">Remaining</div><div class="v">${f3(s.left)}</div><div class="r">${s.leftRank ? ord(s.leftRank) + ` hardest, ${s.gamesLeft} games` : ""}</div></div>
  </div>`;
  html += `<p class="lede">Strength of schedule is the average points % of the opponents, using current standings. The Natural Stat Trick numbers are at 5v5: played games show that game, upcoming games show each team's season so far (in grey). Tap ▸ beside a played game for its box score. Use Columns to pick what you see.</p>`;
  html += table({
    id: "sched", rows,
    rowCls: (r, i) => r.n - 1 === nextIdx ? "next" : r.g.live ? "live" : "",
    cols: [
      { k: "n", l: "#", f: (v, r) => boxCaret(r.g, S.season) + v },
      { k: "date", l: "Date", num: false, v: r => r.g.start, f: (v, r) => dayFmt.format(r.g.dateObj) },
      { k: "time", l: "Time", num: false, nosort: true, f: (v, r) => r.g.final ? "" : timeFmt.format(r.g.dateObj) },
      { k: "opp", l: "Opp", num: false, f: v => teamCell(v) },
      { k: "ha", l: "H/A", num: false },
      { k: "res", l: "Result", num: false, f: (v, r) => r.g.final ? `<a href="${nstGameUrl(S.season, r.g.id)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v), cls: v => /^W/.test(v) ? "pos" : /^(L|OTL)/.test(v) ? "neg" : "" },
      { k: "xg", l: `${team(S.team).nick} xGF%`, f: (v, r) => v == null ? "" : `<span${r.fromGame ? "" : ' class="tag"'}>${f1(v)}</span>`, cls: (v, r) => r.fromGame ? shareCls(v) : "" },
      { k: "oxg", l: "Opp xGF%", f: (v, r) => v == null ? "" : `<span${r.fromGame ? "" : ' class="tag"'}>${f1(v)}</span>` },
      { k: "xgfor", l: "xGF", f: f2, title: "Expected goals for, 5v5" },
      { k: "xgagainst", l: "xGA", f: f2, title: "Expected goals against, 5v5" },
      { k: "cf", l: `${team(S.team).nick} CF%`, f: (v, r) => v == null ? "" : `<span${r.fromGame ? "" : ' class="tag"'}>${f1(v)}</span>`, cls: (v, r) => r.fromGame ? shareCls(v) : "", title: "Shot attempts share, 5v5" },
      { k: "ocf", l: "Opp CF%", f: (v, r) => v == null ? "" : `<span${r.fromGame ? "" : ' class="tag"'}>${f1(v)}</span>` },
      { k: "scf", l: `${team(S.team).nick} SCF%`, f: (v, r) => v == null ? "" : `<span${r.fromGame ? "" : ' class="tag"'}>${f1(v)}</span>`, cls: (v, r) => r.fromGame ? shareCls(v) : "", title: "Scoring chances share, 5v5" },
      { k: "hd", l: `${team(S.team).nick} HDCF%`, f: (v, r) => v == null ? "" : `<span${r.fromGame ? "" : ' class="tag"'}>${f1(v)}</span>`, cls: (v, r) => r.fromGame ? shareCls(v) : "", title: "High-danger chances share, 5v5" },
      { k: "ohd", l: "Opp HDCF%", f: (v, r) => v == null ? "" : `<span${r.fromGame ? "" : ' class="tag"'}>${f1(v)}</span>` },
      { k: "opct", l: "Opp P%", f: f3 },
      { k: "osos", l: "Opp SOS", f: f3, title: "Opponent's own full-season strength of schedule" },
      { k: "oleft", l: "Opp SOS left", f: f3, title: "Opponent's remaining strength of schedule" },
    ],
  });
  // league SOS
  html += `<h3>Strength of schedule, every team</h3>`;
  const all = Object.values(sos).map(x => ({ ...x, pct: st[x.team]?.pct, xg: tt[x.team]?.xgfp, name: team(x.team).name }));
  html += table({
    id: "sos", rows: all, sort: { k: "left", dir: "desc" }, rowCls: r => r.team === S.team ? "hl" : "",
    cols: [
      { k: "name", l: "Team", num: false, f: (v, r) => teamCell(r.team, true) },
      { k: "pct", l: "P%", f: f3 }, { k: "xg", l: "5v5 xGF%", f: f1, cls: shareCls },
      { k: "all", l: "SOS season", f: f3 }, { k: "played", l: "SOS played", f: f3 },
      { k: "left", l: "SOS left", f: f3 }, { k: "gamesLeft", l: "Games left" },
      { k: "leftRank", l: "Rank left", title: "1 = hardest remaining schedule", sort: "asc" },
    ],
  });
  return html;
};

// Recent games (always the current season) ---------------------------------
// The NHL's own feed can't be read from a browser on another site, but ESPN's
// scoreboard can, so the refresh button pulls today's (and last night's)
// scores from ESPN and patches them into the schedule we already have.
const ESPN_CODES = { LA: "LAK", NJ: "NJD", SJ: "SJS", TB: "TBL", UTAH: "UTA", MON: "MTL", WAS: "WSH" };
const liveDetail = {};   // game id -> "12:34 - 2nd", "End of 1st", ...
let scoresAt = null, scoresBusy = false, scoresErr = "";
let scoresTried = 0, scoresFails = 0, changedLast = 0;   // last attempt (ms), failures in a row

async function refreshScores(quiet = false) {
  const cur = S.manifest.current;
  const sched = S.data[cur]?.schedule;
  if (!sched || scoresBusy) return;
  scoresBusy = true; scoresTried = Date.now();
  const before = scoresErr;
  scoresErr = "";
  if (!quiet) render();
  try {
    const ymd = d => localISO(d).replace(/-/g, "");
    const now = new Date();
    const days = [new Date(now.getTime() - 864e5), now];
    const feeds = await Promise.all(days.map(d =>
      fetch(`https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard?dates=${ymd(d)}`, { cache: "no-store" })
        .then(r => { if (!r.ok) throw new Error(`ESPN ${r.status}`); return r.json(); })));
    const ix = Object.fromEntries(sched.cols.map((c, i) => [c, i]));
    const list = sched.games || sched.rows;
    let changed = 0;
    changedLast = 0;
    const newlyFinal = [];
    addedLive = 0;
    for (const ev of feeds.flatMap(f => f.events || [])) {
      const comp = ev.competitions?.[0];
      if (!comp) continue;
      const side = ha => comp.competitors.find(t => t.homeAway === ha);
      const code = t => { const a = t?.team?.abbreviation || ""; return ESPN_CODES[a] || a; };
      const away = code(side("away")), home = code(side("home"));
      const start = new Date(ev.date).getTime();
      const row = list.find(r => r[ix.away] === away && r[ix.home] === home && Math.abs(new Date(r[ix.start]).getTime() - start) < 12 * 36e5);
      if (!row) continue;
      const st = ev.status?.type || {};
      const snap = JSON.stringify([row[ix.state], row[ix.as], row[ix.hs], liveDetail[row[ix.id]]]);
      const as = Number(side("away")?.score), hs = Number(side("home")?.score);
      if (st.completed) {
        const per = ev.status.period || 3;
        const ended = /SO/.test(st.shortDetail || "") || per >= 5 ? "SO" : per > 3 ? "OT" : "REG";
        // Keep the NHL's own final if we already had it.
        if (!(row[ix.state] === "OFF" || row[ix.state] === "FINAL")) { row[ix.state] = "FINAL"; row[ix.ended] = ended; newlyFinal.push(row); }
        row[ix.as] = as; row[ix.hs] = hs;
        delete liveDetail[row[ix.id]];
      } else if (st.state === "in") {
        row[ix.state] = "LIVE"; row[ix.as] = as; row[ix.hs] = hs;
        liveDetail[row[ix.id]] = st.shortDetail || st.detail || "";
      } else continue;
      changed++;
      if (JSON.stringify([row[ix.state], row[ix.as], row[ix.hs], liveDetail[row[ix.id]]]) !== snap) changedLast++;
    }
    for (const k in memo) if (k.includes(String(cur))) delete memo[k];
    if (newlyFinal.length) addedLive = applyLiveFinals(cur, newlyFinal.map(r => Object.fromEntries(sched.cols.map((c, i) => [c, r[i]]))));
    scoresAt = new Date(); scoresFails = 0;
    if (!changed) scoresErr = "No games have started yet today.";
    else scoresErr = "";
  } catch (e) {
    console.error(e);
    scoresFails++;
    scoresErr = "Couldn't reach the live scores just now. Try again in a minute.";
  }
  scoresBusy = false;
  // Quiet background checks only redraw when something actually moved.
  if (quiet && !changedLast && scoresErr === before && !addedLive) return;
  if (S.view === "recent" || (addedLive && LIVE_VIEWS.has(S.view) && S.season === cur)) render();
}

/* Standings between builds: a game ESPN reports final that the last build
   didn't have yet is added to both teams' records here, in the browser, so the
   standings, playoff picture and magic numbers move as soon as a game ends.
   A team whose standings already count the game (its GP has caught up with
   its finished games) is left alone, so nothing is ever counted twice. */
const LIVE_VIEWS = new Set(["glance", "team", "standings", "magic", "schedule", "gamelog"]);
let liveFinals = 0, liveFinalsAt = null, addedLive = 0;
const liveApplied = new Set();
function applyLiveFinals(season, list) {
  const stData = S.data[season]?.standings;
  if (!stData) return;
  const st = standingsMap(stData);
  const fin = games(season).filter(g => g.final && g.as != null && g.hs != null);
  const rec = s => String(s || "0-0-0").split("-").map(Number);
  let n = 0;
  for (const g of list) {
    if (liveApplied.has(g.id)) continue;
    liveApplied.add(g.id);
    const ot = g.ended === "OT" || g.ended === "SO", hw = g.hs > g.as;
    let used = false;
    for (const [code, won, home, gf, ga] of [[g.home, hw, true, g.hs, g.as], [g.away, !hw, false, g.as, g.hs]]) {
      const t = st[code];
      if (!t) continue;
      const mine = fin.filter(x => x.home === code || x.away === code);
      if (t.gp >= mine.length) continue;   // the build already counted it
      used = true;
      t.gp++; t.gf += gf; t.ga += ga;
      if (won) { t.w++; t.pts += 2; if (g.ended !== "SO") t.row++; if (!ot) t.rw++; }
      else if (ot) { t.otl++; t.pts++; }
      else t.l++;
      t.pct = t.gp ? t.pts / (2 * t.gp) : 0;
      const k = home ? "home" : "road", r = rec(t[k]);
      r[won ? 0 : ot ? 2 : 1]++;
      t[k] = r.join("-");
      // Last 10 and streak straight from the finished games.
      const res = mine.sort((a, b) => a.dateObj - b.dateObj).map(x => {
        const us = x.home === code ? x.hs : x.as, them = x.home === code ? x.as : x.hs;
        return us > them ? "W" : (x.ended === "OT" || x.ended === "SO") ? "OT" : "L";
      });
      const l10 = res.slice(-10);
      t.l10 = `${l10.filter(x => x === "W").length}-${l10.filter(x => x === "L").length}-${l10.filter(x => x === "OT").length}`;
      let c = 0; const lastR = res[res.length - 1];
      for (let i = res.length - 1; i >= 0 && res[i] === lastR; i--) c++;
      t.streak = lastR ? lastR + c : t.streak;
    }
    if (used) n++;
  }
  if (n) {
    liveFinals += n; liveFinalsAt = new Date();
    for (const k in memo) if (k.includes(String(season))) delete memo[k];
  }
  return n;
}
const liveNote = () => liveFinals ? ` Includes ${liveFinals} game${liveFinals === 1 ? "" : "s"} that finished since the last site update (live from ESPN, checked ${timeFmt.format(liveFinalsAt)}).` : "";

// While the Recent tab is open and visible, re-check every 30 seconds whenever
// a game is live or should have started but isn't final yet.
function gamesInPlay() {
  const now = Date.now();
  return games(S.manifest.current).some(g => !g.final && (g.live || (g.dateObj.getTime() <= now && now - g.dateObj.getTime() < 6 * 36e5)));
}
function autoScores() {
  if (!(S.view === "recent" || LIVE_VIEWS.has(S.view)) || S.season !== S.manifest.current || document.hidden || scoresBusy) return;
  // Every attempt counts, good or bad, so a failing feed can't trigger a
  // redraw loop; after failures, wait longer (1, 2, 4... up to 5 minutes).
  const wait = scoresFails ? Math.min(3e5, 3e4 * 2 ** (scoresFails - 1)) : 25e3;
  if (Date.now() - scoresTried < wait) return;
  if (gamesInPlay()) refreshScores(true);
}
setInterval(autoScores, 30e3)?.unref?.();  // unref: lets the Node test harness exit
document.addEventListener("visibilitychange", autoScores);

document.addEventListener("click", e => {
  if (e.target.closest("[data-refresh-scores]")) refreshScores();
});

V.recent = async () => {
  const cur = S.manifest.current;
  await Promise.all(["standings", "schedule", "teamgames"].map(f => load(cur, f)));
  const gs = games(cur);
  if (!gs.length) return `<h2>Recent NHL games</h2><p class="empty">No games loaded yet.</p>`;
  const today = localISO(new Date());
  const addDays = (iso, n) => localISO(new Date(dateOnly(iso).getTime() + n * 864e5));
  const started = gs.some(g => g.date === today && (g.final || g.live));
  const upcoming = gs.filter(g => g.date >= (started ? addDays(today, 1) : today)).map(g => g.date).sort();
  const hi = upcoming[0] || today;
  const lo = addDays(today, -3);
  const win = gs.filter(g => g.date >= lo && g.date <= hi).sort((a, b) => b.date.localeCompare(a.date) || a.dateObj - b.dateObj);
  const tg = teamGames(cur), tt = teamTotals(cur);
  const share = (a, b) => a + b ? 100 * a / (a + b) : null;
  const rows = win.map(g => {
    const a = tg[`${g.date}|${g.away}|5v5`];
    const has = g.final && a && (a.CF + a.CA) > 0;
    const status = g.final ? `Final: ${g.away} ${g.as} - ${g.home} ${g.hs}${g.ended && g.ended !== "REG" ? ` (${g.ended})` : ""}`
      : g.live ? `Live: ${g.away} ${g.as ?? 0} - ${g.home} ${g.hs ?? 0}${liveDetail[g.id] ? ` (${liveDetail[g.id]})` : ""}` : "Upcoming";
    const pick = (k, side) => has ? (side === "a" ? share(a[k + "F"], a[k + "A"]) : 100 - share(a[k + "F"], a[k + "A"])) : tt[side === "a" ? g.away : g.home]?.[k.toLowerCase() + "fp"];
    return {
      g, status, has,
      axg: pick("xG", "a"), hxg: pick("xG", "h"),
      acf: pick("C", "a"), hcf: pick("C", "h"),
      ahd: pick("HDC", "a"), hhd: pick("HDC", "h"),
      xg: has ? `${f2(a.xGF)} - ${f2(a.xGA)}` : "",
    };
  });
  // NB: teamTotals keys are cfp/xgfp/hdcfp; map the pick() names onto them
  for (const r of rows) {
    if (!r.has) {
      const A = tt[r.g.away] || {}, H = tt[r.g.home] || {};
      Object.assign(r, { axg: A.xgfp, hxg: H.xgfp, acf: A.cfp, hcf: H.cfp, ahd: A.hdcfp, hhd: H.hdcfp });
    }
  }
  let html = `<h2>Recent NHL games</h2><p class="lede">The last three nights and the next night of games across the league. Once tonight's games start, tomorrow's appear too. Played games show that game's 5v5 numbers from Natural Stat Trick (tap ▸ for the box score, or the score to open the game on NST); upcoming and live games show each team's season so far. Times are Alberta time.</p>`;
  const stamp = (scoresAt ? `Scores updated ${timeFmt.format(scoresAt)}.` : `Scores as of the last site update (${timeFmt.format(new Date(S.manifest.generated))}).`)
    + (gamesInPlay() ? " Updating every 30 seconds while games are on." : "");
  setTimeout(autoScores, 0);
  html += `<div class="refresh-row"><button type="button" class="btn" data-refresh-scores="1"${scoresBusy ? " disabled" : ""}>${scoresBusy ? "Refreshing..." : "Refresh today's scores"}</button><span class="muted">${esc(stamp)}${scoresErr ? ` ${esc(scoresErr)}` : ""}</span></div>`;
  if (!S.manifest.nst) html += natNote();
  let lastDate = null;
  html += table({
    id: "recent", rows,
    rowCls: r => {
      const c = [];
      if (r.g.home === S.team || r.g.away === S.team) c.push("hl");
      if (r.g.live) c.push("live");
      if (lastDate && lastDate !== r.g.date) c.push("sep");
      lastDate = r.g.date;
      return c.join(" ");
    },
    cols: [
      { k: "date", l: "Date", num: false, nosort: true, f: (v, r) => boxCaret(r.g, cur) + dayFmt.format(dateOnly(r.g.date)) },
      { k: "time", l: "Time", num: false, nosort: true, f: (v, r) => timeFmt.format(r.g.dateObj) },
      { k: "away", l: "Away", num: false, nosort: true, f: (v, r) => teamCell(r.g.away) },
      { k: "home", l: "Home", num: false, nosort: true, f: (v, r) => teamCell(r.g.home) },
      { k: "status", l: "Score", num: false, nosort: true, f: (v, r) => r.g.final ? `<a href="${nstGameUrl(cur, r.g.id)}" target="_blank" rel="noopener">${esc(v)}</a>` : r.g.live ? `<span class="chip live">${esc(v)}</span>` : `<span class="tag">${esc(v)}</span>` },
      { k: "src", l: "Stats", num: false, nosort: true, f: (v, r) => r.has ? "This game" : `<span class="tag">Season</span>` },
      { k: "axg", l: "Away xGF%", nosort: true, f: f1, cls: (v, r) => r.has ? shareCls(v) : "" },
      { k: "hxg", l: "Home xGF%", nosort: true, f: f1, cls: (v, r) => r.has ? shareCls(v) : "" },
      { k: "acf", l: "Away CF%", nosort: true, f: f1 }, { k: "hcf", l: "Home CF%", nosort: true, f: f1 },
      { k: "ahd", l: "Away HDCF%", nosort: true, f: f1 }, { k: "hhd", l: "Home HDCF%", nosort: true, f: f1 },
      { k: "xg", l: "xG (away - home)", num: false, nosort: true },
    ],
  });
  return html;
};

// Box scores ---------------------------------------------------------------
// The build saves every finished game's box score in monthly files
// (data/<season>/box-YYYY-MM.json). A caret beside a finished game opens it in
// a row under the game; open ones stay open when the page redraws.
const openBoxes = new Set();     // "season|gameId"
const boxFiles = {};             // "season|month" -> promise of the file (or null)
function boxCaret(g, season) {
  if (!g || !g.final) return "";
  const open = openBoxes.has(`${season}|${g.id}`);
  return `<button type="button" class="box-btn${open ? " open" : ""}" data-box="${g.id}" data-season="${season}" data-date="${esc(g.date)}" aria-expanded="${open}" aria-label="Box score" title="Box score"></button>`;
}
function boxFile(season, month) {
  const key = `${season}|${month}`;
  if (!(key in boxFiles)) {
    const entry = S.manifest.seasons.find(s => s.code === season);
    boxFiles[key] = (entry?.box || []).includes(month)
      ? getJSON(`data/${season}/box-${month}.json?v=${encodeURIComponent(S.manifest.generated)}`).catch(() => { delete boxFiles[key]; return null; })
      : Promise.resolve(null);
  }
  return boxFiles[key];
}
function toggleBox(btn, forceOpen = false) {
  const tr = btn.closest("tr");
  const key = `${btn.dataset.season}|${btn.dataset.box}`;
  const next = tr.nextElementSibling;
  if (next?.classList.contains("box-row")) {
    if (forceOpen) return;
    next.remove(); openBoxes.delete(key);
    btn.classList.remove("open"); btn.setAttribute("aria-expanded", "false");
    return;
  }
  openBoxes.add(key);
  btn.classList.add("open"); btn.setAttribute("aria-expanded", "true");
  const row = document.createElement("tr");
  row.className = "box-row";
  const wrap = tr.closest(".tbl-wrap");
  row.innerHTML = `<td class="l box-cell" colspan="${tr.children.length}"><div class="box-inner" style="width:${Math.max(260, (wrap?.clientWidth || 340) - 2)}px"><p class="tag">Loading box score...</p></div></td>`;
  tr.after(row);
  const inner = row.querySelector(".box-inner");
  const season = Number(btn.dataset.season), id = btn.dataset.box;
  boxFile(season, btn.dataset.date.slice(0, 7)).then(file => {
    const b = file?.games?.[id];
    const g = games(season).find(x => String(x.id) === id);
    inner.innerHTML = b ? boxHTML(b, g) : `<p class="tag">No box score for this game yet. New games are added when the site updates (about every half hour).</p>${g ? `<p><a href="https://www.nhl.com/gamecenter/${id}" target="_blank" rel="noopener">NHL.com game page</a></p>` : ""}`;
  });
}
function restoreBoxes() {
  for (const btn of document.querySelectorAll("#view .box-btn.open")) toggleBox(btn, true);
}
document.addEventListener("click", e => {
  const btn = e.target.closest(".box-btn");
  if (!btn) return;
  e.stopPropagation();
  toggleBox(btn);
});

function boxHTML(b, g) {
  const A = b.a, H = b.h;
  const end = g?.ended && g.ended !== "REG" ? ` (${g.ended})` : "";
  const val = v => v == null ? "" : esc(v);
  let html = `<div class="box">`;
  html += `<div class="box-head"><strong>Final${esc(end)}: ${esc(A)} ${val(b.tot[0])} - ${esc(H)} ${val(b.tot[1])}</strong> <a href="https://www.nhl.com/gamecenter/${g?.id ?? ""}" target="_blank" rel="noopener">NHL.com</a></div>`;
  // Line score
  const per = b.ls || [];
  if (per.length) {
    const shotsKnown = per.some(p => p[3] != null);
    const head = `<tr><th class="l"></th>${per.map(p => `<th>${esc(p[0])}</th>`).join("")}<th>T</th>${shotsKnown ? "" : ""}</tr>`;
    const row = (code, gi, si, tot) => `<tr><td class="l">${teamCell(code)}</td>${per.map(p => `<td>${val(p[gi])}</td>`).join("")}<td><strong>${val(tot)}</strong></td></tr>`;
    html += `<div class="box-sec"><h5>Goals</h5><table class="data mini"><thead>${head}</thead><tbody>${row(A, 1, 3, b.tot[0])}${row(H, 2, 4, b.tot[1])}</tbody></table></div>`;
    if (shotsKnown) {
      const sp = per.filter(p => p[0] !== "SO");
      const sh = `<tr><th class="l"></th>${sp.map(p => `<th>${esc(p[0])}</th>`).join("")}<th>T</th></tr>`;
      const sr = (code, i, tot) => `<tr><td class="l">${teamCell(code)}</td>${sp.map(p => `<td>${val(p[i])}</td>`).join("")}<td><strong>${val(tot)}</strong></td></tr>`;
      html += `<div class="box-sec"><h5>Shots</h5><table class="data mini"><thead>${sh}</thead><tbody>${sr(A, 3, b.tot[2])}${sr(H, 4, b.tot[3])}</tbody></table></div>`;
    }
  }
  // Team stats
  const ts = [["Shots", b.tot[2], b.tot[3]], ...(b.ts || [])];
  html += `<div class="box-sec"><h5>Team stats</h5><table class="data mini ts"><thead><tr><th>${teamCell(A)}</th><th class="c"></th><th>${teamCell(H)}</th></tr></thead><tbody>${ts.map(([l, a, h]) => `<tr><td>${val(a)}</td><td class="c tag">${esc(l)}</td><td>${val(h)}</td></tr>`).join("")}</tbody></table></div>`;
  // Scoring summary
  html += `<div class="box-sec"><h5>Scoring</h5>`;
  if (!b.goals?.length) html += `<p class="tag">No goals.</p>`;
  let lastP = null;
  for (const [p, t, code, who, ast, tag, score] of b.goals || []) {
    if (p !== lastP) { html += `<div class="box-per">${esc(p)}</div>`; lastP = p; }
    html += `<div class="box-goal"><span class="tag">${esc(t)}</span> <span class="box-logo">${teamLogo(code)}</span><span><strong>${esc(who)}</strong>${tag ? ` <span class="chip">${esc(tag)}</span>` : ""}<br><span class="tag">${ast ? esc(ast) : "Unassisted"}</span></span><span class="box-score">${esc(score)}</span></div>`;
  }
  if (b.so?.length) {
    html += `<div class="box-per">Shootout</div>`;
    html += b.so.map(([code, who, scored]) => `<div class="box-goal"><span class="box-logo">${teamLogo(code)}</span><span>${esc(who)}</span><span class="${scored ? "pos" : "tag"}">${scored ? "Goal" : "No goal"}</span></div>`).join("");
  }
  html += `</div>`;
  if (b.stars?.length) html += `<div class="box-sec"><h5>Three stars</h5>${b.stars.map(([n, who, code, line]) => `<div class="box-goal"><span class="tag">${"★".repeat(n || 1)}</span><span class="box-logo">${teamLogo(code)}</span><span><strong>${esc(who)}</strong> <span class="tag">${esc(line)}</span></span></div>`).join("")}</div>`;
  if (b.pens?.length) html += `<details class="box-sec"><summary>Penalties (${b.pens.length})</summary>${b.pens.map(([p, t, code, who, desc, min]) => `<div class="box-goal"><span class="tag">${esc(p)} ${esc(t)}</span><span class="box-logo">${teamLogo(code)}</span><span>${esc(who)}<br><span class="tag">${esc(desc)}${min ? `, ${min} min` : ""}</span></span></div>`).join("")}</details>`;
  // Players
  for (const [code, sk, gl] of [[A, b.ska, b.gla], [H, b.skh, b.glh]]) {
    if (!sk?.length && !gl?.length) continue;
    html += `<details class="box-sec"><summary>${teamLogo(code)} ${esc(team(code).nick)} players</summary>`;
    const pm = v => v == null ? "" : v > 0 ? `+${v}` : String(v);
    html += `<div class="box-scroll"><table class="data mini"><thead><tr><th class="l">Skater</th><th>G</th><th>A</th><th>P</th><th>+/-</th><th>SOG</th><th>Hits</th><th>Blk</th><th>PIM</th><th>TOI</th></tr></thead><tbody>${(sk || []).map(p =>
      `<tr><td class="l">${esc(p[0])} <span class="tag">${esc(p[1])}</span></td><td>${val(p[2])}</td><td>${val(p[3])}</td><td>${p[4] ? `<strong>${p[4]}</strong>` : val(p[4])}</td><td class="${signCls(p[5])}">${pm(p[5])}</td><td>${val(p[6])}</td><td>${val(p[7])}</td><td>${val(p[8])}</td><td>${val(p[9])}</td><td>${val(p[10])}</td></tr>`).join("")}</tbody></table></div>`;
    if (gl?.length) html += `<div class="box-scroll"><table class="data mini"><thead><tr><th class="l">Goalie</th><th>SA</th><th>Saves</th><th>SV%</th><th>TOI</th><th>Dec</th></tr></thead><tbody>${gl.map(p =>
      `<tr><td class="l">${esc(p[0])}</td><td>${val(p[1])}</td><td>${val(p[2])}</td><td>${f3(p[3])}</td><td>${val(p[4])}</td><td>${p[5] === "O" ? "OTL" : val(p[5])}</td></tr>`).join("")}</tbody></table></div>`;
    html += `</details>`;
  }
  return html + `</div>`;
}

// Game log -----------------------------------------------------------------
function teamLog(season, code) {
  return cached(`log${season}${code}`, () => {
    const tg = teamGames(season);
    const sched = games(season).filter(g => (g.home === code || g.away === code) && g.final);
    const out = [];
    for (const g of sched) {
      const all = tg[`${g.date}|${code}|all`], five = tg[`${g.date}|${code}|5v5`];
      if (!all && !five) continue;
      const home = g.home === code;
      const us = home ? g.hs : g.as, them = home ? g.as : g.hs;
      const share = (r, a, b) => r && (r[a] + r[b]) ? 100 * r[a] / (r[a] + r[b]) : null;
      out.push({
        g, date: g.date, opp: home ? g.away : g.home, ha: home ? "H" : "A",
        res: (us > them ? "W" : g.ended && g.ended !== "REG" ? "OTL" : "L") + ` ${us}-${them}` + (g.ended && g.ended !== "REG" ? ` (${g.ended})` : ""),
        gf: all?.GF, ga: all?.GA, xgf: all?.xGF, xga: all?.xGA, xg: share(all, "xGF", "xGA"),
        xgf5: five?.xGF, xga5: five?.xGA, xg5: share(five, "xGF", "xGA"),
        cf5: share(five, "CF", "CA"),
        hdcf: all?.HDCF, hdca: all?.HDCA, hd: share(all, "HDCF", "HDCA"),
      });
    }
    out.forEach((r, i) => {
      const win = out.slice(Math.max(0, i - 4), i + 1);
      const f = win.reduce((a, x) => a + (x.xgf5 || 0), 0), a = win.reduce((s, x) => s + (x.xga5 || 0), 0);
      r.roll5 = f + a ? 100 * f / (f + a) : null;
    });
    return out;
  });
}

V.gamelog = async () => {
  await Promise.all(["schedule", "teamgames"].map(f => load(S.season, f)));
  const log = teamLog(S.season, S.team);
  const t = team(S.team);
  let html = `<h2>${esc(t.nick)} game log</h2><p class="lede">Every regular-season game from Natural Stat Trick. GF to xG% are all situations; the 5v5 columns are even strength without empty nets. The rolling column covers the last 5 games at 5v5. Tap ▸ for the box score, or a result to open NST's game page.</p>`;
  if (!S.manifest.nst) html += natNote();
  if (!log.length) return html + `<p class="empty">No games yet.</p>`;
  html += lineChart([
    { name: "5v5 xG% each game", color: "color-mix(in srgb, var(--accent) 45%, transparent)", values: log.map(g => g.xg5), width: 1.5, dots: true },
    { name: "Last 5 games", color: t.c1, values: log.map(g => g.roll5), width: 3.5 },
  ], { ref: 50, xLabels: log.map(g => g.opp) });
  const sum = k => log.reduce((a, r) => a + (r[k] || 0), 0);
  const share = (a, b) => a + b ? 100 * a / (a + b) : null;
  const total = {
    total: true, date: "", opp: "", ha: "", res: `${log.length} games`,
    gf: sum("gf"), ga: sum("ga"), xgf: sum("xgf"), xga: sum("xga"), xg: share(sum("xgf"), sum("xga")),
    xgf5: sum("xgf5"), xga5: sum("xga5"), xg5: share(sum("xgf5"), sum("xga5")),
    hdcf: sum("hdcf"), hdca: sum("hdca"), hd: share(sum("hdcf"), sum("hdca")),
  };
  const rows = [...log].reverse();
  html += `<h3>Games, newest first</h3>`;
  html += table({
    id: "gamelog", rows: [...rows, total], rowCls: r => r.total ? "total" : "",
    cols: [
      { k: "date", l: "Date", num: false, nosort: true, f: (v, r) => r.total ? "Season" : boxCaret(r.g, S.season) + dayFmt.format(dateOnly(v)) },
      { k: "opp", l: "Opp", num: false, nosort: true, f: (v, r) => r.total ? "" : `${r.ha === "A" ? "at " : ""}${teamCell(v)}` },
      { k: "res", l: "Result", num: false, nosort: true, f: (v, r) => r.total ? esc(v) : `<a href="${nstGameUrl(S.season, r.g.id)}" target="_blank" rel="noopener">${esc(v)}</a>`, cls: v => /^W/.test(v) ? "pos" : /^(L|OTL)/.test(v) ? "neg" : "" },
      { k: "gf", l: "GF", nosort: true, f: f0 }, { k: "ga", l: "GA", nosort: true, f: f0 },
      { k: "xgf", l: "xGF", nosort: true, f: f2 }, { k: "xga", l: "xGA", nosort: true, f: f2 },
      { k: "xg", l: "xG%", nosort: true, f: f1, cls: shareCls },
      { k: "xgf5", l: "5v5 xGF", nosort: true, f: f2 }, { k: "xga5", l: "5v5 xGA", nosort: true, f: f2 },
      { k: "xg5", l: "5v5 xG%", nosort: true, f: f1, cls: shareCls },
      { k: "roll5", l: "Rolling 5v5 xG%", nosort: true, f: f1, cls: shareCls },
      { k: "hdcf", l: "HDCF", nosort: true, f: f0 }, { k: "hdca", l: "HDCA", nosort: true, f: f0 },
      { k: "hd", l: "HDCF%", nosort: true, f: f1, cls: shareCls },
    ],
  });
  return html;
};

// Skaters ------------------------------------------------------------------
const normName = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");

function playerIndex(season) {
  return cached(`pidx${season}`, () => {
    const m = {};
    for (const p of rowsOf(S.data[season]?.leaders)) m[normName(p.name)] = p;
    return m;
  });
}

function playerBtn(name, id) {
  return `<button type="button" class="namebtn" data-player="${esc(name)}" data-pid="${esc(id ?? "")}">${esc(name)}</button>`;
}

document.addEventListener("click", e => {
  const b = e.target.closest("button[data-player]");
  if (b) openPlayer(b.dataset.player, b.dataset.pid, b.dataset.goalie === "1");
});

function openPlayer(name, pid, goalie) {
  const p = playerIndex(S.season)[normName(name)];
  const id = pid || p?.id || "";
  const slug = String(name).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const q = encodeURIComponent(name);
  const links = [
    id && ["NHL.com", "Bio, game log, career", `https://www.nhl.com/player/${id}`],
    ["HockeyDB", "Career stats, every league", `https://www.hockeydb.com/ihdb/stats/find_player.php?full_name=${q}`],
    ["PuckPedia", "Contract and cap hit", `https://puckpedia.com/player/${slug}`],
    id && ["MoneyPuck", "Expected goals, cards", `https://moneypuck.com/player.htm?p=${id}`],
    id && ["Natural Stat Trick", "Player report", `https://www.naturalstattrick.com/playerreport.php?fromseason=${S.season}&thruseason=${S.season}&playerid=${id}&sit=5v5&stype=2`],
    ["Elite Prospects", "Development path, junior and Europe", `https://www.eliteprospects.com/search/player?q=${q}`],
  ].filter(Boolean);
  let stat = "";
  if (p && !goalie) {
    stat = `<div class="statline">
      <div><b>${p.gp}</b><span>GP</span></div><div><b>${p.g}</b><span>Goals</span></div>
      <div><b>${p.a}</b><span>Assists</span></div><div><b>${p.p}</b><span>Points</span></div></div>`;
  }
  $("#player-sheet-body").innerHTML = `<h3>${esc(name)}</h3>
    <div class="tag">${esc(p ? `${p.pos} for ${lastTeam(p.teams)}` : "")} ${seasonInfo().label}</div>
    ${stat}
    <div class="links-grid">${links.map(([l, d, u]) => `<a href="${u}" target="_blank" rel="noopener">${l}<small>${d}</small></a>`).join("")}</div>
    ${id ? "" : `<p class="tag">No NHL player ID found, so the NHL.com, MoneyPuck and NST links are missing; the others use a name search.</p>`}`;
  const d = $("#player-sheet");
  if (d.showModal) d.showModal(); else d.setAttribute("open", "");
}

V.skaters = async () => {
  await Promise.all(["skaters", "leaders", "standings"].map(f => load(S.season, f)));
  const sit = ui("sk-sit", "5v5"), scope = ui("sk-scope", "team"), pos = ui("sk-pos", "all"), q = normName(ui("sk-q", ""));
  const minToi = scope === "all" ? Number(ui("sk-toi", 0)) || 0 : 0;
  const t = team(S.team);
  let html = `<h2>${scope === "team" ? esc(t.nick) + " skaters" : "All skaters"}: advanced stats</h2><p class="lede">Natural Stat Trick individual and on-ice stats. Tap a column to sort, or a name for that player's pages on NHL.com, HockeyDB, PuckPedia, MoneyPuck and more. Definitions are at the bottom.</p>`;
  html += `<div class="controls">
    ${seg("sk-scope", [["team", t.nick], ["all", "All teams"]], scope)}
    ${select("sk-sit", "Situation", [["5v5", "5 on 5"], ["all", "All situations"], ["ev", "Even strength"], ["pp", "Power play"], ["pk", "Penalty kill"]], sit)}
    ${select("sk-pos", "Position", [["all", "All"], ["F", "Forwards"], ["D", "Defence"]], pos)}
    ${scope === "all" ? numberInput("sk-toi", "Min TOI (minutes)", minToi) : ""}
    <label>Find a player<input type="search" data-ui-search="sk-q" value="${esc(ui("sk-q", ""))}" placeholder="Name"></label>
  </div>`;
  if (!S.manifest.nst) return html + natNote();
  const all = rowsOf(S.data[S.season]?.skaters).filter(r => r.sit === sit);
  if (!all.length) return html + `<p class="empty">No skater data for this season yet.</p>`;
  const pidx = playerIndex(S.season);
  let rows = all.filter(r => (scope === "all" || r.team.split(",").map(s => s.trim()).includes(S.team))
    && (pos === "all" || (pos === "D" ? r.pos === "D" : r.pos !== "D"))
    && (!q || normName(r.name).includes(q))
    && (r.toi ?? 0) >= minToi);
  rows = rows.map(r => ({ ...r, fin: r.g != null && r.ixg != null ? r.g - r.ixg : null, pid: pidx[normName(r.name)]?.id }));
  const cols = [
    { k: "name", l: "Player", num: false, f: (v, r) => playerBtn(v, r.pid) },
    ...(scope === "all" ? [{ k: "team", l: "Team", num: false }] : []),
    { k: "pos", l: "Pos", num: false }, { k: "gp", l: "GP" }, { k: "toi", l: "TOI", f: f1 },
    { k: "g", l: "G", f: f0 }, { k: "a", l: "A", f: f0 }, { k: "p", l: "P", f: f0 },
    { k: "ixg", l: "ixG", f: f2 }, { k: "fin", l: "G − ixG", f: v => sgn(v), cls: v => signCls(v, 0.5) },
    { k: "ihdcf", l: "iHDCF", f: f0 },
    { k: "cf", l: "CF%", f: f1, cls: shareCls }, { k: "xgf", l: "xGF%", f: f1, cls: shareCls },
    { k: "hdcf", l: "HDCF%", f: f1, cls: shareCls }, { k: "gfp", l: "GF%", f: f1, cls: shareCls },
    { k: "oish", l: "On-ice SH%", f: f1 }, { k: "oisv", l: "On-ice SV%", f: f1 },
    { k: "pdo", l: "PDO", f: f3 }, { k: "ozs", l: "OZS%", f: f1 },
  ];
  html += table({ id: `sk-${scope}`, colKey: "skaters", rank: true, rows, cols, sort: { k: "toi", dir: "desc" }, limit: scope === "all" ? 400 : null });
  html += definitions([
    ["TOI", "Minutes on the ice in the chosen situation."],
    ["ixG", "Individual expected goals: how many goals an average shooter would score from this player's own shots."],
    ["G − ixG", "Goals minus ixG. Positive means finishing above expected; big gaps usually shrink."],
    ["iHDCF", "The player's own high-danger chances (slot and crease)."],
    ["CF%", "Share of all shot attempts while he's on the ice."],
    ["xGF%", "Share of expected goals while he's on the ice; the best single measure of on-ice play."],
    ["HDCF%", "Share of high-danger chances while he's on the ice."],
    ["GF%", "Share of actual goals while he's on the ice; noisier than xGF%."],
    ["On-ice SH% and SV%", "His team's shooting and save percentages while he's on the ice."],
    ["PDO", "On-ice SH% plus SV%, where 1.000 is average. Far from 1.000 tends to come back."],
    ["OZS%", "Share of his offensive and defensive zone faceoff starts in the offensive zone."],
  ]);
  return html;
};

function definitions(list) {
  return `<h3>Definitions</h3><dl class="cols">${list.map(([k, v]) => `<div><dt><b>${esc(k)}</b></dt><dd style="margin:0 0 10px">${esc(v)}</dd></div>`).join("")}</dl>`;
}

// Goalies (league) ---------------------------------------------------------
// How current the MoneyPuck goalie data is, against the NHL's finished games.
const UPDATE_URL = "https://github.com/jaybeehan/NHLStats/actions/workflows/build.yml";
async function goalieFreshness(season) {
  if (season !== S.manifest.current) return "";
  await Promise.all(["goaliegames", "schedule"].map(f => load(season, f)));
  const logs = rowsOf(S.data[season]?.goaliegames);
  if (!logs.length) return "";
  const have = logs.reduce((m, r) => r.date > m ? r.date : m, "");
  const today = localISO(new Date());
  const played = games(season).filter(g => g.final && g.date < today).reduce((m, g) => g.date > m ? g.date : m, "");
  const through = `Goalie stats include games through ${dayFmt.format(dateOnly(have))}.`;
  const prov = new Set(logs.filter(r => r.prov).map(r => `${r.date}|${[r.team, r.opp].sort()}`)).size;
  const provNote = prov ? ` For the ${prov === 1 ? "latest game" : `latest ${prov} games`}, saves and goals come from the NHL for now; MoneyPuck's expected goals (xGA, GSAx, HD) and situation splits fill in once it posts them, usually within the day. Those games show "NHL only" in the game logs.` : "";
  if (!played || have >= played) return `<p class="tag">${through}${provNote}</p>`;
  const missing = new Set(games(season).filter(g => g.final && g.date > have && g.date < today).map(g => g.date)).size;
  return `<p class="note">${through}${provNote} ${missing === 1 ? `Games from ${dayFmt.format(dateOnly(played))} aren't` : `${missing} nights of games aren't`} in yet; the site rechecks every 20 minutes or so while anything is missing.
    Site owner: <a href="${UPDATE_URL}" target="_blank" rel="noopener">run an update now</a> (Run workflow on GitHub).</p>`;
}

// Season-summary-style rows for every goalie, added up from the game logs for
// games between two dates, both included; either end may be blank (MoneyPuck's
// season file has no dates). Expected goals only count MoneyPuck games, so
// NHL-only games don't skew GSAx.
const inRange = (d, from, to) => (!from || d >= from) && (!to || d <= to);
function goaliesBetween(season, from, to) {
  return cached(`gbetween${season}|${from}|${to}`, () => {
    const by = {};
    for (const r of rowsOf(S.data[season]?.goaliegames)) {
      if (!inRange(r.date, from, to)) continue;
      const k = `${r.id}|${r.sit}`;
      const t = (by[k] ??= { id: r.id, name: r.name, team: r.team, last: "", sit: r.sit, gp: 0, toi: 0, sa: 0, ga: 0, xga: 0, hdsa: 0, hdga: 0, hdxga: 0, xsa: 0, xga0: 0, xtoi: 0 });
      t.gp++;
      for (const f of ["toi", "sa", "ga", "xga", "hdsa", "hdga", "hdxga"]) t[f] += r[f] || 0;
      if (!r.prov) { t.xsa += r.sa || 0; t.xga0 += r.ga || 0; t.xtoi += r.toi || 0; }
      if (r.date >= t.last) { t.last = r.date; t.team = r.team; }
    }
    return Object.values(by);
  });
}

V.goalies = async () => {
  await Promise.all(["goalies", "goaliegames", "schedule"].map(f => load(S.season, f)));
  let from = ui("g-from", ""), to = ui("g-to", "");
  if (from && to && to < from) [from, to] = [to, from];
  const ranged = !!(from || to);
  const so = shutouts(S.season);
  const soRange = ranged ? [...so.keys].filter(k => inRange(k.split("|")[0], from, to)).reduce((m, k) => { const id = k.split("|")[1]; m[id] = (m[id] || 0) + 1; return m; }, {}) : so.byId;
  const qs = goalieStarts(S.season, from, to);
  const sit = ui("g-sit", "all"), minGp = Number(ui("g-gp", 1)) || 0, minMin = Number(ui("g-min", 0)) || 0;
  const dates = games(S.season).map(g => g.date).filter(Boolean).sort();
  let html = `<h2>NHL goalies</h2><p class="lede">Every goalie from MoneyPuck. GSAx is goals saved above expected: expected goals against minus goals against, so positive means better than an average goalie on the same shots. Tap a column heading to sort; the rank follows the sort. When sorting by GSAx/60, set a minimum of a few hundred minutes so short stints don't top the list.</p>
    <p class="lede">QS% is the share of a goalie's starts (40 minutes or more) that were quality starts: a save percentage at or above the NHL average this season (${f3(leagueSv(S.season))}), or at least .885 on 20 shots or fewer. RBS% is the share that were really bad starts, below .850. Both are judged on the whole game, whatever situation you pick.</p>`;
  html += `<div class="controls">
    ${select("g-sit", "Situation", [["all", "All"], ["5on5", "5 on 5"], ["4on5", "Penalty kill"], ["5on4", "Power play"], ["other", "Other"]], sit)}
    ${numberInput("g-gp", "Min games", minGp)}
    ${numberInput("g-min", "Min minutes", minMin)}
    ${dateInput("g-from", "From", from, dates[0], dates[dates.length - 1])}
    ${dateInput("g-to", "To", to, dates[0], dates[dates.length - 1])}
    ${ranged ? `<button type="button" class="btn ghost" data-clear="g-from,g-to">Whole season</button>` : ""}
  </div>`;
  html += await goalieFreshness(S.season);
  const span = !ranged ? "" : from && to ? `from ${dayFmt.format(dateOnly(from))} to ${dayFmt.format(dateOnly(to))}, both days included`
    : from ? `on or after ${dayFmt.format(dateOnly(from))}` : `on or before ${dayFmt.format(dateOnly(to))}`;
  if (ranged) html += `<p class="tag">Showing games ${span}, added up from each goalie's game log. GP, minutes and every stat count only those games; the team is the one he played for most recently.${sit === "other" ? " Game logs have no \"Other\" situation, so pick another one." : ""}</p>`;
  const data = ranged ? goaliesBetween(S.season, from, to) : rowsOf(S.data[S.season]?.goalies);
  if (!data.length) return html + `<p class="empty">${ranged ? "No goalie games in those dates." : "No goalie data for this season yet."}</p>`;
  // From game logs, xG stats use MoneyPuck games only (xsa/xga0/xtoi); the
  // season file has no NHL-only games, so its own totals are used as is.
  const xsa = r => r.xsa ?? r.sa, xga0 = r => r.xga0 ?? r.ga, xtoi = r => r.xtoi ?? r.toi;
  let rows = data.filter(r => r.sit === sit && r.gp >= minGp && r.toi >= minMin).map(r => ({
    ...r, gsax: r.xga - xga0(r), gsax60: xtoi(r) ? (r.xga - xga0(r)) / xtoi(r) * 60 : null,
    sv: r.sa ? 1 - r.ga / r.sa : null, xsv: xsa(r) ? 1 - r.xga / xsa(r) : null, hdgsax: (r.hdxga ?? 0) - (r.hdga ?? 0),
    so: soRange[r.id] || 0,
    starts: qs[r.id]?.starts || 0,
    qsPct: qs[r.id]?.starts ? qs[r.id].qs / qs[r.id].starts : null,
    rbsPct: qs[r.id]?.starts ? qs[r.id].rbs / qs[r.id].starts : null,
  }));
  html += table({
    id: "goalies", rows, sort: { k: "gsax", dir: "desc" }, rowCls: r => r.team === S.team ? "hl" : "",
    cols: [
      { k: "rank", l: "Rank", nosort: true, f: (v, r, i) => i + 1, title: "Position in the current sort" },
      { k: "name", l: "Goalie", num: false, f: (v, r) => `<button type="button" class="namebtn" data-player="${esc(v)}" data-pid="${r.id}" data-goalie="1">${esc(v)}</button>` },
      { k: "team", l: "Team", num: false, f: v => teamCell(v) },
      { k: "gp", l: "GP" }, { k: "toi", l: "Minutes", f: f0 }, { k: "sa", l: "Shots", f: f0 },
      { k: "ga", l: "GA", f: f0 }, { k: "xga", l: "xGA", f: f2 },
      { k: "gsax", l: "GSAx", f: v => sgn(v), cls: v => signCls(v) },
      { k: "gsax60", l: "GSAx/60", f: v => sgn(v), cls: v => signCls(v) },
      { k: "sv", l: "SV%", f: f3 }, { k: "xsv", l: "xSV%", f: f3 },
      { k: "starts", l: "Starts", title: "Appearances of 40 minutes or more (whole games, whatever situation is picked)" },
      { k: "qsPct", l: "QS%", f: pctCell, title: "Quality starts as a share of starts" },
      { k: "rbsPct", l: "RBS%", f: pctCell, title: "Really bad starts as a share of starts (lower is better)" },
      { k: "so", l: "SO", title: "Shutouts this season (whole games, whatever situation is picked)" },
      { k: "hdgsax", l: "HD GSAx", f: v => sgn(v), cls: v => signCls(v) },
    ],
  });
  return html;
};

// Shutouts, from the game logs: the goalie played his team's whole game (the
// only goalie it used), allowed no goals, and his team won. Shootout goals
// don't count, so a shootout win still counts as a shutout, as in the NHL's
// own stats. Keys are "date|goalie id".
function shutouts(season) {
  return cached(`so${season}`, () => {
    const rows = rowsOf(S.data[season]?.goaliegames).filter(r => r.sit === "all");
    const used = {};
    for (const r of rows) used[`${r.date}|${r.team}`] = (used[`${r.date}|${r.team}`] || 0) + 1;
    // Who won each team's game that day, from the schedule (when it's loaded).
    const won = {};
    for (const g of games(season)) {
      if (!g.final || g.as == null) continue;
      const d = g.date || String(g.start).slice(0, 10);
      won[`${d}|${g.home}`] = g.hs > g.as;
      won[`${d}|${g.away}`] = g.as > g.hs;
    }
    const keys = new Set(), byId = {}, byTeam = {};
    for (const r of rows) {
      const k = `${r.date}|${r.team}`;
      if (r.ga !== 0 || used[k] !== 1 || r.toi < 55 || won[k] === false) continue;
      keys.add(`${r.date}|${r.id}`);
      byId[r.id] = (byId[r.id] || 0) + 1;
      byTeam[`${r.team}|${r.id}`] = (byTeam[`${r.team}|${r.id}`] || 0) + 1;
    }
    return { keys, byId, byTeam };
  });
}

// Goalie log ---------------------------------------------------------------
function grade(g) { return g > 0.5 ? "Good" : g < -0.5 ? "Bad" : "Mid"; }

// League-average save % this season (all situations), for quality starts.
function leagueSv(season) {
  return cached(`lgsv${season}`, () => {
    let sa = 0, ga = 0;
    for (const r of rowsOf(S.data[season]?.goaliegames)) if (r.sit === "all") { sa += r.sa || 0; ga += r.ga || 0; }
    return sa ? 1 - ga / sa : 0.9;
  });
}
// Quality start: an appearance of 40+ minutes with SV% at or above the league
// average, or at least .885 on 20 shots or fewer. Really bad start: below .850.
function startGrade(r, lg) {
  if (!r || r.toi < 40 || !r.sa) return "";
  const p = 1 - r.ga / r.sa;
  if (p < 0.85) return "RBS";
  if (p >= lg || (r.sa <= 20 && p >= 0.885)) return "QS";
  return "start";
}

// Starts, quality starts and really bad starts for every goalie this season,
// keyed by goalie id (all teams he played for), from whole-game rows.
function goalieStarts(season, from = "", to = "") {
  return cached(`gs${season}|${from}|${to}`, () => {
    const lg = leagueSv(season), out = {};
    for (const r of rowsOf(S.data[season]?.goaliegames)) {
      if (r.sit !== "all" || !inRange(r.date, from, to)) continue;
      const g = startGrade(r, lg);
      if (!g) continue;
      const t = (out[r.id] ??= { starts: 0, qs: 0, rbs: 0 });
      t.starts++;
      if (g === "QS") t.qs++;
      if (g === "RBS") t.rbs++;
    }
    return out;
  });
}
const pctCell = v => v == null ? "" : Math.round(v * 100) + "%";

function goalieLog(season, code, sit) {
  const all = rowsOf(S.data[season]?.goaliegames);
  const lg = leagueSv(season);
  const so = shutouts(season);
  const whole = Object.fromEntries(all.filter(r => r.team === code && r.sit === "all").map(r => [`${r.date}|${r.id}`, r]));
  const rows = all.filter(r => r.team === code && r.sit === sit)
    .map(r => ({ ...r, gsax: r.prov ? null : r.xga - r.ga, qs: startGrade(whole[`${r.date}|${r.id}`], lg), so: so.keys.has(`${r.date}|${r.id}`) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  // GSAx needs MoneyPuck's expected goals, so NHL-only games (prov) are left
  // out of the GSAx grade, rolling average and running total until it posts them.
  const xg = list => list.filter(r => r.gsax != null);
  const avg5 = list => { const l = xg(list).slice(-5); return l.length ? l.reduce((a, x) => a + x.gsax, 0) / l.length : null; };
  const by = {};
  for (const r of rows) {
    const list = (by[r.name] ??= []);
    list.push(r);
    r.roll = r.gsax == null ? null : avg5(list);
    r.run = r.gsax == null ? null : xg(list).reduce((a, x) => a + x.gsax, 0);
    r.grade = r.gsax == null ? "" : grade(r.gsax);
    r.n = list.length;
  }
  const tally = Object.entries(by).map(([name, list]) => {
    const c = k => list.filter(r => r.grade === k).length;
    const q = k => list.filter(r => r.qs === k).length;
    const starts = list.filter(r => r.qs).length;
    const graded = xg(list).length;
    return {
      name, id: list[0].id, gp: list.length, good: c("Good"), mid: c("Mid"), bad: c("Bad"),
      starts, qsN: q("QS"), rbs: q("RBS"), qsPct: starts ? q("QS") / starts : null,
      so: list.filter(r => r.so).length,
      goodPct: graded ? c("Good") / graded : null, gsax: xg(list).reduce((a, r) => a + r.gsax, 0),
      roll: avg5(list),
    };
  }).sort((a, b) => b.gp - a.gp);
  if (tally.length > 1) {
    const all = rows;
    const c = k => all.filter(r => r.grade === k).length;
    const q = k => all.filter(r => r.qs === k).length;
    const starts = all.filter(r => r.qs).length;
    const graded = xg(all).length;
    tally.push({ name: "Team total", total: true, gp: all.length, good: c("Good"), mid: c("Mid"), bad: c("Bad"), goodPct: graded ? c("Good") / graded : null, gsax: xg(all).reduce((a, r) => a + r.gsax, 0),
      starts, qsN: q("QS"), rbs: q("RBS"), qsPct: starts ? q("QS") / starts : null, so: all.filter(r => r.so).length });
  }
  return { rows, by, tally, lg };
}

function goalieTallyTable(tally, id) {
  return table({
    id, rows: tally, rowCls: r => r.total ? "total" : "",
    cols: [
      { k: "name", l: "Goalie", num: false, nosort: true, f: (v, r) => r.total ? esc(v) : `<button type="button" class="namebtn" data-player="${esc(v)}" data-pid="${r.id}" data-goalie="1">${esc(v)}</button>` },
      { k: "gp", l: "GP", nosort: true },
      { k: "good", l: "Good", nosort: true, f: v => `<span class="chip good">${v}</span>` },
      { k: "mid", l: "Mid", nosort: true, f: v => `<span class="chip mid">${v}</span>` },
      { k: "bad", l: "Bad", nosort: true, f: v => `<span class="chip bad">${v}</span>` },
      { k: "goodPct", l: "Good %", nosort: true, f: v => v == null ? "" : Math.round(v * 100) + "%" },
      { k: "starts", l: "Starts", nosort: true, title: "Appearances of 40 minutes or more" },
      { k: "qsN", l: "QS", nosort: true, f: v => `<span class="chip good">${v ?? 0}</span>`, title: "Quality starts" },
      { k: "rbs", l: "RBS", nosort: true, f: v => `<span class="chip bad">${v ?? 0}</span>`, title: "Really bad starts" },
      { k: "qsPct", l: "QS %", nosort: true, f: v => v == null ? "" : Math.round(v * 100) + "%" },
      { k: "so", l: "SO", nosort: true, title: "Shutouts" },
      { k: "gsax", l: "Season GSAx", nosort: true, f: v => sgn(v), cls: v => signCls(v) },
      { k: "roll", l: "Last-5 avg", nosort: true, f: v => sgn(v), cls: v => signCls(v) },
    ],
  });
}

// Season totals for each goalie in the chosen situation, plus a team total.
function goalieSeasonTable(season, code, sit) {
  const all = rowsOf(S.data[season]?.goaliegames).filter(r => r.team === code && r.sit === sit);
  if (!all.length) return `<p class="empty">No goalie games in this situation yet.</p>`;
  const so = shutouts(season).keys;
  const sum = (list, name, total) => {
    const t = { toi: 0, sa: 0, ga: 0, xga: 0, hdsa: 0, hdga: 0, hdxga: 0 };
    for (const r of list) for (const k in t) t[k] += r[k] || 0;
    // Expected-goals stats only over MoneyPuck games (NHL-only games have no xG yet).
    const x = { toi: 0, sa: 0, ga: 0 };
    for (const r of list) if (!r.prov) for (const k in x) x[k] += r[k] || 0;
    return {
      name, total, id: list[0].id, gp: list.length, ...t,
      so: list.filter(r => so.has(`${r.date}|${r.id}`)).length,
      svp: t.sa ? 1 - t.ga / t.sa : null, gaa: t.toi ? t.ga * 60 / t.toi : null,
      xsv: x.sa ? 1 - t.xga / x.sa : null, gsax: t.xga - x.ga, gsax60: x.toi ? (t.xga - x.ga) * 60 / x.toi : null,
      hdsv: t.hdsa ? 1 - t.hdga / t.hdsa : null,
    };
  };
  const names = [...new Set(all.map(r => r.name))];
  const rows = names.map(n => sum(all.filter(r => r.name === n), n, false));
  const total = names.length > 1 ? [sum(all, "Team total", true)] : [];
  total.forEach(t => { t.gp = new Set(all.map(r => r.date)).size; });
  return table({
    id: "gl-season", colKey: "goalieseason", rows, sort: { k: "toi", dir: "desc" },
    cols: [
      { k: "name", l: "Goalie", num: false, f: (v, r) => r.total ? esc(v) : `<button type="button" class="namebtn" data-player="${esc(v)}" data-pid="${r.id}" data-goalie="1">${esc(v)}</button>` },
      { k: "gp", l: "GP" }, { k: "toi", l: "Min", f: f0 },
      { k: "sa", l: "Shots", f: f0 }, { k: "ga", l: "GA", f: f0 },
      { k: "svp", l: "SV%", f: f3 },
      { k: "so", l: "SO", title: "Shutouts (whole games, whatever situation is picked)" },
      { k: "gaa", l: "GAA", f: f2, title: "Goals against per 60 minutes in this situation" },
      { k: "xga", l: "xGA", f: f2 }, { k: "xsv", l: "xSV%", f: f3, title: "Save % an average goalie would post on the same shots" },
      { k: "gsax", l: "GSAx", f: v => sgn(v), cls: v => signCls(v) },
      { k: "gsax60", l: "GSAx/60", f: v => sgn(v), cls: v => signCls(v) },
      { k: "hdsa", l: "HD shots", f: f0 }, { k: "hdsv", l: "HD SV%", f: f3 },
    ],
  }) + (total.length ? totalRowNote(total[0]) : "");
}

// The team total sits under the sortable table so sorting never moves it.
function totalRowNote(t) {
  return `<p class="tag" style="margin-top:6px">Team total: ${f0(t.toi)} minutes, ${f0(t.sa)} shots, ${f0(t.ga)} goals against,
    SV% ${f3(t.svp)}, ${t.so} shutout${t.so === 1 ? "" : "s"}, GAA ${f2(t.gaa)}, xSV% ${f3(t.xsv)}, GSAx ${sgn(t.gsax)} (${sgn(t.gsax60)} per 60).</p>`;
}

V.goalielog = async () => {
  await load(S.season, "goaliegames");
  const sit = ui("gl-sit", "all");
  const t = team(S.team);
  const log = goalieLog(S.season, S.team, sit);
  const who = ui("gl-who", "All");
  let html = `<h2>${esc(t.nick)} goalies</h2><p class="lede">Every game from MoneyPuck. A start is Good when GSAx is above +0.5, Bad when below −0.5, and Mid in between. The rolling column averages GSAx over that goalie's last 5 games.</p>
    <p class="lede">Quality starts are the standard measure: a start (40 minutes or more) with a save percentage at or above the NHL average this season (${f3(log.lg)}), or at least .885 on 20 shots or fewer. A really bad start is below .850. A shutout is a win where the goalie played the whole game and allowed no goals (shootout goals don't count). All three are judged on the whole game, whatever situation you pick.</p>`;
  html += `<div class="controls">
    ${select("gl-sit", "Situation", [["all", "All"], ["5on5", "5 on 5"], ["4on5", "Penalty kill"], ["5on4", "Power play"]], sit)}
    ${select("gl-who", "Goalie", [["All", "All"], ...Object.keys(log.by).map(n => [n, n])], who)}
  </div>`;
  html += await goalieFreshness(S.season);
  if (!log.rows.length) return html + `<p class="empty">No goalie games for this team and season yet.</p>`;
  const sitName = { all: "all situations", "5on5": "5 on 5", "4on5": "on the penalty kill", "5on4": "on the power play" }[sit];
  html += `<h3>Season stats, ${sitName}</h3>` + goalieSeasonTable(S.season, S.team, sit);
  html += `<h3>Start quality</h3>` + goalieTallyTable(log.tally, "gl-tally");

  const names = Object.keys(log.by);
  const palette = [t.c1, "#2E6FD8", "#1F8A55", "#9B59B6", "#E0A100"];
  const maxN = Math.max(...names.map(n => log.by[n].length));
  html += `<h3>Rolling 5-game GSAx by appearance</h3>`;
  html += lineChart(names.map((n, i) => ({
    name: n, color: palette[i % palette.length], width: 3, dots: true,
    values: Array.from({ length: maxN }, (_, k) => log.by[n][k]?.roll ?? null),
  })), { ref: 0, fmt: v => sgn(v, 1), xLabels: Array.from({ length: maxN }, (_, k) => k + 1) });

  const rows = log.rows.filter(r => who === "All" || r.name === who).slice().reverse();
  html += `<h3>Games, newest first</h3>`;
  html += table({
    id: "glog", rows,
    cols: [
      { k: "date", l: "Date", num: false, f: v => dayFmt.format(dateOnly(v)) },
      { k: "name", l: "Goalie", num: false },
      { k: "opp", l: "Opp", num: false, f: (v, r) => `${r.ha === "A" ? "at " : ""}${teamCell(v)}` },
      { k: "toi", l: "Min", f: f0 }, { k: "sa", l: "Shots", f: f0 }, { k: "ga", l: "GA", f: f0 },
      { k: "xga", l: "xGA", f: f2 },
      { k: "gsax", l: "GSAx", f: v => sgn(v), cls: v => signCls(v) },
      { k: "grade", l: "Start", num: false, f: (v, r) => r.prov ? `<span class="chip mid" title="Saves and goals from the NHL; MoneyPuck's expected goals come later">NHL only</span>` : `<span class="chip ${v.toLowerCase()}">${v}</span>` },
      { k: "qs", l: "QS", num: false, f: v => v === "QS" ? `<span class="chip good">Quality</span>` : v === "RBS" ? `<span class="chip bad">Really bad</span>` : "", title: "Quality start / really bad start" },
      { k: "so", l: "SO", num: false, f: v => v ? `<span class="chip good">Shutout</span>` : "", title: "Shutout" },
      { k: "roll", l: "Rolling 5", f: v => sgn(v), cls: v => signCls(v) },
      { k: "run", l: "Season GSAx", f: v => sgn(v), cls: v => signCls(v) },
      { k: "sv", l: "SV%", v: r => r.sa ? 1 - r.ga / r.sa : null, f: f3 },
      { k: "xsv", l: "xSV%", v: r => r.sa && r.xga != null ? 1 - r.xga / r.sa : null, f: f3 },
      { k: "hdsa", l: "HD shots", f: f0 },
      { k: "hdg", l: "HD GSAx", v: r => r.prov ? null : (r.hdxga ?? 0) - (r.hdga ?? 0), f: v => sgn(v), cls: v => signCls(v) },
    ],
  });
  return html;
};

// Scoring leaders ------------------------------------------------------------
V.leaders = async () => {
  await Promise.all(["leaders", "standings"].map(f => load(S.season, f)));
  const scope = ui("ld-scope", "all"), pos = ui("ld-pos", "all");
  const st = standingsMap(S.data[S.season]?.standings);
  const games = seasonInfo().games;
  let html = `<h2>Skaters: basic stats</h2><p class="lede">NHL scoring totals. Projections add each player's per-game rate over the games his team has left, so time missed through injury isn't projected back in.</p>`;
  html += `<div class="controls">
    ${seg("ld-scope", [["all", "League"], ["team", team(S.team).nick]], scope)}
    ${select("ld-pos", "Position", [["all", "All"], ["F", "Forwards"], ["D", "Defence"]], pos)}
  </div>`;
  let rows = rowsOf(S.data[S.season]?.leaders);
  if (!rows.length) return html + `<p class="empty">No scoring data yet.</p>`;
  rows = rows.filter(p => (scope === "all" || lastTeam(p.teams) === S.team) && (pos === "all" || (pos === "D" ? p.pos === "D" : p.pos !== "D")))
    .map(p => {
      const tm = st[lastTeam(p.teams)];
      const left = tm ? Math.max(0, games - tm.gp) : 0;
      const rate = k => p.gp ? p[k] / p.gp : 0;
      return { ...p, team: lastTeam(p.teams), left, ppg: p.gp ? p.p / p.gp : null, pg: p.g + rate("g") * left, pa: p.a + rate("a") * left, pp: p.p + rate("p") * left };
    });
  html += table({
    id: `ld-${scope}`, colKey: "leaders", rank: true, rows, sort: { k: "p", dir: "desc" }, limit: scope === "all" ? 150 : null,
    rowCls: r => r.team === S.team ? "hl" : "",
    cols: [
      { k: "name", l: "Player", num: false, f: (v, r) => playerBtn(v, r.id) },
      { k: "team", l: "Team", num: false, f: v => teamCell(v) }, { k: "pos", l: "Pos", num: false },
      { k: "gp", l: "GP" }, { k: "g", l: "G" }, { k: "a", l: "A" }, { k: "p", l: "P", f: v => `<b>${v}</b>` },
      { k: "ppg", l: "P/GP", f: f2 }, { k: "pm", l: "+/-", f: v => sgn(v, 0), cls: v => signCls(v) },
      { k: "ppp", l: "PPP" }, { k: "shots", l: "Shots" }, { k: "toi", l: "TOI/GP", f: f1 },
      { k: "left", l: "Team games left" },
      { k: "pg", l: "Proj G", f: f0 }, { k: "pa", l: "Proj A", f: f0 }, { k: "pp", l: "Proj P", f: v => `<b>${f0(v)}</b>` },
    ],
  });
  return html;
};

// Team stats ----------------------------------------------------------------
V.advanced = async () => {
  await Promise.all(["teamgames", "standings", "teamsummary"].map(f => load(S.season, f)));
  const nick = team(S.team).nick;
  let html = `<h2>Team stats</h2><p class="lede">Every team's season: goals and special teams from the NHL, shot and chance shares added up from Natural Stat Trick game data. Tap a column to sort; use Columns to choose what you see.</p>`;

  // ---- goals and special teams
  const st = standingsMap(S.data[S.season]?.standings);
  const sum = Object.fromEntries(rowsOf(S.data[S.season]?.teamsummary).map(r => [r.team, r]));
  const pp = teamTotals(S.season, "pp"), pk = teamTotals(S.season, "pk");
  const per60 = (v, toi) => v != null && toi ? 60 * v / toi : null;
  const pctv = v => v == null ? null : v <= 1 ? 100 * v : v;   // NHL API gives 0.25 for 25%
  const goals = Object.values(st).map(t => {
    const sm = sum[t.team] || {}, p = pp[t.team] || {}, k = pk[t.team] || {};
    return {
      team: t.team, name: team(t.team).name, gp: t.gp, gf: t.gf, ga: t.ga, diff: t.gf - t.ga,
      gfpg: t.gp ? t.gf / t.gp : null, gapg: t.gp ? t.ga / t.gp : null,
      pp: pctv(sm.pp), pk: pctv(sm.pk), ppnet: pctv(sm.ppnet), pknet: pctv(sm.pknet),
      st: sm.pp != null && sm.pk != null ? pctv(sm.pp) + pctv(sm.pk) : null,
      sfpg: sm.sfpg, sapg: sm.sapg, fo: pctv(sm.fo),
      ppgf60: per60(p.GF, p.TOI), ppxgf60: per60(p.xGF, p.TOI), pptoi: t.gp && p.TOI ? p.TOI / t.gp : null,
      pkga60: per60(k.GA, k.TOI), pkxga60: per60(k.xGA, k.TOI), pktoi: t.gp && k.TOI ? k.TOI / t.gp : null,
    };
  });
  const gmap = Object.fromEntries(goals.map(g => [g.team, g]));
  const me = gmap[S.team];
  if (me) {
    const tile = (k, key, fmt, desc = true, suffix = "") => {
      const r = rankOf(gmap, S.team, key, desc);
      return `<div class="tile"><div class="k">${k}</div><div class="v">${me[key] == null ? "" : fmt(me[key]) + suffix}</div><div class="r">${r ? ord(r) + " in the NHL" : "&nbsp;"}</div></div>`;
    };
    html += `<h3>${esc(nick)} goals and special teams</h3><div class="tiles">
      ${tile("Goals for per game", "gfpg", f2)}${tile("Goals against per game", "gapg", f2, false)}
      ${tile("Goal differential", "diff", v => sgn(v, 0))}
      ${tile("Power play", "pp", f1, true, "%")}${tile("Penalty kill", "pk", f1, true, "%")}
      ${tile("Special teams index", "st", f1, true, "")}
      ${tile("Power play xGF per 60", "ppxgf60", f2)}${tile("Penalty kill xGA per 60", "pkxga60", f2, false)}
    </div>`;
  }
  html += `<h3>Goals and special teams, every team</h3>`;
  html += table({
    id: "goals", colKey: "teamgoals", rank: true, rows: goals, sort: { k: "diff", dir: "desc" }, rowCls: r => r.team === S.team ? "hl" : "",
    cols: [
      { k: "name", l: "Team", num: false, f: (v, r) => teamCell(r.team, true) },
      { k: "gp", l: "GP" }, { k: "gf", l: "GF" }, { k: "ga", l: "GA" },
      { k: "diff", l: "DIFF", f: v => sgn(v, 0), cls: v => signCls(v) },
      { k: "gfpg", l: "GF/GP", f: f2 }, { k: "gapg", l: "GA/GP", f: f2, asc: true },
      { k: "pp", l: "PP%", f: f1 }, { k: "pk", l: "PK%", f: f1 },
      { k: "st", l: "PP% + PK%", f: f1, cls: v => v == null ? "" : v > 100 ? "pos" : v < 100 ? "neg" : "", title: "Special teams index: above 100 is better than average" },
      { k: "ppnet", l: "PP net%", f: f1, title: "Power play % after subtracting shorthanded goals allowed" },
      { k: "pknet", l: "PK net%", f: f1, title: "Penalty kill % after adding shorthanded goals scored" },
      { k: "pptoi", l: "PP min/GP", f: f2, title: "Power play minutes per game" },
      { k: "ppgf60", l: "PP GF/60", f: f2 }, { k: "ppxgf60", l: "PP xGF/60", f: f2 },
      { k: "pktoi", l: "PK min/GP", f: f2, title: "Penalty kill minutes per game" },
      { k: "pkga60", l: "PK GA/60", f: f2 }, { k: "pkxga60", l: "PK xGA/60", f: f2 },
      { k: "sfpg", l: "Shots/GP", f: f1 }, { k: "sapg", l: "Shots against/GP", f: f1 },
      { k: "fo", l: "Faceoff %", f: f1 },
    ],
  });

  // ---- shot and chance shares by situation
  const sit = ui("adv-sit", "5v5");
  const tt = teamTotals(S.season, sit);
  html += `<h3>Shot and chance shares</h3>`;
  html += `<div class="controls">${seg("adv-sit", [["5v5", "5 on 5"], ["all", "All situations"], ["pp", "Power play"], ["pk", "Penalty kill"]], sit)}</div>`;
  if (!S.manifest.nst) return html + natNote();
  const rows = Object.values(tt).map(r => ({
    ...r, name: team(r.team).name,
    cf60: per60(r.CF, r.TOI), ca60: per60(r.CA, r.TOI), xgf60: per60(r.xGF, r.TOI), xga60: per60(r.xGA, r.TOI),
    gf60: per60(r.GF, r.TOI), ga60: per60(r.GA, r.TOI),
  }));
  if (!rows.length) return html + `<p class="empty">No team data yet.</p>`;
  const special = sit === "pp" || sit === "pk";
  html += `<p class="lede">${special ? "On the power play and penalty kill, shares are lopsided by nature; the per-60 rates are the better comparison." : "Shares above 50% mean a team out-chances its opponents."}</p>`;
  html += table({
    id: `adv-${sit}`, colKey: "advanced", rank: true, rows, sort: { k: special ? (sit === "pp" ? "xgf60" : "xga60") : "xgfp", dir: sit === "pk" ? "asc" : "desc" },
    rowCls: r => r.team === S.team ? "hl" : "",
    cols: [
      { k: "name", l: "Team", num: false, f: (v, r) => teamCell(r.team, true) },
      { k: "gp", l: "GP" }, { k: "TOI", l: "Minutes", f: f0 },
      { k: "cfp", l: "CF%", f: f1, cls: special ? null : shareCls }, { k: "ffp", l: "FF%", f: f1, cls: special ? null : shareCls },
      { k: "sfp", l: "SF%", f: f1, cls: special ? null : shareCls }, { k: "gfp", l: "GF%", f: f1, cls: special ? null : shareCls },
      { k: "xgfp", l: "xGF%", f: f1, cls: special ? null : shareCls }, { k: "scfp", l: "SCF%", f: f1, cls: special ? null : shareCls },
      { k: "hdcfp", l: "HDCF%", f: f1, cls: special ? null : shareCls },
      { k: "xGF", l: "xGF", f: f1 }, { k: "xGA", l: "xGA", f: f1 },
      { k: "cf60", l: "CF/60", f: f1 }, { k: "ca60", l: "CA/60", f: f1 },
      { k: "xgf60", l: "xGF/60", f: f2 }, { k: "xga60", l: "xGA/60", f: f2 },
      { k: "gf60", l: "GF/60", f: f2 }, { k: "ga60", l: "GA/60", f: f2 },
      { k: "shp", l: "SH%", f: f1 }, { k: "svp", l: "SV%", f: f1 }, { k: "pdo", l: "PDO", f: f3 },
    ],
  });

  // ---- expected goals map
  const sitName = { "5v5": "5 on 5", all: "all situations", pp: "on the power play", pk: "on the penalty kill" }[sit];
  html += `<h3>Expected goals map, ${sitName}</h3><p class="lede">Creating chances (right) against giving them up (up is fewer against). Top right is where good teams live.</p>`;
  html += teamScatter(rows.map(r => ({ team: r.team, x: r.xgf60, y: r.xga60 })), {
    xLabel: "xGF per 60 (more is better)", yLabel: "xGA per 60 (fewer is better)", invertY: true,
    quad: ["Defend well, little offence", "Good both ways", "Struggling", "Fun to watch: lots both ways"],
  });

  // ---- finishing, goaltending and shot quality
  const l10 = teamTotals(S.season, sit, 10);
  const adv = rows.map(r => {
    const f = l10[r.team] || {};
    return { ...r, l10xg: f.xgfp, l10cf: f.cfp, l10gp: f.gp, xgTrend: f.xgfp != null && r.xgfp != null ? f.xgfp - r.xgfp : null };
  });
  const amap = Object.fromEntries(adv.map(r => [r.team, r]));
  const am = amap[S.team];
  if (am) {
    const tile = (k, key, fmt, desc = true) => {
      const rk = rankOf(amap, S.team, key, desc);
      return `<div class="tile"><div class="k">${k}</div><div class="v">${am[key] == null ? "" : fmt(am[key])}</div><div class="r">${rk ? ord(rk) + " in the NHL" : "&nbsp;"}</div></div>`;
    };
    html += `<h3>${esc(nick)} finishing, goaltending and form, ${sitName}</h3><div class="tiles">
      ${tile("Goals above expected (shooting)", "finish", v => sgn(v, 1))}
      ${tile("Goals saved above expected", "gsax", v => sgn(v, 1))}
      ${tile("High-danger save %", "hdsvp", f1)}
      ${tile("xGF% last 10 games", "l10xg", f1)}
      ${tile("xG per 100 shots for", "xgpsf", f2)}
      ${tile("xG per 100 shots against", "xgpsa", f2, false)}
    </div>`;
  }
  html += `<h3>Finishing, goaltending and shot quality</h3>`;
  html += table({
    id: `fin-${sit}`, colKey: "finishing", rank: true, rows: adv, sort: { k: "gsax", dir: "desc" },
    rowCls: r => r.team === S.team ? "hl" : "",
    cols: [
      { k: "name", l: "Team", num: false, f: (v, r) => teamCell(r.team, true) },
      { k: "gp", l: "GP" },
      { k: "GF", l: "GF", f: f0 }, { k: "xGF", l: "xGF", f: f1 },
      { k: "finish", l: "Finishing", f: v => sgn(v, 1), cls: v => signCls(v), title: "Goals minus expected goals: shooting better (+) or worse (-) than the chances suggest" },
      { k: "GA", l: "GA", f: f0 }, { k: "xGA", l: "xGA", f: f1 },
      { k: "gsax", l: "GSAx", f: v => sgn(v, 1), cls: v => signCls(v), title: "Goals saved above expected: expected goals against minus goals against" },
      { k: "xgpsf", l: "xG/100 shots", f: f2, title: "Expected goals per 100 unblocked shot attempts for: how dangerous a team's shots are" },
      { k: "xgpsa", l: "xGA/100 shots", f: f2, asc: true, title: "Expected goals per 100 unblocked shot attempts against" },
      { k: "hdgfp", l: "HDGF%", f: f1, cls: special ? null : shareCls, title: "Share of high-danger goals" },
      { k: "hdshp", l: "HD SH%", f: f1, title: "Shooting % on high-danger shots" },
      { k: "hdsvp", l: "HD SV%", f: f1, title: "Save % on high-danger shots" },
      { k: "l10xg", l: "xGF% L10", f: f1, cls: special ? null : shareCls, title: "xGF% over the team's last 10 games" },
      { k: "xgTrend", l: "L10 vs season", f: v => sgn(v, 1), cls: v => signCls(v), title: "Last-10 xGF% minus season xGF%: trending up (+) or down (-)" },
      { k: "l10cf", l: "CF% L10", f: f1, title: "CF% over the team's last 10 games" },
    ],
  });
  html += definitions([
    ["PP% and PK%", "Power play goals per opportunity, and penalties killed per time shorthanded."],
    ["PP% + PK%", "A quick special teams index; 100 is roughly average."],
    ["Per 60", "Per 60 minutes in that situation, so teams with more or fewer power plays compare fairly."],
    ["CF% (Corsi)", "Share of all shot attempts: on goal, missed and blocked."],
    ["FF% (Fenwick)", "Share of unblocked shot attempts."],
    ["SF%", "Share of shots on goal."],
    ["xGF%", "Share of expected goals, weighting each shot by its chance of scoring."],
    ["SCF% and HDCF%", "Share of scoring chances, and of high-danger chances from the slot and crease."],
    ["PDO", "Shooting % plus save %, where 1.000 is average. Far from 1.000 usually comes back."],
    ["Finishing", "Goals scored minus expected goals. Big plus numbers often mean hot shooting that tends to cool off."],
    ["GSAx", "Goals saved above expected: expected goals against minus goals actually allowed. The team's goaltending (and some luck)."],
    ["xG per 100 shots", "Expected goals per 100 unblocked shot attempts: the average danger of each shot, for and against."],
    ["HD SH% and HD SV%", "Shooting and save percentages on high-danger shots only."],
    ["L10", "The team's last 10 games in this situation, to show current form against the full season."],
  ]);
  return html;
};

// Minor league goalies -------------------------------------------------------
/* AHL and ECHL goalies of the team's farm clubs, current season. No expected
   goals in these leagues, so starts are graded the standard way:
     Quality start      SV% at or above the league average, or at least .885 on 20 shots or fewer
     Really bad start   SV% below .850
   An appearance counts as a start at 40 minutes or more. */
const htReport = (league, id) => `https://lscluster.hockeytech.com/game_reports/official-game-report.php?client_code=${LEAGUES[league].client}&game_id=${id}&lang_id=1`;

V.minors = async () => {
  const cur = S.manifest.current;
  const data = await load(cur, "minorgoalies");
  const t = team(S.team);
  const aff = AFFILIATES[S.team] || {};
  let html = `<h2>${esc(t.nick)} minor league stats</h2>
    <p class="lede">Skaters and goalies of the ${esc(t.nick)}' farm teams this season (${seasonInfo(cur).label}), from the AHL and ECHL. Tap a player's name for his league stats page. These leagues don't publish expected goals, so goalie starts are graded by save percentage: a quality start is at or above the league average (or .885 on 20 shots or fewer), a really bad start is below .850. Appearances of 40 minutes or more count as starts.</p>`;
  if (S.season !== cur) html += `<p class="note">Minor league stats are only kept for the current season; this tab shows ${seasonInfo(cur).label}.</p>`;
  if (!data) return html + `<p class="empty">Minor league data isn't loaded yet.</p>`;
  const goalies = rowsOf(data.goalies), games = rowsOf(data.games), skaters = rowsOf(data.skaters).filter(x => x.pos !== "G");
  // Some feeds leave saves blank; saves are always shots minus goals.
  for (const g of [...goalies, ...games]) if (g.sa && g.sv + g.ga !== g.sa) g.sv = Math.max(g.sa - g.ga, 0);
  const playerLink = (r, label = r.name) => `<a href="${LEAGUES[r.league].site}/stats/player/${encodeURIComponent(r.id)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  // League average save % for the quality-start line.
  const lgSv = {};
  for (const lg of Object.keys(LEAGUES)) {
    const g = goalies.filter(x => x.league === lg);
    const sa = g.reduce((a, x) => a + x.sa, 0), sv = g.reduce((a, x) => a + x.sv, 0);
    lgSv[lg] = sa ? sv / sa : 0.905;
  }
  const grade = g => {
    if (g.toi < 40 || !g.sa) return "";
    const p = g.sv / g.sa;
    if (p < 0.85) return "RBS";
    if (p >= lgSv[g.league] || (g.sa <= 20 && p >= 0.885)) return "QS";
    return "";
  };
  const name = Object.fromEntries(goalies.map(g => [`${g.league}|${g.id}`, g.name]));
  for (const g of games) { g.grade = grade(g); g.name = name[`${g.league}|${g.id}`] || ""; g.svp = g.sa ? g.sv / g.sa : null; }

  const clubs = Object.entries(aff);
  if (!clubs.length) return html + `<p class="empty">No farm teams on record for this team.</p>` + minorSchedule(data, aff);
  const who = ui("mn-who", "All");
  const mine = [];
  for (const [lg, [club, code]] of clubs) {
    const gs = goalies.filter(g => g.league === lg && g.team === code).map(g => {
      const log = games.filter(x => x.league === lg && x.id === g.id);
      const starts = log.filter(x => x.toi >= 40);
      return {
        ...g, svp: g.sa ? g.sv / g.sa : null, gaa: g.toi ? g.ga * 60 / g.toi : null,
        starts: starts.length, qs: starts.filter(x => x.grade === "QS").length,
        rbs: starts.filter(x => x.grade === "RBS").length,
      };
    });
    mine.push(...gs);
    html += `<h3>${esc(club)} <span class="tag">${lg}</span></h3>`;
    const sk = skaters.filter(x => x.league === lg && x.team === code).map(x => ({
      ...x, ppgp: x.gp ? x.p / x.gp : null, shp: x.sog ? 100 * x.g / x.sog : null,
    }));
    html += `<h4>Skaters</h4>`;
    html += sk.length ? table({
      id: `mns-${lg}`, colKey: "minorskaters", rows: sk, sort: { k: "p", dir: "desc" }, rank: true,
      cols: [
        { k: "name", l: "Player", num: false, f: (v, r) => playerLink(r) + (r.rookie ? ` <span class="tag" title="Rookie">R</span>` : "") },
        { k: "pos", l: "Pos", num: false },
        { k: "gp", l: "GP" }, { k: "g", l: "G" }, { k: "a", l: "A" }, { k: "p", l: "P", f: v => `<b>${v}</b>` },
        { k: "ppgp", l: "P/GP", f: f2 },
        { k: "pm", l: "+/-", f: v => sgn(v, 0), cls: v => signCls(v) },
        { k: "pim", l: "PIM" }, { k: "ppg", l: "PPG", title: "Power play goals" }, { k: "shg", l: "SHG", title: "Shorthanded goals" },
        { k: "sog", l: "Shots" }, { k: "shp", l: "SH%", f: f1 },
      ],
    }) : `<p class="empty">No skater stats for the ${esc(club)} yet${lg === "ECHL" ? " (the ECHL season starts in mid-October)" : ""}.</p>`;
    html += `<h4>Goalies</h4><p class="tag">League average save percentage: ${f3(lgSv[lg])}.</p>`;
    html += gs.length ? table({
      id: `mn-${lg}`, colKey: "minors", rows: gs, sort: { k: "gp", dir: "desc" },
      cols: [
        { k: "name", l: "Goalie", num: false, f: (v, r) => playerLink(r) },
        { k: "gp", l: "GP" }, { k: "starts", l: "Starts" },
        { k: "w", l: "W" }, { k: "l", l: "L" }, { k: "otl", l: "OTL" },
        { k: "toi", l: "Min", f: f0 }, { k: "sa", l: "Shots" }, { k: "sv", l: "Saves" }, { k: "ga", l: "GA" },
        { k: "svp", l: "SV%", f: f3, cls: (v, r) => v == null ? "" : v >= lgSv[r.league] ? "pos" : "neg" },
        { k: "gaa", l: "GAA", f: f2 }, { k: "so", l: "SO" },
        { k: "qs", l: "QS", f: v => `<span class="chip good">${v}</span>`, title: "Quality starts" },
        { k: "rbs", l: "RBS", f: v => `<span class="chip bad">${v}</span>`, title: "Really bad starts" },
        { k: "qsp", l: "QS%", v: r => r.starts ? r.qs / r.starts : null, f: v => v == null ? "" : Math.round(100 * v) + "%" },
      ],
    }) : `<p class="empty">No goalie games for the ${esc(club)} yet.</p>`;
  }

  const ids = new Set(mine.map(g => `${g.league}|${g.id}`));
  let log = games.filter(g => ids.has(`${g.league}|${g.id}`));
  if (who !== "All") log = log.filter(g => g.name === who);
  log.sort((a, b) => b.date.localeCompare(a.date));
  html += `<h3>Goalie game logs, newest first</h3>`;
  html += `<div class="controls">${select("mn-who", "Goalie", [["All", "All"], ...[...new Set(mine.map(g => g.name))].sort().map(n => [n, n])], who)}</div>`;
  html += table({
    id: "mn-log", colKey: "minorslog", rows: log,
    cols: [
      { k: "date", l: "Date", num: false, f: v => dayFmt.format(dateOnly(v)) },
      { k: "name", l: "Goalie", num: false },
      { k: "league", l: "League", num: false },
      { k: "game", l: "Game", num: false, f: (v, r) => r.gameId ? `<a href="${htReport(r.league, r.gameId)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v) },
      { k: "dec", l: "Dec", num: false, cls: v => v === "W" ? "pos" : v ? "neg" : "" },
      { k: "toi", l: "Min", f: f0 }, { k: "sa", l: "Shots" }, { k: "sv", l: "Saves" }, { k: "ga", l: "GA" },
      { k: "svp", l: "SV%", f: f3 },
      { k: "grade", l: "Start", num: false, f: v => v === "QS" ? `<span class="chip good">Quality</span>` : v === "RBS" ? `<span class="chip bad">Really bad</span>` : "" },
      { k: "so", l: "SO", f: v => v ? "Shutout" : "" },
    ],
  });
  return html + minorSchedule(data, aff);
};

// The selected NHL team's farm teams' schedules, with a button for each
// farm team; starts on the AHL affiliate. Played games show the result from that
// team's side and link to the official game report.
function minorSchedule(data, aff) {
  const sched = rowsOf(data.schedule);
  let html = `<h3>Minor league schedule</h3>`;
  if (!sched.length) return html + `<p class="empty">The schedule isn't loaded yet.</p>`;
  const clubs = Object.entries(aff);  // [[league, [name, code, id]], ...]
  if (!clubs.length) return html + `<p class="empty">No farm teams on record for this team.</p>`;
  const key = `mn-farm-${S.team}`;
  let lg = ui(key, clubs[0][0]);
  if (!aff[lg]) lg = clubs[0][0];
  const code = aff[lg][1];
  const show = ui("mn-sched-show", "upcoming");
  html += `<div class="controls">${clubs.length > 1 ? seg(key, clubs.map(([L, [name]]) => [L, `${name} (${L})`]), lg) : ""}
    ${seg("mn-sched-show", [["upcoming", "Upcoming"], ["played", "Played"], ["all", "Whole season"]], show)}</div>`;
  const names = Object.fromEntries((data.teams?.[lg] || []).map(t => [t.code, t.name]));
  let rec = { w: 0, l: 0, otl: 0 };
  const list = sched.filter(g => g.league === lg && (g.home === code || g.away === code))
    .sort((a, b) => a.start.localeCompare(b.start))
    .map(g => {
      const home = g.home === code, us = home ? g.hs : g.as, them = home ? g.as : g.hs;
      let res = "";
      if (g.state === "final") {
        res = us > them ? "W" : g.ended ? "OTL" : "L";
        rec[res === "W" ? "w" : res === "L" ? "l" : "otl"]++;
      }
      return { ...g, home, opp: home ? g.away : g.home, us, them, res, record: g.state === "final" ? `${rec.w}-${rec.l}-${rec.otl}` : "", when: new Date(g.start) };
    });
  const next = list.find(g => g.state !== "final");
  const rows = show === "upcoming" ? list.filter(g => g.state !== "final") : show === "played" ? list.filter(g => g.state === "final").reverse() : list;
  html += `<p class="tag">${esc(names[code] || code)}: ${rec.w}-${rec.l}-${rec.otl} so far, ${list.length - list.filter(g => g.state === "final").length} games left. Times are Alberta time.</p>`;
  html += table({
    id: "mn-sched", rows, limit: show === "upcoming" ? 30 : null,
    rowCls: g => g === next ? "next" : g.state === "live" ? "live" : "",
    cols: [
      { k: "date", l: "Date", num: false, nosort: true, f: (v, g) => dayFmt.format(g.when) },
      { k: "time", l: "Time", num: false, nosort: true, f: (v, g) => g.state === "final" ? "" : timeFmt.format(g.when) },
      { k: "opp", l: "Opponent", num: false, nosort: true, f: (v, g) => `${g.home ? "vs" : "at"} ${esc(names[v] || v)}` },
      { k: "res", l: "Result", num: false, nosort: true, cls: v => v === "W" ? "pos" : v ? "neg" : "",
        f: (v, g) => g.state === "final" ? `<a href="${htReport(g.league, g.gameId)}" target="_blank" rel="noopener">${v} ${g.us}-${g.them}${g.ended ? " " + g.ended : ""}</a>`
          : g.state === "live" ? `<span class="chip live">Live ${g.us}-${g.them}${g.status ? " " + esc(g.status) : ""}</span>` : "" },
      { k: "record", l: "Record", num: false, nosort: true },
      { k: "venue", l: "Arena", num: false, nosort: true },
    ],
  });
  return html;
}

// Socials --------------------------------------------------------------------
const ago = iso => {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const m = Math.round((Date.now() - d) / 60000);
  if (m < 60) return `${Math.max(1, m)} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return dayFmt.format(d);
};

// Scoreboard: other sports, yesterday and today, straight from ESPN's public
// scoreboard feed (it allows browsers on other sites to read it), so it's
// live rather than tied to the site's own updates.
const SB_LEAGUES = [
  ["nfl", "NFL", "football/nfl"],
  ["nba", "NBA", "basketball/nba"],
  ["mlb", "MLB", "baseball/mlb"],
  ["f1", "Formula 1", "racing/f1"],
  ["pga", "PGA Tour", "golf/pga"],
];
const SB = { data: {}, at: {}, busy: false, err: "", st: {}, stAt: {}, stErr: "", cal: {}, mlbPk: [] };
// The NFL week shown: from the most recent Wednesday at 3 AM (local time) to
// the next one, so Monday night's results stay up until early Wednesday.
function nflWeek(now = new Date()) {
  const start = new Date(now);
  start.setHours(3, 0, 0, 0);
  while (start.getDay() !== 3 || start > now) start.setDate(start.getDate() - 1);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return [start, end];
}
async function loadScoreboard(keys = SB_LEAGUES.map(l => l[0])) {
  if (SB.busy) return;
  SB.busy = true;
  const now = new Date(), ymd = d => localISO(d).replace(/-/g, "");
  const days = [new Date(now.getTime() - 864e5), now];
  const failed = [];
  try {
    await Promise.all(SB_LEAGUES.filter(l => keys.includes(l[0])).map(async ([k, , path]) => {
      const base = `https://site.api.espn.com/apis/site/v2/sports/${path}/scoreboard`;
      const [w0] = nflWeek();
      const urls = k === "f1" || k === "pga" ? [base]
        // NFL: every day of the week, Wednesday to Tuesday (the feed won't take a range)
        : k === "nfl" ? Array.from({ length: 7 }, (_, i) => `${base}?dates=${ymd(new Date(w0.getTime() + i * 864e5 + 6 * 36e5))}`)
        : days.map(d => `${base}?dates=${ymd(d)}`);
      // A feed that fails comes back as null, so it can be told apart from an empty day.
      const feeds = await Promise.all(urls.map(u => fetch(u, { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null)));
      // Every feed failed: keep what was there and leave the time unset so the next look tries again.
      if (feeds.every(f => !f)) { failed.push(k); return; }
      const seen = new Set();
      SB.data[k] = feeds.flatMap(f => f?.events || []).filter(e => !seen.has(e.id) && seen.add(e.id));
      if (k === "nfl") SB.nflWeek = feeds.map(f => f?.week?.number).filter(Boolean).pop();
      if (k === "pga") SB.cal.pga = feeds[0]?.leagues?.[0]?.calendar || SB.cal.pga || [];
      if (k === "mlb") await loadMlbPks(days);
      SB.at[k] = new Date();
    }));
    const names = failed.map(k => SB_LEAGUES.find(l => l[0] === k)[1]);
    SB.err = names.length ? `Couldn't reach ESPN for ${names.join(", ")} just now; tap Refresh to try again.` : "";
  } catch (e) {
    SB.err = "Couldn't reach the scores just now.";
  }
  SB.busy = false;
}
const sbLive = () => Object.values(SB.data).flat().some(e => (e.competitions || []).some(c => c.status?.type?.state === "in") || e.status?.type?.state === "in");
setInterval(() => {
  if (S.view === "scoreboard" && !document.hidden && sbLive()) loadScoreboard(sbKeys()).then(() => S.view === "scoreboard" && render());
}, 60e3)?.unref?.();
document.addEventListener("click", e => {
  if (e.target.closest("[data-sb-refresh]")) { SB.at = {}; SB.stAt = {}; render(); }
});

// Tapping a game opens it on the league's own site. NFL.com's game pages can
// be built from the teams and week; MLB.com needs its own game number, which
// MLB's public schedule feed gives (matched on home team and start time);
// NBA.com's game pages need an ID nothing public here provides, so an NBA
// game opens NBA.com's games page for that day.
async function loadMlbPks(days) {
  const d0 = localISO(new Date(days[0].getTime() - 864e5)), d1 = localISO(new Date(days[days.length - 1].getTime() + 864e5));
  try {
    const r = await fetch(`https://statsapi.mlb.com/api/v1/schedule?sportId=1&startDate=${d0}&endDate=${d1}`, { cache: "no-store" });
    if (!r.ok) return;
    const j = await r.json();
    SB.mlbPk = (j.dates || []).flatMap(d => d.games || []).map(g => ({ pk: g.gamePk, t: Date.parse(g.gameDate), home: g.teams?.home?.team?.name || "", away: g.teams?.away?.team?.name || "" }));
  } catch (e) { /* the day's scores page is the fallback */ }
}
const sbNorm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
const etDate = d => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(d);
const F1_RACE_SLUGS = [["Malaysia", ""], ["Australia", "australia"], ["Chin", "china"], ["Japan", "japan"], ["Bahrain", "bahrain"], ["Saudi", "saudi-arabia"],
  ["Miami", "miami"], ["Canad", "canada"], ["Monaco", "monaco"], ["Barcelona", "barcelona-catalunya"], ["Emilia", "emilia-romagna"], ["Austria", "austria"],
  ["British", "great-britain"], ["Belgi", "belgium"], ["Hungar", "hungary"], ["Dutch", "netherlands"], ["Ital", "italy"], ["Spanish", "spain"],
  ["Azerbaijan", "azerbaijan"], ["Singapore", "singapore"], ["United States", "united-states"], ["Mexic", "mexico"], ["Paulo", "brazil"],
  ["Brazil", "brazil"], ["Las Vegas", "las-vegas"], ["Qatar Grand", "qatar"], ["Abu Dhabi", "united-arab-emirates"]];
function f1Url(ev) {
  const year = ev.season?.year || new Date(ev.date).getFullYear(), name = f1RaceName(ev.name);
  const hit = F1_RACE_SLUGS.find(([k]) => name.includes(k));
  return `https://www.formula1.com/en/racing/${year}${hit?.[1] ? `/${hit[1]}` : ""}`;
}
function sbUrl(k, ev) {
  const c = ev.competitions?.[0] || {};
  const side = ha => (c.competitors || []).find(t => t.homeAway === ha)?.team || {};
  const a = side("away"), h = side("home"), when = new Date(ev.date);
  if (k === "nfl") {
    const slug = t => String(t.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const type = { 1: "pre", 2: "reg", 3: "post" }[ev.season?.type] || "reg";
    const wk = ev.week?.number ?? SB.nflWeek;
    // ESPN counts the Pro Bowl week in the playoffs; NFL.com doesn't.
    const n = type === "post" && wk === 5 ? 4 : wk;
    if (a.name && h.name && wk) return `https://www.nfl.com/games/${slug(a)}-at-${slug(h)}-${ev.season?.year || when.getFullYear()}-${type}-${n}`;
    return "https://www.nfl.com/scores/";
  }
  if (k === "nba") return `https://www.nba.com/games?date=${etDate(when)}`;
  if (k === "mlb") {
    const hit = SB.mlbPk.find(g => sbNorm(g.home) === sbNorm(h.displayName) && Math.abs(g.t - when) < 4 * 36e5)
      || SB.mlbPk.find(g => sbNorm(g.home).endsWith(sbNorm(h.name)) && sbNorm(g.away).endsWith(sbNorm(a.name)) && Math.abs(g.t - when) < 4 * 36e5);
    return hit ? `https://www.mlb.com/gameday/${hit.pk}` : `https://www.mlb.com/scores/${etDate(when)}`;
  }
  return ev.links?.[0]?.href || "";
}
const sbA = (url, cls, inner) => url ? `<a class="${cls} sb-link" href="${esc(url)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="${cls}">${inner}</div>`;

function sbGame(ev, k) {
  const c = ev.competitions?.[0] || {};
  const st = c.status?.type || ev.status?.type || {};
  const side = ha => (c.competitors || []).find(t => t.homeAway === ha) || {};
  const a = side("away"), h = side("home");
  const started = st.state !== "pre";
  const line = t => {
    const rec = t.records?.[0]?.summary;
    const logo = t.team?.logo ? `<img src="${esc(t.team.logo)}" alt="" loading="lazy">` : "";
    return `<div class="sb-team${started && t.winner ? " win" : ""}">${logo}<span class="nm">${esc(t.team?.shortDisplayName || t.team?.displayName || "")}</span>${rec ? `<span class="rec">${esc(rec)}</span>` : ""}<span class="sc">${started ? esc(t.score ?? "") : ""}</span></div>`;
  };
  const when = new Date(ev.date);
  const status = st.state === "pre" ? `${dayFmt.format(when)}, ${timeFmt.format(when)}` : st.shortDetail || st.description || "";
  const note = c.series?.summary || c.notes?.[0]?.headline || "";
  return sbA(sbUrl(k, ev), `sb-card${st.state === "in" ? " live" : ""}`, `<div class="sb-status">${st.state === "in" ? `<span class="chip live">Live</span> ` : ""}${esc(status)}</div>${line(a)}${line(h)}${note ? `<div class="sb-note">${esc(note)}</div>` : ""}`);
}

// ESPN keeps a finished weekend in its feed for a few days. Then this shows
// that weekend's race result and the next Grand Prix (from the season list).
function sbF1(ev, season = []) {
  const today = localISO(new Date()), yest = localISO(new Date(Date.now() - 864e5));
  const sessions = (ev.competitions || []).slice().sort((x, y) => x.date.localeCompare(y.date));
  const recent = sessions.filter(c => { const d = localISO(new Date(c.date)); return d === today || d === yest; });
  const ahead = sessions.filter(c => c.status?.type?.state !== "post").slice(0, 2);
  const over = !recent.length && !ahead.length;
  const show = recent.length ? recent : over ? sessions.filter(c => c.type?.abbreviation === "Race").slice(-1) : ahead;
  let html = `<p class="lede"><b>${esc(ev.name || "")}</b>${ev.circuit?.fullName ? ` · ${esc(ev.circuit.fullName)}` : ""}</p>`;
  if (over) {
    const nx = season.find(e => e.id !== ev.id && e.date > ev.date && !/CANCEL|POSTPONE/.test(e.status?.type?.name || "") && e.status?.type?.state !== "post");
    const first = nx && (nx.competitions || []).slice().sort((x, y) => x.date.localeCompare(y.date))[0];
    html += `<p class="tag">This weekend is over. ${nx ? `Next up: <b>${esc(f1RaceName(nx.name))}</b>${nx.circuit?.address?.city ? ` (${esc(nx.circuit.address.city)})` : ""}${first ? `, starting ${esc(dayFmt.format(new Date(first.date)))}` : ""}.` : "That was the last race of the season."}</p>`;
  } else if (!recent.length) html += `<p class="tag">No sessions yesterday or today. Next up:</p>`;
  html += `<div class="sb-grid">` + show.map(c => {
    const st = c.status?.type || {}, when = new Date(c.date);
    const name = { FP1: "Practice 1", FP2: "Practice 2", FP3: "Practice 3", Qual: "Qualifying", Race: "Race", SS: "Sprint shootout", Sprint: "Sprint" }[c.type?.abbreviation] || c.type?.abbreviation || "Session";
    const order = (c.competitors || []).slice().sort((x, y) => (x.order || 99) - (y.order || 99));
    const body = st.state === "pre" ? `<div class="sb-note">${dayFmt.format(when)}, ${timeFmt.format(when)}</div>`
      : `<ol class="sb-order">${order.slice(0, 10).map(r => `<li>${esc(r.athlete?.displayName || "")}</li>`).join("")}</ol>`;
    return sbA(f1Url(ev), `sb-card wide${st.state === "in" ? " live" : ""}`, `<div class="sb-status">${st.state === "in" ? `<span class="chip live">Live</span> ` : ""}<b>${esc(name)}</b> · ${esc(st.state === "pre" ? "Upcoming" : st.shortDetail || "")}</div>${body}`);
  }).join("") + `</div>`;
  return html;
}

// PGA Tour: this week's tournament leaderboard (top 10 and ties), which opens
// the leaderboard on PGATOUR.com.
const golfPar = v => v == null || v === "" ? null : v === "E" ? 0 : parseInt(v, 10);
function sbPGA(ev) {
  const c = ev.competitions?.[0] || {};
  const st = c.status?.type || ev.status?.type || {};
  const round = c.status?.period || 1;
  const start = new Date(ev.date), end = new Date(ev.endDate || ev.date);
  const order = (c.competitors || []).slice().sort((x, y) => (x.order || 999) - (y.order || 999));
  // ESPN dates golf days at midnight Eastern, so show them as calendar days.
  const gDay = d => new Intl.DateTimeFormat("en-CA", { weekday: "short", month: "short", day: "numeric", timeZone: "America/New_York" }).format(d);
  let html = `<p class="lede"><b>${esc(ev.name || "")}</b> · ${esc(gDay(start))} to ${esc(gDay(end))}</p>`;
  if (st.state === "pre" || !order.some(p => p.score != null && p.score !== "")) {
    return html + `<div class="sb-grid">${sbA("https://www.pgatour.com/leaderboard", "sb-card wide", `<div class="sb-status"><b>Upcoming</b></div><div class="sb-note">Starts ${esc(gDay(start))}</div>`)}</div>`;
  }
  // Positions with ties (T3) from the total score.
  const rows = order.map(p => ({ p, tot: golfPar(p.score) }));
  rows.forEach((r, i) => {
    const first = rows.findIndex(x => x.tot === r.tot);
    const tied = rows.filter(x => x.tot === r.tot).length > 1;
    r.pos = r.tot == null ? "" : `${tied ? "T" : ""}${first + 1}`;
    r.n = first + 1;
  });
  const shown = rows.filter((r, i) => i < 10 || (r.n <= 10 && r.tot != null)).slice(0, 20);
  const live = st.state === "in";
  const body = `<table class="sb-golf"><thead><tr><th>Pos</th><th>Player</th><th>To par</th><th>R${esc(round)}</th><th>Thru</th></tr></thead><tbody>` + shown.map(r => {
    const rd = (r.p.linescores || []).find(l => l.period === round) || {};
    const holes = (rd.linescores || []).length;
    const thru = holes >= 18 ? "F" : holes ? String(holes) : "";
    const flag = r.p.athlete?.flag?.href ? `<img class="sb-logo" src="${esc(r.p.athlete.flag.href)}" alt="" loading="lazy"> ` : "";
    return `<tr${r.n === 1 ? ` class="lead"` : ""}><td>${esc(r.pos)}</td><td>${flag}${esc(r.p.athlete?.displayName || "")}</td><td><b>${esc(r.p.score ?? "")}</b></td><td>${esc(rd.displayValue ?? "")}</td><td>${esc(thru)}</td></tr>`;
  }).join("") + `</tbody></table>`;
  const status = st.completed ? "Final" : st.shortDetail || st.description || "";
  html += `<div class="sb-grid">${sbA("https://www.pgatour.com/leaderboard", `sb-card wide golf${live ? " live" : ""}`, `<div class="sb-status">${live ? `<span class="chip live">Live</span> ` : ""}<b>Leaderboard</b> · ${esc(status)}</div>${body}`)}</div>`;
  return html;
}
// The FedEx Cup standings, which the builder saves from ESPN with whatever
// stats ESPN gives; the table shows them all, top 50 unless asked for more.
function pgaStandings() {
  const st = SB.pga?.standings;
  let html = `<h3 class="sb-st-head">${esc(st?.season || new Date().getFullYear())} FedEx Cup standings</h3>`;
  if (!st?.rows?.length) return html + `<p class="empty">The season standings aren't available yet.</p>`;
  const num = (r, n) => { const v = r.s[n]; if (!v) return null; return v[0] ?? (isNaN(parseFloat(v[1])) ? null : parseFloat(String(v[1]).replace(/[$,]/g, ""))); };
  // ESPN gives about 40 stats; these are the ones a season table needs.
  const want = [["cupPoints", "Points", "FedEx Cup points"], ["tournamentsPlayed", "Events", "Tournaments played"], ["wins", "Wins"],
    ["topTenFinishes", "Top 10", "Top 10 finishes"], ["cutsMade", "Cuts", "Cuts made"], ["scoringAverage", "Avg", "Scoring average"],
    ["officialAmount", "Earnings", "Official money"]];
  const have = new Set(st.cols.map(c => c.name));
  const rows = st.rows.filter(r => (num(r, "tournamentsPlayed") ?? 1) > 0)
    .sort((a, b) => (num(b, "cupPoints") ?? 0) - (num(a, "cupPoints") ?? 0));
  rows.forEach((r, i) => { const p = num(r, "cupPoints"); r.pos = i && p === num(rows[i - 1], "cupPoints") ? rows[i - 1].pos : i + 1; });
  const all = ui("pga-st-all", "");
  const money = v => v == null ? "" : "$" + Math.round(v).toLocaleString("en-CA");
  const cols = [
    { k: "name", l: "Player", num: false, v: r => r.pos,
      f: (v, r) => `<span class="teamcell"><span class="sb-pos">${esc(r.pos)}</span>${r.flag ? `<img class="sb-logo" src="${esc(r.flag)}" alt="" loading="lazy">` : ""}${esc(r.name)}</span>` },
    ...want.filter(([n]) => have.has(n)).map(([n, l, title]) => ({ k: `s-${n}`, l, title, v: r => num(r, n),
      f: (v, r) => n === "officialAmount" ? esc(money(v)) : n === "scoringAverage" && v != null ? esc(v.toFixed(2)) : esc(r.s[n]?.[1] ?? "") })),
  ];
  html += `<p class="tag">Updated with the site's data, about once an hour.</p>`;
  html += `<div class="sb-st pga-st" style="--n:${cols.length - 1}">` + table({ id: "pga-standings", rows, cols, sort: { k: "name", dir: "asc" }, limit: all ? 0 : 50 }) + `</div>`;
  if (rows.length > 50) html += `<p><button type="button" class="btn" data-ui="pga-st-all" data-val="${all ? "" : "1"}">${all ? "Show top 50" : `Show all ${rows.length}`}</button></p>`;
  return html;
}
// The PGA Tour season schedule, from the calendar in ESPN's scoreboard feed.
function pgaSeason() {
  // Live from ESPN; failing that, the copy the builder saved in pga.json.
  const live = SB.cal.pga?.length ? SB.cal.pga : SB.pga?.calendar || [];
  const cal = live.slice().sort((a, b) => a.startDate.localeCompare(b.startDate));
  const year = cal[0] ? new Date(cal[0].endDate).getFullYear() : new Date().getFullYear();
  let html = `<h3 class="sb-st-head">${esc(year)} schedule</h3>`;
  if (!cal.length) return html + `<p class="empty">Couldn't load the schedule just now.</p>`;
  const now = Date.now(), cur = SB.data.pga?.[0]?.id;
  // ESPN dates each day at 08:00 UTC; the tournament ends at the end of that day.
  const rows = cal.map(e => ({ e, s: new Date(e.startDate), f: new Date(e.endDate) }));
  let nextSeen = false;
  rows.forEach(r => {
    r.now = r.e.id === cur && now < r.f.getTime() + 864e5;
    r.done = !r.now && now >= r.f.getTime() + 864e5;
    r.next = !r.now && !r.done && !nextSeen && !rows.some(x => x.now) && (nextSeen = true);
  });
  // Cancelled: ESPN says so, or (once the winners have loaded) a tournament
  // that ended over a week ago still has no winner.
  const win = SB.pgaWin || {}, haveWin = Object.keys(win).length > 0;
  rows.forEach(r => { r.cancelled = r.done && (win[r.e.id]?.cancelled || (haveWin && !win[r.e.id] && now > r.f.getTime() + 8 * 864e5)); });
  const left = rows.filter(r => !r.done).length;
  html += `<p class="tag">${left ? `${left} event${left === 1 ? "" : "s"} left, counting this week's.` : "Season complete."} Tap the leaderboard for live scoring on PGATOUR.com.</p>`;
  const day = d => new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric", timeZone: "UTC" }).format(d);
  html += `<div class="sb-st pga-season">` + table({
    id: `pga-season-${year}`, rows,
    rowCls: r => r.now || r.next ? "hl" : r.cancelled ? "done cancelled" : r.done ? "done" : "",
    cols: [
      { k: "t", l: "Tournament", num: false, nosort: true, v: r => r.e.label, f: (v, r) => `${esc(v)}<div class="tag pga-narrow">${esc(day(r.s))} to ${esc(day(r.f))}</div>` },
      { k: "d", l: "Dates", num: false, nosort: true, v: r => r.e.startDate, f: (v, r) => `${esc(day(r.s))} to ${esc(day(r.f))}` },
      { k: "s", l: "Winner", num: false, nosort: true, v: r => "", f: (v, r) => {
        if (r.now) return `<span class="chip live">This week</span>`;
        if (r.cancelled) return `<span class="tag">Cancelled</span>`;
        if (r.done) {
          const w = SB.pgaWin?.[r.e.id];
          return w ? `<span class="pga-win">${w.flag ? `<img class="sb-logo" src="${esc(w.flag)}" alt="" loading="lazy">` : ""}${esc(w.name)}${w.score ? ` <span class="tag">${esc(w.score)}</span>` : ""}</span>` : `<span class="tag">Done</span>`;
        }
        const days = Math.round((Date.parse(r.e.startDate.slice(0, 10)) - Date.parse(localISO(new Date()))) / 864e5);
        return `<span class="tag">${r.next ? "Next · " : ""}${days <= 0 ? "Today" : days === 1 ? "Tomorrow" : `in ${days} days`}</span>`;
      } },
    ],
  }) + `</div>`;
  return html;
}

// Standings for the league picked on the Scoreboard tab, also live from ESPN.
// view: how the teams are grouped (division, conference/league, or for F1
// drivers/constructors); level=3 asks ESPN for divisions.
const SB_GROUPS = {
  nfl: [["division", "Division"], ["conference", "Conference"]],
  nba: [["conference", "Conference"], ["division", "Division"]],
  mlb: [["division", "Division"], ["league", "League"]],
  f1: [["drivers", "Drivers"], ["constructors", "Constructors"]],
  pga: [["schedule", "Schedule"], ["standings", "FedEx Cup"]],
};
async function loadStandings(k, group) {
  const path = SB_LEAGUES.find(l => l[0] === k)[2];
  const url = `https://site.api.espn.com/apis/v2/sports/${path}/standings${group === "division" ? "?level=3" : ""}`;
  const at = SB.stAt[url];
  if (SB.st[url] && at && Date.now() - at < 10 * 60e3) return SB.st[url];
  try {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    SB.st[url] = await r.json(); SB.stAt[url] = Date.now(); SB.stErr = "";
  } catch (e) {
    SB.stErr = "Couldn't load the standings just now.";
  }
  return SB.st[url];
}
// The bottom-level groups (divisions, or conferences/leagues), in order.
function sbGroups(node, out = []) {
  if (node?.standings?.entries?.length) out.push(node);
  for (const c of node?.children || []) sbGroups(c, out);
  return out;
}
function sbStats(e) {
  const m = {};
  for (const st of e.stats || []) m[st.name] = st;
  return m;
}
const sbVal = (m, n) => m[n]?.value ?? (m[n]?.displayValue != null && !isNaN(parseFloat(m[n].displayValue)) ? parseFloat(m[n].displayValue) : null);
const sbDisp = (m, n) => { const v = m[n]?.displayValue; return v == null || v === " " ? "" : v; };

// F1 team logos from formula1.com. If a new season's logos aren't up yet, last year's are
// tried before giving up.
const F1_SLUGS = { "Red Bull": "redbullracing", "Haas": "haasf1team", "Kick Sauber": "kicksauber", "Sauber": "kicksauber" };
function f1TeamLogo(name, year = new Date().getFullYear()) {
  const slug = F1_SLUGS[name] || String(name || "").toLowerCase().replace(/[^a-z]/g, "");
  const src = (y, v) => `https://media.formula1.com/image/upload/c_lfill,w_96/q_auto/v1740000000/common/f1/${y}/${slug}/${y}${slug}${v}.webp`;
  // Teams with a coloured logo keep it in the dark theme too; the black or
  // grey ones (Mercedes, Audi, Aston Martin, Cadillac) switch to white.
  const dark = ["mercedes", "audi", "astonmartin", "cadillac"].includes(slug) ? "logowhite" : "logo";
  return [["l", "logo"], ["d", dark]].map(([c, v]) =>
    `<img class="tlogo lg-${c}" src="${src(year, v)}" data-alt="${src(year - 1, v)}" alt="" loading="lazy" onerror="if(this.dataset.alt){this.src=this.dataset.alt;this.dataset.alt=''}else this.remove()">`).join("");
}
// The whole F1 season: every Grand Prix in order, with the date and time of
// the races still to come and the podium of those already run. ESPN's
// scoreboard gives the full season when asked for a year.
const F1_SPONSORS = ["Qatar Airways", "Heineken", "Aramco", "Gulf Air", "STC", "Crypto.com", "Lenovo", "MSC Cruises", "Pirelli",
  "Moët & Chandon", "AWS", "Tag Heuer", "TAG Heuer", "Singapore Airlines", "Etihad Airways", "Rolex", "Louis Vuitton", "Formula 1"];
const f1RaceName = n => { let s = String(n || ""); for (const sp of F1_SPONSORS) if (s.startsWith(sp + " ")) s = s.slice(sp.length + 1); return s; };
async function f1SeasonEvents(year) {
  const url = `https://site.api.espn.com/apis/site/v2/sports/racing/f1/scoreboard?dates=${year}`;
  if (!SB.st[url] || !SB.stAt[url] || Date.now() - SB.stAt[url] > 10 * 60e3) {
    try {
      const r = await fetch(url, { cache: "no-store" });
      if (!r.ok) throw new Error(r.status);
      SB.st[url] = await r.json(); SB.stAt[url] = Date.now();
    } catch (e) { /* keep whatever we had */ }
  }
  return (SB.st[url]?.events || []).slice().sort((a, b) => a.date.localeCompare(b.date));
}
async function f1Season(year) {
  const evs = await f1SeasonEvents(year);
  let html = `<h3 class="sb-st-head">${esc(year)} season</h3>`;
  if (!evs.length) return html + `<p class="empty">Couldn't load the season schedule just now.</p>`;
  let rd = 0, nextSeen = false;
  const rows = evs.map(e => {
    const race = (e.competitions || []).find(c => c.type?.abbreviation === "Race") || {};
    const st = race.status?.type || e.status?.type || {};
    const cancelled = /CANCEL|POSTPONE/.test(st.name || "");
    const done = !cancelled && st.state === "post";
    const next = !cancelled && !done && !nextSeen && (nextSeen = true);
    return {
      e, race, st, cancelled, done, next, rd: cancelled ? "" : ++rd,
      sprint: (e.competitions || []).some(c => ["SR", "Sprint"].includes(c.type?.abbreviation)),
      podium: (race.competitors || []).slice().sort((a, b) => (a.order || 99) - (b.order || 99)).slice(0, 10),
    };
  });
  const left = rows.filter(r => !r.done && !r.cancelled).length;
  html += `<p class="tag">${left ? `${left} race${left === 1 ? "" : "s"} to go.` : "Season complete."} Race times are Alberta time.</p>`;
  const when = r => {
    const d = new Date(r.race.date || r.e.date);
    return `${esc(dayFmt.format(d))}${r.done || r.cancelled ? "" : `<div class="tag">${esc(timeFmt.format(d))}</div>`}`;
  };
  const result = r => {
    if (r.cancelled) return `<span class="tag">Cancelled</span>`;
    if (r.st.state === "in") return `<span class="chip live">Live</span>`;
    if (!r.done) {
      const days = Math.round((Date.parse(localISO(new Date(r.race.date || r.e.date))) - Date.parse(localISO(new Date()))) / 864e5);
      return `<span class="tag">${r.next ? "Next race · " : ""}${days <= 0 ? "Today" : days === 1 ? "Tomorrow" : `in ${days} days`}</span>`;
    }
    // The top 10 (the points finishers); a phone shows just the podium.
    return `<span class="f1-podium">${r.podium.map((c, i) => `<span${i > 2 ? ` class="f1-p4"` : ""}><b>${i + 1}</b>${c.athlete?.flag?.href ? `<img class="sb-logo" src="${esc(c.athlete.flag.href)}" alt="" loading="lazy">` : ""}${esc((c.athlete?.shortName || c.athlete?.displayName || "").replace(/^\S+\.\s*/, ""))}</span>`).join("")}</span>`;
  };
  html += `<div class="sb-st f1-season">` + table({
    id: `f1-season-${year}`, rows,
    rowCls: r => r.next ? "hl" : r.cancelled ? "cancelled" : "",
    cols: [
      { k: "gp", l: "Grand Prix", num: false, nosort: true, v: r => f1RaceName(r.e.name),
        f: (v, r) => `<span class="sb-pos">${esc(r.rd)}</span> ${esc(v)}${r.sprint ? ` <span class="tag">Sprint</span>` : ""}<div class="tag">${esc([r.e.circuit?.address?.city, r.e.circuit?.address?.country].filter(Boolean).join(", "))}</div><div class="tag f1-narrow">${when(r).replace(/<\/?div[^>]*>/g, " ")}</div>` },
      { k: "date", l: "Race", num: false, nosort: true, v: r => r.race.date, f: (v, r) => when(r) },
      { k: "res", l: "Result", num: false, nosort: true, v: r => "", f: (v, r) => result(r) },
    ],
  }) + `</div>`;
  return html;
}

function sbStandingsHTML(k, group, data) {
  const groups = sbGroups(data);
  if (!groups.length) return `<p class="empty">No standings to show yet.</p>`;
  if (k === "f1") {
    // Drivers and constructors side by side on a wide screen; on a phone the
    // switch above picks one.
    const one = (gr, i) => {
      const g = groups[i] || groups[0];
      const rows = g.standings.entries.map(e => ({ e, m: sbStats(e) })).sort((a, b) => (sbVal(a.m, "rank") ?? 99) - (sbVal(b.m, "rank") ?? 99));
      const who = r => r.e.athlete || r.e.team || {};
      const pts = r => sbVal(r.m, "championshipPts") ?? sbVal(r.m, "points");
      const lead = pts(rows[0]);
      return `<div class="f1-st${gr === group ? "" : " f1-alt"}"><h4 class="f1-wide">${gr === "drivers" ? "Drivers" : "Constructors"}</h4>` + table({
        id: `sbst-f1-${gr}`, rows,
        cols: [
          { k: "name", l: gr === "constructors" ? "Team" : "Driver", num: false, v: r => who(r).displayName,
            f: (v, r) => `<span class="teamcell"><span class="sb-pos">${esc(sbDisp(r.m, "rank"))}</span>${who(r).flag?.href ? `<img class="sb-logo" src="${esc(who(r).flag.href)}" alt="" loading="lazy">` : r.e.team ? f1TeamLogo(who(r).displayName, data.seasons?.[0]?.year) : ""}${esc(v || "")}</span>` },
          { k: "pts", l: "Points", v: pts, f: v => esc(v ?? "") },
          { k: "gap", l: "Gap", title: "Points behind the leader", v: r => lead != null && pts(r) != null ? lead - pts(r) : null, f: v => v ? `−${v}` : v === 0 ? "–" : "" },
        ],
      }) + `</div>`;
    };
    return `<div class="f1-pair">${one("drivers", 0)}${one("constructors", 1)}</div>`;
  }
  // Team sports: the columns that matter for each league.
  const n = (key, l, name, title) => ({ k: key, l, title, v: r => sbVal(r.m, name), f: (v, r) => esc(sbDisp(r.m, name)) });
  const rec = (key, l, name, title) => ({ k: key, l, title, nosort: true, v: r => sbDisp(r.m, name) });
  const cols = {
    nfl: [n("w", "W", "wins"), n("l", "L", "losses"), n("t", "T", "ties"), n("pct", "PCT", "winPercent", "Win percentage"),
      n("pf", "PF", "pointsFor", "Points for"), n("pa", "PA", "pointsAgainst", "Points against"), n("diff", "DIFF", "pointDifferential", "Point differential"),
      rec("home", "Home", "Home"), rec("road", "Road", "Road"), rec("div", "Div", "vs. Div.", "Record against the division"), rec("conf", "Conf", "vs. Conf.", "Record against the conference"), rec("strk", "Strk", "streak", "Streak")],
    nba: [n("w", "W", "wins"), n("l", "L", "losses"), n("pct", "PCT", "winPercent", "Win percentage"), n("gb", "GB", "gamesBehind", "Games behind"),
      rec("home", "Home", "Home"), rec("road", "Road", "Road"), rec("conf", "Conf", "vs. Conf.", "Record against the conference"), rec("l10", "L10", "Last Ten Games", "Last 10 games"), rec("strk", "Strk", "streak", "Streak"),
      n("ppg", "PPG", "avgPointsFor", "Points per game"), n("opp", "Opp PPG", "avgPointsAgainst", "Opponent points per game"), n("diff", "DIFF", "differential", "Average point differential")],
    mlb: [n("w", "W", "wins"), n("l", "L", "losses"), n("pct", "PCT", "winPercent", "Win percentage"), n("gb", "GB", "gamesBehind", "Games behind"),
      rec("home", "Home", "Home"), rec("road", "Away", "Road"), n("rs", "RS", "pointsFor", "Runs scored"), n("ra", "RA", "pointsAgainst", "Runs allowed"), n("diff", "DIFF", "pointDifferential", "Run differential"),
      rec("l10", "L10", "Last Ten Games", "Last 10 games"), rec("strk", "Strk", "streak", "Streak")],
  }[k];
  // Divisions in order of win percentage (ESPN's seed breaks ties); a
  // conference or league in seed order, with a line under the playoff spots.
  const bySeed = group !== "division";
  const cuts = { nfl: [7], nba: [6, 10], mlb: [6] }[k];
  let html = "";
  for (const g of groups) {
    const rows = g.standings.entries.map(e => ({ e, m: sbStats(e) }));
    const seed = r => sbVal(r.m, "playoffSeed") ?? 99;
    rows.sort(bySeed ? (a, b) => seed(a) - seed(b)
      : (a, b) => (sbVal(b.m, "winPercent") ?? 0) - (sbVal(a.m, "winPercent") ?? 0) || seed(a) - seed(b));
    rows.forEach((r, i) => { r.pos = bySeed ? sbDisp(r.m, "playoffSeed") || i + 1 : i + 1; });
    const id = `sbst-${k}-${g.abbreviation || g.name}`;
    const clinch = r => { const c = sbDisp(r.m, "clincher"); return c && c !== "-" ? ` <span class="tag" title="${esc(r.m.clincher?.description || "")}">${esc(c)}</span>` : ""; };
    // Fixed column widths, so every division's table lines up with the others.
    html += `<h4>${esc(g.name || "")}</h4><div class="sb-st" style="--n:${cols.length}">` + table({
      id, colKey: `sbst-${k}`, rows,
      cols: [{ k: "team", l: "Team", num: false, v: r => r.e.team?.shortDisplayName || r.e.team?.displayName,
        f: (v, r) => `<span class="teamcell" title="${esc(r.e.team?.displayName || "")}"><span class="sb-pos">${esc(r.pos)}</span>${r.e.team?.logos?.[0]?.href ? `<img class="sb-logo" src="${esc(r.e.team.logos[0].href)}" alt="" loading="lazy">` : ""}${esc(v || "")}${clinch(r)}</span>` }, ...cols],
      rowCls: (r, i) => bySeed && !S.sort[id] && cuts.includes(i) ? "sep" : "",
    }) + `</div>`;
  }
  if (bySeed) html += `<p class="tag">${k === "nba" ? "The line after 6th marks the guaranteed playoff spots; 7th to 10th go to the play-in." : `Teams above the line hold playoff spots (${cuts[0]} per ${k === "mlb" ? "league" : "conference"}).`}</p>`;
  return html;
}

V.scoreboard = async () => {
  const lg = sbLeague();
  const keys = sbKeys();
  if (keys.some(k => !SB.at[k] || Date.now() - SB.at[k] > 60e3)) await loadScoreboard(keys);
  const group = lg !== "all" ? sbGroup(lg) : null;
  const stData = lg !== "all" && lg !== "pga" ? await loadStandings(lg, group) : null;
  const at = keys.map(k => SB.at[k]).filter(Boolean).sort((a, b) => a - b)[0];
  let html = `<h2>Scoreboard</h2><p class="lede">This week's NFL games, yesterday's and today's NBA and MLB games, this weekend's Formula 1 sessions and this week's PGA Tour leaderboard, with the league's standings below. Tap a game to open it on the league's own site. Live from ESPN; while anything is in progress it refreshes every minute. Times are Alberta time.</p>`;
  html += `<div class="controls">${seg("sb-league", [...SB_LEAGUES.map(([k, l]) => [k, k === "f1" ? "F1" : k === "pga" ? "PGA" : l]), ["all", "All scores"]], lg)}</div>`;
  html += `<div class="refresh-row"><button type="button" class="btn" data-sb-refresh="1">Refresh</button><span class="muted">${at ? `Updated ${timeFmt.format(at)}.` : ""} ${esc(SB.err)}</span></div>`;
  const today = localISO(new Date()), yest = localISO(new Date(Date.now() - 864e5));
  for (const [k, label] of SB_LEAGUES.filter(l => keys.includes(l[0]))) {
    const evs = SB.data[k] || [];
    html += `<h3>${esc(label)}</h3>`;
    if (k === "f1") {
      const y = evs[0] ? new Date(evs[0].date).getFullYear() : new Date().getFullYear();
      const season = evs.length ? [...await f1SeasonEvents(y), ...(new Date().getMonth() === 11 ? await f1SeasonEvents(y + 1) : [])] : [];
      html += evs.length ? evs.map(e => sbF1(e, season)).join("") : `<p class="empty">No race weekend on right now.</p>`;
      continue;
    }
    if (k === "pga") { html += evs.length ? evs.map(sbPGA).join("") : `<p class="empty">No tournament this week.</p>`; continue; }
    if (k === "nfl") {
      const wk = evs.find(e => e.week?.number)?.week?.number ?? SB.nflWeek;
      if (wk) html += `<p class="tag">Week ${esc(wk)}. The next week's games replace these early Wednesday morning.</p>`;
    }
    if (!evs.length) { html += `<p class="empty">No games ${k === "nfl" ? "this week" : "yesterday or today"}.</p>`; continue; }
    const byDay = {};
    for (const e of evs.slice().sort((x, y) => x.date.localeCompare(y.date))) (byDay[localISO(new Date(e.date))] ??= []).push(e);
    const dayKeys = Object.keys(byDay).sort();
    for (const d of k === "nfl" ? dayKeys : dayKeys.reverse()) {
      html += `<h4>${d === today ? "Today, " : d === yest ? "Yesterday, " : ""}${esc(dayFmt.format(dateOnly(d)))}</h4><div class="sb-grid">${byDay[d].map(e => sbGame(e, k)).join("")}</div>`;
    }
  }
  if (lg === "pga") {
    // Winners come from the site's own data (the builder asks ESPN once per tournament).
    if (!SB.pga && S.manifest?.pga) {
      try { SB.pga = await getJSON(`data/pga.json?v=${encodeURIComponent(S.manifest.generated)}`); SB.pgaWin = SB.pga.winners || {}; }
      catch (e) { SB.pga = null; }
    }
    html += `<div class="controls">${seg("sb-group-pga", SB_GROUPS.pga, group)}</div>`;
    html += group === "standings" ? pgaStandings() : pgaSeason();
  }
  else if (lg !== "all") {
    const year = stData?.seasons?.[0]?.year, label = SB_LEAGUES.find(l => l[0] === lg)[1];
    html += `<h3 class="sb-st-head">${esc(label)} standings</h3>`;
    html += `<div class="controls${lg === "f1" ? " f1-narrow" : ""}">${seg(`sb-group-${lg}`, SB_GROUPS[lg], group)}</div>`;
    html += stData ? sbStandingsHTML(lg, group, stData) : `<p class="empty">${esc(SB.stErr || "No standings to show yet.")}</p>`;
    if (lg === "f1") html += await f1Season(year || new Date().getFullYear());
  }
  return html;
};
// The league picked (and each league's grouping) are remembered on this device.
function sbLeague() {
  const lg = ui("sb-league", PREFS.sbLeague || "nfl");
  if (PREFS.sbLeague !== lg) { PREFS.sbLeague = lg; savePrefs(); }
  return lg;
}
function sbGroup(lg) {
  PREFS.sbGroup ??= {};
  const g = ui(`sb-group-${lg}`, PREFS.sbGroup[lg] || SB_GROUPS[lg][0][0]);
  if (PREFS.sbGroup[lg] !== g) { PREFS.sbGroup[lg] = g; savePrefs(); }
  return g;
}
const sbKeys = () => { const lg = sbLeague(); return lg === "all" ? SB_LEAGUES.map(l => l[0]) : [lg]; };

V.socials = async () => {
  if (S.socials === undefined) {
    try { S.socials = S.manifest.socials ? await getJSON(`data/socials.json?v=${encodeURIComponent(S.manifest.generated)}`) : null; }
    catch (e) { S.socials = null; }
  }
  const t = team(S.team);
  const q = encodeURIComponent(`"${t.name}"`);
  const data = S.socials?.teams?.[S.team];
  const sub = data?.subreddit;
  const out = [
    ["X: latest posts", `Live search for ${t.name}`, `https://x.com/search?q=${q}&f=live`],
    X_HANDLES[S.team] && ["X: official account", `@${X_HANDLES[S.team]}`, `https://x.com/${X_HANDLES[S.team]}`],
    ["Bluesky", `Search posts about the ${t.nick}`, `https://bsky.app/search?q=${encodeURIComponent(t.name)}`],
    ["Facebook", `Posts about the ${t.nick}`, `https://www.facebook.com/search/posts/?q=${encodeURIComponent(t.name)}`],
    ["Instagram", `#${t.nick.replace(/\s/g, "").toLowerCase()} posts`, `https://www.instagram.com/explore/tags/${t.nick.replace(/\s/g, "").toLowerCase()}/`],
    sub && ["Reddit", `r/${sub}`, `https://www.reddit.com/r/${sub}/`],
  ].filter(Boolean);
  let html = `<h2>${esc(t.nick)} socials</h2>
    <p class="lede">X, Instagram and Facebook don't let other websites show their posts without a paid developer account, and Bluesky's post search needs a login, so those open in a new tab. News headlines and Reddit posts are shown here and refresh hourly.</p>
    <div class="link-list">${out.map(([n, d, u]) => `<a href="${u}" target="_blank" rel="noopener"><b>${esc(n)}</b><span>${esc(d)}</span></a>`).join("")}</div>`;
  const list = (items, meta) => items.length
    ? `<ul class="feed">${items.map(i => `<li><a href="${esc(i.link)}" target="_blank" rel="noopener">${esc(i.title)}</a><span class="tag">${meta(i)}</span></li>`).join("")}</ul>`
    : `<p class="empty">Nothing loaded right now.</p>`;
  html += `<div class="cols"><div><h3>Latest news</h3>${list(data?.news || [], i => `${esc(i.source)}${i.source ? ", " : ""}${ago(i.date)}`)}</div>`;
  html += `<div><h3>${sub ? `New on r/${esc(sub)}` : "Reddit"}</h3>${list(data?.reddit || [], i => `${esc(i.author)}${i.author ? ", " : ""}${ago(i.date)}`)}</div></div>`;
  if (S.socials?.generated) html += `<p class="tag">Updated ${ago(S.socials.generated)}.</p>`;
  return html;
};

// Links ---------------------------------------------------------------------
V.links = async () => {
  const t = team(S.team);
  const L = [
    ["NHL.com", "Official scores, standings, schedules and player pages.", "https://www.nhl.com/"],
    ["NHL Edge", "Puck and player tracking: skating speed, shot speed, zone time.", "https://edge.nhl.com/"],
    ["Natural Stat Trick", "The source of this site's shot shares, expected goals and skater stats.", "https://www.naturalstattrick.com/"],
    ["MoneyPuck", "Expected goals model, goalie GSAx, playoff and Cup odds.", "https://moneypuck.com/"],
    ["PuckPedia", "Contracts, cap space and trade tools.", "https://puckpedia.com/"],
    ["HockeyDB", "Career stats for every player in every league.", "https://www.hockeydb.com/"],
    ["Hockey Reference", "Historical stats, records and season pages.", "https://www.hockey-reference.com/"],
    ["Evolving-Hockey", "GAR and WAR player value models (some features need a subscription).", "https://evolving-hockey.com/"],
    ["Daily Faceoff", "Line combinations and starting goalies, updated daily.", "https://www.dailyfaceoff.com/"],
    ["Elite Prospects", "Prospects, juniors and leagues worldwide.", "https://www.eliteprospects.com/"],
    ["JFresh Hockey", "Player cards and visual summaries.", "https://jfresh.substack.com/"],
    ["ESPN NHL", "Standings and scoring, as used in the Google Sheet.", "https://www.espn.com/nhl/"],
  ];
  const card = ([n, d, u]) => `<a href="${u}" target="_blank" rel="noopener"><b>${esc(n)}</b><span>${esc(d)}</span></a>`;
  const ep = q => `https://www.eliteprospects.com/search/team?q=${encodeURIComponent(q)}`;
  const slug = t.nick.toLowerCase().replace(/[^a-z]/g, "");
  const mine = [
    [`${t.name}`, "Official site: news, roster and schedule.", `https://www.nhl.com/${slug}/`],
    [`${t.nick} roster and stats`, "NHL.com roster and player stats.", `https://www.nhl.com/${slug}/roster`],
    [`${t.nick} on PuckPedia`, "Cap space, contracts and depth chart.", `https://puckpedia.com/team/${t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`],
    [`${t.nick} on Natural Stat Trick`, "Team report with game logs and player stats.", `https://www.naturalstattrick.com/teamreport.php?team=${S.team}&fromseason=${S.manifest.current}&thruseason=${S.manifest.current}&stype=2`],
    [`${t.nick} on Daily Faceoff`, "Line combinations and starting goalie.", `https://www.dailyfaceoff.com/teams/${t.name.toLowerCase().replace(/\./g, "").replace(/[^a-z0-9]+/g, "-")}/line-combinations`],
  ];
  for (const [lg, [club]] of Object.entries(AFFILIATES[S.team] || {})) {
    const L2 = LEAGUES[lg];
    mine.push(
      [`${club} (${lg})`, `Roster and season stats on Elite Prospects.`, ep(club)],
      [`${lg} standings`, `Where the ${club} sit in the ${L2.name}.`, `${L2.site}/standings`],
      [`${lg} stats`, `League scoring and goalie leaders.`, `${L2.site}/stats`],
    );
  }
  mine.push([`${t.nick} prospects`, "Prospect pool and draft picks on Elite Prospects.", ep(t.name)]);
  return `<h2>${esc(t.nick)} links</h2><p class="lede">The ${esc(t.nick)}, their farm teams, and where to follow them.</p>
    <div class="link-list">${mine.map(card).join("")}</div>
    <h2 style="margin-top:28px">Hockey links</h2><p class="lede">Good places for more detail, all free unless noted.</p>
    <div class="link-list">${L.map(card).join("")}</div>`;
};

// ------------------------------------------------------------------ render

let renderToken = 0;
function subTabs() {
  const g = groupOf(S.view);
  if (g[2].length < 2) return "";
  return `<nav class="subtabs" aria-label="${esc(g[1])} views">${g[2].map(([k, l]) =>
    `<a href="#/${k}?team=${S.team}&season=${S.season}"${k === S.view ? ' aria-current="page"' : ""}>${esc(viewLabel(l))}</a>`).join("")}</nav>`;
}

async function render() {
  const token = ++renderToken;
  const grp = groupOf(S.view)[0];
  if (PREFS.sub[grp] !== S.view) { PREFS.sub[grp] = S.view; savePrefs(); }
  writeHash();
  applyTeamColours();
  drawTabs();
  colButtonsShown = new Set();
  await Promise.all(["standings", "schedule"].map(f => load(S.season, f)));
  if (token !== renderToken) return;
  renderHero();
  let html;
  try {
    html = await V[S.view]();
  } catch (e) {
    console.error(e);
    html = `<p class="note">Something went wrong drawing this section: ${esc(e.message)}</p>`;
  }
  if (token !== renderToken) return;
  setHTML($("#view"), subTabs() + html);
  const cur = document.querySelector(".tabs a[aria-current]");
  if (cur) cur.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function drawTabs() {
  const cur = groupOf(S.view)[0];
  $("#tabs").innerHTML = tabOrder().map(([k, l]) => `<a href="#/${k === cur ? S.view : groupView(k)}?team=${S.team}&season=${S.season}" data-view="${k}"${k === cur ? ' aria-current="page"' : ""}>${esc(viewLabel(l))}</a>`).join("")
    + `<button type="button" class="tab-tool" data-arrange="1" aria-label="Arrange tabs">Arrange</button>`;
}

function fillPickers() {
  $("#team-pick").innerHTML = [...TEAMS].sort((a, b) => a.name.localeCompare(b.name))
    .map(t => `<option value="${t.code}"${t.code === S.team ? " selected" : ""}>${esc(t.name)}</option>`).join("");
  $("#season-pick").innerHTML = S.manifest.seasons
    .map(s => `<option value="${s.code}"${s.code === S.season ? " selected" : ""}>${s.label}</option>`).join("");
}

async function init() {
  try {
    const saved = JSON.parse(localStorage.getItem("nhlstats") || "{}");
    if (saved.team && TEAM[saved.team]) S.team = saved.team;
    if (saved.season) S.season = saved.season;
  } catch (e) { /* ignore */ }
  readHash();
  drawThemeButton();
  $("#theme-btn").addEventListener("click", toggleTheme);
  if (darkQuery.addEventListener) darkQuery.addEventListener("change", drawThemeButton);
  try {
    S.manifest = await getJSON(`data/manifest.json?t=${Date.now()}`);
  } catch (e) {
    $("#view").innerHTML = `<p class="note">The data hasn't been built yet. The first build takes a few minutes; refresh this page shortly.</p>`;
    return;
  }
  if (!S.manifest.seasons.some(s => s.code === S.season)) S.season = S.manifest.current;
  fillPickers();
  $("#team-pick").addEventListener("change", e => { S.team = e.target.value; render(); });
  $("#season-pick").addEventListener("change", e => { S.season = Number(e.target.value); render(); });
  window.addEventListener("hashchange", () => { readHash(); fillPickers(); render(); });
  const gen = new Date(S.manifest.generated);
  const full = S.manifest.lastFull ? new Date(S.manifest.lastFull) : null;
  // Pick up any games that finished since the last build, once at start-up.
  setTimeout(() => Promise.all(["schedule", "standings"].map(f => load(S.manifest.current, f))).then(() => refreshScores(true)), 500);
  $("#foot").innerHTML = `Data from the NHL, Natural Stat Trick, MoneyPuck, the AHL and the ECHL, last updated ${dayFmt.format(gen)} at ${timeFmt.format(gen)}${full && +full !== +gen ? ` (advanced player and goalie stats ${dayFmt.format(full)} at ${timeFmt.format(full)})` : ""}. Scores, standings, basic skater stats and minor league stats refresh through the day; advanced player and goalie stats once a day. Built for personal use.`;
  render();
}

init();
