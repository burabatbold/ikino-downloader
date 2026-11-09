#!/usr/bin/env python3
"""FetchTV Integration Tool
Manages download manifests and integrates with FetchTV extension for bulk movie/episode downloads."""

import json
import ssl
import sys
from pathlib import Path
from urllib.request import urlopen, Request

CDN = "https://ikino-media.b-cdn.net/dotdrama"
MANIFEST_DIR = Path(__file__).parent / "manifests"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"

ssl_context = ssl.create_default_context()
ssl_context.check_hostname = False
ssl_context.verify_mode = ssl.CERT_NONE

def create_manifest_for_title(title_name, title_id, total_episodes=None):
    """Create a FetchTV-compatible manifest for a specific title."""
    print(f"\n🎬 Creating manifest for: {title_name}")
    print(f"   Title ID: {title_id}")

    # Discover available episodes
    episodes = []
    ep_count = 0
    max_check = total_episodes or 100

    for ep_num in range(1, max_check + 1):
        url = f"{CDN}/{title_id}/ep{ep_num}.mp4"
        try:
            req = Request(url, headers={"User-Agent": UA})
            with urlopen(req, timeout=2, context=ssl_context) as r:
                if r.status in [200, 206]:
                    size = int(r.headers.get('content-length', 0))
                    episodes.append({
                        "episode": ep_num,
                        "url": url,
                        "size": size,
                        "available": True
                    })
                    ep_count += 1
                    if ep_count % 10 == 0 or ep_count <= 5:
                        print(f"   ✅ Episode {ep_num}")
        except:
            pass

        if ep_num % 20 == 0 and ep_count > 0:
            print(f"   ... {ep_num} scanned, {ep_count} found")

    if not episodes:
        print(f"   ❌ No episodes found!")
        return None

    print(f"   📊 Found {len(episodes)} available episodes")

    # Create manifest
    manifest = {
        "service": "iKINO",
        "format_version": "1.0",
        "title": {
            "name": title_name,
            "id": title_id,
            "total_episodes": total_episodes or len(episodes),
            "available_episodes": len(episodes)
        },
        "download_settings": {
            "cdn": CDN,
            "format": "mp4",
            "url_pattern": f"{CDN}/{title_id}/ep{{episode_number}}.mp4",
            "parallel_downloads": 3,
            "retry_attempts": 3
        },
        "episodes": episodes
    }

    # Save manifest
    MANIFEST_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = title_name.replace(" ", "_").replace("/", "_")
    manifest_file = MANIFEST_DIR / f"{safe_name}_{title_id}.json"

    with open(manifest_file, "w") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)

    print(f"✅ Manifest saved: {manifest_file}")
    return manifest_file

def list_manifests():
    """List all available manifests."""
    if not MANIFEST_DIR.exists():
        print("No manifests found")
        return

    manifests = list(MANIFEST_DIR.glob("*.json"))
    if not manifests:
        print("No manifests found")
        return

    print(f"\n📋 Available Manifests ({len(manifests)}):\n")
    for mf in sorted(manifests):
        with open(mf) as f:
            data = json.load(f)
        title = data["title"]["name"]
        eps = data["title"]["available_episodes"]
        print(f"✅ {title[:50]:50} {eps:3d} episodes")
        print(f"   📁 {mf.name}\n")

def validate_manifest(manifest_file):
    """Validate a manifest file for FetchTV compatibility."""
    print(f"🔍 Validating: {manifest_file.name}")

    with open(manifest_file) as f:
        manifest = json.load(f)

    # Check required fields
    required = ["service", "title", "download_settings", "episodes"]
    missing = [r for r in required if r not in manifest]

    if missing:
        print(f"❌ Missing fields: {missing}")
        return False

    # Validate episodes
    valid = 0
    for ep in manifest["episodes"]:
        if "url" in ep and "episode" in ep and ep.get("available"):
            valid += 1

    print(f"✅ Valid episodes: {valid}/{len(manifest['episodes'])}")
    print(f"✅ Title: {manifest['title']['name']}")
    print(f"✅ Format: {manifest['download_settings']['format']}")

    return valid > 0

def main():
    if len(sys.argv) < 2:
        print("""
FetchTV Integration Tool

Usage:
  python3 fetchtv_integration.py create <title_name> <title_id> [episodes]
  python3 fetchtv_integration.py list
  python3 fetchtv_integration.py validate <manifest_file>

Examples:
  # Create manifest for a title
  python3 fetchtv_integration.py create "Scripted Love" 2054023246318329857 65

  # List all manifests
  python3 fetchtv_integration.py list

  # Validate a manifest
  python3 fetchtv_integration.py validate manifests/Scripted_Love_2054023246318329857.json
""")
        sys.exit(1)

    command = sys.argv[1]

    if command == "create":
        if len(sys.argv) < 4:
            print("❌ Usage: create <title_name> <title_id> [episodes]")
            sys.exit(1)
        title = sys.argv[2]
        title_id = sys.argv[3]
        episodes = int(sys.argv[4]) if len(sys.argv) > 4 else None
        create_manifest_for_title(title, title_id, episodes)

    elif command == "list":
        list_manifests()

    elif command == "validate":
        if len(sys.argv) < 3:
            print("❌ Usage: validate <manifest_file>")
            sys.exit(1)
        manifest_file = Path(sys.argv[2])
        if manifest_file.exists():
            validate_manifest(manifest_file)
        else:
            print(f"❌ File not found: {manifest_file}")

    else:
        print(f"❌ Unknown command: {command}")
        sys.exit(1)

if __name__ == "__main__":
    main()
