# Pul hisobi (oddiy versiya)

Ikki kishi o‘rtasidagi pul berish/olish hisobi. **Berdi / oldi**, **foyda-zion**,
**kim kimga qarzdor** va **oylik hisobot** (jadval + grafik) ko‘rsatadi.

Texnologiya: HTML + CSS + JavaScript. Ma’lumotlar umumiy bulutda saqlanadi
(`jsonstorage.com`), Supabase yoki API kaliti kerak emas.

## Ishga tushirish

1. Fayllarni istalgan statik hostingga yuklang (Netlify, Vercel, GitHub Pages va h.k.).
2. Ikkala kishi saytga kirib, **bir xil parol** (`odii199202`) bilan kiradi.
3. Yozuv qo‘shganda **“Kim qo‘ydi”** maydonida o‘zingizni yoki qarimdoshni tanlang.

Havola: https://hisobkitobuchun.netlify.app

## Ma’lumotlar qayerda?

`config.js` dagi `binUrl` — umumiy ombor manzili. Har bir o‘zgartirish shu omborga
yoziladi, ikki kishi ham bir xil ma’lumotni ko‘radi. `binKey` faqat yozish uchun
ishlatiladi; uni o‘zgartirmang.

> ⚠️ Bu oddiy versiya: parol va ombor kaliti sahifa kodida ko‘rinadi.
> Maxfiy ma’lumotlar uchun mo‘ljallanmagan.

## Qanday hisoblanadi?

- Umumiy hisob nuqtai nazaridan: **berdi = −**, **oldi = +**.
- **Sof natija = olingan − berilgan**
  - musbat → **foyda**, siz qarimdoshingizga shu summani qaytarishingiz kerak;
  - manfiy → **ziyon**, qarimdosh sizga shu summani to‘lashi kerak.
- Sana, tur, kategoriya va qidiruv filtrlari jadvalga ham, hisobotga ham ta’sir qiladi.

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `index.html` | Sahifa tuzilmasi |
| `style.css` | Dizayn (mobilga mos) |
| `app.js` | Kirish, saqlash, hisoblash, jadval, grafiklar |
| `config.js` | Ombor manzili, kaliti va parol |

`supabase_setup.sql` eski versiyadan qolgan — bu versiyada kerak emas.
