// Default share image. A page that sets its own `openGraph` replaces the root
// layout's openGraph entirely (images included), so it must add this back.
export const DEFAULT_OG_IMAGE = {
  url: "https://www.kekawinan.com/images/og-image.png?v=2",
  width: 1200,
  height: 630,
  alt: "Kekawinan — Undang semua yang berarti. Buat undangan pernikahan digital gratis.",
};

export const home = {
  title: "Kekawinan | Buat Undangan Pernikahan Digital Gratis & Mudah",
  description:
    "Undangan pernikahan digital gratis dan mudah dibuat. Pilih tema, tambah foto prewed, hingga playlist favorit. Praktis, unik, dan berkesan!",
  alternates: {
    canonical: "https://www.kekawinan.com/",
  },
};

export const login = {
  title: "Login | Kekawinan - Undangan Pernikahan Digital",
  description:
    "Masuk ke akun Kekawinan untuk mengelola undangan pernikahan digitalmu. Praktis, cepat, dan mudah digunakan!",
  alternates: {
    canonical: "https://www.kekawinan.com/auth/login",
  },
};

export const register = {
  title: "Daftar | Kekawinan - Buat Undangan Pernikahan Digital",
  description:
    "Daftar gratis di Kekawinan dan buat undangan pernikahan digital sesuai keinginanmu. Pilih tema, tambah foto, hingga playlist favorit!",
  alternates: {
    canonical: "https://www.kekawinan.com/auth/register",
  },
};

export const forgotPassword = {
  title: "Lupa Password | Kekawinan",
  description: "Reset password akun Kekawinan kamu.",
  alternates: {
    canonical: "https://www.kekawinan.com/auth/forgot-password",
  },
};

export const resetPassword = {
  title: "Reset Password | Kekawinan",
  description: "Buat password baru untuk akun Kekawinan kamu.",
  alternates: {
    canonical: "https://www.kekawinan.com/auth/reset-password",
  },
};
