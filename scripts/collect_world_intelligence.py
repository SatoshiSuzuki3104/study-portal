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


PAPER_LICENSES = {
    "https://creativecommons.org/licenses/by/4.0/",
    "https://creativecommons.org/publicdomain/zero/1.0/",
}
# Suppress medical/clinical topics even when they appear in engineering feeds.
MEDICAL_PAPER = re.compile(
    r"\b(?:patient[s]?|clinical|diagnos(?:is|tic|e)|therap(?:y|ies|eutic)|medical|"
    r"biomedical|oncology|cancer|tumou?r|disease|hospital|radiolog\w*|drug discovery)\b",
    re.I,
)
PAPER_SIGNALS = (
    (
        "result",
        r"\b(?:we (?:find|found|show|prove|demonstrate|establish|observe|derive)|results? (?:show|indicate|suggest)|outperform|achieved|reduced|increased|theorem)\b",
        4,
    ),
    (
        "method",
        r"\b(?:experiments?|observations?|measurements?|simulat\w+|datasets?|proof|theorems?|analytical|benchmark|controlled|using)\b",
        3,
    ),
    (
        "comparison",
        r"\b(?:baseline|compared (?:with|to)|comparison|versus|outperform|validation|validated)\b",
        2,
    ),
    (
        "uncertainty",
        r"\b(?:uncertaint\w+|confidence interval|error bars|limitations?|sensitivity|robustness)\b",
        2,
    ),
    (
        "reproducibility",
        r"\b(?:open.source|publicly available|source code|reproducib\w+|data availability)\b",
        1,
    ),
    (
        "quantitative",
        r"\d(?:\.\d+)?\s*(?:%|±|km|MHz|GHz|kWh|ms|samples|observations|experiments)\b|\d\s*%",
        1,
    ),
)


def paper_source(source):
    return source.get("preprint") or source.get("paperJournal")


def paper_excerpt(abstract):
    # Keep one contiguous portion, preferring the result-bearing end of a long abstract.
    text = clean(abstract, 8000)
    if len(text) <= 700:
        return text
    start = max(0, len(text) - 700)
    boundary = text.find(" ", start)
    tail = text[boundary + 1 :] if boundary >= start else text[start:]
    return tail if re.search(PAPER_SIGNALS[0][1], tail, re.I) else text[:700]


def paper_selection(rows, sources, today, limit=10):
    """Transparent abstract-evidence triage, never a peer-review or quality verdict."""
    ranked = []
    for row in rows:
        source = sources.get(row.get("source"), {})
        title, abstract = row.get("title", ""), row.get("summary", "")
        if not paper_source(source) or not isinstance(abstract, str) or len(abstract) < 40:
            continue
        if MEDICAL_PAPER.search(title + " " + abstract) or row.get("license") not in PAPER_LICENSES:
            continue
        age = (today - date.fromisoformat(row["day"])).days
        if not 0 <= age < 7 or is_data_file(row["url"]):
            continue
        identity = re.sub(r"v\d+$", "", row["url"]) if source.get("preprint") else row["url"]
        signals = [name for name, pattern, _ in PAPER_SIGNALS if re.search(pattern, abstract, re.I)]
        # Do not fill the daily list with speculative titles or abstracts with no reported result.
        if "result" not in signals or "method" not in signals:
            continue
        priority = sum(weight for name, _, weight in PAPER_SIGNALS if name in signals)
        tie = hashlib.sha256(f"{today}:{identity}".encode()).hexdigest()
        ranked.append(
            (
                priority,
                -age,
                tie,
                {
                    **row,
                    "publisher": row.get("journal") or source["name"],
                    "selectionSignals": signals,
                },
                identity,
            )
        )
    ranked.sort(key=lambda entry: entry[:3], reverse=True)
    picks, deferred, counts = [], [], {}
    ids, titles = set(), set()
    for _, _, _, row, identity in ranked:
        title = normalized(row["title"])
        if identity in ids or title in titles:
            continue
        ids.add(identity)
        titles.add(title)
        key = row["source"]
        if counts.get(key, 0) >= 2:
            deferred.append(row)
            continue
        counts[key] = counts.get(key, 0) + 1
        picks.append(row)
        if len(picks) == limit:
            return picks
    return (picks + deferred)[:limit]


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
                item["category"] = source.get("paperTopic") or fields.get("category", "")[:100]
                if license_url in PAPER_LICENSES:
                    item["summary"] = paper_excerpt(abstract)
                    item["license"] = license_url
                if MEDICAL_PAPER.search(item["title"] + " " + clean(abstract, 8000)):
                    continue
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


