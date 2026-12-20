#!/usr/bin/env python3
"""
Builds the JSON data behind the NHLStats website.

Runs on GitHub Actions (see .github/workflows/build.yml). Standard library only.

Sources
  NHL (api-web.nhle.com, api.nhle.com)   standings, schedules, scores, skater totals
  Natural Stat Trick (data site, needs a key in the NST_KEY secret)
                                         per-game team stats, skater advanced stats
  MoneyPuck                              goalie season stats and game-by-game logs

Modes
  full   everything for the current season, plus any past season not built yet
  light  current season standings, scores and per-game team stats only;
         everything else is carried over from the published site
  auto   full once a day (10:00 UTC run) or when nothing is published yet

Output: site/data/manifest.json and site/data/<season>/*.json
"""

import csv
import datetime as dt
import io
import json
import os
import re
import sys
import time
import unicodedata
import xml.etree.ElementTree as ET
import urllib.error
import urllib.parse
import urllib.request

NHL = "https://api-web.nhle.com/v1/"
STATS = "https://api.nhle.com/stats/rest/en/"
NST = "https://data.naturalstattrick.com/"
MP = "https://moneypuck.com/moneypuck/playerData/"

OUT = os.path.join(os.path.dirname(__file__), "..", "site", "data")
SITE_URL = os.environ.get("SITE_URL", "").rstrip("/")
NST_KEY = os.environ.get("NST_KEY", "").strip()
MODE = os.environ.get("MODE", "auto").strip() or "auto"
SEASONS_BACK = 2  # past seasons to offer besides the current one
# Bump when the meaning of a data file changes, so past seasons rebuild once.
DATA_VERSION = 3

SEASON_GAMES = {
    20262027: 84, 20252026: 82, 20242025: 82, 20232024: 82, 20222023: 82,
    20212022: 82, 20202021: 56, 20192020: 82, 20182019: 82,
}

# NST spells a few teams its own way; map every spelling to the NHL code.
NST_TEAM_NAMES = {
    "Anaheim Ducks": "ANA", "Arizona Coyotes": "ARI", "Boston Bruins": "BOS",
    "Buffalo Sabres": "BUF", "Calgary Flames": "CGY", "Carolina Hurricanes": "CAR",
    "Chicago Blackhawks": "CHI", "Colorado Avalanche": "COL",
    "Columbus Blue Jackets": "CBJ", "Dallas Stars": "DAL", "Detroit Red Wings": "DET",
    "Edmonton Oilers": "EDM", "Florida Panthers": "FLA", "Los Angeles Kings": "LAK",
    "Minnesota Wild": "MIN", "Montreal Canadiens": "MTL", "Montréal Canadiens": "MTL",
    "Nashville Predators": "NSH", "New Jersey Devils": "NJD",
    "New York Islanders": "NYI", "New York Rangers": "NYR", "Ottawa Senators": "OTT",
    "Philadelphia Flyers": "PHI", "Pittsburgh Penguins": "PIT", "San Jose Sharks": "SJS",
    "Seattle Kraken": "SEA", "St Louis Blues": "STL", "St. Louis Blues": "STL",
    "Tampa Bay Lightning": "TBL", "Toronto Maple Leafs": "TOR", "Utah Mammoth": "UTA",
    "Utah Hockey Club": "UTA", "Utah HC": "UTA", "Vancouver Canucks": "VAN",
    "Vegas Golden Knights": "VGK", "Washington Capitals": "WSH", "Winnipeg Jets": "WPG",
}
NST_TEAM_CODES = {"N.J": "NJD", "S.J": "SJS", "T.B": "TBL", "L.A": "LAK"}

notes = []


def note(msg, level="notice"):
    """Shows up as an annotation on the GitHub Actions run."""
    notes.append(msg)
    print(f"::{level}::{msg}", flush=True)


# ------------------------------------------------------------------ fetching

def fetch(url, headers=None, tries=3, timeout=60):
    h = {"User-Agent": "NHLStats site builder (github.com/jaybeehan/NHLStats)"}
    h.update(headers or {})
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=h)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            last = e
            if e.code in (400, 401, 403, 404):
                break
            if e.code == 429:  # rate limited: back off properly before retrying
                try:
                    wait = int(e.headers.get("Retry-After") or 0)
                except ValueError:
                    wait = 0
                time.sleep(min(max(wait, 15 * (i + 1)), 90))
                continue
        except Exception as e:  # noqa: BLE001
            last = e
        time.sleep(2 * (i + 1))
    raise RuntimeError(f"{url.split('?')[0]}: {last}")


def fetch_json(url):
    return json.loads(fetch(url))


def nst(page, params):
    if not NST_KEY:
        raise RuntimeError("no NST_KEY secret")
    time.sleep(1.5)  # be polite to NST
    return fetch(NST + page + "?" + urllib.parse.urlencode(params),
                 headers={"nst-key": NST_KEY}, timeout=120)


# ------------------------------------------------------------- html tables

def clean(cell):
    cell = re.sub(r"<script\b.*?</script>|<style\b.*?</style>", "", cell, flags=re.S | re.I)
    cell = re.sub(r"<[^>]*>", " ", cell)
    cell = (cell.replace("&nbsp;", " ").replace("&#160;", " ").replace("&amp;", "&")
            .replace("&quot;", '"').replace("&#39;", "'").replace("&apos;", "'"))
    return re.sub(r"\s+", " ", cell).strip()


def parse_rows(html):
    rows = []
    for tr in re.findall(r"<tr\b[^>]*>.*?</tr>", html, flags=re.S | re.I):
        cells = re.findall(r"<(?:th|td)\b[^>]*>.*?</(?:th|td)>", tr, flags=re.S | re.I)
        rows.append([clean(c) for c in cells])
    return rows


def find_table(html, required):
    """Header row containing all `required` names, plus the rows under it."""
    def build(rows):
        idx = next((i for i, r in enumerate(rows) if all(n in r for n in required)), -1)
        if idx < 0:
            return None
        head = rows[idx]
        body = [r for r in rows[idx + 1:] if len(r) > 1 and not all(n in r for n in required)]
        body = [(r + [""] * len(head))[:len(head)] for r in body]
        return head, body

    for t in re.findall(r"<table\b.*?</table>", html, flags=re.S | re.I):
        got = build(parse_rows(t))
        if got and got[1]:
            return got
    got = build(parse_rows(html))  # header and rows split across tables
    if got:
        return got
    title = re.search(r"<title[^>]*>(.*?)</title>", html, flags=re.S | re.I)
    raise RuntimeError(f"table with {required} not found (page '{clean(title.group(1)) if title else '?'}', {len(html)} chars)")


def num(v):
    """Number from a table cell. Times like '58:23' (or '1:02:05') become minutes."""
    t = str(v).replace(",", "").strip()
    if re.fullmatch(r"\d+(:\d{1,2}){1,2}", t):
        parts = [int(x) for x in t.split(":")]
        if len(parts) == 3:
            return parts[0] * 60 + parts[1] + parts[2] / 60
        return parts[0] + parts[1] / 60
    try:
        return float(t)
    except ValueError:
        return None


def rnd(v, d=2):
    return None if v is None else round(v, d)


# ------------------------------------------------------------------ seasons

def current_season(today=None):
    today = today or dt.date.today()
    start = today.year if today.month >= 9 else today.year - 1
    return start * 10000 + start + 1


def label(season):
    s = str(season)
    return f"{s[:4]}-{s[6:]}"


# ------------------------------------------------------------- NHL sources

def nhl_standings(season, is_current):
    date = "now"
    if not is_current:
        seasons = fetch_json(NHL + "standings-season").get("seasons", [])
        match = next((x for x in seasons if x.get("id") == season), None)
        if match:
            date = match.get("standingsEnd") or date
    raw = fetch_json(NHL + f"standings/{date}").get("standings", [])
    out = []
    for t in raw:
        def g(k, d=0):
            v = t.get(k, d)
            return v.get("default") if isinstance(v, dict) else v
        out.append({
            "team": g("teamAbbrev"), "name": g("teamName"), "nick": g("teamCommonName"),
            "conf": g("conferenceName"), "div": g("divisionName"),
            "gp": g("gamesPlayed"), "w": g("wins"), "l": g("losses"), "otl": g("otLosses"),
            "pts": g("points"), "pct": g("pointPctg"),
            "rw": g("regulationWins"), "row": g("regulationPlusOtWins"),
            "gf": g("goalFor"), "ga": g("goalAgainst"),
            "home": f"{g('homeWins')}-{g('homeLosses')}-{g('homeOtLosses')}",
            "road": f"{g('roadWins')}-{g('roadLosses')}-{g('roadOtLosses')}",
            "l10": f"{g('l10Wins')}-{g('l10Losses')}-{g('l10OtLosses')}",
            "streak": f"{g('streakCode', '')}{g('streakCount', '')}",
            "logo": g("teamLogo", ""),
        })
    if len(out) < 30:
        raise RuntimeError(f"standings returned {len(out)} teams")
    return {"date": date, "teams": out}


