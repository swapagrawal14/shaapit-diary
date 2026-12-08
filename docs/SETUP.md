# Shaapit Diary — setup (phone se, free)
*Dr. Swapnil Agrawal*

Page ek 16:9 scene hai: chat mein koi naam likhta hai → haath + quill usko calligraphy mein diary pe likhta hai → prophecy aati hai → wax seal ka thump → naam left page pe chala jaata hai. Chat na mile toh DEMO naam chalte rehte hain, stream kabhi khaali nahi dikhta.

---

## 1. Page ko phone pe kholna

**Option A (recommended, live chat ke liye): hosted link**
- Already live: **https://swapagrawal14.github.io/shaapit-diary/** — yahi link phone ke Chrome mein kholo.

**Option B (sirf demo / test): phone storage se**
- Repo ka zip phone pe unzip karo, `index.html` ko Chrome mein kholo. Demo mode isme bhi chalta hai (fonts andar hi bundled hain).
- Live chat file se bhi chal sakta hai, par guarantee nahi — live ke liye Option A use karo.

---

## 2. Free YouTube Data API key (phone se, ~5 min)
1. Chrome mein `console.cloud.google.com` kholo, apne Google account se login.
2. Upar **Select a project → New project** → naam: `shaapit-diary` → **Create**.
3. Menu (☰) → **APIs & Services → Library** → search **YouTube Data API v3** → **Enable**.
4. **APIs & Services → Credentials → + Create credentials → API key**. Key copy karo (`AIza...`).
5. Safety ke liye (zaroori): us key pe tap → **Edit API key**:
   - *API restrictions* → **Restrict key** → sirf **YouTube Data API v3** tick karo.
   - Agar Option A (hosting) use kar rahe ho: *Application restrictions* → **Websites** → apni site ka address daalo, e.g. `https://swapagrawal14.github.io/*`.
   - **Save**.
6. Key kisi ko mat bhejna, screen pe mat dikhana.

**Quota (free):** roz 10,000 units. v2 mein page YouTube ka *streamList* use karta hai: jab live pe viewers hon ya chat chal rahi ho, naam **1-2 second** mein aata hai (FAST mode, roz ~3-4 ghante tak). Koi viewer na ho toh page har ~4 min check karta hai taaki quota poore din chale. Settings sheet mein *Speed* aur *Viewers* dikhte hain. Quota Pacific midnight pe reset hota hai (IST mein dopahar ~1:30 sardiyon mein, ~12:30 garmiyon mein). Quota khatam ho toh page apne aap demo naam chalata hai.

---

## 3. Live video ID
- YouTube Studio mein live stream banao (pehli baar live enable hone mein 24 ghante lag sakte hain).
- Live ka link aisa hoga: `youtube.com/live/AbCdEf12345` ya `youtube.com/watch?v=AbCdEf12345`.
- **Video ID = woh 11 akshar** (`AbCdEf12345`). Settings mein poora link bhi paste kar sakti ho, page khud ID nikaal lega.
- Optional: **Channel ID** (`UC...`, YouTube Studio → Settings → Channel → Advanced settings mein) bhi daal do — stream restart ho kar naya video ban jaaye toh page khud naya live video dhoondh lega.

---

## 4. Key + ID page mein daalna
**Tareeka 1 (best): settings sheet**
- Page pe **1 second long-press** karo (ya ek tap karke neeche ⚙ dabao).
- API key, Video ID (aur Channel ID) daalo → **Save & Live shuru**.
- Yeh phone mein yaad rehta hai; agli baar sirf page kholna hai.
- Sheet mein status dikhta hai: chat connected hai ya nahi, last check, quota estimate, last error. Errors kabhi stream pe nahi dikhte, sirf yahan.
- **Test: koi naam likhwao** box se khud naam daal ke check kar sakti ho.

**Tareeka 2: URL**
`https://<tumhari-site>/index.html?key=TUMHARI_API_KEY&v=VIDEO_ID`
(page key ko save karke address bar se hata deta hai.) Sirf demo: `...index.html?demo=1`

---

## 5. Phone se stream karna
1. Phone **landscape** (normal live) ya **portrait** (vertical live) — dono chalenge. Portrait mein diary apne aap bada naam + prophecy upar-neeche dikhati hai. Charger laga ke, **Do Not Disturb** on.
2. Settings → Apps → Chrome aur streaming app → **Battery: Unrestricted** (warna Android band kar dega).
3. Page kholo → ek baar screen pe tap karo (sound on hota hai, screen jagti rehti hai) → **Fullscreen** button dabao (button khud chhup jaata hai). Sound chahiye toh **Sound: on**.
4. Free streaming app (jaise **Prism Live Studio** ya **Streamlabs**) mein **screen share / screencast** mode chuno, YouTube connect karo (ya YouTube Studio ka stream key paste karo), resolution 1080p, phir Go Live.
5. Wapas Chrome pe aa jao aur page ko saamne chhod do. Notifications band rakho — screen pe jo bhi aayega, stream pe dikhega.
6. YouTube description/pinned comment: "Chat mein sirf apna naam likho — Shaapit Diary likhegi tumhari kismat."

**Dhyan do:** 24/7 phone pe chalane se phone garam hota hai; cover hata do, thandi jagah rakho. Edges kategi nahi chahiye toh "Screen bharo" off rakho (side mein patli dark patti aayegi).

---

## 6. Viewers ke liye features (v2)
- **Jodi:** chat mein `!jodi Rahul Priya` ya `Rahul + Priya` likho → dono naam + match %.
- **Super Chat / Super Sticker:** line mein sabse aage + golden page.
- **Legendary:** ~25 mein 1 naam golden syahi mein (har 30 real naam mein kam se kam ek baar).
- **Shraap ki Ghadi:** har ghante ke pehle 5 minute (phone ka time), golden chance 6 guna. Description mein likh do: "Har ghante ke shuru mein Shraap ki Ghadi!"
- **Diary ka Raaz:** aaj ke naam 10, 25, 50, 100... pe secret panna khulta hai.
- Test box mein bhi `!jodi Aman Pooja` likh ke check kar sakti ho.

## 7. Apne hisaab se badalna
- **Gaali/blocked words:** `js/blocklist.js` (EXACT, CONTAINS, NOT_NAMES lists) — words add/remove karo.
- **Demo naam:** `js/names.js` (300+, shuffle hote hain, repeat nahi).
- **Prophecies:** `js/prophecies.js` — nayi lines jodo (death/bimaari/body ke baare mein kuch nahi). `{name}` likhoge toh wahan viewer ka naam aayega. Ek naam ko hamesha wahi line milti hai.
- **Counter / left page saaf:** settings sheet → *Counter + history saaf karo*.

Naam ke rules: 1–2 shabd, sirf letters (English ya Hindi), 2–20 akshar; links, numbers, emoji-only, "hi/bro/nice" jaise words, gaali — sab skip. Ek naam 20 min mein dobara nahi likha jaata; ek viewer ka naam 3 min mein ek hi baar. Queue max 60.
