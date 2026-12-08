"""Data for the Next.js site: one JSON document per page, built from the same models the Streamlit app uses.

    uv run python scripts/export_web.py out/            # everything
    uv run python scripts/export_web.py out/ --quick    # just what moves intraday: tape, digest, screen, landing

GitHub Actions (web-data.yml) runs this on a schedule and publishes the files to the `data` branch, which the site
reads. Nothing here renders anything: every function returns plain JSON-safe data (numbers rounded, NaN -> null),
and the site does the presentation.
"""

import math
import re
from datetime import UTC, datetime

import numpy as np
import pandas as pd

import analytics as A
import catalysts as CAT
import config
import data
import ideas as I
import signal_checks

SCHEMA = 1
FRED_IDS = ("INDPRO", "CPIAUCSL", "CPILFESL", "UNRATE", "PAYEMS", "T10Y3M", "USREC", "DFF", "DGS2", "DGS10")
TAPE = [
    ("SPY", "SPY", "price"),
    ("QQQ", "QQQ", "price"),
    ("IWM", "IWM", "price"),
    ("^TNX", "US 10Y", "yield"),
    ("^VIX", "VIX", "level"),
    ("CL=F", "WTI", "price"),
]
REGIME_SHORT = {
    "Goldilocks": "Growth ↑ · Inflation ↓",
    "Reflation": "Growth ↑ · Inflation ↑",
    "Stagflation": "Growth ↓ · Inflation ↑",
    "Slowdown": "Growth ↓ · Inflation ↓",
}
CYCLICALS, DEFENSIVES = ["XLK", "XLY", "XLI", "XLF"], ["XLU", "XLP", "XLV"]


# ---------- JSON helpers ----------


def num(x, digits: int = 2):
    """A rounded float, or None for missing values (JSON has no NaN)."""
    if x is None:
        return None
    try:
        f = float(x)
    except (TypeError, ValueError):
        return None
    return None if math.isnan(f) or math.isinf(f) else round(f, digits)


def series(s: pd.Series, digits: int = 2, fmt: str = "%Y-%m-%d") -> dict:
    """{"d": [dates], "v": [values]}: compact and easy to chart."""
    s = s.dropna()
    return {"d": [d.strftime(fmt) for d in s.index], "v": [num(v, digits) for v in s.values]}


def tone(x: float | None, flat: float = 0.005) -> str:
    if x is None or pd.isna(x) or abs(x) < flat:
        return "flat"
    return "up" if x > 0 else "down"


def iso(dt) -> str | None:
    if dt is None:
        return None
    ts = pd.Timestamp(dt)
    if ts.tzinfo is None:
        ts = ts.tz_localize(UTC)
    return ts.isoformat()


def article(a: dict) -> dict:
    return {"title": a["title"], "link": a["link"], "source": a.get("source", ""), "published": iso(a.get("published"))}


def plain(text: str) -> str:
    """Strip the Streamlit app's inline HTML (bold tags, entities) from shared sentences."""
    text = re.sub(r"</?b>", "**", text)
    return re.sub(r"<[^>]+>", "", text).replace("&amp;", "&").replace("&#39;", "'")


# ---------- Shared inputs (fetched once per export run) ----------


class Inputs:
    def __init__(self):
        self.holdings = {
            s["etf"]: data.get_top_holdings(s["etf"], tuple(s["fallback_holdings"])) for s in config.FEATURED_SECTORS
        }
        tickers = {p["ticker"] for p in config.PULSE} | {config.BENCHMARK} | set(config.ALL_SECTORS)
        tickers |= set(config.INDICES) | {s["etf"] for s in config.FEATURED_SECTORS}
        tickers |= {h for hs in self.holdings.values() for h in hs} | {t for t, _, _ in TAPE}
        self.prices = data.get_prices(tuple(sorted(tickers)))
        self.today = config.today_et().isoformat()


# ---------- Pages ----------