def game_row(g, date=None):
    final = g.get("gameState") in ("OFF", "FINAL")
    live = g.get("gameState") in ("LIVE", "CRIT")
    home, away = g.get("homeTeam", {}), g.get("awayTeam", {})
    outcome = g.get("gameOutcome") or {}
    return [
        g["id"], date or g.get("gameDate", ""), g.get("startTimeUTC", ""),
        away.get("abbrev"), home.get("abbrev"), g.get("gameState", ""),
        away.get("score") if (final or live) else None,
        home.get("score") if (final or live) else None,
        outcome.get("lastPeriodType", "") if final else "",
    ]


SCHEDULE_COLS = ["id", "date", "start", "away", "home", "state", "as", "hs", "ended"]


def nhl_schedule(season, teams):
    games = {}
    for abbr in teams:
        try:
            data = fetch_json(NHL + f"club-schedule-season/{abbr}/{season}")
        except Exception as e:  # noqa: BLE001
            note(f"{label(season)} schedule for {abbr} failed: {e}", "warning")
            continue
        for g in data.get("games", []):
            if g.get("gameType") == 2 and g["id"] not in games:
                games[g["id"]] = game_row(g)
    rows = sorted(games.values(), key=lambda r: r[2])
    if not rows:
        raise RuntimeError("no games found")
    return {"cols": SCHEDULE_COLS, "games": rows}


def nhl_week(schedule):
    """Merge the NHL's current week (3 days back, 3 ahead) into a schedule."""
    start = (dt.date.today() - dt.timedelta(days=3)).isoformat()
    week = fetch_json(NHL + f"schedule/{start}").get("gameWeek", [])
    by_id = {r[0]: r for r in schedule["games"]}
    n = 0
    for day in week:
        for g in day.get("games", []):
            if g.get("gameType") == 2:
                by_id[g["id"]] = game_row(g, day.get("date"))
                n += 1
    schedule["games"] = sorted(by_id.values(), key=lambda r: r[2])
    return n


def season_filter(season):
    """One regular season, written exactly the way NHL.com's stats pages write
    it. The API rejects "seasonId=X and gameTypeId=2" (Unsupported request) and
    the reversed seasonId>= / seasonId<= order."""
    return {"factCayenneExp": "gamesPlayed>=1",
            "cayenneExp": f"gameTypeId=2 and seasonId<={season} and seasonId>={season}"}


def stats_all(endpoint, params, sort, page=100):
    """Every row from an NHL stats API endpoint. The API ignores limit=-1 and
    returns at most 100 rows, so walk through it a page at a time. `sort` is a
    list of (property, direction); end it with a unique key so pages don't
    overlap or skip rows."""
    spec = json.dumps([{"property": p, "direction": d} for p, d in sort], separators=(",", ":"))
    out, total = [], None
    while total is None or len(out) < total:
        # Since Dec 17 2026 the API only accepts queries shaped like NHL.com's
        # own stats pages (same params, same order); anything else is a 400.
        q = urllib.parse.urlencode({"isAggregate": "false", "isGame": "false", "sort": spec,
                                    "start": len(out), "limit": page, **params})
        resp = fetch_json(STATS + endpoint + "?" + q)
        data = resp.get("data", [])
        total = resp.get("total", len(out) + len(data))
        if not data:
            break
        out += data
    if total and len(out) < total:
        raise RuntimeError(f"{endpoint}: got {len(out)} of {total} rows")
    return out


def nhl_skaters(season):
    """Every skater's season totals, with NHL player IDs (used for links)."""
    data = stats_all("skater/summary",
                     season_filter(season),
                     [("points", "DESC"), ("goals", "DESC"), ("playerId", "ASC")])
    cols = ["id", "name", "teams", "pos", "gp", "g", "a", "p", "pm", "pim", "ppp", "shots", "toi"]
    rows = []
    for p in data:
        rows.append([
            p.get("playerId"), p.get("skaterFullName"), p.get("teamAbbrevs") or "",
            p.get("positionCode"), p.get("gamesPlayed"), p.get("goals"), p.get("assists"),
            p.get("points"), p.get("plusMinus"), p.get("penaltyMinutes"), p.get("ppPoints"),
            p.get("shots"), rnd((p.get("timeOnIcePerGame") or 0) / 60, 2),
        ])
    return {"cols": cols, "rows": rows}


TEAM_SUMMARY = {
    "gp": "gamesPlayed", "gf": "goalsFor", "ga": "goalsAgainst",
    "gfpg": "goalsForPerGame", "gapg": "goalsAgainstPerGame",
    "pp": "powerPlayPct", "pk": "penaltyKillPct",
    "ppnet": "powerPlayNetPct", "pknet": "penaltyKillNetPct",
    "sfpg": "shotsForPerGame", "sapg": "shotsAgainstPerGame", "fo": "faceoffWinPct",
}


def nhl_team_summary(season, name_to_code):
    """Special teams, shots and faceoffs for every team (NHL stats API)."""
    data = stats_all("team/summary",
                     season_filter(season),
                     [("teamId", "ASC")])
    cols = ["team"] + list(TEAM_SUMMARY)
    rows, unknown = [], []
    for t in data:
        name = t.get("teamFullName", "")
        code = name_to_code.get(name) or NST_TEAM_NAMES.get(name)
        if not code:
            unknown.append(name)
            continue
        rows.append([code] + [t.get(v) for v in TEAM_SUMMARY.values()])
    if unknown:
        note(f"{label(season)} team summary: names not recognised: {', '.join(unknown)}", "warning")
    if not rows:
        raise RuntimeError("no team summary rows")
    return {"cols": cols, "rows": rows}


# -------------------------------------------------------------- NST sources

TEAMGAME_STATS = ["TOI", "CF", "CA", "FF", "FA", "SF", "SA", "GF", "GA",
                  "xGF", "xGA", "SCF", "SCA", "HDCF", "HDCA",
                  # high-danger shots and goals, and medium/low-danger chances
                  "HDSF", "HDSA", "HDGF", "HDGA", "MDCF", "MDCA", "LDCF", "LDCA"]


def nst_team_games(season):
    """Every team's per-game totals: all situations, 5v5, power play, penalty kill."""
    out = {"cols": ["date", "team", "sit"] + TEAMGAME_STATS, "rows": []}
    unknown = set()
    for sit in ("all", "5v5", "pp", "pk"):
        html = nst("games.php", {
            "fromseason": season, "thruseason": season, "stype": 2, "sit": sit,
            "loc": "B", "team": "All", "team2": "All", "rate": "n"})
        head, body = find_table(html, ["Game", "Team", "GF", "GA", "xGF", "xGA"])
        ix = {n: head.index(n) for n in head}
        if "TOI" not in ix:
            # NST sometimes labels it differently ("TOI (min)", "Time on Ice").
            alt = next((n for n in head if re.match(r"(toi|time on ice)", n, re.I)), None)
            if alt:
                ix["TOI"] = ix[alt]
            elif sit == "all":
                note(f"{label(season)} team games: no TOI column; headers are: {' | '.join(head)}", "warning")
        for r in body:
            name = r[ix["Team"]]
            team = NST_TEAM_NAMES.get(name)
            if not team:
                unknown.add(name)
                continue
            date = r[ix["Game"]][:10]
            stats = [rnd(num(r[ix[c]])) if c in ix else None for c in TEAMGAME_STATS]
            out["rows"].append([date, team, sit] + stats)
    if unknown:
        note(f"{label(season)}: NST team names not recognised: {', '.join(sorted(unknown))}", "warning")
    return out


SKATER_STD = {"Position": "pos", "GP": "gp", "TOI": "toi", "Goals": "g",
              "Total Assists": "a", "Total Points": "p", "ixG": "ixg", "iHDCF": "ihdcf",
              "Shots": "sog", "iCF": "icf"}
SKATER_OI = {"CF%": "cf", "xGF%": "xgf", "HDCF%": "hdcf", "GF%": "gfp",
             "On-Ice SH%": "oish", "On-Ice SV%": "oisv", "PDO": "pdo",
             "Off. Zone Start %": "ozs"}


