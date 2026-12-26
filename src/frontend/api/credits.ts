import axios from "@/lib/axios";

const creditsApi = {
  getMyCredits: () => {
    return axios.get(`/credits`);
  },
  getHistory: () => {
    return axios.get(`/credits/history`);
  },
  getPaymentHistory: (page: number) => axios.get(`/credits/payments?page=${page}&limit=10`),
  getPurchasePrice: () => axios.get(`/credits/purchase`),
  getPurchaseStatus: (intentId: string) => axios.get(`/credits/purchase?intentId=${encodeURIComponent(intentId)}`),
  purchase: (quantity: number, unitPrice: number, intentId: string) => axios.post(`/credits/purchase`, { quantity, unitPrice, intentId }),
};

export default creditsApi;
