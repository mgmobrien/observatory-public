# Pictures and videos of plugins in use

Plugin pages can show "See … in use", below the opening facts. `src/lib/data/plugin-media.json` lists what each page shows, and a page without an entry shows nothing.

## What may go in

**Pictures and animations** must meet all of these:

- The file is stored in the plugin's own repository, and that repository has a license that allows copying: MIT, GPL, AGPL, MPL or Apache. Leave out files that a README loads from elsewhere, such as `user-images.githubusercontent.com`, because the license may not cover them.
- It shows the plugin at work. Leave out logos, banners, badges, settings pages, and pictures that contain someone else's work, such as film stills, book covers or portraits.
- We keep our own copy, so visitors never load anything from the maker's servers. The page names the license, and links to the original and to a copy of the license.

**Videos** come from YouTube, at most one for each plugin:

- The owner allows it to play on other sites. `check_videos.py` tells you.
- It shows the plugin on screen. Look at frames from the whole video first, because some are only slides: the first two found for Claudian were.
- Prefer the maker's own video, then a short and recent one. The page shows the year, because old videos show old versions.

Relay follows the same rules as every other plugin.

## Privacy

Nothing is requested from YouTube until a visitor presses play, not even a preview picture, so the video's button is our own. The [privacy page](https://observatory.md/privacy) says what happens then. When tested on December 24, 2026, the player set no cookies but saved three settings in the browser's storage for its own address. `tests/plugin-media.spec.ts` fails if a page contacts YouTube too early.

## Adding one

1. Add the plugin to `plugin-media.json`, with the commit that the files come from. `stillAt` picks the second of an animation to use as its still picture.
2. Run `python3 scripts/plugin-media/prepare_media.py <plugin id>`, which resizes pictures, turns animations into clips and fills in the sizes.
3. Run `python3 scripts/plugin-media/check_videos.py`. Nothing runs it on a schedule yet, so also run it now and then to find videos that have since been removed or blocked.
4. Look at the page on a phone and a computer, and check that the caption matches what is shown.