def nst_skaters(season):
    cols = ["sit", "name", "team"] + list(SKATER_STD.values()) + list(SKATER_OI.values())
    out = {"cols": cols, "rows": []}
    missing = set()
    for sit in ("5v5", "all", "ev", "pp", "pk"):
        def page(stdoi):
            return nst("playerteams.php", {
                "fromseason": season, "thruseason": season, "stype": 2, "sit": sit,
                "score": "all", "stdoi": stdoi, "rate": "n", "team": "ALL", "pos": "S",
                "loc": "B", "toi": 0, "gpfilt": "none", "fd": "", "td": "",
                "tgp": 410, "lines": "single", "draftteam": "ALL"})
        try:
            sh, sb = find_table(page("std"), ["Player", "GP", "TOI"])
            oh, ob = find_table(page("oi"), ["Player", "GP", "TOI"])
        except Exception as e:  # noqa: BLE001
            note(f"{label(season)} skaters {sit} failed: {e}", "warning")
            continue
        si = {n: sh.index(n) for n in sh}
        oi = {n: oh.index(n) for n in oh}
        missing |= {k for k in SKATER_STD if k not in si} | {k for k in SKATER_OI if k not in oi}
        team_of = lambda r, ix: r[ix["Team"]] if "Team" in ix else ""  # noqa: E731
        on_ice = {(r[oi["Player"]], team_of(r, oi)): r for r in ob}
        for r in sb:
            name, teams = r[si["Player"]], team_of(r, si)
            if not name:
                continue
            o = on_ice.get((name, teams), [])
            codes = ", ".join(NST_TEAM_CODES.get(t.strip(), t.strip()) for t in teams.split(",") if t.strip())
            vals = []
            for k in SKATER_STD:
                v = r[si[k]] if k in si else ""
                vals.append(v if k == "Position" else rnd(num(v)))
            for k in SKATER_OI:
                v = o[oi[k]] if (k in oi and o) else ""
                vals.append(rnd(num(v), 3 if k == "PDO" else 2))
            out["rows"].append([sit, name, codes] + vals)
    if missing:
        note(f"{label(season)} skaters: NST columns not found: {', '.join(sorted(missing))}", "warning")
    if not out["rows"]:
        raise RuntimeError("no skater rows")
    return out


# ---------------------------------------------------------- MoneyPuck sources

def mp_csv(url):
    return list(csv.DictReader(io.StringIO(fetch(url, timeout=90))))


GOALIE_COLS = ["id", "name", "team", "sit", "gp", "toi", "xga", "ga", "sa",
               "hdxga", "hdga", "hdsa"]


def mp_goalies(season):
    rows = mp_csv(MP + f"seasonSummary/{str(season)[:4]}/regular/goalies.csv")
    out = []
    for r in rows:
        out.append([
            int(r["playerId"]), r["name"], r["team"], r["situation"],
            int(float(r["games_played"] or 0)), rnd(num(r["icetime"]) / 60, 1),
            rnd(num(r["xGoals"])), rnd(num(r["goals"]), 0), rnd(num(r["ongoal"]), 0),
            rnd(num(r.get("highDangerxGoals"))), rnd(num(r.get("highDangerGoals")), 0),
            rnd(num(r.get("highDangerShots")), 0),
        ])
    if not out:
        raise RuntimeError("no goalie rows")
    return {"cols": GOALIE_COLS, "rows": out}


GLOG_COLS = ["date", "id", "name", "team", "opp", "ha", "sit", "toi", "sa", "ga",
             "xga", "hdsa", "hdga", "hdxga", "prov"]
# prov = 1 marks a stand-in row from the NHL boxscore (saves and goals only, no
# expected goals) for a game MoneyPuck hasn't posted yet; 0 is a MoneyPuck row.
OLD_GLOG_COLS = GLOG_COLS[:-1]


def glog_rows(data):
    """Rows of a goalie log file in the current layout (older files lack prov)."""
    cols = (data or {}).get("cols")
    if cols == GLOG_COLS:
        return list(data.get("rows", []))
    if cols == OLD_GLOG_COLS:
        return [list(r) + [0] for r in data.get("rows", [])]
    return []


def mp_goalie_games(ids, seasons):
    """Game-by-game rows for each goalie, split by season. Career files are per
    goalie, so one download covers every season."""
    by_season = {s: [] for s in seasons}
    starts = {str(s)[:4]: s for s in seasons}
    # MoneyPuck rate-limits bursts, so go gently and give failures a second pass.
    files, failed = {}, []
    for pid in sorted(ids):
        try:
            files[pid] = mp_csv(MP + f"careers/gameByGame/regular/goalies/{pid}.csv")
        except Exception:  # noqa: BLE001
            failed.append(pid)
        time.sleep(1.0)
    if failed:
        time.sleep(60)
        for pid in list(failed):
            try:
                files[pid] = mp_csv(MP + f"careers/gameByGame/regular/goalies/{pid}.csv")
                failed.remove(pid)
            except Exception:  # noqa: BLE001
                pass
            time.sleep(3.0)
    for pid, rows in files.items():
        for r in rows:
            s = starts.get(str(r.get("season", "")))
            if not s or r.get("situation") == "other":
                continue
            toi = num(r.get("icetime")) or 0
            if toi <= 0:
                continue
            d = str(r.get("gameDate", ""))
            by_season[s].append([
                f"{d[:4]}-{d[4:6]}-{d[6:8]}", pid, r.get("name"), r.get("playerTeam"),
                r.get("opposingTeam"), "H" if r.get("home_or_away") == "HOME" else "A",
                r.get("situation"), rnd(toi / 60, 1), rnd(num(r.get("ongoal")), 0),
                rnd(num(r.get("goals")), 0), rnd(num(r.get("xGoals")), 3),
                rnd(num(r.get("highDangerShots")), 0), rnd(num(r.get("highDangerGoals")), 0),
                rnd(num(r.get("highDangerxGoals")), 3), 0,
            ])
    if failed:
        # Keep what was published before for these goalies rather than dropping them.
        kept = 0
        for s in seasons:
            old_rows = [r for r in glog_rows(load_prev(s, "goaliegames")) if r[1] in failed and not r[14]]
            by_season[s].extend(old_rows)
            kept += len(old_rows)
        note(f"goalie game logs: {len(failed)} of {len(ids)} goalies could not be downloaded "
             f"({', '.join(map(str, failed))}); kept {kept} previously published rows for them", "warning")
    return {s: {"cols": GLOG_COLS, "rows": rows} for s, rows in by_season.items()}


def toi_min(v):
    try:
        m, sec = str(v).split(":")
        return int(m) + int(sec) / 60
    except ValueError:
        return 0


def nhl_goalie_fill(season, rows, max_games=80):
    """Stand-in rows for finished games MoneyPuck hasn't posted yet.

    MoneyPuck posts each night's goalie files hours after the games (sometimes
    most of a day), so the goalie tabs used to sit a night or more behind. The
    NHL's boxscore has the saves, goals and minutes right after the final horn,
    so any finished game with no goalie rows for a team gets rows from there,
    marked prov=1. They carry no expected goals, and they're dropped as soon as
    MoneyPuck's own rows for that game arrive."""
    real = [r for r in rows if not r[14]]
    covered = {(r[0], r[3]) for r in real if r[6] == "all"}
    try:
        with open(os.path.join(season_dir(season), "schedule.json")) as f:
            sched = json.load(f)
    except Exception as e:  # noqa: BLE001
        note(f"goalie fill: no schedule ({e})", "warning")
        return real, 0
    c = {k: i for i, k in enumerate(sched["cols"])}
    todo = []
    for g in sched["games"]:
        if g[c["state"]] not in ("OFF", "FINAL"):
            continue
        d, a, h = g[c["date"]], g[c["away"]], g[c["home"]]
        sides = [(t, o, ha) for t, o, ha in ((a, h, "A"), (h, a, "H")) if (d, t) not in covered]
        if sides:
            todo.append((g[c["id"]], d, sides))
    if not todo:
        return real, 0
    todo = todo[-max_games:]  # newest first matter most; older gaps are MoneyPuck's to fill
    names = {r[1]: r[2] for r in real}
    try:
        with open(os.path.join(season_dir(season), "goalies.json")) as f:
            names.update({r[0]: r[1] for r in json.load(f)["rows"]})
    except Exception:  # noqa: BLE001
        pass
    out, games_done, failed = [], 0, 0
    for gid, d, sides in todo:
        try:
            box = fetch_json(NHL + f"gamecenter/{gid}/boxscore")
        except Exception:  # noqa: BLE001
            failed += 1
            continue
        if box.get("gameState") not in ("OFF", "FINAL"):
            continue
        pg = box.get("playerByGameStats", {})
        added = False
        for t, o, ha in sides:
            key = "awayTeam" if ha == "A" else "homeTeam"
            for gk in pg.get(key, {}).get("goalies", []):
                toi = toi_min(gk.get("toi", "0:00"))
                if toi <= 0:
                    continue
                pid = gk["playerId"]
                if pid not in names:
                    try:
                        land = fetch_json(NHL + f"player/{pid}/landing")
                        names[pid] = f"{land['firstName']['default']} {land['lastName']['default']}"
                    except Exception:  # noqa: BLE001
                        names[pid] = gk.get("name", {}).get("default", str(pid))
                out.append([d, pid, names[pid], t, o, ha, "all", rnd(toi, 1),
                            int(gk.get("shotsAgainst") or 0), int(gk.get("goalsAgainst") or 0),
                            None, None, None, None, 1])
                added = True
        games_done += added
    if out or failed:
        note(f"goalie fill: {games_done} games from NHL boxscores while MoneyPuck catches up"
             + (f"; {failed} boxscores failed (retried next run)" if failed else ""))
    return real + out, games_done