def build_tape(inp: Inputs) -> list[dict]:
    out = []
    for ticker, label, kind in TAPE:
        if ticker not in inp.prices:
            continue
        s = inp.prices[ticker].dropna()
        last, prev = s.iloc[-1], s.iloc[-2]
        change = (last - prev) * 100 if kind == "yield" else (last / prev - 1) * 100
        out.append(
            {
                "ticker": ticker,
                "label": label,
                "kind": kind,
                "last": num(last),
                "change": num(change),
                "unit": "bp" if kind == "yield" else "%",
                "date": s.index[-1].strftime("%Y-%m-%d"),
                "spark": [num(v) for v in s.iloc[-22:].values],
            }
        )
    return out


def build_digest(inp: Inputs) -> dict:
    prices = inp.prices
    spy = prices[config.BENCHMARK]
    pulse = []
    for p in config.PULSE:
        s = prices[p["ticker"]].dropna()
        last, prev = s.iloc[-1], s.iloc[-2]
        is_yield = p["kind"] == "yield"
        pulse.append(
            {
                "label": p["label"],
                "kind": p["kind"],
                "value": num(last),
                "change": num((last - prev) * 100 if is_yield else (last / prev - 1) * 100),
                "unit": "bp" if is_yield else "%",
            }
        )

    spy_1m = data.pct_change(spy, 21)
    stats = []
    for sec in config.FEATURED_SECTORS:
        s = prices[sec["etf"]]
        stats.append(
            {
                "name": sec["name"],
                "etf": sec["etf"],
                "d1": data.pct_change(s, 1),
                "w1": data.pct_change(s, 5),
                "m1": data.pct_change(s, 21),
                "ytd": data.ytd_change(s),
                "trend": data.trend_state(s),
                "series": s,
            }
        )

    sp_d1, nq_d1 = data.pct_change(prices["^GSPC"], 1), data.pct_change(prices["^IXIC"], 1)
    by_day = sorted(stats, key=lambda x: x["d1"])
    by_month = sorted(stats, key=lambda x: x["m1"])
    tnx = prices["^TNX"].dropna()
    bp = (tnx.iloc[-1] - tnx.iloc[-2]) * 100
    vix = prices["^VIX"].dropna().iloc[-1]
    vix_mood = "calm" if vix < 15 else "normal" if vix < 20 else "elevated" if vix < 30 else "fearful"
    rate_note = (
        " Rising yields tend to weigh on rate-sensitive groups like real estate and long-duration growth stocks."
        if bp >= 5
        else " Falling yields usually help rate-sensitive groups like real estate."
        if bp <= -5
        else ""
    )
    leader = by_month[-1]
    brief = [
        f"Stocks **{'rose' if sp_d1 > 0 else 'fell'}** in the latest session: the S&P 500 {{{sp_d1:+.2f}%}} and the "
        f"Nasdaq {{{nq_d1:+.2f}%}}.",
        f"Of the six sectors, **{by_day[-1]['name']}** led ({{{by_day[-1]['d1']:+.1f}%}}) and **{by_day[0]['name']}** "
        f"lagged ({{{by_day[0]['d1']:+.1f}%}}).",
        f"Over the past month, **{leader['name']}** is the strongest at {{{leader['m1']:+.1f}%}}, against "
        f"{{{spy_1m:+.1f}%}} for the S&P 500.",
        f"The 10-year Treasury yield moved **{bp:+.0f} bp** to {tnx.iloc[-1]:.2f}%.{rate_note}",
        f"The VIX is at {vix:.1f}, which reads as **{vix_mood}** (long-run average is about 19).",
    ]

    news = data.get_news()
    sectors = []
    for st_ in stats:
        t = st_["trend"]
        rel = st_["m1"] - spy_1m
        movers = sorted(
            ((h, data.pct_change(prices[h], 1)) for h in inp.holdings[st_["etf"]] if h in prices),
            key=lambda x: x[1] if x[1] is not None else 0,
            reverse=True,
        )[:4]
        top = news.get(st_["name"], [])
        sectors.append(
            {
                "name": st_["name"],
                "etf": st_["etf"],
                "d1": num(st_["d1"]),
                "w1": num(st_["w1"]),
                "m1": num(st_["m1"]),
                "ytd": num(st_["ytd"]),
                "trend": t["label"],
                "trendTone": {"Uptrend": "up", "Recovering": "up", "Downtrend": "down", "Weakening": "down"}.get(
                    t["label"], "flat"
                ),
                "note": (
                    f"{'Up' if st_['m1'] >= 0 else 'Down'} {abs(st_['m1']):.1f}% over the past month, "
                    f"{'ahead of' if rel >= 0 else 'behind'} the S&P 500 by {abs(rel):.1f} pts. Trading "
                    f"{abs(t['vs_ma50']):.1f}% {'above' if t['vs_ma50'] >= 0 else 'below'} its 50-day average and "
                    f"{abs(t['vs_ma200']):.1f}% {'above' if t['vs_ma200'] >= 0 else 'below'} its 200-day."
                ),
                "spark": [num(v) for v in st_["series"].dropna().iloc[-63:].values],
                "movers": [{"ticker": h, "change": num(c)} for h, c in movers],
                "headline": article(top[0]) if top else None,
            }
        )

    def key(a):
        return re.sub(r"[^a-z0-9]", "", a["title"].lower())[:60]

    used = {key(news[s["name"]][0]) for s in config.FEATURED_SECTORS if news.get(s["name"])}
    reading = []
    for a in news.get("Market", []):
        if len(reading) == 3:
            break
        if key(a) not in used:
            reading.append({"tag": "Markets", **article(a)})
            used.add(key(a))
    for s in config.FEATURED_SECTORS:
        extra = [a for a in news.get(s["name"], []) if key(a) not in used]
        if extra:
            reading.append({"tag": s["name"], **article(extra[0])})
            used.add(key(extra[0]))

    chk = signal_checks.peek()
    term, definition = config.GLOSSARY[config.today_et().toordinal() % len(config.GLOSSARY)]
    return {
        "pulse": pulse,
        "brief": brief,
        "sectors": sectors,
        "caution": (
            "The trend labels describe the trend; they don't predict it. "
            + (
                f"Since 1999, sectors labeled Uptrend averaged {chk['trend_avg']:+.2f} pts vs. the S&P 500 the next "
                f"month (t = {chk['trend_t']:.1f}), which is no measurable edge."
                if chk
                else "Backtested since 1999, sectors labeled Uptrend did no better than the market the next month."
            )
        ),
        "reading": reading,
        "term": {"term": term, "definition": definition},
    }


