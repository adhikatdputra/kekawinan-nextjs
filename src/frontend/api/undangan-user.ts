import axios from "@/lib/axios";

const undanganUserApi = {
  // tamu = guest id from the personal link; private invitations are refused without it
  getUndangan: async (slug: string, tamu?: string) => {
    const res = await axios.get(`/undangan/public/${slug}`, { params: { tamu } });
    return res.data;
  },
  getUndanganDetail: (slug: string) => {
    return axios.get(`/undangan/public/detail/${slug}`);
  },
  getTamu: async (id_tamu: string) => {
    const res = await axios.get(`/tamu/public/${id_tamu}`);
    return res.data;
  },
  createUcapan: (formData: object) => {
    return axios.post(`/ucapan/public/submit`, formData);
  },
  changeStatusUcapan: (id_tamu: string) => {
    return axios.put(`/tamu/public/${id_tamu}`);
  },
};

export default undanganUserApi;
