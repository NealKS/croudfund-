export type Category =
  | "Design"
  | "Technology"
  | "Art"
  | "Food"
  | "Community"
  | "Music";

export const categories: Category[] = [
  "Design",
  "Technology",
  "Art",
  "Food",
  "Community",
  "Music",
];

export type Tone = "teal" | "pink" | "periwinkle" | "yellow" | "orange";

export const tones: Tone[] = ["teal", "pink", "periwinkle", "yellow", "orange"];

export type Profile = {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  created_at?: string;
};

export type CampaignMedia = {
  id: string;
  campaign_id: string;
  user_id: string;
  url: string;
  type: "image" | "video";
  created_at: string;
};

export type Reward = {
  id: string;
  title: string;
  amount: number;
  description: string;
  delivery: string;
};

export type CampaignUpdate = {
  date: string;
  title: string;
  body: string;
};

export type CampaignStatus = "active" | "completed" | "cancelled";

export type Campaign = {
  id: string;
  user_id: string;
  slug: string;
  title: string;
  description: string;
  story: string;
  category: Category;
  location: string;
  tone: Tone;
  goal: number;
  end_date: string;
  status: CampaignStatus;
  cover_image: string | null;
  rewards: Reward[];
  updates: CampaignUpdate[];
  created_at: string;
  updated_at: string;
  creator_name: string;
  creator_avatar: string | null;
  amount_raised: number;
  backers_count: number;
  days_left: number;
  media: CampaignMedia[];
};

export type Contribution = {
  id: string;
  user_id: string;
  campaign_id: string;
  amount: number;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  status: "pending" | "success" | "failed";
  created_at: string;
  campaign?: {
    id: string;
    title: string;
    slug: string;
  } | null;
};

export type Comment = {
  id: string;
  campaign_id: string;
  user_id: string;
  content: string;
  created_at: string;
  author_name: string;
  author_avatar: string | null;
};

export type CampaignFormValues = {
  title: string;
  description: string;
  category: Category;
  location: string;
  tone: Tone;
  story: string;
  goal: string;
  end_date: string;
  rewardTitle: string;
  rewardAmount: string;
  rewardDescription: string;
  status?: CampaignStatus;
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm"] as const;

export const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);

export function formatShortDate(iso: string): string {
  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp)) return "";
  return new Date(timestamp).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp)) return "";
  return new Date(timestamp).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getDaysLeft(endDateIso: string): number {
  const endMs = Date.parse(endDateIso);
  if (!Number.isFinite(endMs)) return 0;
  return Math.max(0, Math.ceil((endMs - Date.now()) / 86400000));
}

export function getFundedPercent(raised: number, goal: number): number {
  if (!Number.isFinite(raised) || !Number.isFinite(goal) || goal <= 0) return 0;
  return Math.min(100, Math.round((raised / goal) * 100));
}

export function validateMediaFile(file: {
  name: string;
  type: string;
  size: number;
}): { valid: true; mediaType: "image" | "video" } | { valid: false; error: string } {
  const mime = file.type.toLowerCase();
  const ext = file.name.split(".").pop()?.toLowerCase() || "";

  const isImage =
    (ALLOWED_IMAGE_TYPES as readonly string[]).includes(mime) ||
    ["jpg", "jpeg", "png", "webp"].includes(ext);
  const isVideo =
    (ALLOWED_VIDEO_TYPES as readonly string[]).includes(mime) ||
    ["mp4", "webm"].includes(ext);

  if (!isImage && !isVideo) {
    return {
      valid: false,
      error: `${file.name}: unsupported file type. Allowed: jpg, png, webp, mp4, webm.`,
    };
  }

  if (isImage && file.size > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: `${file.name}: image exceeds the 5 MB limit.`,
    };
  }

  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    return {
      valid: false,
      error: `${file.name}: video exceeds the 50 MB limit.`,
    };
  }

  return { valid: true, mediaType: isImage ? "image" : "video" };
}