def build_macro(inp: Inputs) -> dict | None:
    fred = data.get_fred(FRED_IDS)
    if len(fred) < len(FRED_IDS):
        return None
    panel = A.macro_panel(fred)
    regimes = A.classify_regimes(panel)
    now, as_of = regimes.iloc[-1], regimes.index[-1]
    latest = panel.loc[as_of]
    five_y = pd.Timestamp.today() - pd.DateOffset(years=5)

    def m(sid):
        return fred[sid].resample("MS").mean().interpolate(limit=2, limit_area="inside")

    cpi_yoy = panel["cpi_yoy"].dropna()
    core_yoy = (m("CPILFESL").pct_change(12, fill_method=None) * 100).dropna()
    payrolls = m("PAYEMS").diff().dropna()
    jobs_3m = payrolls.iloc[-3:].mean()
    unrate = panel["unrate"].dropna()
    ip_yoy = panel["indpro_yoy"].dropna()
    fed, y10 = fred["DFF"].iloc[-1], fred["DGS10"].iloc[-1]
    spread = fred["T10Y3M"].iloc[-1]

    monthly = data.get_prices(tuple(list(config.ALL_SECTORS) + ["SPY"]), period="max", interval="1mo")
    table, counts = A.regime_sector_returns(regimes, monthly, "SPY")
    table = table.where(counts >= 18)
    table.columns = [config.ALL_SECTORS[c] for c in table.columns]
    playbook = table.loc[now].dropna().sort_values(ascending=False)

    model = A.recession_model(panel)
    p_now = model["prob"].iloc[-1]
    growth_up, infl_up = latest["growth_mom"] > 0, latest["infl_mom"] > 0
    real_rate = fed - cpi_yoy.iloc[-1]
    chk = signal_checks.load()
    sp = inp.prices["^GSPC"].dropna()
    sp_vs_200 = (sp.iloc[-1] / sp.rolling(200).mean().iloc[-1] - 1) * 100
    stance = "Restrictive" if real_rate > 1 else "Neutral" if real_rate > 0 else "Accommodative"
    risk = "Elevated" if p_now >= 40 else "Above average" if p_now >= model["base_rate"] else "Below average"

    assessment = [
        {
            "key": "Growth",
            "value": "Accelerating" if growth_up else "Decelerating",
            "tone": "good" if growth_up else "warn",
            "detail": f"Industrial production {ip_yoy.iloc[-1]:+.1f}% YoY; payrolls {jobs_3m:+,.0f}k/month (3-mo avg); "
            f"unemployment {unrate.iloc[-1]:.1f}%.",
        },
        {
            "key": "Inflation",
            "value": "Firming" if infl_up else "Moderating",
            "tone": "warn" if infl_up else "good",
            "detail": f"CPI {cpi_yoy.iloc[-1]:.1f}% YoY, core {core_yoy.iloc[-1]:.1f}%, vs. {cpi_yoy.iloc[-7]:.1f}% six "
            "months ago; target 2.0%.",
        },
        {
            "key": "Policy",
            "value": stance,
            "tone": "warn" if stance == "Restrictive" else "flat",
            "detail": f"Fed funds {fed:.2f}%, {real_rate:+.1f} pts real; 10Y {y10:.2f}%; 10Y–3M spread {spread:+.2f} pts "
            f"({'inverted' if spread < 0 else 'positive'}).",
        },
        {
            "key": "Positioning",
            "value": f"{now} regime",
            "tone": "flat",
            "detail": f"Historically favored: {playbook.index[0]} ({playbook.iloc[0]:+.0f}), {playbook.index[1]} "
            f"({playbook.iloc[1]:+.0f}). Unfavored: {playbook.index[-1]} ({playbook.iloc[-1]:+.0f}) pts/yr vs. S&P 500.",
        },
    ]
    if chk:
        assessment.append(
            {
                "key": "Market trend",
                "value": "Invested" if sp_vs_200 > 0 else "In cash",
                "tone": "good" if sp_vs_200 > 0 else "warn",
                "detail": f"S&P 500 {sp_vs_200:+.1f}% vs. its 200-day average. Since 1994, holding it only while above cut "
                f"the worst drawdown from {chk['bh_dd']:.0f}% to {chk['filter_dd']:.0f}% at {chk['filter_cagr']:.1f}% vs. "
                f"{chk['bh_cagr']:.1f}%/yr.",
            }
        )
    assessment.append(
        {
            "key": "Recession risk",
            "value": f"{p_now:.0f}% · {risk}",
            "tone": "bad" if p_now >= 40 else "warn" if p_now >= model["base_rate"] else "good",
            "detail": f"12-month probability vs. {model['base_rate']:.0f}% unconditional base rate (logistic model, NBER dates).",
        }
    )

    def monitor(label, s, unit, good_when, src, digits=1):
        mm = s.resample("MS").last().dropna()

        def ago(k):
            return mm.iloc[-1 - k] if len(mm) > k else float("nan")

        chg = s.iloc[-1] - ago(6)
        if good_when is None or abs(chg) < 10**-digits:
            t = "flat"
        else:
            t = "good" if (chg > 0) == (good_when == "up") else "bad"
        return {
            "label": label,
            "src": src,
            "unit": unit,
            "digits": digits,
            "latest": num(s.iloc[-1], digits + 1),
            "prior": num(ago(1), digits + 1),
            "sixAgo": num(ago(6), digits + 1),
            "yearAgo": num(ago(12), digits + 1),
            "change": num(chg, digits + 1),
            "tone": t,
            "asOf": s.index[-1].strftime("%Y-%m-%d"),
            "spark": [num(v, digits + 1) for v in mm.iloc[-24:].values],
        }

    groups = [
        {
            "group": "Activity",
            "rows": [
                monitor("Industrial production, YoY", ip_yoy, "%", "up", "FRED · INDPRO"),
                monitor(
                    "Nonfarm payrolls, 3-mo avg change",
                    payrolls.rolling(3).mean().dropna(),
                    "k",
                    "up",
                    "FRED · PAYEMS",
                    0,
                ),
                monitor("Unemployment rate", unrate, "%", "down", "FRED · UNRATE"),
            ],
        },
        {
            "group": "Prices",
            "rows": [
                monitor("CPI, YoY", cpi_yoy, "%", "down", "FRED · CPIAUCSL"),
                monitor("Core CPI, YoY", core_yoy, "%", "down", "FRED · CPILFESL"),
            ],
        },
        {
            "group": "Policy & rates",
            "rows": [
                monitor("Fed funds effective rate", fred["DFF"], "%", None, "FRED · DFF", 2),
                monitor("2-year Treasury yield", fred["DGS2"], "%", None, "FRED · DGS2", 2),
                monitor("10-year Treasury yield", fred["DGS10"], "%", None, "FRED · DGS10", 2),
                monitor("10Y–3M spread", fred["T10Y3M"], " pts", "up", "FRED · T10Y3M", 2),
            ],
        },
        {
            "group": "Risk",
            "rows": [monitor("Recession probability, 12 mo", model["prob"], "%", "down", "Model · NBER", 0)],
        },
    ]

    runs = A.regime_runs(regimes[regimes.index >= "2000-01-01"])
    stats = runs.groupby("regime")["months"].agg(["sum", "mean", "max"]).reindex(A.REGIMES)
    total = stats["sum"].sum()
    lights = [
        (
            "Yield curve (10Y–3M)",
            f"{spread:+.2f} pts",
            "bad" if latest["spread_avg12"] < 0 else "warn" if spread < 0.25 else "good",
            "Inverted for a year on average = warning",
        ),
        (
            "Sahm rule",
            f"{latest['sahm']:+.2f} pts",
            "bad" if latest["sahm"] >= 0.5 else "warn" if latest["sahm"] >= 0.3 else "good",
            "Triggers at +0.50",
        ),
        (
            "Payrolls, 3-mo avg",
            f"{jobs_3m:,.0f}k / month",
            "bad" if jobs_3m < 0 else "warn" if jobs_3m < 75 else "good",
            "Below zero = warning",
        ),
        (
            "Industrial production",
            f"{ip_yoy.iloc[-1]:+.1f}% YoY",
            "bad" if ip_yoy.iloc[-1] < -1 else "warn" if ip_yoy.iloc[-1] < 0 else "good",
            "Shrinking = warning",
        ),
        (
            "S&P 500 vs. 200-day MA",
            f"{sp_vs_200:+.1f}%",
            "bad" if sp_vs_200 < -5 else "warn" if sp_vs_200 < 0 else "good",
            "Below its trend = warning",
        ),
    ]
    usrec = fred["USREC"].resample("MS").max()
    recessions, start = [], None
    for d, v in usrec.items():
        if v == 1 and start is None:
            start = d
        if v != 1 and start is not None:
            recessions.append([start.strftime("%Y-%m-%d"), d.strftime("%Y-%m-%d")])
            start = None

    playbook_caution = None
    if chk:
        holds = " and ".join(config.ALL_SECTORS.get(t, t) for t in chk["regime_picks"]) or "nothing yet"
        playbook_caution = (
            (
                f"The regime playbook is fragile. Tested walk-forward since 2005, holding the regime's top 2 sectors "
                f"returned {chk['regime_cagr']:.1f}%/yr vs. {chk['spy_cagr']:.1f}% for the S&P 500 (t = {chk['regime_t']:.1f}), "
                "and the edge disappears with small changes (3 sectors instead of 2, or a 3-month data lag). "
                f"This month it would hold {holds}."
            )
            if chk["regime_fragile"]
            else f"The regime playbook isn't proven: {chk['regime_cagr']:.1f}%/yr vs. {chk['spy_cagr']:.1f}% "
            f"(t = {chk['regime_t']:.1f}). This month it would hold {holds}."
        )

    weekly = lambda s: s[s.index >= five_y].resample("W").last()  # noqa: E731
    return {
        "regime": {
            "now": now,
            "short": REGIME_SHORT[now],
            "description": A.REGIME_DESC[now],
            "asOf": as_of.strftime("%Y-%m-%d"),
            "growthMomentum": num(latest["growth_mom"]),
            "inflationMomentum": num(latest["infl_mom"]),
        },
        "assessment": assessment,
        "playbookCaution": playbook_caution,
        "monitor": groups,
        "charts": {
            "ipYoy": series(ip_yoy[ip_yoy.index >= five_y]),
            "payrolls": series(payrolls[payrolls.index >= pd.Timestamp.today() - pd.DateOffset(years=2)], 0),
            "unrate": series(unrate[unrate.index >= five_y]),
            "cpi": series(cpi_yoy[cpi_yoy.index >= five_y]),
            "core": series(core_yoy[core_yoy.index >= five_y]),
            "fed": series(weekly(fred["DFF"])),
            "y2": series(weekly(fred["DGS2"])),
            "y10": series(weekly(fred["DGS10"])),
            "recessionProb": series(model["prob"], 1),
            "recessions": recessions,
        },
        "playbook": [{"sector": k, "value": num(v, 1)} for k, v in playbook.items()],
        "regimeTable": {
            "regimes": list(table.index),
            "sectors": list(table.columns),
            "values": [[num(v, 1) for v in row] for row in table.values],
            "months": {r: int(counts.loc[r].max()) for r in table.index},
        },
        "timeline": [
            {
                "regime": r.regime,
                "start": r.start.strftime("%Y-%m"),
                "end": r.end.strftime("%Y-%m"),
                "months": int(r.months),
            }
            for r in runs.tail(6).iloc[::-1].itertuples()
        ],
        "regimeShares": [
            {
                "regime": r,
                "share": num(stats.loc[r, "sum"] / total * 100, 0),
                "avg": num(stats.loc[r, "mean"], 0),
                "longest": num(stats.loc[r, "max"], 0),
            }
            for r in A.REGIMES
        ],
        "recession": {
            "prob": num(p_now, 1),
            "baseRate": num(model["base_rate"], 1),
            "aucOos": num(model["auc_oos"], 2),
            "lights": [{"name": n, "value": v, "tone": t, "why": w} for n, v, t, w in lights],
        },
    }


