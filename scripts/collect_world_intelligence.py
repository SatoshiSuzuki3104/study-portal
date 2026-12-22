"""Collect public metadata into bounded, versioned static JSON without credentials."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
import hashlib
import json
from pathlib import Path
import re
import unicodedata
from urllib.error import HTTPError
from urllib.parse import parse_qsl, quote, urlencode, urljoin, urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "frontend" / "intelligence"
JST = timezone(timedelta(hours=9))
MAX_RESPONSE = 2_000_000
DAILY_BYTES = 480_000
KEYWORDS_PER_RUN = 9
LAW_API = "https://laws.e-gov.go.jp/api/2/"
USER_AGENT = "NEXUS-World-Intelligence/1.0 (https://github.com/SatoshiSuzuki3104/study-portal)"
EXCLUDED = re.compile(
    r"広告企画|アフィリエイト|^PR[:： ]|sponsored|advertorial|^opinion[:： ]|^editorial[:： ]|^社説",
    re.I,
)


def read_json(path, fallback=None):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return fallback


def write_json(path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n")


class PlainText(HTMLParser):
    """Extract text without retaining any markup, script, or style content."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.hidden = []

    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style", "template", "iframe"}:
            self.hidden.append(tag)
        elif tag in {"p", "br", "li"}:
            self.parts.append(" ")

    def handle_endtag(self, tag):
        if self.hidden and tag == self.hidden[-1]:
            self.hidden.pop()

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)


def clean(value, limit):
    parser = PlainText()
    parser.feed(value[:8000])
    parser.close()
    return " ".join("".join(parser.parts).split())[:limit]


def checked_url(value, hosts, *, canonical=False):
    if not isinstance(value, str) or len(value) > 1800 or re.search(r"[\s\\\x00-\x1f]", value):
        return None
    try:
        url = urlsplit(value)
        if (
            url.scheme != "https"
            or url.hostname not in hosts
            or url.username is not None
            or url.password is not None
            or url.port not in (None, 443)
        ):
            return None
        if canonical:
            query = urlencode(
                [
                    (key, val)
                    for key, val in parse_qsl(url.query, keep_blank_values=True)
                    if not key.startswith(("utm_", "at_"))
                ]
            )
            return urlunsplit(("https", url.hostname, url.path or "/", query, url.fragment))
        return value
    except ValueError:
        return None


class ApprovedRedirects(HTTPRedirectHandler):
    def __init__(self, hosts):
        self.hosts = hosts

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not checked_url(newurl, self.hosts):
            raise ValueError("unapproved redirect")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def download(url, hosts, previous=None):
    if not checked_url(url, hosts):
        raise ValueError("unapproved source")
    headers = {"User-Agent": USER_AGENT}
    if previous:
        for key in ("etag", "last-modified"):
            value = previous.get(key)
            if value and len(value) < 512 and not re.search(r"[\r\n]", value):
                headers["If-None-Match" if key == "etag" else "If-Modified-Since"] = value
    try:
        with build_opener(ApprovedRedirects(hosts)).open(
            Request(url, headers=headers), timeout=8
        ) as response:
            body = response.read(MAX_RESPONSE + 1)
            if len(body) > MAX_RESPONSE:
                raise ValueError("response exceeds byte budget")
            return body, {
                key: response.headers[key]
                for key in ("etag", "last-modified")
                if key in response.headers
            }
    except HTTPError as error:
        if error.code == 304 and previous:
            return None, previous
        raise


def timestamp(value):
    value = value.strip()
    try:
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
            return date.fromisoformat(value).isoformat(), None
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            parsed = parsedate_to_datetime(re.sub(r" JST$", " +0900", value))
        if parsed.tzinfo is not None:
            return parsed.astimezone(JST).date().isoformat(), parsed.isoformat()
    except (ValueError, TypeError, OverflowError):
        pass
    return None, None


def normalized(text):
    return unicodedata.normalize("NFKC", text).casefold()


