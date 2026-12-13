# Pul hisobi (oddiy versiya)

Kirim-chiqim hisobi. **Berdi / oldi**, **foyda-ziyon** diagrammasi va **oylik xulosa**
jadvali ko‘rsatadi.

Texnologiya: HTML + CSS + JavaScript. Ma’lumotlar umumiy bulutda saqlanadi
(`jsonstorage.com`), Supabase yoki API kaliti kerak emas.

## Hamma uchun ochiq havola

**https://baxtiyorjon2012.github.io/pul-hisobi/**

Bu manzil **hech qachon o‘zgarmaydi** va har doim eng yangi versiyani ko‘rsatadi
(GitHub Pages orqali chop etiladi). Yangilanish `main` branchiga yuborilishi bilan
avtomatik ko‘rinadi — yangi havola tarqatish shart emas. Parol `7777777`.

Sayt bitta fayldan (`docs/index.html`) iborat: CSS va barcha skriptlar ichiga
joylangan, shuning uchun tashqi CDN bloklanishi ishga xalaqit bermaydi.

Agar o‘zingizning doimiy domeningizga joylashtirmoqchi bo‘lsangiz, `dist/index.html` faylini Netlify’ga yangi deploy sifatida yuklang (yoki mavjud `hisobkitobuchun` saytiga qayta yuklang).

## Ishga tushirish

1. Havolani oching yoki `dist/index.html` ni istalgan statik hostingga yuklang.
2. Saytga parol (`7777777`) bilan kiring.
3. Yozuv qo‘shganda summa, sana, tur va kategoriyani tanlang.

Manba fayllarni o‘zgartirgandan keyin bitta faylli versiyani qayta yig‘ish uchun:

```powershell
.\build.ps1
```

## Parolni o‘zgartirish

Sayt ichidagi **«Parolni o‘zgartirish»** bo‘limida joriy parolni kiritib, yangisini
o‘rnatasiz. Yangi parol bulutdagi omborga yoziladi va barcha qurilmalarda amal qiladi.

## Ma’lumotlar qayerda?

`config.js` dagi `binUrl` — ombor manzili. Har bir o‘zgartirish shu omborga
yoziladi va istalgan qurilmada bir xil ko‘rinadi. `binKey` faqat yozish uchun
ishlatiladi; uni o‘zgartirmang. Parol o‘zgartirilganda u ham shu omborga yoziladi,
shuning uchun ombor manzilini bilgan kishi uni o‘qiy oladi.

> ⚠️ Bu oddiy versiya: parol va ombor kaliti sahifa kodida ko‘rinadi.
> Maxfiy ma’lumotlar uchun mo‘ljallanmagan.

## Qanday hisoblanadi?

- Umumiy hisob nuqtai nazaridan: **berdi = −**, **oldi = +**.
- **Sof natija = olingan − berilgan**
  - musbat → **foyda**;
  - manfiy → **ziyon**.
- Sana, tur, kategoriya va qidiruv filtrlari jadvalga ham, hisobotga ham ta’sir qiladi.
- **Soni** maydoni ixtiyoriy — mahsulot donasini kiritish uchun (masalan, 12 dona).

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `index.html` | Sahifa tuzilmasi (manba) |
| `style.css` | Dizayn (mobilga mos, manba) |
| `app.js` | Kirish, saqlash, hisoblash, jadval, grafiklar (manba) |
| `config.js` | Ombor manzili, kaliti va parol |
| `dist/index.html` | Bitta faylli tayyor versiya (lokal/arxiv uchun) |
| `docs/index.html` | GitHub Pages uchun nusxa — sayt ildizida shu ochiladi |
| `build.ps1` | `dist/index.html` va `docs/index.html` ni qayta yig‘adi |

`supabase_setup.sql` eski versiyadan qolgan — bu versiyada kerak emas.