def build_rotation(inp: Inputs) -> dict:
    prices, secs, names = inp.prices, list(config.ALL_SECTORS), config.ALL_SECTORS
    weekly = data.get_prices(tuple(secs + [config.BENCHMARK]), period="2y", interval="1wk")
    ratio, mom = A.relative_rotation(weekly[secs], weekly[config.BENCHMARK])
    quad_now = {e: A.rrg_quadrant(ratio[e].iloc[-1], mom[e].iloc[-1]) for e in secs}
    quad_then = {e: A.rrg_quadrant(ratio[e].iloc[-5], mom[e].iloc[-5]) for e in secs}
    sb = A.sector_scoreboard(prices, secs, config.BENCHMARK)

    yr = prices[CYCLICALS + DEFENSIVES].ffill().iloc[-253:]
    norm = yr / yr.iloc[0]
    risk = (norm[CYCLICALS].mean(axis=1) / norm[DEFENSIVES].mean(axis=1) - 1) * 100
    risk_chg = risk.iloc[-1] - risk.iloc[-22]

    def who(rows, col):
        return ", ".join(f"{names[e]} ({r[col]:+.1f})" for e, r in rows.iterrows())

    def moves(rows):
        return ", ".join(
            f"{names[e]} ({'▲' if r.rank_change > 0 else '▼'}{abs(int(r.rank_change))} to #{int(r['rank'])})"
            for e, r in rows.iterrows()
        )

    ins = sb[sb.rank_change >= 2].sort_values("rank_change", ascending=False).head(3)
    outs = sb[sb.rank_change <= -2].sort_values("rank_change").head(3)
    above = int((sb.vs_200d > 0).sum())
    breadth = "a broad market" if above >= 8 else "narrow leadership" if above <= 4 else "a mixed market"
    overview = [
        f"**Leading:** {who(sb.head(3), '3M')} pts ahead of the S&P 500 over three months. "
        f"**Trailing:** {who(sb.tail(3).iloc[::-1], '3M')}.",
        f"**Rotating in:** {moves(ins)}."
        if len(ins)
        else "**Rotating in:** no sector climbed two or more places this month.",
        f"**Rotating out:** {moves(outs)}."
        if len(outs)
        else "**Rotating out:** no sector fell two or more places this month.",
        f"**Breadth:** {above} of {len(secs)} sectors trade above their 200-day average, {breadth}.",
        f"**Risk appetite:** cyclicals {'gained' if risk_chg > 0 else 'lost'} {abs(risk_chg):.1f} pts against defensives "
        f"this month, {'a risk-on tilt' if risk_chg > 0 else 'a risk-off tilt'}.",
    ]
    ri = A.relative_index(prices, secs, config.BENCHMARK, days=126)
    chk = signal_checks.peek()
    return {
        "overview": overview,
        "breadth": {"above": above, "total": len(secs)},
        "riskChange": num(risk_chg),
        "scoreboard": [
            {
                "etf": etf,
                "sector": names[etf],
                "rank": int(r["rank"]),
                "rankChange": int(r.rank_change),
                **{w: num(r[w], 1) for w in A.SCOREBOARD_WINDOWS},
                "vs200": num(r.vs_200d, 1),
                "quadrant": quad_now[etf],
                "quadrantBefore": quad_then[etf],
            }
            for etf, r in sb.iterrows()
        ],
        "race": {
            "d": [d.strftime("%Y-%m-%d") for d in ri.index],
            "lines": [{"etf": e, "sector": names[e], "v": [num(v, 1) for v in ri[e].values]} for e in sb.index],
            "leaders": list(sb.index[:3]),
            "laggards": list(sb.index[-3:][::-1]),
        },
        "rrg": [
            {
                "etf": e,
                "sector": names[e],
                "quadrant": quad_now[e],
                "x": [num(v, 2) for v in ratio[e].iloc[-12:].values],
                "y": [num(v, 2) for v in mom[e].iloc[-12:].values],
            }
            for e in secs
        ],
        "riskLine": series(risk, 1),
        "caution": (
            "Quadrants describe where a sector has been, not where it's going. "
            + (
                f"Backtested weekly since 1999, sectors in Leading averaged {chk['rrg_avg']:+.2f} pts vs. the S&P 500 "
                f"over the next 4 weeks (t = {chk['rrg_t']:.1f}): no measurable edge."
                if chk
                else "Backtested weekly since 1999, Leading sectors did not keep beating the market over the next 4 weeks."
            )
        ),
    }


