#!/usr/bin/env python3
"""Download episodes from iKINO using discovered CDN URLs.
Videos are hosted at: https://ikino-media.b-cdn.net/dotdrama/{title_id}/ep{number}.{format}
Groups downloads by movie title for organized file structure."""

import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.request import urlopen, Request

BASE = "https://ikino.mn"
CDN_BASE = "https://ikino-media.b-cdn.net/dotdrama"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"
CATALOG = Path(__file__).parent.parent / "movie/crawler/ikino_catalog.json"
OUT = Path(__file__).parent / "downloads"

def get_video_urls(title_id, episode_num, formats=["m3u8", "mp4"]):
    """Generate CDN URLs for video formats."""
    urls = {}
    for fmt in formats:
        urls[fmt] = f"{CDN_BASE}/{title_id}/ep{episode_num}.{fmt}"
    return urls

def check_url_available(url, timeout=5):
    """Check if a URL is accessible."""
    try:
        req = Request(url, headers={"User-Agent": UA}, method="HEAD")
        with urlopen(req, timeout=timeout) as r:
            return r.status in [200, 206]
    except:
        # Try GET if HEAD fails
        try:
            req = Request(url, headers={"User-Agent": UA})
            with urlopen(req, timeout=timeout) as r:
                return r.status in [200, 206]
        except:
            return False

def process_title(title_data):
    """Find available videos for a title's episodes."""
    title = title_data["title"]
    title_id = title_data["url"].split("/t/")[-1]
    episodes_count = title_data.get("episodes", 0)

    if episodes_count == 0:
        return None

    print(f"\n🔍 {title}")
    print(f"   Title ID: {title_id}")
    print(f"   Episodes: {episodes_count}")

    # Create folder for this movie
    safe_title = re.sub(r'[<>:"/\\|?*]', '_', title)
    movie_folder = OUT / safe_title
    movie_folder.mkdir(parents=True, exist_ok=True)

    # Discover available episodes (check first 50)
    episodes = []
    for ep_num in range(1, min(episodes_count + 1, 51)):
        urls = get_video_urls(title_id, ep_num)

        # Check m3u8 first (HLS/streaming format)
        m3u8_available = check_url_available(urls["m3u8"])
        mp4_available = check_url_available(urls["mp4"]) if not m3u8_available else False

        if m3u8_available or mp4_available:
            ep_data = {
                "episode": ep_num,
                "m3u8": urls["m3u8"] if m3u8_available else None,
                "mp4": urls["mp4"] if mp4_available else None,
                "format": "m3u8" if m3u8_available else "mp4",
                "available": True
            }
            episodes.append(ep_data)
            status = "✅ m3u8" if m3u8_available else "✅ mp4"
            print(f"   Ep {ep_num}: {status}")

        if ep_num % 10 == 0:
            print(f"   (scanned {ep_num}...)")

    available = len(episodes)
    print(f"   Found: {available}/{min(episodes_count, 50)} episodes")

    return {
        "title": title,
        "title_id": title_id,
        "url": title_data["url"],
        "total_episodes": episodes_count,
        "available_videos": available,
        "episodes": episodes,
        "download_dir": str(movie_folder)
    }

def main():
    if not CATALOG.exists():
        print(f"❌ Catalog not found: {CATALOG}")
        sys.exit(1)

    # Load catalog
    with open(CATALOG) as f:
        catalog = json.load(f)

    titles = [t for t in catalog if "error" not in t]
    print(f"📊 Found {len(titles)} valid titles")

    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    titles_to_process = titles[:limit]

    print(f"🎬 Discovering videos for {len(titles_to_process)} titles...\n")

    OUT.mkdir(parents=True, exist_ok=True)

    # Process titles in parallel
    manifest = {
        "source": BASE,
        "cdn": CDN_BASE,
        "generated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        "total_titles": len(titles_to_process),
        "titles": []
    }

    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [pool.submit(process_title, t) for t in titles_to_process]
        for future in as_completed(futures):
            result = future.result()
            if result:
                manifest["titles"].append(result)

    # Save manifest for FetchTV or bulk download tools
    manifest_path = OUT.parent / "download_manifest.json"
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    # Print summary
    print("\n" + "="*70)
    print("✨ DISCOVERY COMPLETE")
    print("="*70)

    total_found = sum(t.get("available_videos", 0) for t in manifest["titles"])
    total_scanned = sum(min(t["total_episodes"], 50) for t in manifest["titles"])

    for t in manifest["titles"]:
        print(f"{t['title'][:50]:50} ✅ {t['available_videos']} videos")

    print(f"\n📊 Summary:")
    print(f"   Titles processed: {len(manifest['titles'])}")
    print(f"   Episodes scanned: {total_scanned}")
    print(f"   Videos discovered: {total_found}")
    if total_scanned > 0:
        print(f"   Success rate: {100*total_found//total_scanned}%")

    print(f"\n💾 Manifest: {manifest_path}")
    print(f"📁 Downloads: {OUT}")
    print(f"\n🔗 Video URLs follow pattern:")
    print(f"   m3u8: {CDN_BASE}/<title_id>/ep<number>.m3u8")
    print(f"   mp4:  {CDN_BASE}/<title_id>/ep<number>.mp4")

    print(f"\n💡 Use FetchTV or download tools with the manifest for bulk operations")

if __name__ == "__main__":
    main()
