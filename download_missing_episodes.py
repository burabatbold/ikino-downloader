#!/usr/bin/env python3
"""Download missing episodes for all movies"""

import ssl
import time
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import HTTPError

ssl_context = ssl.create_default_context()
ssl_context.check_hostname = False
ssl_context.verify_mode = ssl.CERT_NONE

# Movie IDs
movies = [
    {"id": "2054023246318329857", "name": "Movie 1"},
    {"id": "2062406831883239426", "name": "Movie 2"},
    {"id": "2059460701939646465", "name": "Movie 3"},
    {"id": "2070350818510192642", "name": "Movie 4"},
]

CDN = "https://ikino-media.b-cdn.net/dotdrama"
download_dir = Path("downloads")

print(f"🔍 SEARCHING FOR & DOWNLOADING MISSING EPISODES")
print(f"{'='*70}\n")

grand_total_before = 0
grand_total_after = 0
grand_size_before = 0
grand_size_after = 0

for movie in movies:
    title_id = movie["id"]
    movie_name = movie["name"]
    movie_dir = download_dir / f"Movie_{title_id}"
    movie_dir.mkdir(parents=True, exist_ok=True)

    # Count existing
    existing_files = sorted(movie_dir.glob("*.mp4"))
    existing_count = len(existing_files)
    existing_size = sum(f.stat().st_size for f in existing_files)
    grand_total_before += existing_count
    grand_size_before += existing_size

    print(f"📺 {movie_name} (ID: {title_id})")
    print(f"   Before: {existing_count} episodes ({existing_size/1024/1024:.0f} MB)")

    downloaded_this_movie = 0
    added_size = 0

    # Search for missing episodes (check up to 500)
    for ep in range(1, 501):
        url = f"{CDN}/{title_id}/ep{ep}.mp4"
        output_file = movie_dir / f"ep{ep:03d}.mp4"

        # Skip if already exists
        if output_file.exists():
            continue

        # Try to download
        try:
            req = Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urlopen(req, timeout=5, context=ssl_context) as r:
                data = r.read()
                output_file.write_bytes(data)
                added_size += len(data)
                downloaded_this_movie += 1

                # Show progress
                if downloaded_this_movie <= 5 or downloaded_this_movie % 25 == 0:
                    print(f"      ⬇️  Episode {ep}: Downloaded")

                time.sleep(0.08)
        except HTTPError:
            pass
        except:
            pass

    # Count final
    final_files = sorted(movie_dir.glob("*.mp4"))
    final_count = len(final_files)
    final_size = sum(f.stat().st_size for f in final_files)

    if downloaded_this_movie > 0:
        print(f"   Added: {downloaded_this_movie} new episodes ({added_size/1024/1024:.0f} MB)")

    print(f"   After: {final_count} episodes ({final_size/1024/1024:.0f} MB)\n")

    grand_total_after += final_count
    grand_size_after += final_size

print(f"{'='*70}")
print(f"✨ DOWNLOAD COMPLETE")
print(f"{'='*70}")
print(f"\n📊 SUMMARY:")
print(f"   Before: {grand_total_before} episodes ({grand_size_before/1024/1024:.0f} MB)")
print(f"   After:  {grand_total_after} episodes ({grand_size_after/1024/1024:.0f} MB)")
print(f"   Added:  {grand_total_after - grand_total_before} episodes ({(grand_size_after - grand_size_before)/1024/1024:.0f} MB)")
print(f"\n   Total Size: {grand_size_after/1024/1024/1024:.1f} GB")
print(f"\n✅ All movies organized in: downloads/")

# Show final breakdown
print(f"\n📁 FINAL STATUS:")
for movie in movies:
    title_id = movie["id"]
    movie_dir = download_dir / f"Movie_{title_id}"
    files = sorted(movie_dir.glob("*.mp4"))
    if files:
        size = sum(f.stat().st_size for f in files) / (1024*1024)
        print(f"   Movie {title_id}: {len(files)} episodes ({size:.0f} MB)")