def set_output(name, value):
    """Pass a value to later workflow steps (no-op outside GitHub Actions)."""
    path = os.environ.get("GITHUB_OUTPUT")
    if path:
        with open(path, "a") as f:
            f.write(f"{name}={value}\n")


# ------------------------------------------------- AHL / ECHL (HockeyTech)

# Public keys the league websites themselves use to read their stats.
HOCKEYTECH = {
    "AHL": {"key": "50c2cd9b5e18e390", "client": "ahl"},
    "ECHL": {"key": "2c2b89ea7345cae8", "client": "echl"},
}
HT = "https://lscluster.hockeytech.com/feed/index.php"


def ht(league, params):
    cfg = HOCKEYTECH[league]
    q = dict(params, key=cfg["key"], client_code=cfg["client"], fmt="json", lang="en")
    text = fetch(HT + "?" + urllib.parse.urlencode(q), timeout=60).strip()
    if text.startswith("(") and text.endswith(")"):
        text = text[1:-1]  # some feeds wrap the JSON in parentheses
    return json.loads(text)


def ht_season_id(league, season):
    seasons = ht(league, {"feed": "modulekit", "view": "seasons"})["SiteKit"]["Seasons"]
    want = f"{label(season)} Regular Season"
    match = next((x for x in seasons if x.get("season_name") == want), None)
    if not match:
        raise RuntimeError(f"{league}: no season named {want}")
    return match["season_id"]


def ht_rows(payload):
    """statviewfeed tables: [ {sections: [ {data: [ {row: {...}} ]} ]} ]"""
    first = payload[0] if isinstance(payload, list) else payload
    out = []
    for sec in first.get("sections", []):
        for d in sec.get("data", []):
            row = d.get("row") or {}
            if row.get("player_id"):
                out.append((row, d.get("prop") or {}))
    return out


def mins(v):
    return num(v)


MINOR_GOALIE_COLS = ["league", "id", "name", "team", "gp", "toi", "sa", "sv", "ga", "w", "l", "otl", "so"]
MINOR_GAME_COLS = ["league", "id", "date", "game", "team", "toi", "sa", "sv", "ga", "dec", "so", "gameId"]
MINOR_SCHED_COLS = ["league", "gameId", "date", "start", "away", "home", "as", "hs", "state", "ended", "status", "venue"]
MINOR_SKATER_COLS = ["league", "id", "name", "team", "pos", "gp", "g", "a", "p", "pm", "pim",
                     "ppg", "shg", "sog", "rookie"]


def minor_goalies(season):
    """Every AHL and ECHL goalie this season, with game logs, plus every skater's
    season totals."""
    goalies, games, skaters, sched, teams, seasons = [], [], [], [], {}, {}
    for league in HOCKEYTECH:
        sid = ht_season_id(league, season)
        seasons[league] = sid
        try:
            for g in ht(league, {"feed": "modulekit", "view": "schedule", "season_id": sid})["SiteKit"]["Schedule"]:
                fin, live = str(g.get("final")) == "1", str(g.get("started")) == "1"
                ended = ("SO" if str(g.get("shootout")) == "1" else
                         "OT" if str(g.get("overtime") or "0") not in ("0", "") or int(num(g.get("period")) or 0) > 3 else "") if fin else ""
                sched.append([league, str(g.get("game_id")), g.get("date_played", ""), g.get("GameDateISO8601", ""),
                              g.get("visiting_team_code", ""), g.get("home_team_code", ""),
                              int(num(g.get("visiting_goal_count")) or 0) if (fin or live) else None,
                              int(num(g.get("home_goal_count")) or 0) if (fin or live) else None,
                              "final" if fin else "live" if live else "", ended,
                              "" if fin else str(g.get("game_status") or ""), g.get("venue_name") or ""])
        except Exception as e:  # noqa: BLE001
            note(f"{league} schedule: {e}", "warning")
        tl = ht(league, {"feed": "modulekit", "view": "teamsbyseason", "season_id": sid})
        teams[league] = [{"id": t["id"], "name": t["name"], "code": t.get("code", "")}
                         for t in tl["SiteKit"]["Teamsbyseason"]]
        try:
            sk = ht_rows(ht(league, {"feed": "statviewfeed", "view": "players", "season": sid,
                                     "team": "all", "position": "skaters", "statsType": "standard",
                                     "limit": 3000, "first": 0, "sort": "points", "qualified": "all",
                                     "rookies": 0, "division": -1}))
        except Exception as e:  # noqa: BLE001
            note(f"{league} skaters: {e}", "warning")
            sk = []
        n = lambda v: int(num(v) or 0)  # noqa: E731
        # The ECHL skater feed gives only the team name, not its code.
        code_of = {t["name"]: t["code"] for t in teams[league]}
        for row, _ in sk:
            if not row.get("team_code"):
                row["team_code"] = code_of.get(row.get("team_name"), "")
            if n(row.get("games_played")) <= 0 or row.get("position") == "G":
                continue
            skaters.append([league, row["player_id"], row.get("name"), row.get("team_code"), row.get("position", ""),
                            n(row.get("games_played")), n(row.get("goals")), n(row.get("assists")),
                            n(row.get("points")), n(row.get("plus_minus")), n(row.get("penalty_minutes")),
                            n(row.get("power_play_goals")), n(row.get("short_handed_goals")),
                            n(row.get("shots")), 1 if str(row.get("rookie")) == "1" else 0])
        rows = ht_rows(ht(league, {"feed": "statviewfeed", "view": "players", "season": sid,
                                   "team": "all", "position": "goalies", "statsType": "standard",
                                   "limit": 1000, "first": 0, "sort": "gaa", "qualified": "all",
                                   "rookies": 0, "division": -1}))
        for row, _ in rows:
            gp = int(num(row.get("games_played")) or 0)
            if gp <= 0:
                continue
            pid = row["player_id"]
            sa = int(num(row.get("shots")) or num(row.get("shots_against")) or 0)
            ga = int(num(row.get("goals_against")) or 0)
            sv = int(num(row.get("saves")) or 0)
            if sa and (not sv or sv + ga != sa):
                sv = sa - ga  # the ECHL feed leaves saves blank
            if not row.get("team_code"):
                row["team_code"] = code_of.get(row.get("team_name"), "")
            goalies.append([league, pid, row.get("name"), row.get("team_code"), gp,
                            rnd(mins(row.get("minutes_played")), 1), sa, sv, ga,
                            int(num(row.get("wins")) or 0), int(num(row.get("losses")) or 0),
                            int(num(row.get("ot_losses")) or 0), int(num(row.get("shutouts")) or 0)])
            try:
                log = ht(league, {"feed": "statviewfeed", "view": "player", "player_id": pid,
                                  "season_id": sid, "site_id": 0, "statsType": "standard"})
            except Exception as e:  # noqa: BLE001
                note(f"{league} game log for {row.get('name')}: {e}", "warning")
                continue
            for sec in (log.get("gameByGame") or [{}])[0].get("sections", []):
                for d in sec.get("data", []):
                    g, prop = d.get("row") or {}, d.get("prop") or {}
                    if not g.get("date_played"):
                        continue
                    link = ((prop.get("game") or {}).get("gameLink")) or ""
                    dec = "W" if str(g.get("win")) == "1" else "OTL" if str(g.get("ot_loss")) == "1" else "L" if str(g.get("loss")) == "1" else ""
                    games.append([league, pid, g["date_played"][:10], g.get("game", ""), row.get("team_code"),
                                  rnd(mins(g.get("minutes")), 1), int(num(g.get("shots_against")) or 0),
                                  int(num(g.get("saves")) or 0) or max(int(num(g.get("shots_against")) or 0) - int(num(g.get("goals_against")) or 0), 0),
                                  int(num(g.get("goals_against")) or 0),
                                  dec, int(num(g.get("shutout")) or 0), str(link)])
            time.sleep(0.25)
    if not goalies:
        raise RuntimeError("no minor league goalies")
    note(f"minor league stats: {len(skaters)} skaters, {len(goalies)} goalies, {len(games)} goalie games, {len(sched)} scheduled games")
    return {"seasons": seasons, "teams": teams,
            "skaters": {"cols": MINOR_SKATER_COLS, "rows": skaters},
            "schedule": {"cols": MINOR_SCHED_COLS, "rows": sched},
            "goalies": {"cols": MINOR_GOALIE_COLS, "rows": goalies},
            "games": {"cols": MINOR_GAME_COLS, "rows": games}}