def build_screen(inp: Inputs) -> dict:
    from views import ideas as V  # the screen's inputs, picks and backtest live with the tab

    hist = I.load()
    today = V._today()
    if today not in hist["days"]:
        todays = V._generate(hist, today)
        if todays:
            hist["days"][today] = todays
            I.save(hist)
    day = today if today in hist["days"] else max(hist["days"], default=None)
    todays = hist["days"].get(day, []) if day else []

    closes = data.get_prices(tuple(sorted({i["ticker"] for i in todays})), period="6mo") if todays else pd.DataFrame()
    cards = []
    for i in todays:
        px = closes[i["ticker"]].dropna() if i["ticker"] in closes else pd.Series(dtype=float)
        cards.append(
            {
                "sector": i["sector"],
                "ticker": i["ticker"],
                "name": i["name"],
                "lean": i["lean"],
                "conviction": i["conviction"],
                "score": num(i["score"], 3),
                "price": num(i["price"]),
                "today": num((px.iloc[-1] / px.iloc[-2] - 1) * 100) if len(px) > 1 else None,
                "spark": [num(v) for v in px.iloc[-63:].values],
                "reasons": i["reasons"],
                "risk": (i.get("ai") or {}).get("risk") or i["risk"],
                "invalidation": i.get("invalidation"),
                "thesis": (i.get("ai") or {}).get("thesis"),
            }
        )

    # Catalysts: headlines with their likely effects, and the calendar
    cands, _, infos = V.inputs()
    sector_of = {t: s for s, ts in cands.items() for t in ts}
    names = CAT.aliases(
        {t: (infos.get(t) or {}).get("longName") or (infos.get(t) or {}).get("shortName") or t for t in sector_of}
    )
    picks = {c["ticker"] for c in cards}
    items = CAT.pick_headlines(data.get_news(), names, n=8)
    import ai

    by_ai = ai.read_headlines(items, CAT.SECTORS, sorted(sector_of)) if items else {}
    headlines = []
    for a in items:
        read = by_ai.get(a["link"]) or a["read"]
        headlines.append(
            {
                **article(a),
                "sectors": read["sectors"],
                "tickers": read["tickers"],
                "why": read.get("why", ""),
                "mentionsPick": any(t in picks for t in read["tickers"]),
            }
        )
    earnings = data.next_earnings_many(sorted(sector_of), today)
    events = CAT.upcoming_events(
        data.get_fomc_dates(), data.get_bls_calendar(), earnings, today, days=21, picks=picks, sector_of=sector_of
    )
    major = picks | {t for ts in cands.values() for t in ts[:3]}
    calendar = [e for e in events if e["kind"] == "macro" or e.get("ticker") in major]
    also = [e["ticker"] for e in events if e["kind"] == "earnings" and e.get("ticker") not in major]

    bt = V._backtest(tuple((g, tuple(ts)) for g, ts in cands.items()))
    past = [i for d, ideas in hist["days"].items() if d < today for i in ideas]
    record, summary = [], I.record_summary(pd.DataFrame())
    if past:
        tickers = sorted({i["ticker"] for i in past} | {i["etf"] for i in past})
        tr = I.track(hist, data.get_prices(tuple(tickers), period="1y"), today)
        summary = I.record_summary(tr)
        record = [
            {
                "date": r.date,
                "sector": r.sector,
                "ticker": r.ticker,
                "lean": r.lean,
                "price": num(r.price),
                "now": num(r.now),
                "ret": num(r.ret),
                "vsSector": num(r.vs_sector),
                "held": int(r.held),
                "status": r.status,
                "right": bool(r.right),
            }
            for r in tr.sort_values(["date", "sector"], ascending=[False, True]).itertuples()
        ]
    return {
        "day": day,
        "cards": cards,
        "catalysts": {
            "readBy": "claude" if by_ai else "rules",
            "headlines": headlines,
            "calendar": calendar,
            "alsoReporting": also,
        },
        "backtest": None
        if not bt
        else {
            "months": int(bt["months"]),
            "calls": int(bt["calls"]),
            "start": bt["start"].strftime("%Y-%m"),
            "upAvg": num(bt["up_avg"]),
            "downAvg": num(bt["down_avg"]),
            "spread": num(bt["spread"]),
            "t": num(bt["t"]),
            "hitRate": num((bt["up_hit"] + bt["down_hit"]) / 2, 0),
            "verdict": signal_checks.verdict(bt["t"], bt["spread"])[0],
        },
        "record": record,
        "recordSummary": {k: (num(v) if isinstance(v, float | np.floating) else v) for k, v in summary.items()},
        "horizon": I.HORIZON,
    }


