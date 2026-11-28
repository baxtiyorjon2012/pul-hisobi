# Pul hisobi

Ikki kishi o‘rtasidagi pul berish/olishlarni hisoblaydigan oddiy veb-sayt.
**Foyda / ziyon**, **kim kimga qarzdor** va **oylik hisobot** (jadval + grafik) ko‘rsatadi.

Texnologiya: HTML + CSS + JavaScript, ma’lumotlar Supabase bulutida saqlanadi.

---

## 1. Supabase’ni sozlash (bir marta)

1. [supabase.com](https://supabase.com) saytida yangi loyiha yarating.
2. chap menyudan **SQL Editor** → **New query** ni tanlang.
3. `supabase_setup.sql` faylidagi skriptni yopishtirib **Run** bosing.
4. **Authentication → Users → Add user** orqali **2 ta foydalanuvchi** yarating
   (siz va qarimdosh). Email va parolni o‘zingiz belgilang.

## 2. Kalitlarni kiritish

1. **Project Settings → API** bo‘limiga kiring.
2. `config.js` faylini oching va quyidagilarni almashtiring:

```js
url: 'https://YOUR_PROJECT.supabase.co',  // Project URL
anonKey: 'YOUR_ANON_KEY'                   // anon public key
```

> ⚠️ `service_role` kalitini bu yerga **yozmang** — u faqat server uchun.
> Anon kalit ko‘rinishi normal, xavfsizlik `supabase_setup.sql` dagi RLS bilan ta’minlanadi.

Ixtiyoriy: `config.js` ichidagi `names` obyektiga email → ism mosligini yozsangiz,
jadvalda email o‘rniga ism ko‘rinadi.

## 3. Ishga tushirish

### Internetga yuklash (tavsiya etiladi)
Barcha fayllarni istalgan statik hostingga yuklang:
- **Netlify**: papkani `deploy.netlify.com` ga sudrab tashlang
- **Vercel**: `vercel --prod`
- yoki Supabase **Storage** / istalgan veb-hosting.

Keyin sayt havolasini ikkala kishiga bering — kirish uchun o‘z akkauntlari kerak.

### Kompyuterda sinash
`file://` orqali ochish ba’zi brauzerlarda bloklanadi. Mahalliy server ishga tushiring:

```bash
# Variant 1
npx serve .

# Variant 2 (Python o'rnatilgan bo'lsa)
python -m http.server 8000
```

Keyin `http://localhost:3000` yoki `http://localhost:8000` ni oching.

---

## Qanday ishlaydi?

- Har bir yozuv **“Men berdim”** yoki **“Men oldim”** shaklida kiritiladi.
- Qarimdosh kiritgan yozuv siz uchun teskari tomonga hisoblanadi:
  u “berdi” → siz **oldingiz**, u “oldi” → siz **berdingiz**.
- **Sof natija = olingan − berilgan**
  - musbat → **foyda**, lekin siz qarimdoshingizga shu summani qaytarishingiz kerak;
  - manfiy → **ziyon**, lekin qarimdosh sizga shu summani to‘lashi kerak.
- Filtrlar (sana, tur, kategoriya, qidiruv) ham jadvalga, ham hisobotga ta’sir qiladi.

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `index.html` | Sahifa tuzilması |
| `style.css` | Dizayn (mobilga mos) |
| `config.js` | Supabase URL va kalit |
| `app.js` | Hisoblash, jadval, grafiklar |
| `supabase_setup.sql` | Baza va xavfsizlik qoidalari |
| `reja.md` | Reja eslatmasi |