def compile_terms(keywords):
    compiled = {}
    for keyword in keywords:
        terms = {normalized(value) for value in [keyword["ja"], keyword["en"], *keyword["aliases"]]}
        patterns = [
            r"(?<![a-z0-9])" + re.escape(term) + r"(?![a-z0-9])"
            if term.isascii()
            else re.escape(term)
            for term in sorted(terms)
        ]
        compiled[keyword["id"]] = re.compile("|".join(patterns))
    return compiled


def news_item(source, title, description, url, when, date_kind, terms):
    title = clean(title, 240)
    summary = clean(description, 125)
    day, published = timestamp(when)
    if isinstance(url, str) and not url.startswith(("//", "\\")):
        url = (
            urljoin(source["url"], url.strip()).replace("http://", "https://", 1)
            if not url.startswith("https://")
            else url
        )
    url = checked_url(url, source["hosts"], canonical=True)
    if not title or not day or not url or EXCLUDED.search(title):
        return None
    match_text = normalized(title + " " + summary)
    item_id = hashlib.sha256(url.encode()).hexdigest()[:24]
    return {
        "id": item_id,
        "source": source["id"],
        "title": title,
        "summary": summary if summary != title else "",
        "url": url,
        "day": day,
        "published": published,
        "dateKind": date_kind,
        "keywords": [key for key, match in terms.items() if match.search(match_text)][:12],
    }


def local_name(element):
    return element.tag.rsplit("}", 1)[-1]


class FeedTreeBuilder(ET.TreeBuilder):
    def doctype(self, name, pubid, system):
        # Reject DTDs before entity expansion, but allow literal HTML in RSS CDATA.
        raise ValueError("unsupported XML")


def parse_feed(body, source, terms):
    if b"\x00" in body:
        raise ValueError("unsupported XML")
    if re.search(rb"encoding\s*=\s*['\"](?:shift[-_]?jis|windows-31j|cp932)", body[:200], re.I):
        body = body.decode("cp932")
        body = re.sub(r'encoding\s*=\s*[\'"][^\'"]+[\'"]', 'encoding="utf-8"', body, count=1)
    root = ET.fromstring(body, parser=ET.XMLParser(target=FeedTreeBuilder()))
    container = root.find("channel") if local_name(root) == "rss" else root
    if container is None or local_name(root) not in {"rss", "feed", "RDF"}:
        raise ValueError("unsupported feed format")
    items = []
    for entry in container:
        if local_name(entry) not in {"item", "entry"}:
            continue
        fields = {local_name(child): "".join(child.itertext()) for child in entry}
        link = next(
            (
                child.get("href") or child.text
                for child in entry
                if local_name(child) == "link" and child.get("rel", "alternate") == "alternate"
            ),
            None,
        )
        if source.get("preprint") and (
            fields.get("announce_type") != "new"
            or not re.fullmatch(r"https://arxiv\.org/abs/[0-9]{4}\.[0-9]{4,5}(?:v1)?", link or "")
        ):
            continue
        publication = fields.get("published") or fields.get("pubDate") or fields.get("date")
        item = news_item(
            source,
            fields.get("title", ""),
            ""
            if source.get("headlineOnly")
            else fields.get("summary") or fields.get("description", ""),
            link,
            publication or fields.get("updated", ""),
            "published" if publication else "updated",
            terms,
        )
        if item:
            if source.get("preprint"):
                abstract = fields.get("description", "").partition("Abstract:")[2]
                license_url = fields.get("rights", "").replace("http://", "https://", 1)
                item["author"] = clean(fields.get("creator", ""), 160)
                item["summary"] = ""
                if license_url in {
                    "https://creativecommons.org/licenses/by/4.0/",
                    "https://creativecommons.org/publicdomain/zero/1.0/",
                }:
                    item["summary"] = clean(abstract, 700)
                    item["license"] = license_url
            items.append(item)
    expected = sum(local_name(node) in {"item", "entry"} for node in container)
    if expected and not items and not source.get("preprint"):
        raise ValueError("feed contains no valid dated source links")
    return items


