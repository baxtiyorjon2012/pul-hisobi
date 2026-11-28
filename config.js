/*
 * Pul hisobi — sozlamalar.
 *
 * 1. Supabase loyihangizni yarating (https://supabase.com).
 * 2. Project Settings -> API bo'limidan "Project URL" va "anon public" kalitini oling.
 * 3. Quyidagi ikki qatorni o'zingiznikiga almashtiring.
 *
 * Eslatma: anon kalit brauzerda ko'rinadi. Xavfsizlik RLS siyosatlari
 * (supabase_setup.sql) bilan ta'minlanadi — service_role kalitini HECH QACHON
 * bu yerga yozmang.
 */
window.APP_CONFIG = {
  url: 'https://YOUR_PROJECT.supabase.co',
  anonKey: 'YOUR_ANON_KEY',

  // Ixtiyoriy: email manzilini chiroyli ism bilan almashtirish.
  // Misol:
  // names: {
  //   'ali@example.com': 'Ali',
  //   'vali@example.com': 'Vali'
  // }
  names: {}
};