def crossref_papers(source, today, terms):
    """Bounded, non-medical, journal whitelist; Crossref metadata dates are not timestamps."""
    start = today - timedelta(days=6)
    filters = [
        "type:journal-article",
        f"from-pub-date:{start}",
        f"until-pub-date:{today}",
        "has-abstract:1",
    ]
    filters.extend("issn:" + value for value in source["issns"])
    query = urlencode(
        {
            "filter": ",".join(filters),
            "rows": 100,
            "sort": "published",
            "order": "desc",
            "select": "DOI,title,author,published,published-online,license,abstract,container-title,type,ISSN,update-to",
        }
    )
    response = get_json(source["url"] + "?" + query)["message"]
    items = []
    for row in response["items"]:
        doi = str(row.get("DOI", "")).lower()
        if (
            row.get("type") != "journal-article"
            or not re.fullmatch(r"10\.5194/[a-z0-9.-]+", doi)
            or not set(row.get("ISSN", [])) & set(source["issns"])
            or row.get("update-to")
        ):
            continue
        title = (row.get("title") or [""])[0]
        abstract = row.get("abstract", "")
        if not isinstance(abstract, str) or MEDICAL_PAPER.search(
            title + " " + clean(abstract, 8000)
        ):
            continue
        if re.match(r"(?:corrigendum|erratum|retraction|editorial|comment on)\b", title, re.I):
            continue
        license_url = next(
            (
                entry.get("URL", "").replace("http://", "https://", 1)
                for entry in row.get("license", [])
                if entry.get("content-version") == "vor"
                and entry.get("URL", "").replace("http://", "https://", 1) in PAPER_LICENSES
                and entry.get("delay-in-days", 1) == 0
            ),
            None,
        )
        if not license_url:
            continue
        parts = (row.get("published-online") or row.get("published") or {}).get("date-parts", [[]])[
            0
        ]
        if len(parts) != 3:
            continue
        try:
            published = date(*parts)
        except (TypeError, ValueError):
            continue
        if not start <= published <= today:
            continue
        item = news_item(
            source, title, "", "https://doi.org/" + doi, published.isoformat(), "published", terms
        )
        if not item:
            continue
        item.update(
            summary=paper_excerpt(abstract),
            license=license_url,
            category=source["paperTopic"],
            journal=clean((row.get("container-title") or [source["name"]])[0], 100),
            author=clean(
                ", ".join(
                    " ".join(filter(None, [author.get("given"), author.get("family")]))
                    for author in row.get("author", [])
                ),
                160,
            ),
        )
        items.append(item)
    return items, response["total-results"] > len(response["items"])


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
        elif kind == "crossref":
            items, partial = crossref_papers(source, today, terms)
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
        (row for row in existing if not paper_source(sources[row["source"]])),
        start.isoformat(),
        today.isoformat(),
        sources,
    )
    papers = retain_news(
        (row for row in existing if paper_source(sources[row["source"]])),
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
        if not paper_source(sources[source_id])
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
                [row for row in headlines if science_news(row, sources[row["source"]])],
                sources,
                now,
                limit=3,
            ),
            "papers": home_digest_items(
                [],
                [row for row in papers if sources[row["source"]].get("preprint")],
                sources,
                now,
                limit=3,
                window_hours=168,
            ),
            "discovery": paper_selection(papers, sources, today),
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