def build_landing(digest: dict, macro: dict | None, screen: dict) -> dict:
    """The landing page leads with the conclusion: the regime call, recession odds, trend status and today's calls."""
    out = {"pulse": digest["pulse"][:4], "brief": digest["brief"][:2]}
    if macro:
        trend = next((a for a in macro["assessment"] if a["key"] == "Market trend"), None)
        out["regime"] = {
            **macro["regime"],
            "recessionProb": macro["recession"]["prob"],
            "baseRate": macro["recession"]["baseRate"],
            "trend": trend,
        }
    cards = screen.get("cards", [])
    out["screen"] = {
        "day": screen.get("day"),
        "up": sum(c["lean"] == "up" for c in cards),
        "down": sum(c["lean"] == "down" for c in cards),
        "picks": [{"ticker": c["ticker"], "sector": c["sector"], "lean": c["lean"]} for c in cards],
    }
    return out


def meta(inp: Inputs, pages: list[str]) -> dict:
    saved = data.stale_since()
    session = inp.prices[config.BENCHMARK].dropna().index[-1]
    return {
        "schema": SCHEMA,
        "generatedAt": datetime.now(UTC).isoformat(),
        "session": session.strftime("%Y-%m-%d"),
        "savedCopySince": datetime.fromtimestamp(saved, UTC).isoformat() if saved else None,
        "pages": pages,
    }
