#!/usr/bin/env python3
"""
Fetch GitHub Release download counts for 3456038583-gif/kaoyan-hub
and render compact SVG badges (anki-pipeline style) into an output directory.
"""
import argparse
import json
import os
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

RESOURCE_TAGS = {
    "math-exams",
    "math-mocks-2027",
    "english-exams",
    "politics-exams",
}


def fetch_releases(repo: str, token: str | None) -> list[dict]:
    releases = []
    page = 1
    while True:
        url = f"https://api.github.com/repos/{repo}/releases?per_page=100&page={page}"
        headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "kaoyan-hub-download-metrics",
        }
        if token:
            headers["Authorization"] = f"Bearer {token}"
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=30) as resp:
            batch = json.loads(resp.read().decode("utf-8"))
        if not batch:
            break
        releases.extend(batch)
        if len(batch) < 100:
            break
        page += 1
    return releases


def text_width(s: str) -> int:
    """Approximate Verdana 11px width in pixels (compact & crisp)."""
    w = 0.0
    for ch in s:
        if ch in "il.,':;|! ":
            w += 3.6
        elif ch in "ftjr()[]":
            w += 4.5
        elif ch in "mwMW@":
            w += 9.5
        elif ch.isupper():
            w += 7.6
        elif ch.isdigit():
            w += 7.0
        else:
            w += 6.4
    return int(round(w))


def render_badge(label: str, value_text: str, left_bg: str = "#47566c", right_bg: str = "#215fbb") -> str:
    pad_l = 12
    pad_r = 12
    lw = max(56, text_width(label) + pad_l)
    rw = max(32, text_width(value_text) + pad_r)
    total = lw + rw
    lx = lw / 2.0
    rx = lw + rw / 2.0
    aria = f"{label}: {value_text}"
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{total}" height="22" '
        f'viewBox="0 0 {total} 22" role="img" aria-label="{aria}">'
        f"<title>{aria}</title>"
        f'<rect width="{total}" height="22" rx="4" fill="{right_bg}"/>'
        f'<path fill="{left_bg}" d="M4 0h{lw - 4}v22H4q-4 0-4-4V4q0-4 4-4"/>'
        f'<g font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11" fill="#ffffff" text-anchor="middle">'
        f'<text x="{lx:.1f}" y="15">{label}</text>'
        f'<text x="{rx:.1f}" y="15">{value_text}</text>'
        f"</g></svg>\n"
    )


def asset_stem(filename: str) -> str:
    for ext in (".pdf", ".zip", ".dmg", ".apkg", ".tar.gz"):
        if filename.lower().endswith(ext):
            return filename[: -len(ext)]
    return Path(filename).stem


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=os.environ.get("GITHUB_REPOSITORY", "3456038583-gif/kaoyan-hub"))
    ap.add_argument("--out", required=True, help="Output directory for generated SVGs and metrics.json")
    args = ap.parse_args()

    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    releases = fetch_releases(args.repo, token)

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    asset_counts: dict[str, int] = {}
    tag_totals: dict[str, int] = {}
    resource_total = 0
    all_total = 0

    for rel in releases:
        if rel.get("draft"):
            continue
        tag = rel.get("tag_name", "")
        tag_sum = 0
        for asset in rel.get("assets", []):
            name = asset["name"]
            cnt = int(asset.get("download_count", 0))
            stem = asset_stem(name)
            asset_counts[stem] = asset_counts.get(stem, 0) + cnt
            tag_sum += cnt
        tag_totals[tag] = tag_sum
        all_total += tag_sum
        if tag in RESOURCE_TAGS:
            resource_total += tag_sum

    # Per-asset badges
    for stem, cnt in sorted(asset_counts.items()):
        svg = render_badge("Downloads", f"{cnt:,}")
        (out_dir / f"{stem}-downloads.svg").write_text(svg, encoding="utf-8")

    # Per-tag summary badges
    for tag, cnt in sorted(tag_totals.items()):
        svg = render_badge("Downloads", f"{cnt:,}")
        (out_dir / f"tag-{tag}-downloads.svg").write_text(svg, encoding="utf-8")

    # Total resource PDF/ZIP downloads badge + all releases total badge
    (out_dir / "downloads-total.svg").write_text(
        render_badge("PDF & ZIP Downloads", f"{resource_total:,}", left_bg="#47566c", right_bg="#215fbb"),
        encoding="utf-8",
    )
    (out_dir / "downloads-all.svg").write_text(
        render_badge("Total Downloads", f"{all_total:,}", left_bg="#47566c", right_bg="#1f7a4c"),
        encoding="utf-8",
    )

    summary = {
        "repo": args.repo,
        "updated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "resource_total": resource_total,
        "all_total": all_total,
        "tags": tag_totals,
        "assets": asset_counts,
    }
    (out_dir / "metrics.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(
        f"Generated {len(asset_counts)} asset badges, {len(tag_totals)} tag badges "
        f"(resources={resource_total}, all={all_total})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
