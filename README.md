<p align="center">
  <img src="docs/media/banner.png" alt="Shaapit Diary — a cursed diary that writes your name" width="100%">
</p>

<h3 align="center"><i>Chat mein apna naam likho... diary khud likhegi tumhari kismat.</i></h3>

<p align="center">
  <a href="https://swapagrawal14.github.io/shaapit-diary/"><b>▶ Live demo</b></a> &nbsp;·&nbsp;
  <a href="docs/SETUP.md"><b>Setup guide (Hinglish)</b></a> &nbsp;·&nbsp;
  <a href="#customise"><b>Customise</b></a>
</p>

---

**Shaapit Diary** is a 24/7 YouTube Live scene. Viewers type their name in live chat, and a hand with a black quill writes it into a cursed diary in calligraphy — then the diary whispers a spooky (but harmless) prophecy, stamps it with a wax seal, and files the name away with the others.

Runs fully free, from just a phone: the page reads live chat, the phone streams its screen to YouTube.

<p align="center">
  <img src="docs/media/demo.gif" alt="The quill writing a name into the diary" width="80%">
</p>

## ✒️ How it works

| 1. Naam aata hai | 2. Kismat likhi jaati hai |
|---|---|
| ![Hand writing a name with a quill](docs/media/writing.jpg) | ![Prophecy and wax seal](docs/media/prophecy.jpg) |
| A viewer types their name in chat; the quill writes it live, stroke by stroke. | A Hinglish prophecy appears and the red wax seal thumps down. |
| **3. Diary yaad rakhti hai** | **4. Hindi naam bhi** |
| ![Older names on the left page](docs/media/history.jpg) | ![Hindi name in Devanagari calligraphy](docs/media/hindi.jpg) |
| Every name moves to the left page, fading with age. | Devanagari names get their own calligraphy font. |

## ✨ Features

- **Live calligraphy** — Great Vibes for English, Amita for Hindi; the quill tip follows the ink as it writes.
- **70 Hinglish prophecies** — spooky-fun, never about death, illness or anyone's body. Same name, same prophecy, every time.
- **Gaali & spam filter** — English, Hindi and Hinglish abuse, links, numbers, emoji-only and "hi/bro/nice" are all skipped.
- **Fair queue** — one name per viewer every 3 minutes, no repeats within 20 minutes, queue shown on the pinned *Agla naam* note.
- **Never empty** — if chat is quiet or the API quota runs out, demo names keep the diary writing.
- **Quota-smart** — the free YouTube Data API gives 10,000 units a day; the page paces itself (~every 45 s) to last 24 hours.
- **Built for phones** — screen wake lock, one-tap fullscreen, procedural quill and seal sounds, 16:9 stage that fits any screen.
- **Tiny & self-contained** — about 750 KB, no frameworks, fonts bundled, no SVG.

## 🚀 Quick start

1. Open **[the live page](https://swapagrawal14.github.io/shaapit-diary/)** in Chrome on your phone — it starts in demo mode.
2. Get a free **YouTube Data API v3** key and your live video ID ([step by step](docs/SETUP.md)).
3. Long-press the page → paste the key and video ID → **Save & Live shuru**.
4. Stream the phone screen to YouTube with any free screen-streaming app.

<p align="center">
  <img src="docs/media/settings.jpg" alt="Settings sheet on a phone" width="70%">
</p>

> 🔒 Restrict your API key to *YouTube Data API v3* and to this site's address. The page saves the key on your phone and removes it from the address bar, so it never shows on stream.

## <a id="customise"></a>🛠️ Customise

| What | Where |
|---|---|
| Blocked words | `js/blocklist.js` |
| Prophecies (`{name}` inserts the viewer's name) | `js/prophecies.js` |
| Scene, timing, chat logic | `js/app.js` |
| Look & layout | `css/style.css` |

## 🎨 Made with

Raster layers in the clean 3D-CGI style, made with [Motion-field](https://github.com/swapagrawal14/Motion-field). Fonts under the SIL Open Font License — see `fonts/LICENSES.md`.

---

<p align="center"><sub>Made with ink, wax and a little bit of curse by <b>Dr. Swapnil Agrawal</b> · <a href="https://github.com/swapagrawal14">@swapagrawal14</a></sub></p>