# ---------------------------------------------------------------- socials

SUBREDDITS = {
    "ANA": "AnaheimDucks", "BOS": "BostonBruins", "BUF": "sabres", "CGY": "CalgaryFlames",
    "CAR": "canes", "CHI": "hawks", "COL": "ColoradoAvalanche", "CBJ": "BlueJackets",
    "DAL": "DallasStars", "DET": "DetroitRedWings", "EDM": "EdmontonOilers",
    "FLA": "FloridaPanthers", "LAK": "losangeleskings", "MIN": "wildhockey", "MTL": "Habs",
    "NSH": "Predators", "NJD": "devils", "NYI": "NewYorkIslanders", "NYR": "rangers",
    "OTT": "OttawaSenators", "PHI": "Flyers", "PIT": "penguins", "SJS": "SanJoseSharks",
    "SEA": "SeattleKraken", "STL": "stlouisblues", "TBL": "TampaBayLightning", "TOR": "leafs",
    "UTA": "UtahHockeyClub", "VAN": "canucks", "VGK": "goldenknights", "WSH": "caps",
    "WPG": "winnipegjets",
}
ATOM = "{http://www.w3.org/2005/Atom}"


def news_for(name):
    q = urllib.parse.urlencode({"q": f'"{name}"', "hl": "en-CA", "gl": "CA", "ceid": "CA:en"})
    root = ET.fromstring(fetch("https://news.google.com/rss/search?" + q))
    out = []
    for item in root.iter("item"):
        src = item.find("source")
        out.append({"title": item.findtext("title", ""), "link": item.findtext("link", ""),
                    "source": src.text if src is not None else "",
                    "date": item.findtext("pubDate", "")})
        if len(out) >= 20:
            break
    return out


def reddit_for(sub):
    xml = fetch(f"https://www.reddit.com/r/{sub}/new/.rss?limit=20",
                headers={"User-Agent": "NHLStats/1.0 (personal stats page)"})
    root = ET.fromstring(xml)
    out = []
    for e in root.iter(ATOM + "entry"):
        link = e.find(ATOM + "link")
        out.append({"title": e.findtext(ATOM + "title", ""),
                    "link": link.get("href") if link is not None else "",
                    "author": (e.findtext(f"{ATOM}author/{ATOM}name", "") or "").replace("/u/", ""),
                    "date": e.findtext(ATOM + "updated", "")})
    return out[:20]


# ---------------------------------------------------------------- PGA Tour

ESPN_PGA = "https://site.api.espn.com/apis/site/v2/sports/golf/pga/scoreboard"


def pga_winner(ev):
    """The winner of a finished ESPN golf event: the player marked as winner,
    else the one ESPN lists first (a playoff winner is listed first too)."""
    comp = (ev.get("competitions") or [{}])[0]
    st = ((comp.get("status") or ev.get("status") or {}).get("type") or {})
    if re.search(r"CANCEL|POSTPONE", st.get("name") or "") or re.search(r"cancel|postpone", (st.get("description") or "").lower()):
        return {"cancelled": True}
    if st.get("state") != "post":
        return None
    cs = comp.get("competitors") or []
    if not cs:
        return None
    w = next((c for c in cs if c.get("winner") is True), None) or min(cs, key=lambda c: c.get("order") or 999)
    a = w.get("athlete") or {}
    name = a.get("displayName") or (w.get("team") or {}).get("displayName") or ""
    # Team events (the Zurich Classic) list both players.
    if not name and w.get("roster"):
        name = " / ".join((r.get("athlete") or r).get("displayName", "") for r in w["roster"])
    if not name:
        return None
    return {"name": name, "score": str(w.get("score") or ""), "flag": (a.get("flag") or {}).get("href", "")}


def pga_winners():
    """Winners of this PGA Tour season's finished tournaments, for the schedule
    on the Scoreboard tab. Finished winners carry over from the published copy,
    so each run only asks ESPN about tournaments that ended since."""
    prev = {}
    if SITE_URL:
        try:
            prev = fetch_json(f"{SITE_URL}/data/pga.json").get("winners", {})
        except Exception:  # noqa: BLE001
            prev = {}
    cal = (fetch_json(ESPN_PGA).get("leagues") or [{}])[0].get("calendar") or []
    now = dt.datetime.utcnow()
    winners, found, missing = dict(prev), 0, []
    for e in cal:
        eid = str(e.get("id", ""))
        try:
            end = dt.datetime.fromisoformat(e["endDate"].replace("Z", "+00:00")).replace(tzinfo=None)
        except Exception:  # noqa: BLE001
            continue
        if not eid or eid in winners or now < end + dt.timedelta(hours=20):
            continue
        w, seen = None, ""
        # Ask for the event itself; failing that, the scoreboard for its last day.
        for url in (f"{ESPN_PGA}?event={eid}", f"{ESPN_PGA}?dates={end:%Y%m%d}"):
            try:
                evs = fetch_json(url).get("events") or []
            except Exception:  # noqa: BLE001
                continue
            ev = next((x for x in evs if str(x.get("id")) == eid), None)
            if ev:
                c0 = (ev.get("competitions") or [{}])[0]
                t = ((c0.get("status") or ev.get("status") or {}).get("type") or {})
                seen = f"{t.get('name')}, {len(c0.get('competitors') or [])} players"
            if ev and (w := pga_winner(ev)):
                break
            time.sleep(0.3)
        if w:
            winners[eid] = w
            found += 1
        else:
            missing.append(f"{e.get('label', eid)} ({seen or 'not in feed'})")
        time.sleep(0.3)
    note(f"PGA winners: {found} new, {len(winners)} in all"
         + (f"; none yet for {', '.join(missing)}" if missing else ""), "warning" if missing else "notice")
    out = {"winners": winners}
    try:
        out["standings"], out["names"] = pga_standings()
    except Exception as e:  # noqa: BLE001
        note(f"PGA season standings: {e}", "warning")
        if SITE_URL:
            try:
                old = fetch_json(f"{SITE_URL}/data/pga.json")
                if old.get("standings"):
                    out["standings"], out["names"] = old["standings"], old.get("names", {})
            except Exception:  # noqa: BLE001
                pass
    return out


def pga_shape(n, depth=0):
    """A short outline of a JSON reply, for the build log when parsing fails."""
    if depth > 4:
        return f"[{len(n)}]" if isinstance(n, list) else "…"
    if isinstance(n, list):
        return f"[{len(n)}× {pga_shape(n[0], depth + 1) if n else ''}]"
    if isinstance(n, dict):
        parts = []
        for k, v in list(n.items())[:10]:
            if isinstance(v, (dict, list)):
                parts.append(f"{k}:{pga_shape(v, depth + 1)}")
            else:
                parts.append(f"{k}={str(v)[:25]}")
        return "{" + ", ".join(parts) + "}"
    return str(n)[:25]


