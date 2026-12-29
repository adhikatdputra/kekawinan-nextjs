import type { InvitationText } from "@/lib/invitation-text";

export interface UndanganBody {
  permalink: string;
  name: string;
  expired?: string;
  themeId?: string;
  creditId?: string;
}

export interface UserCreditBalance {
  balance: number;
}

export interface Undangan {
  id: string;
  userId: string;
  permalink: string;
  name: string;
  status: string;
  expired: string;
  themeId: string;
  createdAt: string;
  updatedAt: string;
  theme?: { componentName: string | null } | null;
  // Jumlah credit yang sudah terpotong untuk undangan ini
  _count?: { userCredits: number };
  // Collaborator info (set when this undangan comes from a collaboration)
  collaboratorRole?: "OWNER" | "MEMBER" | "CREW";
  invitedByName?: string | null;
}

export interface Theme {
  id: string;
  name: string;
  thumbnail: string;
  componentName: string;
  linkUrl: string;
  credit: number;
  promo: number | null;
  isActive: boolean;
  isShowAdmin?: boolean;
  description?: string | null;
  metaDescription?: string | null;
  keywords?: string[];
  isFeatured?: boolean;
  featuredAt?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { undangan: number };
}

export interface UndanganDetail {
  id: string;
  userId: string;
  permalink: string;
  name: string;
  status: string;
  expired: string;
  themeId: string;
  packageType: 'AKAD' | 'RESEPSI' | 'GRAND';
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
  content: UndanganContent | null;
  gifts: UndanganGift[];
  gallery: UndanganGaleri[];
  ucapan: UndanganUcapan[];
  theme: Theme | null;
  _count?: { userCredits: number };
  loveStories: LoveStory[];
  kado: Gift[];
}

export interface UndanganContent {
  id: string;
  undanganId: string;
  title: string;
  nameMale: string;
  nameFemale: string;
  dateWedding: string;
  motherFemale: string;
  fatherFemale: string;
  motherMale: string;
  fatherMale: string;
  maleNo: string;
  femaleNo: string;
  akadTime: string;
  akadPlace: string;
  resepsiTime: string;
  resepsiPlace: string;
  gmaps: string;
  streamLink: string;
  imgBg: string;
  imgMale: string;
  imgFemale: string;
  imgThumbnail: string;
  music: string;
  isCovid: number;
  religionVersion: string;
  customText?: InvitationText | null;
  createdAt: string;
  updatedAt: string;
}

// UndanganGift: bank account entry for amplop digital
export interface UndanganGift {
  id: string;
  undanganId: string;
  bankId: string | null;
  bankName: string;
  name: string;
  bankNumber: string;
  nameAddress: string;
  phone: string;
  address: string;
  bank?: {
    id: string;
    name: string;
    code: string;
    icon: string | null;
    color: string | null;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface UndanganGaleriResponse {
  rows: UndanganGaleri[];
  total_data: number;
  current_page: number;
  total_page: number;
}

export interface UndanganGaleri {
  id: string;
  undanganId: string;
  image: string;
  rank: number;
  createdAt: string;
  updatedAt: string;
}

export interface Params {
  search?: string;
  limit?: number;
  page?: number;
  sortBy?: string;
  order?: string;
  sendStatus?: string;
  isRead?: string;
  isConfirm?: string;
  isAttend?: string;
}

export interface UndanganUcapanResponse {
  rows: UndanganUcapan[];
  total_data: number;
  current_page: number;
  total_page: number;
}

export interface UndanganUcapan {
  id?: string;
  undanganId?: string;
  name: string;
  message: string;
  attend: string;
  attendTotal: number;
  notAttendTotal?: number | null;
  maxInvite?: number | null;
  isShow?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface UndanganTamuResponse {
  rows: UndanganTamu[];
  total_data: number;
  current_page: number;
  total_page: number;
}

export interface UndanganTamu {
  id: string;
  undanganId: string;
  name: string;
  phone: string;
  sendStatus: number;
  isRead: number;
  isConfirm: number;
  isAttend: number;
  maxInvite: number;
  attendedAt: string | null;
  confirmedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LoveStory {
  id: string;
  undanganId: string;
  image: string | null;
  waktu: string | null;
  lokasi: string | null;
  story: string;
  rank: number;
  createdAt: string;
  updatedAt: string;
}

// Gift = kado / wishlist item
export interface Gift {
  id: string;
  undanganId: string;
  title: string;
  description: string;
  price: string;
  thumbnail: string;
  linkProduct: string;
  name: string;
  phone: string;
  isConfirm: number;
  recipientAddress?: {
    nameAddress: string | null;
    phone: string | null;
    address: string | null;
  } | null;
  createdAt: string;
  updatedAt: string;
}
