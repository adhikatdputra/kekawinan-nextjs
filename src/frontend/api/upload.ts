import axios from "@/lib/axios";

const uploadApi = {
  /**
   * Upload an image file to Cloudinary via the Next.js API.
   * @param file  The File object to upload
   * @param folder  Optional Cloudinary folder (default: 'kekawinan/general')
   * @returns { url: string, publicId: string }
   */
  uploadImage: (file: File, folder?: string) => {
    const formData = new FormData();
    formData.append("file", file);
    if (folder) formData.append("folder", folder);
    return axios.post("/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  /**
   * Upload a music file straight from the browser to Cloudinary.
   * @returns URL that plays as MP3, whatever format was uploaded
   */
  uploadMusic: async (file: File): Promise<string> => {
    const { data } = await axios.post("/upload/music-signature");
    const { cloudName, apiKey, folder, timestamp, signature } = data.data;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", apiKey);
    formData.append("folder", folder);
    formData.append("timestamp", String(timestamp));
    formData.append("signature", signature);
    // Not our axios instance: it signs the user out on a 401
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) throw new Error(`Cloudinary upload failed: ${res.status}`);
    const { secure_url } = (await res.json()) as { secure_url: string };
    // Cloudinary converts by extension; not every phone plays OGG or FLAC
    return secure_url.replace(/\.[^./]+$/, ".mp3");
  },
};

export default uploadApi;
