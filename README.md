# Pul hisobi (oddiy versiya)

Ikki kishi o‘rtasidagi pul berish/olish hisobi. **Berdi / oldi**, **foyda-zion**,
**kim kimga qarzdor** va **oylik hisobot** (jadval + grafik) ko‘rsatadi.

Texnologiya: HTML + CSS + JavaScript. Ma’lumotlar umumiy bulutda saqlanadi
(`jsonstorage.com`), Supabase yoki API kaliti kerak emas.

## Hamma uchun ochiq havola

**https://htmlpreview.github.io/?https://github.com/baxtiyorjon2012/pul-hisobi/blob/ef60c36/dist/index.html**

Bu havola butun saytni bitta `dist/index.html` fayli sifatida ko‘rsatadi: CSS, Chart.js va barcha skriptlar ichiga joylangan. Shuning uchun tashqi fayl yoki CDN bloklanishi ishga xalaqit bermaydi. Havola muayyan commitga (`ef60c36`) bog‘langan, shuning uchun o‘zgarmaydi. Uni istalgan kishiga yuborish mumkin; parol `odii199202`.

Agar o‘zingizning doimiy domeningizga joylashtirmoqchi bo‘lsangiz, `dist/index.html` faylini Netlify’ga yangi deploy sifatida yuklang (yoki mavjud `hisobkitobuchun` saytiga qayta yuklang).

## Ishga tushirish

1. Havolani oching yoki `dist/index.html` ni istalgan statik hostingga yuklang.
2. Saytga **bir xil parol** (`odii199202`) bilan kiring.
3. Yozuv qo‘shganda **“Kim qo‘ydi”** maydonida o‘zingizni yoki qarimdoshni tanlang.

Manba fayllarni o‘zgartirgandan keyin bitta faylli versiyani qayta yig‘ish uchun:

```powershell
.\build.ps1
```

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
| `index.html` | Sahifa tuzilmasi (manba) |
| `style.css` | Dizayn (mobilga mos, manba) |
| `app.js` | Kirish, saqlash, hisoblash, jadval, grafiklar (manba) |
| `config.js` | Ombor manzili, kaliti va parol |
| `dist/index.html` | Hamma uchun ochiq, bitta faylli tayyor versiya |
| `build.ps1` | `dist/index.html` ni qayta yig‘adi |

`supabase_setup.sql` eski versiyadan qolgan — bu versiyada kerak emas.