def get_json(url):
    data, _ = download(url, [urlsplit(url).hostname])
    return json.loads(data)


def law_news(source, start, today, terms):
    query = urlencode(
        {
            "promulgation_date_from": start.isoformat(),
            "promulgation_date_to": today.isoformat(),
            "limit": 100,
            "mission": "New,Partial",
            "omit_current_revision_info": "true",
        }
    )
    result = get_json(LAW_API + "laws?" + query)
    items = []
    for row in result["laws"]:
        info, revision = row["law_info"], row["revision_info"]
        law_id = info["law_id"]
        if not re.fullmatch(r"[0-9A-Z]{15}", law_id):
            continue
        description = "一部改正" if revision["mission"] == "Partial" else "公布"
        if revision.get("amendment_type") == "1" and revision["mission"] == "New":
            description = "新規制定"
        item = news_item(
            source,
            revision["law_title"],
            f"{info['law_num']}（{description}）",
            f"https://laws.e-gov.go.jp/law/{law_id}",
            info["promulgation_date"],
            "promulgated",
            terms,
        )
        if item:
            items.append(item)
    if not items and result["laws"]:
        raise ValueError("invalid law list")
    return items, result["total_count"] > len(result["laws"])


def status_for(error):
    if isinstance(error, HTTPError):
        return f"http_{error.code}"
    if isinstance(error, ValueError) and str(error) in {
        "response exceeds byte budget",
        "unsupported XML",
        "unsupported feed format",
        "feed contains no valid dated source links",
        "unapproved source",
        "invalid law list",
    }:
        return str(error)
    return type(error).__name__


def collect_source(source, previous, today, start, now, terms):
    source_id = source["id"]
    kind = source["kind"]
    before = previous.get(source_id, {})
    if kind == "pending":
        return source_id, {"state": "waiting"}, []
    if before.get("retryAfter", "") > now:
        return source_id, before, []
    try:
        if kind == "law":
            items, partial = law_news(source, start, today, terms)
            validators = {}
        else:
            body, validators = download(source["url"], source["hosts"], before.get("validators"))
            items = None if body is None else parse_feed(body, source, terms)
            partial = False
        return (
            source_id,
            {
                "state": "partial" if partial else "ok",
                "checkedAt": now,
                "validators": validators,
                **(
                    {"bytes": len(body) if body else 0, "unchanged": body is None}
                    if kind == "feed"
                    else {}
                ),
            },
            items,
        )
    except (OSError, ValueError, SyntaxError, KeyError, TypeError) as error:
        status = {"state": "failed", "checkedAt": now, "reason": status_for(error)}
        if before.get("validators"):
            status["validators"] = before["validators"]
        if isinstance(error, HTTPError) and error.code in {403, 429, 503}:
            retry = error.headers.get("Retry-After", "")
            delay = 86400
            if retry.isdecimal():
                delay = int(retry) if len(retry) <= 10 else 10**10
            elif retry:
                _, until = timestamp(retry)
                if until:
                    delay = max(
                        0,
                        (
                            datetime.fromisoformat(until) - datetime.fromisoformat(now)
                        ).total_seconds(),
                    )
            if error.code == 403:
                delay = max(delay, 86400)
            status["retryAfter"] = (
                datetime.fromisoformat(now) + timedelta(seconds=delay)
            ).isoformat()
        return source_id, status, []


def retain_news(rows, start, today, sources):
    unique = {}
    for row in rows:
        if start <= row["day"] <= today:
            unique[row["id"]] = row
    # A single story syndicated across feeds only appears once per publisher and date.
    seen = set()
    retained = []

    def chronological_key(item):
        stamp = datetime.fromisoformat(item["published"]).timestamp() if item["published"] else 0
        return item["day"], stamp

    for row in sorted(unique.values(), key=chronological_key, reverse=True):
        publisher = (sources[row["source"]]["name"], row["day"])
        key = (*publisher, normalized(row["title"]))
        if key not in seen:
            retained.append(row)
            seen.add(key)
    return retained[:2500]


