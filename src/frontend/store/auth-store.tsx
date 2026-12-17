import { useMutation } from "@tanstack/react-query";
import authApi from "../api/auth";
import { LoginBody } from "../interface/auth";
import { User } from "../interface/user";
import { useAuth } from "@/frontend/composable/useAuth";
import { toast } from "react-hot-toast";

// A full page load: the router may hold redirects prefetched before the session
// changed, and the query cache may hold the previous account's data.
const openFresh = (path: string) => window.location.assign(path);

export default function AuthStore() {
  const { removeAuth, setAuth } = useAuth();

  const login = useMutation({
    mutationFn: (data: LoginBody) => authApi.login(data),
    onSuccess: (data) => {
      const user: User = data.data.data;
      if (data.data.success) {
        toast.success("Login berhasil");
        setAuth(user);
        openFresh("/user/undangan-list");
      } else {
        toast.error("Email/Password anda salah, silahkan coba lagi atau lupa password");
      }
    },
    onError: (error: unknown) => {
      const response = (error as { response?: { status?: number; data?: { message?: string } } })?.response;
      const status = response?.status;
      const message = response?.data?.message;
      toast.error(
        status === 401
          ? "Email/Password anda salah, silahkan coba lagi atau lupa password"
          : status === 403
            ? "Akun kamu sedang tidak aktif."
            : status === 429
              ? message ?? "Terlalu banyak percobaan login. Coba lagi nanti."
              : "Login gagal. Cek koneksi internetmu lalu coba lagi."
      );
    },
  });

  const googleLogin = useMutation({
    mutationFn: (accessToken: string) => authApi.loginWithGoogle(accessToken),
    onSuccess: (data) => {
      const user: User = data.data.data;
      if (data.data.success) {
        toast.success("Login berhasil");
        setAuth(user);
        openFresh("/user/undangan-list");
      } else {
        toast.error(data.data.message ?? "Login dengan Google gagal. Coba lagi.");
      }
    },
    onError: (error: unknown) => {
      const axiosError = error as { response?: { status?: number } };
      toast.error(
        axiosError?.response?.status === 403
          ? "Akun kamu sedang tidak aktif."
          : "Login dengan Google gagal. Coba lagi."
      );
    },
  });

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // The session is still alive on the server, so don't pretend otherwise
      toast.error("Gagal keluar. Cek koneksi internetmu lalu coba lagi.");
      return;
    }
    toast.success("Logout berhasil");
    removeAuth();
    openFresh("/");
  };

  return { login, googleLogin, logout };
}