def pga_standings():
    """The FedEx Cup season standings. ESPN's usual standings feed is empty for
    golf, so this uses its core API: the season's standings list, then the
    FedEx Cup table, whose players come as links. Player names and flags are
    kept from the published copy, so only new names are looked up."""
    core = "https://sports.core.api.espn.com/v2/sports/golf/leagues/pga"
    https = lambda u: u.replace("http://", "https://", 1)
    prev_names = {}
    if SITE_URL:
        try:
            prev_names = fetch_json(f"{SITE_URL}/data/pga.json").get("names", {})
        except Exception:  # noqa: BLE001
            prev_names = {}
    yr = dt.datetime.utcnow().year
    errs = []
    for season in (yr, yr - 1):
        url = f"{core}/seasons/{season}/types/2/standings"
        try:
            lst = fetch_json(url)
        except Exception as e:  # noqa: BLE001
            errs.append(f"{season}: {e}")
            continue
        tables = []
        for it in lst.get("items") or []:
            ref = it.get("$ref") if isinstance(it, dict) else None
            try:
                t = fetch_json(https(ref)) if ref else it
            except Exception as e:  # noqa: BLE001
                errs.append(f"{season} table: {e}")
                continue
            tables.append(t)
        tables = [t for t in tables if t.get("standings")]
        if not tables:
            errs.append(f"{season}: no tables; list shape {pga_shape(lst)}")
            continue
        fed = next((t for t in tables if "fedex" in (t.get("name") or "").lower()), None) \
            or max(tables, key=lambda t: len(t["standings"]))
        entries = fed["standings"]
        names, looked, cols, rows = dict(prev_names), 0, {}, []

        def pts(e):
            for rec in e.get("records") or [{"stats": e.get("stats") or []}]:
                for st in rec.get("stats") or []:
                    if st.get("name") == "cupPoints":
                        return st.get("value") or 0
            return 0
        # Leaders first, so any names not yet looked up are far down the list.
        entries = sorted(entries, key=pts, reverse=True)
        for e in entries:
            ref = (e.get("athlete") or {}).get("$ref", "")
            m = re.search(r"/athletes/(\d+)", ref)
            aid = m.group(1) if m else ""
            if aid and aid not in names and looked < 700:
                try:
                    a = fetch_json(https(ref))
                    names[aid] = {"name": a.get("displayName", ""), "flag": (a.get("flag") or {}).get("href", "")}
                except Exception:  # noqa: BLE001
                    pass
                looked += 1
            stats = {}
            for rec in e.get("records") or [{"stats": e.get("stats") or []}]:
                for st in rec.get("stats") or []:
                    nm = st.get("name") or st.get("type")
                    if not nm or nm in stats:
                        continue
                    cols.setdefault(nm, {"name": nm, "abbr": st.get("abbreviation") or st.get("shortDisplayName") or nm,
                                         "label": st.get("displayName") or st.get("description") or nm})
                    stats[nm] = [st.get("value"), st.get("displayValue")]
            who = names.get(aid, {})
            rows.append({"name": who.get("name") or f"Player {aid}", "flag": who.get("flag", ""), "s": stats})
        if not rows:
            errs.append(f"{season}: empty table; shape {pga_shape(fed)}")
            continue
        note(f"PGA season standings {season}: {len(rows)} players from {fed.get('name', '?')}, {looked} names looked up; "
             f"stats {', '.join(cols) or 'none'}" + ("" if cols else f"; entry shape {pga_shape(entries[0])}"))
        return {"name": fed.get("name") or "", "season": season, "cols": list(cols.values()), "rows": rows}, names
    raise RuntimeError("; ".join(errs) or "nothing found")

REDDIT_PER_RUN = 8   # Reddit limits anonymous readers; refresh a few teams per run


def socials(names):
    """Latest news headlines for every team, and Reddit posts for a rotating
    handful of teams per run (the rest carry over from the published copy)."""
    prev = {}
    if SITE_URL:
        try:
            prev = fetch_json(f"{SITE_URL}/data/socials.json").get("teams", {})
        except Exception:  # noqa: BLE001
            prev = {}
    out, news_ok = {}, 0
    for code, name in sorted(names.items()):
        old = prev.get(code, {})
        entry = {"news": old.get("news", []), "reddit": old.get("reddit", []),
                 "redditAt": old.get("redditAt", ""), "subreddit": SUBREDDITS.get(code, "")}
        try:
            entry["news"] = news_for(name)
            news_ok += 1
        except Exception:  # noqa: BLE001
            pass
        out[code] = entry
        time.sleep(0.3)

    due = sorted((c for c in out if out[c]["subreddit"]), key=lambda c: out[c]["redditAt"])[:REDDIT_PER_RUN]
    reddit_ok, reddit_err = 0, ""
    for code in due:
        try:
            out[code]["reddit"] = reddit_for(out[code]["subreddit"])
            out[code]["redditAt"] = dt.datetime.utcnow().replace(microsecond=0).isoformat() + "Z"
            reddit_ok += 1
        except Exception as e:  # noqa: BLE001
            reddit_err = str(e)
            if "429" in reddit_err:
                break  # rate limited: try again next run
        time.sleep(7)
    note(f"socials: news for {news_ok} teams, Reddit refreshed for {reddit_ok} of {len(due)}"
         + (f" (Reddit: {reddit_err[:120]})" if reddit_err else ""))
    return {"generated": dt.datetime.utcnow().replace(microsecond=0).isoformat() + "Z", "teams": out}


# ------------------------------------------------------------- box scores
#
# One file per season per month (data/<season>/box-YYYY-MM.json) holding every
# finished game's box score, so the page loads only the month it needs. Each
# run copies the published files and downloads just the games not in them yet
# (three small NHL requests a game), at most BOX_BUDGET games a run, newest
# first, so the first fill of past seasons spreads over a few runs.

BOX_BUDGET = 300


def _d(v):
    """NHL text fields are either plain strings or {"default": ...}."""
    if isinstance(v, dict):
        return v.get("default") or next(iter(v.values()), "")
    return v or ""


def _person(p):
    if not p:
        return ""
    if isinstance(p, str):
        return p
    n = _d(p.get("name"))
    if n:
        return n
    first, last = _d(p.get("firstName")), _d(p.get("lastName"))
    return f"{first[:1]}. {last}".strip(". ") if first else last


def _per(pd):
    pd = pd or {}
    t, n = pd.get("periodType", "REG"), pd.get("number", 0)
    if t == "SO":
        return "SO"
    if t == "OT":
        k = n - 3
        return "OT" if k <= 1 else f"{k}OT"
    return {1: "1st", 2: "2nd", 3: "3rd"}.get(n, str(n))


def box_score(gid):
    box = fetch_json(NHL + f"gamecenter/{gid}/boxscore")
    land = fetch_json(NHL + f"gamecenter/{gid}/landing")
    try:
        rail = fetch_json(NHL + f"gamecenter/{gid}/right-rail")
    except Exception:  # noqa: BLE001
        rail = {}
    a, h = box.get("awayTeam", {}), box.get("homeTeam", {})
    out = {"state": box.get("gameState", ""), "a": a.get("abbrev"), "h": h.get("abbrev"),
           "tot": [a.get("score"), h.get("score"), a.get("sog"), h.get("sog")]}

    # Line score: goals and shots by period.
    shots = {_per(p.get("periodDescriptor")): (p.get("away"), p.get("home"))
             for p in rail.get("shotsByPeriod", [])}
    lines = []
    for p in (rail.get("linescore") or {}).get("byPeriod", []):
        k = _per(p.get("periodDescriptor"))
        s = shots.get(k, (None, None))
        lines.append([k, p.get("away"), p.get("home"), s[0], s[1]])
    summary = land.get("summary") or {}
    if not lines:  # no right-rail: count goals per period instead
        for p in summary.get("scoring", []):
            k = _per(p.get("periodDescriptor"))
            gs = p.get("goals", [])
            lines.append([k, sum(1 for g in gs if not g.get("isHome")),
                          sum(1 for g in gs if g.get("isHome")), None, None])
    out["ls"] = lines

    names = {"faceoffWins": "Faceoffs", "powerPlay": "Power play", "pim": "PIM", "hits": "Hits",
             "blockedShots": "Blocked shots", "giveaways": "Giveaways", "takeaways": "Takeaways"}
    out["ts"] = [[names[s["category"]], s.get("awayValue"), s.get("homeValue")]
                 for s in rail.get("teamGameStats", []) if s.get("category") in names]

    goals = []
    for p in summary.get("scoring", []):
        per = _per(p.get("periodDescriptor"))
        if per == "SO":
            continue
        for g in p.get("goals", []):
            home = bool(g.get("isHome"))
            code = str(g.get("situationCode") or "")
            tags = []
            st = str(g.get("strength") or "").lower()
            if st in ("pp", "sh"):
                tags.append(st.upper())
            if len(code) == 4 and code[0 if home else 3] == "0":
                tags.append("EN")
            n = g.get("goalsToDate")
            who = _person(g) + (f" ({n})" if n else "")
            assists = ", ".join(_person(x) + (f" ({x['assistsToDate']})" if x.get("assistsToDate") else "")
                                for x in g.get("assists", []))
            goals.append([per, g.get("timeInPeriod", ""), _d(g.get("teamAbbrev")) or (out["h"] if home else out["a"]),
                          who, assists, " ".join(tags), f"{g.get('awayScore')}-{g.get('homeScore')}"])
    out["goals"] = goals

    so = []
    shoot = summary.get("shootout") or []
    if isinstance(shoot, dict):  # {"events": [...], ...}
        shoot = shoot.get("events") or []
    for s in shoot:
        if not isinstance(s, dict):
            continue
        so.append([_d(s.get("teamAbbrev")), _person(s), str(s.get("result", "")).lower() == "goal"])
    if so:
        out["so"] = so

    pens = []
    for p in summary.get("penalties", []):
        per = _per(p.get("periodDescriptor"))
        for x in p.get("penalties", []):
            who = _person(x.get("committedByPlayer")) or (f"Bench (served by {_person(x.get('servedBy'))})" if x.get("servedBy") else "Bench")
            desc = str(x.get("descKey") or "").replace("-", " ").strip().capitalize()
            pens.append([per, x.get("timeInPeriod", ""), _d(x.get("teamAbbrev")), who, desc, x.get("duration")])
    out["pens"] = pens

    stars = []
    for s in summary.get("threeStars", []):
        if s.get("position") == "G" or s.get("savePctg") is not None:
            line = f"{s['savePctg']:.3f} SV%".lstrip("0") if s.get("savePctg") is not None else ""
        else:
            line = f"{s.get('goals', 0)} G, {s.get('assists', 0)} A"
        stars.append([s.get("star"), _person(s), _d(s.get("teamAbbrev")), line])
    out["stars"] = stars

    pbg = box.get("playerByGameStats", {})
    for side, key in (("awayTeam", "a"), ("homeTeam", "h")):
        t = pbg.get(side, {})
        sk = []
        for p in t.get("forwards", []) + t.get("defense", []):
            sk.append([_person(p), p.get("position"), p.get("goals"), p.get("assists"), p.get("points"),
                       p.get("plusMinus"), p.get("sog"), p.get("hits"), p.get("blockedShots"),
                       p.get("pim"), p.get("toi")])
        gl = []
        for p in t.get("goalies", []):
            if not p.get("toi") or p.get("toi") in ("00:00", "0:00"):
                continue
            sa, sv = p.get("shotsAgainst"), p.get("saves")
            if sa is None and "/" in str(p.get("saveShotsAgainst", "")):
                sv, sa = (int(x) for x in p["saveShotsAgainst"].split("/"))
            gl.append([_person(p), sa, sv, p.get("savePctg"), p.get("toi"), p.get("decision") or ""])
        out["sk" + key], out["gl" + key] = sk, gl
    return out


