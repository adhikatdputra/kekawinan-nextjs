import axios from "@/lib/axios";
import type { BlogPostInput } from "@/lib/blog";
import { Params } from "../../interface/undangan";

export interface BlogPostRow {
  id: string;
  slug: string;
  title: string;
  cover: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

const blogApi = {
  getAll: async (params: Params) => {
    return axios.get(`/admin/blog`, { params });
  },
  getById: async (id: string) => {
    return axios.get(`/admin/blog/${id}`);
  },
  create: async (body: BlogPostInput) => {
    return axios.post(`/admin/blog`, body);
  },
  update: async (id: string, body: BlogPostInput) => {
    return axios.put(`/admin/blog/${id}`, body);
  },
  remove: async (id: string) => {
    return axios.delete(`/admin/blog/${id}`);
  },
};

export default blogApi;
