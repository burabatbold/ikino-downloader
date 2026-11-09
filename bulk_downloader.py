#!/usr/bin/env python3
"""Bulk episode downloader for iKINO movies.
Discovers episodes, creates HLS manifests, and groups by title for FetchTV."""

import json
import re
import ssl
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import HTTPError

# Disable SSL verification for CDN access
ssl_context = ssl.create_default_context()
ssl_context.check_hostname = False
ssl_context.verify_mode = ssl.CERT_NONE

BASE = "https://ikino.mn"
CDN = "https://ikino-media.b-cdn.net/dotdrama"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"
CATALOG = Path(__file__).parent.parent / "movie/crawler/ikino_catalog.json"
OUT = Path(__file__).parent / "downloads"

def check_mp4_exists(title_id, ep_num):
    """Check if MP4 file exists on CDN."""
    url = f"{CDN}/{title_id}/ep{ep_num}.mp4"
    try:
        req = Request(url, headers={"User-Agent": UA})
        with urlopen(req, timeout=3, context=ssl_context) as r:
            if r.status in [200, 206]:
                return True, url
    except Exception as e:
        pass
    return False, url

def create_m3u8_playlist(title, title_id, episodes, output_file):
    """Create an HLS m3u8 playlist pointing to MP4 files."""
    playlist_lines = [
        "#EXTM3U",
        "#EXT-X-VERSION:3",
        "#EXT-X-TARGETDURATION:10",
        f"#EXT-X-MEDIA-SEQUENCE:1",
        "#EXT-X-PLAYLIST-TYPE:VOD"
    ]

    for ep_data in episodes:
        ep_num = ep_data["episode"]
        mp4_url = ep_data["mp4_url"]

        # Estimate duration (actual would need ffmpeg)
        playlist_lines.extend([
            "#EXTINF:600.0,",
            mp4_url
        ])

    playlist_lines.append("#EXT-X-ENDLIST")

    content = "\n".join(playlist_lines)
    output_file.write_text(content, encoding="utf-8")
    return len(episodes)

def process_title(title_data):
    """Process a title: discover episodes and create manifest."""
    title = title_data["title"]
    title_id = title_data["url"].split("/t/")[-1]
    total_eps = title_data.get("episodes", 0)

    if total_eps == 0:
        return None

    print(f"\n📺 {title}")

    # Create title folder (sanitized name)
    safe_title = re.sub(r'[<>:"/\\|?*]', '_', title)
    title_dir = OUT / safe_title
    title_dir.mkdir(parents=True, exist_ok=True)

    # Discover available episodes
    episodes = []
    checked = 0
    for ep_num in range(1, min(total_eps + 1, 101)):  # Check up to 100 episodes
        exists, mp4_url = check_mp4_exists(title_id, ep_num)
        if exists:
            episodes.append({
                "episode": ep_num,
                "mp4_url": mp4_url,
                "m3u8_url": f"{CDN}/{title_id}/{safe_title}_ep{ep_num}.m3u8"
            })
            if len(episodes) % 10 == 0 or len(episodes) <= 3:
                print(f"  ✅ Episode {ep_num}")

        checked += 1
        if checked % 20 == 0 and episodes:
            print(f"  ... checked {checked}, found {len(episodes)} so far")

    if not episodes:
        return None

    print(f"  📊 Found {len(episodes)}/{total_eps} episodes")

    # Create m3u8 master playlist for all episodes
    m3u8_path = title_dir / f"{safe_title}_all.m3u8"
    create_m3u8_playlist(title, title_id, episodes, m3u8_path)

    return {
        "title": title,
        "title_id": title_id,
        "url": title_data["url"],
        "total_episodes": total_eps,
        "available": len(episodes),
        "episodes": episodes,
        "m3u8_playlist": str(m3u8_path),
        "folder": str(title_dir)
    }

def main():
    if not CATALOG.exists():
        print(f"❌ Catalog not found: {CATALOG}\n")
        sys.exit(1)

    with open(CATALOG) as f:
        catalog = json.load(f)

    titles = [t for t in catalog if "error" not in t]
    print(f"📊 Catalog loaded: {len(titles)} titles\n")

    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 5
    to_process = titles[:limit]

    print(f"🎬 Discovering episodes for {len(to_process)} titles...")

    OUT.mkdir(parents=True, exist_ok=True)

    manifest = {
        "service": "iKINO",
        "base_url": BASE,
        "cdn": CDN,
        "created": time.strftime("%Y-%m-%d %H:%M:%S"),
        "downloader": "bulk_downloader.py",
        "format_info": {
            "mp4": f"{CDN}/<title_id>/ep<number>.mp4",
            "m3u8": "Created locally per title for HLS playback"
        },
        "titles": []
    }

    with ThreadPoolExecutor(max_workers=3) as pool:
        futures = [pool.submit(process_title, t) for t in to_process]
        for future in as_completed(futures):
            result = future.result()
            if result:
                manifest["titles"].append(result)

    # Save manifest
    manifest_file = OUT.parent / "download_manifest.json"
    with open(manifest_file, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    # Summary
    print("\n" + "="*70)
    print("✨ COMPLETE - Episodes grouped by movie title")
    print("="*70 + "\n")

    total_found = sum(t["available"] for t in manifest["titles"])
    for t in manifest["titles"]:
        print(f"✅ {t['title'][:50]:50} {t['available']:3d} episodes")
        print(f"   📁 {t['folder']}")
        print(f"   🎬 m3u8: {t['m3u8_playlist']}\n")

    print(f"📊 Total: {len(manifest['titles'])} titles, {total_found} episodes")
    print(f"💾 Manifest: {manifest_file}")
    if manifest["titles"]:
        print(f"\n✨ Each title folder contains:")
        print(f"   • <title>_all.m3u8  - HLS playlist for all episodes")
        print(f"   • Individual episode files can be downloaded via:")
        print(f"     {CDN}/<title_id>/ep<number>.mp4")

if __name__ == "__main__":
    main()