def is_data_file(url):
    return bool(
        re.search(r"\.(?:xml|rss|atom|json|csv|zip|gz)$", re.split(r"[?#]", url, 1)[0], re.I)
    )


def recap(rows, start, end, coverage):
    selection = [row for row in rows if start <= row["day"] <= end and not is_data_file(row["url"])]
    active_days = [day for day in coverage if start <= day <= end]
    return {
        "from": start,
        "to": end,
        "count": len(selection),
        "days": len(active_days),
        "headlines": [
            {
                "title": row["title"],
                "url": row["url"],
                "source": row["source"],
                "summary": row.get("summary", ""),
            }
            for row in selection[:3]
        ],
    }


def wikidata_keywords(batch):
    titles = "|".join(row["en"] for row in batch)
    query = urlencode(
        {
            "action": "wbgetentities",
            "sites": "enwiki",
            "titles": titles,
            "props": "labels|aliases|sitelinks",
            "languages": "ja|en",
            "sitefilter": "jawiki|enwiki",
            "redirects": "yes",
            "format": "json",
        }
    )
    entities = get_json("https://www.wikidata.org/w/api.php?" + query)["entities"]
    return {
        normalized(row["sitelinks"]["enwiki"]["title"]): row
        for row in entities.values()
        if not row.get("missing") and row.get("sitelinks", {}).get("enwiki")
    }


def pageviews(language, title, today):
    project = f"{language}.wikipedia"
    end = today.replace(day=1) - timedelta(days=1)
    start = end.replace(year=end.year - 2, day=1)
    article = quote(title.replace(" ", "_"), safe="")
    url = (
        "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/"
        f"{project}/all-access/user/{article}/monthly/{start:%Y%m%d}/{end:%Y%m%d}"
    )
    rows = get_json(url)["items"]
    points = {}
    for row in rows:
        stamp, count = row["timestamp"], row["views"]
        if (
            row["project"] == project
            and row["granularity"] == "monthly"
            and re.fullmatch(r"\d{6}0100", stamp)
            and start.strftime("%Y%m") <= stamp[:6] <= end.strftime("%Y%m")
            and type(count) is int
            and count >= 0
        ):
            points[f"{stamp[:4]}-{stamp[4:6]}"] = count
    if rows and not points:
        raise ValueError("invalid Pageviews response")
    return {"state": "ok", "url": url, "points": sorted(points.items())}


def collect_law_history(output, now):
    """Use the existing law-lab scope, with independent amendment and effective dates."""
    tracked = read_json(ROOT / "law-lab" / "laws.json")["laws"]
    path = output / "law-history.json"
    previous = read_json(path, {})
    old = {row["id"]: row for row in previous.get("laws", [])}
    laws = []
    for law in tracked:
        if law["kind"] != "egov":
            continue
        law_id = law["id"]
        if not re.fullmatch(r"[0-9A-Z]{15}", law_id):
            raise ValueError("unexpected law ID")
        previous_row = old.get(law_id, {})
        # Refresh weekly and retry failures on the following day's run.
        if (
            previous_row.get("state") == "ok"
            and (
                datetime.fromisoformat(now) - datetime.fromisoformat(previous_row["checkedAt"])
            ).days
            < 7
        ):
            laws.append(previous_row)
            continue
        url = LAW_API + "law_revisions/" + law_id
        try:
            result = get_json(url)
            if result["law_info"]["law_id"] != law_id:
                raise ValueError("unexpected law")
            revisions = []
            for row in result["revisions"][:30]:
                published = row.get("amendment_promulgate_date")
                effective = row.get("amendment_enforcement_date")
                title = clean(row.get("amendment_law_title") or row["law_title"], 130)
                if published and timestamp(published)[0]:
                    revision_id = row["law_revision_id"]
                    if not re.fullmatch(r"[A-Z0-9_]{15,55}", revision_id):
                        continue
                    revisions.append(
                        {
                            "published": published,
                            "effective": effective
                            if effective and timestamp(effective)[0]
                            else None,
                            "title": title,
                            "url": f"https://laws.e-gov.go.jp/law/{law_id}/{revision_id}",
                        }
                    )
            laws.append(
                {
                    "id": law_id,
                    "title": law["title"],
                    "url": law["source"],
                    "revisions": revisions,
                    "state": "ok",
                    "checkedAt": now,
                }
            )
        except (OSError, ValueError, KeyError, TypeError) as error:
            laws.append(
                {
                    **previous_row,
                    "id": law_id,
                    "title": law["title"],
                    "url": law["source"],
                    "state": "failed",
                    "checkedAt": now,
                    "reason": status_for(error),
                }
            )
    write_json(path, {"schema": 1, "laws": laws})


