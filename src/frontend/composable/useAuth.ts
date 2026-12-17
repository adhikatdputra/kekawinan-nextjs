import { User } from "../interface/user";
import Cookies from "js-cookie";
import CryptoJS from "crypto-js";
import { COOKIE_SECURE } from "../../lib/config";

// The session itself is an HttpOnly cookie only the server can read. These
// cookies are hints for what to show (name, menus) and expire along with it.
const HINT_COOKIES = ["userData", "expiresIn", "isAuthenticated", "fullname"];

export function clearLoginHints() {
  HINT_COOKIES.forEach((name) => Cookies.remove(name));
}

export const useAuth = () => {
  const setAuth = ({ id, email, fullname, level, exp_token }: User) => {
    const expires = new Date(exp_token * 1000);
    const options = { expires, secure: COOKIE_SECURE };
    const user = { id, email, fullname, level };
    Cookies.set("isAuthenticated", "true", options);
    Cookies.set(
      "userData",
      CryptoJS.AES.encrypt(JSON.stringify(user), "userData").toString(),
      options
    );
    Cookies.set("expiresIn", expires.toISOString(), options);
    Cookies.set("fullname", fullname ?? "", options);
  };

  const getUser = () => {
    if (typeof window !== "undefined") {
      const userData = Cookies.get("userData");
      if (userData) {
        try {
          return JSON.parse(
            CryptoJS.AES.decrypt(userData, "userData").toString(CryptoJS.enc.Utf8)
          );
        } catch (error) {
          console.error("Error decoding user data:", error);
          return null;
        }
      }
    }
    return null;
  };

  const isAdmin = () => {
    const user = getUser();
    return user?.level === "admin" || user?.level === "superadmin";
  };

  const getUserName = () => {
    return Cookies.get("fullname");
  };

  const setUserName = (name: string) => {
    const expiresIn = Cookies.get("expiresIn");
    Cookies.set("fullname", name, {
      expires: expiresIn ? new Date(expiresIn) : undefined,
      secure: COOKIE_SECURE,
    });
  };

  // Every hint must be there and unexpired. Older logins kept these cookies for
  // 30 days while the session ended after 7, which looked like a broken login.
  const isAuthenticated = () => {
    if (typeof window === "undefined") return false;
    const expiresIn = Cookies.get("expiresIn");
    return (
      !!Cookies.get("isAuthenticated") &&
      !!expiresIn &&
      new Date(expiresIn) > new Date() &&
      !!getUser()
    );
  };

  return {
    setAuth,
    getUser,
    removeAuth: clearLoginHints,
    isAuthenticated,
    getUserName,
    setUserName,
    isAdmin,
  };
};