def box_scores(seasons, prev_manifest):
    """Copy the published box score files and add newly finished games.
    Returns ({season: [months]} for the manifest, number of the current
    season's games around now that are not yet final with a box score)."""
    budget, fails, added, months_by, failed = BOX_BUDGET, 0, 0, {}, []
    active = 0
    now = dt.datetime.now(dt.timezone.utc)
    for season in seasons:  # current season first, so new games come first
        try:
            with open(os.path.join(season_dir(season), "schedule.json")) as f:
                sched = json.load(f)
        except Exception:  # noqa: BLE001
            continue
        ix = {c: i for i, c in enumerate(sched["cols"])}
        finals = [r for r in sched["games"] if r[ix["state"]] in ("OFF", "FINAL")]
        by_month = {}
        for r in finals:
            by_month.setdefault(str(r[ix["date"]])[:7], []).append(r)
        published = set(next((s.get("box", []) for s in (prev_manifest or {}).get("seasons", [])
                              if s.get("code") == season), []))
        kept = []
        for month in sorted(by_month, reverse=True):
            prev = load_prev(season, f"box-{month}") if month in published else None
            games = dict((prev or {}).get("games", {}))
            for r in sorted(by_month[month], key=lambda r: r[ix["start"]], reverse=True):
                gid = str(r[ix["id"]])
                if games.get(gid, {}).get("state") == "OFF":
                    continue  # official and final: nothing will change
                if budget <= 0 or (fails >= 10 and not added):
                    continue  # out of budget, or the NHL looks down
                budget -= 1
                try:
                    games[gid] = box_score(gid)
                    added += 1
                    fails = 0
                except Exception as e:  # noqa: BLE001
                    fails += 1
                    failed.append(f"{gid} ({e})")
            if games:
                save(season, f"box-{month}", {"games": games})
                kept.append(month)
        if season == seasons[0]:
            # Games that started in the last 8 hours or start in the next 10,
            # and aren't official yet with a box score: keep the follow-ups going.
            done = set()
            for month in kept:
                try:
                    with open(os.path.join(season_dir(season), f"box-{month}.json")) as f:
                        done |= {k for k, v in json.load(f)["games"].items() if v.get("state") == "OFF"}
                except Exception:  # noqa: BLE001
                    pass
            for r in sched["games"]:
                try:
                    start = dt.datetime.fromisoformat(str(r[ix["start"]]).replace("Z", "+00:00"))
                except ValueError:
                    continue
                if -dt.timedelta(hours=8) <= start - now <= dt.timedelta(hours=10) and str(r[ix["id"]]) not in done:
                    active += 1
        months_by[season] = sorted(kept)
    note(f"box scores: added {added} games" + ("; more next run (download limit reached)" if budget <= 0 else ""))
    if failed:
        note(f"box scores: {len(failed)} games failed, retried next run: " + "; ".join(failed[:5]), "warning")
    if active:
        note(f"box scores: {active} games tonight not final yet; follow-up runs continue")
    return months_by, active


# -------------------------------------------------------------- persistence

def season_dir(season):
    d = os.path.join(OUT, str(season))
    os.makedirs(d, exist_ok=True)
    return d


def save(season, name, data):
    with open(os.path.join(season_dir(season), name + ".json"), "w") as f:
        json.dump(data, f, separators=(",", ":"), ensure_ascii=False)


def load_prev(season, name):
    """The published copy of a data file, or None."""
    if not SITE_URL:
        return None
    try:
        return fetch_json(f"{SITE_URL}/data/{season}/{name}.json")
    except Exception:  # noqa: BLE001
        return None


def step(season, name, fn, prev_manifest, required=False):
    """Run one data step; on failure keep the published copy if there is one."""
    try:
        data = fn()
        save(season, name, data)
        return True
    except Exception as e:  # noqa: BLE001
        prev = load_prev(season, name) if prev_manifest else None
        if prev is not None:
            save(season, name, prev)
            note(f"{label(season)} {name}: {e}; kept the previous copy", "warning")
            return True
        note(f"{label(season)} {name}: {e}", "error" if required else "warning")
        return False


def refresh_goalies(cur, manifest):
    """Between full builds: catch up the current season's goalie stats.

    MoneyPuck posts each night's games at an unpredictable hour, and GitHub runs
    the schedule hours late, so waiting for the daily full build often left the
    goalie tabs a day behind. The season summary is one small download, so check
    it every run and re-download game logs only for goalies whose games played
    don't match their logged games (a new start, or a log that was behind).
    It heals itself: anything still behind is retried on the next run."""
    try:
        summary = mp_goalies(cur)
    except Exception as e:  # noqa: BLE001
        note(f"goalie refresh: {e}; kept the previous copy", "warning")
        return
    # MoneyPuck rows only: stand-ins from the NHL don't count as caught up.
    prev_rows = [r for r in glog_rows(load_prev(cur, "goaliegames")) if not r[14]]
    logged = {}
    for r in prev_rows:
        if r[6] == "all":
            logged.setdefault(r[1], set()).add(r[0])
    gp = {r[0]: r[4] for r in summary["rows"] if r[3] == "all"}
    behind = sorted(pid for pid, n in gp.items() if n and len(logged.get(pid, ())) != n)
    save(cur, "goalies", summary)
    rows = prev_rows
    if behind:
        fresh = mp_goalie_games(behind, [cur])[cur]["rows"]
        rows = [r for r in rows if r[1] not in set(behind)] + fresh
        still = sum(1 for pid in behind if len({r[0] for r in fresh if r[1] == pid and r[6] == "all"}) != gp[pid])
        note(f"goalie refresh: updated {len(behind)} goalies' game logs"
             + (f"; {still} still behind MoneyPuck's season totals (retried next run)" if still else ""))
    else:
        note("goalie refresh: game logs already match the season totals")
    rows, pending = nhl_goalie_fill(cur, rows)
    save(cur, "goaliegames", {"cols": GLOG_COLS, "rows": rows})
    entry = next(x for x in manifest["seasons"] if x["code"] == cur)
    entry["files"] = sorted(set(entry["files"]) | {"goalies", "goaliegames"})
    return pending


# --------------------------------------------------------------------- main