def science_news(item, source):
    """Select HOME science news without reclassifying the general archive."""
    title = normalized(item.get("title", ""))
    mixed_nhk = source.get("id") == "nhk-science"
    if not title or (source.get("field") != "科学" and not mixed_nhk):
        return False
    if source.get("id") == "nasa":
        nasa_url = checked_url(item.get("url"), {"nasa.gov", "www.nasa.gov"})
        if nasa_url and urlsplit(nasa_url).path.startswith("/organizations/oiir/artemis-accords/"):
            # NASA publishes international agreement updates separately from research news.
            return False
    if re.fullmatch(
        r"(?:プレスリリース|報道発表|ニュース)\s*(?:一覧|トップ)\s*(?:へ)?(?:\s*[>›»→])*",
        title.strip(),
    ):
        return False
    if re.search(r"\b(?:interns?|mentors?|internships?)\b", title) and re.search(
        r"\b(?:recognizes?|recognised|recognized|honou?rs?|awards?)\b", title
    ):
        return False
    if re.search(
        r"就職|内定状況|非常勤|職員募集|採用情報|採用試験|採用募集|入札|公募|募集要項|人事異動|開催案内|参加募集|"
        r"(?:報告会|発表会|説明会|講演会|シンポジウム|セミナー|フォーラム)[^。！？]{0,24}(?:開催|参加申込)|"
        r"\b(?:vacancies|job openings?|hiring|call for proposals|register now)\b",
        title,
    ):
        return False
    if mixed_nhk:
        # A historical document remains a cultural story even if found at a science venue.
        document = r"(?:手紙|書簡|古文書|遺稿|手稿)"
        discovery = r"(?:発見|見つか)"
        if re.search(rf"{document}.{{0,12}}{discovery}|{discovery}.{{0,12}}{document}", title):
            return False
        summary = normalized(item.get("summary") or "")
        result_claim = re.compile(r"開発に成功|開発した|実証した")
        negation = re.compile(
            r"せず|しなかった|してい(?:ない|ません)|しませんでした|"
            r"(?:した)?(?:という)?(?:わけ|訳)では(?:な[いく]|ありません)|"
            r"[^。!?、,]{0,28}(?:(?:を|も)否定|は誤り|は事実では(?:ない|ありません))"
        )

        def research_claims(text):
            claims = list(result_claim.finditer(text))
            for claim, following in zip(claims, claims[1:] + [None]):
                # A later result starts a separate claim, even in the same sentence.
                end = following.start() if following else len(text)
                yield claim.start(), negation.match(text, claim.end(), end) is None

        title_claims = list(research_claims(title))
        title_denies_result = title_claims and not any(affirmed for _, affirmed in title_claims)
        if title_denies_result:
            return False
        summary_claims = list(research_claims(summary))
        # A new method needs a reported research result, even outside the observation domains.
        if re.search(r"新技術|新手法|新素材", title) and any(
            affirmed
            and re.search(r"(?:研究グループ|研究チーム|共同研究)[^。!?]{0,100}$", summary[:start])
            for start, affirmed in summary_claims
        ):
            return True
        if any(not affirmed for _, affirmed in summary_claims):
            return False
        subject = f"{title} {summary}"
        return bool(
            re.search(
                r"探査機|宇宙望遠鏡|観測衛星|観測データ|火星|月面|地震波|気候観測|実験データ|ゲノム|化石",
                subject,
            )
            and re.search(
                r"観測成果|観測結果|研究成果|実験結果|画像(?:を)?公開|データ(?:を)?公開|撮影(?:に成功|した)|検出|発見|解明",
                title,
            )
        )
    return source.get("section") != "government" or bool(
        re.search(r"研究成果|観測結果|実験結果|新発見|解明|検出|打ち上げ|打上げ|探査成功", title)
    )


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
        title = re.sub(r"[\s。．.!！]+$", "", " ".join(normalized(item.get("title", "")).split()))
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
