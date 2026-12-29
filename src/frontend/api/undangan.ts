import axios from "@/lib/axios";
import { UndanganBody } from "../interface/undangan";

const undanganApi = {
  getUndangan: () => {
    return axios.get(`/undangan`);
  },
  getMyUndangan: (params?: { page?: number; limit?: number }) => {
    return axios.get(`/undangan/me`, { params });
  },
  getUndanganOverview: (id: string) => {
    return axios.get(`/undangan/${id}/overview`);
  },
  getUndanganDetail: (id: string) => {
    return axios.get(`/undangan/${id}`);
  },
  createUndangan: (formData: UndanganBody) => {
    return axios.post(`/undangan`, formData);
  },
  updateUndangan: (id: string, formData: UndanganBody) => {
    return axios.put(`/undangan/${id}`, formData);
  },
  setPrivate: (id: string, isPrivate: boolean) => {
    return axios.patch(`/undangan/${id}`, { isPrivate });
  },
  deleteUndangan: (id: string) => {
    return axios.delete(`/undangan/${id}`);
  },
  // Pasang tema pada undangan yang temanya kosong (bukan ganti tema)
  setUndanganTheme: (id: string, themeId: string) => {
    return axios.put(`/undangan/${id}/theme`, { themeId });
  },
  duplicateUndangan: (id: string, formData: UndanganBody) => {
    return axios.post(`/undangan/${id}/duplicate`, formData);
  },
  getThemeUndangan: () => {
    return axios.get(`/theme/public?sortBy=createdAt&order=ASC`);
  },
};

export default undanganApi;