def collect_observations(output, keywords, today, now):
    # Each run visits one group. Over 12 days every configured keyword gets one turn.
    batches = (len(keywords) + KEYWORDS_PER_RUN - 1) // KEYWORDS_PER_RUN
    first = today.toordinal() % batches * KEYWORDS_PER_RUN
    batch = keywords[first : first + KEYWORDS_PER_RUN]
    try:
        entities = wikidata_keywords(batch)
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f"Wikidata: {status_for(error)}")
        entities = None

    paused = entities is None
    for keyword in batch:
        path = output / "observations" / f"{keyword['id']}.json"
        previous = read_json(path, {})
        groups = previous.get("series", {})
        metadata = previous.get("metadata")
        entity = entities.get(normalized(keyword["en"])) if entities else None
        if entity:
            metadata = {
                "id": entity["id"],
                "labels": {
                    lang: clean(value["value"], 100) for lang, value in entity["labels"].items()
                },
                "aliases": {
                    lang: [clean(alias["value"], 100) for alias in values[:10]]
                    for lang, values in entity["aliases"].items()
                },
            }
        for language in ("ja", "en"):
            name = f"wikipedia_{language}"
            link = entity and entity["sitelinks"].get(f"{language}wiki")
            if paused or not link:
                groups.setdefault(name, {"state": "waiting"})
                continue
            try:
                new = pageviews(language, link["title"], today)
                groups[name] = {**new, "checkedAt": now, "article": link["title"]}
            except (OSError, ValueError, KeyError, TypeError) as error:
                groups[name] = {
                    **groups.get(name, {}),
                    "state": "failed",
                    "checkedAt": now,
                    "reason": status_for(error),
                }
                if isinstance(error, HTTPError) and error.code in {429, 503}:
                    paused = True
        write_json(
            path,
            {"schema": 1, "keyword": keyword["id"], "metadata": metadata, "series": groups},
        )