def main():
    os.makedirs(OUT, exist_ok=True)
    cur = current_season()
    seasons = [cur]
    for _ in range(SEASONS_BACK):
        s = seasons[-1]
        start = s // 10000 - 1
        seasons.append(start * 10000 + start + 1)

    prev_manifest = None
    if SITE_URL:
        try:
            prev_manifest = fetch_json(f"{SITE_URL}/data/manifest.json")
        except Exception:  # noqa: BLE001
            prev_manifest = None
    prev_built = {s["code"]: s for s in (prev_manifest or {}).get("seasons", [])}

    # GitHub runs scheduled jobs late or skips them (often only every few hours),
    # so "full build at 10:00 UTC" can't rely on a run landing in that hour.
    # Instead: do a full build on the first run after 10:00 UTC each day, judged
    # by when the last full build actually happened.
    now = dt.datetime.utcnow().replace(microsecond=0)
    last_full = (prev_manifest or {}).get("lastFull")
    if not last_full and (prev_manifest or {}).get("mode") == "full":
        last_full = prev_manifest.get("generated")
    try:
        last_full_t = dt.datetime.fromisoformat(last_full.rstrip("Z")) if last_full else None
    except ValueError:
        last_full_t = None
    cutoff = now.replace(hour=10, minute=0, second=0)
    if now < cutoff:
        cutoff -= dt.timedelta(days=1)
    mode = MODE
    if mode == "auto":
        mode = "full" if (not prev_manifest or not last_full_t or last_full_t < cutoff) else "light"
    if mode == "full":
        last_full = now.isoformat() + "Z"
    note(f"mode {mode} (last full build {last_full or 'unknown'}); seasons {', '.join(label(s) for s in seasons)}; NST key {'set' if NST_KEY else 'missing'}")

    files = ["standings", "schedule", "teamgames", "skaters", "leaders", "goalies", "goaliegames", "teamsummary"]
    manifest = {"generated": now.isoformat() + "Z", "lastFull": last_full,
                "mode": mode, "version": DATA_VERSION, "current": cur, "nst": bool(NST_KEY), "seasons": [], "notes": notes}

    goalie_ids = {}
    for season in seasons:
        is_cur = season == cur
        prev = prev_built.get(season)
        # Past seasons don't change: carry them over once they are complete.
        # (Complete means it has every file this builder makes, so adding a new
        # data file rebuilds older seasons once.)
        prev_complete = (bool(prev) and set(files) <= set(prev.get("files", []))
                         and (prev_manifest or {}).get("version") == DATA_VERSION)
        reuse_all = (not is_cur and prev_complete) or (mode == "light" and prev)
        have = {}
        if reuse_all:
            for name in files:
                data = load_prev(season, name)
                if data is not None:
                    save(season, name, data)
                    have[name] = True
        teams, names = [], {}

        if is_cur or not reuse_all:
            ok = step(season, "standings", lambda: nhl_standings(season, is_cur), prev, True)
            have["standings"] = ok or have.get("standings", False)
            try:
                with open(os.path.join(season_dir(season), "standings.json")) as f:
                    st = json.load(f)["teams"]
                teams = [t["team"] for t in st]
                names = {t["name"]: t["team"] for t in st}
            except Exception:  # noqa: BLE001
                teams, names = [], {}

        if is_cur and mode == "light" and have.get("schedule"):
            try:
                with open(os.path.join(season_dir(season), "schedule.json")) as f:
                    sched = json.load(f)
                n = nhl_week(sched)
                save(season, "schedule", sched)
                note(f"{label(season)}: refreshed {n} games this week")
            except Exception as e:  # noqa: BLE001
                note(f"{label(season)} week schedule: {e}", "warning")
            have["teamgames"] = step(season, "teamgames", lambda: nst_team_games(season), prev) or have.get("teamgames")
            have["teamsummary"] = step(season, "teamsummary", lambda: nhl_team_summary(season, names), prev) or have.get("teamsummary")
            # Basic skater stats are one quick NHL request, so they refresh with
            # the scores rather than waiting for the daily full build.
            have["leaders"] = step(season, "leaders", lambda: nhl_skaters(season), prev) or have.get("leaders")
        elif not reuse_all or is_cur:
            def sched_fn():
                sch = nhl_schedule(season, teams)
                if is_cur:
                    nhl_week(sch)
                return sch
            have["schedule"] = step(season, "schedule", sched_fn, prev, True)
            have["teamgames"] = step(season, "teamgames", lambda: nst_team_games(season), prev)
            have["skaters"] = step(season, "skaters", lambda: nst_skaters(season), prev)
            have["leaders"] = step(season, "leaders", lambda: nhl_skaters(season), prev)
            have["teamsummary"] = step(season, "teamsummary", lambda: nhl_team_summary(season, names), prev)
            have["goalies"] = step(season, "goalies", lambda: mp_goalies(season), prev)
            if have["goalies"]:
                with open(os.path.join(season_dir(season), "goalies.json")) as f:
                    goalie_ids[season] = {r[0] for r in json.load(f)["rows"]}

        manifest["seasons"].append({
            "code": season, "label": label(season), "games": SEASON_GAMES.get(season, 82),
            "current": is_cur, "files": sorted(k for k, v in have.items() if v),
        })

    # Minor league goalies: current season only (affiliations are current).
    cur_entry = next(x for x in manifest["seasons"] if x["code"] == cur)
    # Every run: it's a few dozen small requests, and the AHL/ECHL play most
    # nights, so a once-a-day refresh left it a day behind. (step() keeps the
    # published copy if the leagues' feed fails.)
    ok = step(cur, "minorgoalies", lambda: minor_goalies(cur), prev_built.get(cur))
    if ok:
        cur_entry["files"] = sorted(set(cur_entry["files"]) | {"minorgoalies"})

    # News and Reddit, every run.
    try:
        with open(os.path.join(season_dir(cur), "standings.json")) as f:
            names = {t["team"]: re.sub(r"Montr.al", "Montreal", t["name"]) for t in json.load(f)["teams"]}
        with open(os.path.join(OUT, "socials.json"), "w") as f:
            json.dump(socials(names), f, separators=(",", ":"), ensure_ascii=False)
        manifest["socials"] = True
    except Exception as e:  # noqa: BLE001
        note(f"socials failed: {e}", "warning")

    # PGA Tour winners for the golf schedule, every run (only new ones are fetched).
    try:
        data = pga_winners()
        with open(os.path.join(OUT, "pga.json"), "w") as f:
            json.dump(data, f, separators=(",", ":"), ensure_ascii=False)
        manifest["pga"] = True
    except Exception as e:  # noqa: BLE001
        note(f"PGA winners failed: {e}", "warning")
        if SITE_URL:
            try:
                with open(os.path.join(OUT, "pga.json"), "w") as f:
                    json.dump(fetch_json(f"{SITE_URL}/data/pga.json"), f)
                manifest["pga"] = True
            except Exception:  # noqa: BLE001
                pass

    # Goalie game logs: one download per goalie covers all seasons that need it.
    pending = 0
    if goalie_ids:
        all_ids = set().union(*goalie_ids.values())
        logs = mp_goalie_games(all_ids, list(goalie_ids))
        for season, data in logs.items():
            if season == cur:
                data["rows"], pending = nhl_goalie_fill(cur, data["rows"])
            save(season, "goaliegames", data)
            entry = next(x for x in manifest["seasons"] if x["code"] == season)
            entry["files"] = sorted(set(entry["files"]) | {"goaliegames"})
        note(f"goalie game logs: {len(all_ids)} goalies")
    elif mode == "light":
        pending = refresh_goalies(cur, manifest) or 0

    # Box scores for every finished game, filed by month.
    active = 0
    try:
        box_months, active = box_scores(seasons, prev_manifest)
        for season, months in box_months.items():
            entry = next((x for x in manifest["seasons"] if x["code"] == season), None)
            if entry is not None:
                entry["box"] = months
    except Exception as e:  # noqa: BLE001
        note(f"box scores failed: {e}", "warning")

    # Games still waiting on MoneyPuck: the workflow schedules a follow-up run.
    manifest["goaliePending"] = pending
    set_output("pending", pending)
    set_output("active", active)

    for entry in manifest["seasons"]:
        entry["complete"] = set(files) <= set(entry["files"])
        note(f"{entry['label']}: {', '.join(entry['files']) or 'nothing'}")

    with open(os.path.join(OUT, "manifest.json"), "w") as f:
        json.dump(manifest, f, indent=1)
    if not any(s["files"] for s in manifest["seasons"]):
        sys.exit("no data could be built")


if __name__ == "__main__":
    main()
