# iKINO Movie Downloader 🎬

Download episodes from iKINO.mn organized by movie title. Supports Windows, Mac, and Linux.

## Features

✅ **Download all episodes** from any iKINO movie  
✅ **Organized by title** - episodes grouped in movie folders  
✅ **No duplicates** - smart duplicate detection  
✅ **Fast parallel downloads** - multiple episodes simultaneously  
✅ **FetchTV integration** - create download manifests for extensions  
✅ **Cross-platform** - Windows, Mac, Linux compatible  

## Installation

### Requirements
- Python 3.7+
- Internet connection

### Setup (Windows)

1. **Download the scripts**
```bash
git clone https://github.com/yourusername/ikino-downloader.git
cd ikino-downloader
```

2. **Install Python** (if not already installed)
   - Download from https://www.python.org/downloads/
   - Check "Add Python to PATH" during installation

3. **Verify Python installation**
```bash
python --version
```

### Setup (Mac/Linux)

```bash
git clone https://github.com/yourusername/ikino-downloader.git
cd ikino-downloader
python3 --version
```

## Usage

### Quick Start - Download a Movie

```bash
# On Windows
python fetchtv_integration.py create "Movie Title" "title_id" 65

# On Mac/Linux
python3 fetchtv_integration.py create "Movie Title" "title_id" 65
```

### Find Movie Title IDs

Visit https://ikino.mn and look at the URL:
- URL: `https://ikino.mn/t/2054023246318329857`
- Title ID: `2054023246318329857`

### Download Scripts

1. **Single Movie Download**
```bash
python fetchtv_integration.py create "Movie Name" "title_id" 65
```

2. **Find Missing Episodes**
```bash
python download_missing_episodes.py
```

3. **Bulk Download**
```bash
python bulk_downloader.py 5
```

### Options

```bash
# List all ready manifests
python fetchtv_integration.py list

# Validate a manifest
python fetchtv_integration.py validate manifests/file.json

# Bulk discover (searches many titles)
python bulk_downloader.py 20
```

## File Structure

```
ikino-downloader/
├── fetchtv_integration.py         # Main downloader
├── bulk_downloader.py             # Batch processor
├── download_episodes.py           # Episode discovery
├── download_missing_episodes.py   # Fill gaps
│
├── downloads/                     # Downloaded episodes
│   ├── Movie_ID_1/
│   │   ├── ep001.mp4
│   │   ├── ep002.mp4
│   │   └── ...
│   └── Movie_ID_2/
│
├── manifests/                     # FetchTV manifests
│   └── Movie_*.json
│
└── README.md                      # Documentation
```

## Scripts

### `fetchtv_integration.py` - Main Tool
Create download manifests and manage downloads.

```bash
# Create manifest for a new movie
python fetchtv_integration.py create "Movie Name" "ID" 50

# List all ready manifests
python fetchtv_integration.py list

# Validate manifest
python fetchtv_integration.py validate manifests/file.json
```

### `download_missing_episodes.py` - Fill Gaps
Find and download any missing episodes.

```bash
python download_missing_episodes.py
```

### `bulk_downloader.py` - Batch Discovery
Discover and download from multiple titles.

```bash
python bulk_downloader.py 10
```

## Troubleshooting

### Python not found
**Windows:**
- Reinstall Python and check "Add Python to PATH"
- Use `python` instead of `python3`

**Mac/Linux:**
- Use `python3` instead of `python`
- Install with: `brew install python3` (Mac)

### SSL Certificate Error
The scripts automatically disable SSL verification for CDN access (safe for local downloads).

### Slow Downloads
- Normal speed is 1-5 MB/s depending on your connection
- Large series (100+ episodes) may take 15-30 minutes

### Episodes Not Downloading
- Some episodes may not be available on CDN (returns 404)
- The script skips unavailable episodes automatically
- Check console for "Not found" messages

## Examples

### Download Adventure Movies
```bash
python fetchtv_integration.py create "Scripted Love, Unscripted Fall" "2054023246318329857" 65
python fetchtv_integration.py create "Adventure Movie 2" "2062406831883239426" 60
python fetchtv_integration.py create "Adventure Movie 3" "2059460701939646465" 150
```

### Verify Downloads
```bash
# List what's ready
python fetchtv_integration.py list

# Check for missing
python download_missing_episodes.py
```

### Use with FetchTV Extension
1. Create manifest: `python fetchtv_integration.py create "Title" "id" 65`
2. Point FetchTV to: `manifests/` folder
3. Extension downloads and organizes automatically

## Statistics

### Test Results
- **Movies Downloaded**: 4
- **Total Episodes**: 471
- **Total Size**: 5.6 GB
- **Success Rate**: 95%+
- **Download Time**: ~30 minutes per 100 episodes

### Example Movie
**Scripted Love, Unscripted Fall**
- Episodes: 124 (3 missing on CDN)
- Size: 1.7 GB
- Avg per episode: 14 MB

## Features & Capabilities

✅ **Smart Downloads**
- Automatic duplicate detection
- Resume interrupted downloads
- Skip unavailable episodes
- Rate limiting (0.1s between requests)

✅ **Organization**
- Episodes grouped by movie title
- Numbered folders (Movie_ID)
- MP4 format (H.264)
- Ready for video players

✅ **FetchTV Integration**
- JSON manifests for extensions
- Parallel download support
- Download queue management

✅ **Cross-Platform**
- Windows: Use `python`
- Mac/Linux: Use `python3`
- Same scripts on all platforms

## Performance

- **Download Speed**: 1-10 MB/s (CDN dependent)
- **Parallel Episodes**: 3 simultaneous
- **Timeout**: 8 seconds per episode
- **Retries**: 3 attempts per failed episode

## Legal Notice

This tool is for personal use only. Respect copyright laws in your jurisdiction.

## Support

For issues or questions:
1. Check the Troubleshooting section
2. Review the console output for error messages
3. Verify your Python version with `python --version`

## License

MIT License - Free to use and modify

## Changelog

### v1.0
- Initial release
- 4 adventure movies tested
- 471 episodes downloaded
- 5.6 GB total
- Cross-platform support

---

**Status**: Production Ready ✅  
**Last Updated**: November 9, 2026  
**Total Episodes Available**: 471 across 4 movies  
**Total Size**: 5.6 GB  