def due_sources(sources, previous, now):
    """Oldest checks first, one feed per host, respecting shared host cooldowns."""
    hosts = {key: urlsplit(row["url"]).hostname for key, row in sources.items()}
    busy = {
        host for key, host in hosts.items() if previous.get(key, {}).get("retryAfter", "") > now
    }
    active = [key for key, row in sources.items() if row["kind"] != "pending"]
    # Also throttle manual reruns across sibling feeds on the same host.
    current = datetime.fromisoformat(now)
    for key, host in hosts.items():
        state = previous.get(key, {})
        # Older snapshots recorded forbidden responses without a retry deadline.
        hours = 24 if state.get("reason") == "http_403" else 1
        if state.get("checkedAt", "") > (current - timedelta(hours=hours)).isoformat():
            busy.add(host)
    batch = []
    for key in sorted(active, key=lambda k: previous.get(k, {}).get("checkedAt", "")):
        if hosts[key] in busy:
            continue
        busy.add(hosts[key])
        batch.append(sources[key])
        if len(batch) >= max(1, len(active) // 2):
            break
    return batch


def ranked_news(rows, sources, status, now):
    """Penalize repeated publishers and fields within comparable freshness bands."""
    publishers, fields = {}, {}
    scored = []
    current = datetime.fromisoformat(now)
    for row in rows:
        source = sources[row["source"]]
        stamp = datetime.fromisoformat(row["published"]) if row["published"] else None
        if stamp and stamp > current:
            continue
        age = (current - stamp).total_seconds() / 3600 if stamp else 24
        state = status[row["source"]]
        confirmed = state["state"] == "ok" and state.get("checkedAt") == now
        score = -age + (2 if confirmed else 0)
        if source["section"] == "government" and row.get("dateKind") == "published":
            score += 1
        if source["section"] == "government" and re.search("警報|避難|緊急|重大", row["title"]):
            score += 6
        scored.append((score, source["name"], source["field"], row))
    ranked = []
    for score, publisher, field, row in sorted(scored, key=lambda x: -x[0]):
        penalty = 10 * publishers.get(publisher, 0) + 3 * fields.get(field, 0)
        publishers[publisher] = publishers.get(publisher, 0) + 1
        fields[field] = fields.get(field, 0) + 1
        ranked.append((score - penalty, row))
    return [row for _, row in sorted(ranked, key=lambda x: -x[0])]


def daily_snapshot(payload, rows, recaps):
    result = {**payload, "items": [], "recaps": recaps, "omitted": len(rows)}
    remaining = (
        DAILY_BYTES
        - len(json.dumps(result, ensure_ascii=False, separators=(",", ":")).encode())
        - 1
    )
    for row in rows:
        size = len(json.dumps(row, ensure_ascii=False, separators=(",", ":")).encode()) + 1
        if size > remaining:
            continue
        result["items"].append(row)
        result["omitted"] -= 1
        remaining -= size
    return result


def collect(output, *, observations=True, clock=None):
    checked = clock or datetime.now(JST)
    now, today = checked.isoformat(timespec="seconds"), checked.date()
    start = today - timedelta(days=30)
    keywords = read_json(CATALOG / "keywords.json")
    sources = {row["id"]: row for row in read_json(CATALOG / "sources.json")}
    record = read_json(output / "archive.json", {})
    previous = record.get("status", {})
    existing = [
        row
        for row in [*record.get("items", []), *record.get("papers", [])]
        if row["source"] in sources
    ]
    terms = compile_terms(keywords)
    with ThreadPoolExecutor(max_workers=5) as pool:
        collected = list(
            pool.map(
                lambda source: collect_source(source, previous, today, start, now, terms),
                due_sources(sources, previous, now),
            )
        )
    status = {key: previous.get(key, {"state": "waiting"}) for key in sources}
    for source_id, result, items in collected:
        status[source_id] = result
        if result["state"] in {"ok", "partial"} and items is not None:
            existing.extend(items)
    headlines = retain_news(
        (row for row in existing if not sources[row["source"]].get("preprint")),
        start.isoformat(),
        today.isoformat(),
        sources,
    )
    papers = retain_news(
        (row for row in existing if sources[row["source"]].get("preprint")),
        (today - timedelta(days=7)).isoformat(),
        today.isoformat(),
        sources,
    )
    coverage = {
        day: count for day, count in record.get("coverage", {}).items() if day >= start.isoformat()
    }
    coverage[today.isoformat()] = sum(
        result["state"] == "ok" and result.get("checkedAt", "").startswith(today.isoformat())
        for source_id, result in status.items()
        if not sources[source_id].get("preprint")
    )
    coverage = {day: count for day, count in coverage.items() if count}
    yesterday = today - timedelta(days=1)
    recaps = [
        recap(headlines, earliest.isoformat(), yesterday.isoformat(), coverage)
        for earliest in (yesterday, today - timedelta(days=7), start)
    ]
    # Coverage reflects collectors that ran, while period counts reflect retained entries.
    daily = ranked_news(
        (row for row in headlines if row["day"] == today.isoformat()), sources, status, now
    )
    payload = {
        "schema": 1,
        "day": today.isoformat(),
        "generatedAt": now,
        "status": {
            key: {k: v for k, v in value.items() if k != "validators"}
            for key, value in status.items()
        },
    }
    write_json(
        output / "archive.json",
        {"status": status, "coverage": coverage, "items": headlines, "papers": papers},
    )
    write_json(output / "daily.json", daily_snapshot(payload, daily, recaps))
    home_path = output / "home.json"
    home = {
        "schema": 1,
        "day": payload["day"],
        "generatedAt": now,
        "counts": {
            state: sum(row["state"] == state for row in status.values())
            for state in ("ok", "failed", "waiting", "partial")
        },
        "items": home_digest_items(daily, headlines, sources, now),
        "science": {
            "news": home_digest_items(
                [],
                [row for row in headlines if sources[row["source"]]["field"] == "科学"],
                sources,
                now,
                limit=3,
            ),
            "papers": home_digest_items(
                [],
                papers,
                sources,
                now,
                limit=3,
                window_hours=168,
            ),
        },
    }
    previous_summary = read_json(home_path, {}).get("aiSummary")
    if previous_summary:
        home["aiSummary"] = previous_summary
    write_json(home_path, home)
    collect_law_history(output, now)
    if observations:
        collect_observations(output, keywords, today, now)
    feed_bytes = sum(result.get("bytes", 0) for _, result, _ in collected)
    print(f"batch={len(collected)} successful_feed_body_bytes={feed_bytes}")
    print(f"{today}: news={len(daily)} archive={len(headlines)} papers={len(papers)}")
    for source_id, source_status in status.items():
        print(source_id, source_status["state"], source_status.get("reason", ""))


def home_digest_items(top, retained, sources, now, *, limit=10, window_hours=24):
    """Build a bounded digest from source-validated items within the requested time window."""
    current = datetime.fromisoformat(now)
    if current.tzinfo is None:
        raise ValueError("HOME digest clock must include a timezone")
    cutoff = current - timedelta(hours=window_hours)
    today = current.date().isoformat()
    eligible = []
    for item in retained:
        source = sources.get(item.get("source"))
        if not source or not item.get("id") or not item.get("url"):
            continue
        if is_data_file(item["url"]):
            continue
        published = item.get("published")
        if item.get("dateKind") == "updated" and item.get("day") != today:
            continue
        if isinstance(published, str) and published:
            try:
                stamp = datetime.fromisoformat(published.replace("Z", "+00:00"))
            except ValueError:
                continue
            if stamp.tzinfo is None or not cutoff <= stamp <= current:
                continue
        elif not published and item.get("day") == today:
            stamp = current.replace(hour=0, minute=0, second=0, microsecond=0)
        else:
            continue
        eligible.append((stamp.timestamp(), item))
    eligible.sort(key=lambda entry: (entry[0], entry[1]["id"]), reverse=True)
    # Keep editorial ranking within six-hour bands. Rotate publishers before
    # repeating one, without discarding articles from the full archive.
    priority = {row["id"]: i for i, row in enumerate(top)}

    def freshness_band(stamp):
        return int((current.timestamp() - stamp) // 21600)

    eligible.sort(
        key=lambda pair: (freshness_band(pair[0]), priority.get(pair[1]["id"], len(priority)))
    )
    counts = {}
    candidates = []
    ids, urls, titles = set(), set(), set()
    for stamp, item in eligible:
        title = " ".join(normalized(item.get("title", "")).split())
        url = item["url"].split("#", 1)[0]
        if item["id"] in ids or url in urls or (title and title in titles):
            continue
        ids.add(item["id"])
        urls.add(url)
        if title:
            titles.add(title)
        publisher = sources[item["source"]]["name"]
        band = freshness_band(stamp)
        key = (band, publisher)
        count = counts.get(key, 0)
        candidates.append((band, count, {**item, "publisher": publisher}))
        counts[key] = count + 1
    candidates.sort(key=lambda entry: entry[:2])
    result = [row for _, _, row in candidates[: max(0, limit)]]
    return result


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("output", type=Path)
    cli.add_argument("--news-only", action="store_true")
    args = cli.parse_args()
    collect(args.output, observations=not args.news_only)
