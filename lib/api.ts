import type { User } from "@supabase/supabase-js";
import { getSupabaseClient } from "./supabase";
import {
  categories,
  getDaysLeft,
  tones,
  validateMediaFile,
  type Campaign,
  type CampaignFormValues,
  type CampaignMedia,
  type CampaignStatus,
  type Comment,
  type Contribution,
  type Profile,
  type Reward,
  type Tone,
} from "./types";

function isText(value: unknown, max: number, min = 1): value is string {
  return (
    typeof value === "string" &&
    value.trim().length >= min &&
    value.length <= max
  );
}

function isNumber(
  value: unknown,
  min: number,
  max = Number.MAX_SAFE_INTEGER,
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  );
}

function deadlineTime(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const date = new Date(`${value}T23:59:59`);
  const [year, month, day] = value.split("-").map(Number);
  if (
    date.getFullYear() !== year ||
    date.getMonth() + 1 !== month ||
    date.getDate() !== day
  ) {
    return NaN;
  }
  return date.getTime();
}

export function getCampaignValidationError(
  form: CampaignFormValues,
  throughStep = 4,
  isEdit = false,
): string | null {
  if (!categories.includes(form.category)) {
    return "Choose a valid category.";
  }
  if (!isText(form.title, 120) || !isText(form.description, 300)) {
    return "Add a title (up to 120 characters) and a short pitch (up to 300 characters).";
  }
  if (throughStep >= 1 && !isText(form.story, 10000, 30)) {
    return "Write a story between 30 and 10,000 characters.";
  }
  if (throughStep >= 2) {
    const goal = Number(form.goal);
    if (!isNumber(goal, 1, 1000000000)) {
      return "Choose a funding goal greater than ₹0.";
    }
    const deadline = deadlineTime(form.end_date);
    if (!Number.isFinite(deadline)) {
      return "Choose a valid campaign end date.";
    }
    if (!isEdit) {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (deadline <= today.getTime()) {
        return "Choose an end date after today.";
      }
    }
  }
  if (throughStep >= 3) {
    if (
      !isText(form.rewardTitle, 100) ||
      !isText(form.rewardDescription, 1000)
    ) {
      return "Add a reward title and describe what backers will receive.";
    }
    const rewardAmount = Number(form.rewardAmount);
    if (!isNumber(rewardAmount, 1, 10000000)) {
      return "Choose a reward amount of at least ₹1.";
    }
  }
  return null;
}

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${base || "campaign"}-${crypto.randomUUID().slice(0, 6)}`;
}

async function postPaymentApi<T>(path: string, payload: unknown): Promise<T> {
  const supabase = getSupabaseClient();
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();
  if (sessionError) throw new Error(sessionError.message);
  if (!session?.access_token) {
    throw new Error("Please log in to back this campaign.");
  }

  const response = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;

  if (!response.ok || data?.error) {
    throw new Error(data?.error || "Payment request failed.");
  }
  if (!data) {
    throw new Error("Empty response from payment server.");
  }
  return data;
}

async function ensureProfile(user: User): Promise<Profile> {
  const supabase = getSupabaseClient();
  const { data: existing } = await supabase
    .from("profiles")
    .select("id, name, email, avatar_url, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (existing) return existing as Profile;

  const meta = user.user_metadata || {};
  const name =
    (typeof meta.full_name === "string" && meta.full_name.trim()) ||
    (typeof meta.name === "string" && meta.name.trim()) ||
    (typeof meta.user_name === "string" && meta.user_name.trim()) ||
    user.email?.split("@")[0] ||
    "Creator";
  const email = user.email || `${user.id}@users.noreply`;
  const avatar_url =
    (typeof meta.avatar_url === "string" && meta.avatar_url.trim()) ||
    (typeof meta.picture === "string" && meta.picture.trim()) ||
    null;

  const { data: created, error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, name, email, avatar_url }, { onConflict: "id" })
    .select("id, name, email, avatar_url, created_at")
    .single();

  if (error) {
    return { id: user.id, name, email, avatar_url };
  }
  return created as Profile;
}

type RawCampaignRow = {
  id: string;
  user_id: string;
  slug: string;
  title: string;
  description: string;
  story: string;
  category: Campaign["category"];
  location: string;
  tone: Tone;
  goal: number | string;
  end_date: string;
  status: CampaignStatus;
  cover_image: string | null;
  rewards: Reward[] | null;
  updates: Campaign["updates"] | null;
  created_at: string;
  updated_at: string;
  profiles?:
    | { id: string; name: string; avatar_url: string | null }
    | { id: string; name: string; avatar_url: string | null }[]
    | null;
  campaign_media?: CampaignMedia[] | null;
};

type RawStatsRow = {
  campaign_id: string;
  amount_raised: number | string;
  backers_count: number | string;
};

function mapCampaign(
  row: RawCampaignRow,
  statsMap: Map<string, { amount_raised: number; backers_count: number }>,
): Campaign {
  const profileObj = Array.isArray(row.profiles)
    ? row.profiles[0]
    : row.profiles;
  const stats = statsMap.get(row.id) || { amount_raised: 0, backers_count: 0 };
  const media = Array.isArray(row.campaign_media)
    ? [...row.campaign_media].sort(
        (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at),
      )
    : [];
  const firstImage = media.find((m) => m.type === "image")?.url || null;

  return {
    id: row.id,
    user_id: row.user_id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    story: row.story,
    category: row.category,
    location: row.location || "India",
    tone: tones.includes(row.tone) ? row.tone : "teal",
    goal: Number(row.goal) || 0,
    end_date: row.end_date,
    status: row.status,
    cover_image: row.cover_image || firstImage,
    rewards: Array.isArray(row.rewards) ? row.rewards : [],
    updates: Array.isArray(row.updates) ? row.updates : [],
    created_at: row.created_at,
    updated_at: row.updated_at,
    creator_name: profileObj?.name || "Independent Creator",
    creator_avatar: profileObj?.avatar_url || null,
    amount_raised: stats.amount_raised,
    backers_count: stats.backers_count,
    days_left: getDaysLeft(row.end_date),
    media,
  };
}

async function fetchStatsMap(
  campaignIds?: string[],
): Promise<Map<string, { amount_raised: number; backers_count: number }>> {
  const supabase = getSupabaseClient();
  let query = supabase
    .from("campaign_stats")
    .select("campaign_id, amount_raised, backers_count");

  if (campaignIds && campaignIds.length > 0) {
    query = query.in("campaign_id", campaignIds);
  }

  const { data, error } = await query;
  const map = new Map<
    string,
    { amount_raised: number; backers_count: number }
  >();
  if (error) throw new Error(error.message);
  if (!data) return map;

  for (const row of data as RawStatsRow[]) {
    map.set(row.campaign_id, {
      amount_raised: Number(row.amount_raised) || 0,
      backers_count: Number(row.backers_count) || 0,
    });
  }
  return map;
}

export const api = {
  async getSessionAndProfile(): Promise<{
    user: User | null;
    profile: Profile | null;
  }> {
    const supabase = getSupabaseClient();
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    if (error) throw new Error(error.message);
    if (!session?.user) return { user: null, profile: null };
    const profile = await ensureProfile(session.user);
    return { user: session.user, profile };
  },

  onAuthStateChange(callback: (user: User | null) => void): () => void {
    const supabase = getSupabaseClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  },

  async signInWithPassword(email: string, password: string) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);
    if (data.user) await ensureProfile(data.user);
    return data;
  },

  async signUpWithPassword(name: string, email: string, password: string) {
    const supabase = getSupabaseClient();
    const cleanName = name.trim();
    if (!cleanName) throw new Error("Please enter your name.");
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: cleanName,
          name: cleanName,
        },
        emailRedirectTo:
          typeof window !== "undefined"
            ? `${window.location.origin}/auth/callback`
            : undefined,
      },
    });
    if (error) throw new Error(error.message);
    if (data.user && data.session) {
      await ensureProfile(data.user);
    }
    return data;
  },

  async signInWithOAuth(provider: "google" | "github") {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) throw new Error(error.message);
  },

  async signOut() {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },

  async getCampaigns(): Promise<Campaign[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("campaigns")
      .select(
        "*, profiles(id, name, avatar_url), campaign_media(id, campaign_id, user_id, url, type, created_at)",
      )
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    const rows = (data || []) as RawCampaignRow[];
    if (rows.length === 0) return [];
    const statsMap = await fetchStatsMap(rows.map((r) => r.id));
    return rows.map((r) => mapCampaign(r, statsMap));
  },

  async getCampaignBySlug(slug: string): Promise<Campaign | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("campaigns")
      .select(
        "*, profiles(id, name, avatar_url), campaign_media(id, campaign_id, user_id, url, type, created_at)",
      )
      .eq("slug", slug)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;
    const row = data as RawCampaignRow;
    const statsMap = await fetchStatsMap([row.id]);
    return mapCampaign(row, statsMap);
  },

  async getCampaignById(id: string): Promise<Campaign | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("campaigns")
      .select(
        "*, profiles(id, name, avatar_url), campaign_media(id, campaign_id, user_id, url, type, created_at)",
      )
      .eq("id", id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;
    const row = data as RawCampaignRow;
    const statsMap = await fetchStatsMap([row.id]);
    return mapCampaign(row, statsMap);
  },

  async getMyCampaigns(userId: string): Promise<Campaign[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("campaigns")
      .select(
        "*, profiles(id, name, avatar_url), campaign_media(id, campaign_id, user_id, url, type, created_at)",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    const rows = (data || []) as RawCampaignRow[];
    if (rows.length === 0) return [];
    const statsMap = await fetchStatsMap(rows.map((r) => r.id));
    return rows.map((r) => mapCampaign(r, statsMap));
  },

  async createCampaign(
    userId: string,
    form: CampaignFormValues,
  ): Promise<Campaign> {
    const validationError = getCampaignValidationError(form, 4, false);
    if (validationError) throw new Error(validationError);

    const supabase = getSupabaseClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user || user.id !== userId) {
      throw new Error("Please log in again before publishing your campaign.");
    }
    // Campaign ownership references profiles, including accounts predating its trigger.
    await ensureProfile(user);
    const { error: profileError } = await supabase.from("profiles")
      .select("id").eq("id", user.id).single();
    if (profileError) throw new Error(`Could not save creator profile: ${profileError.message}`);
    const endDateIso = new Date(`${form.end_date}T23:59:59Z`).toISOString();
    const reward: Reward = {
      id: "first",
      title: form.rewardTitle.trim(),
      amount: Number(form.rewardAmount),
      description: form.rewardDescription.trim(),
      delivery: "Creator will share delivery details",
    };

    const { data, error } = await supabase
      .from("campaigns")
      .insert({
        user_id: userId,
        slug: slugifyTitle(form.title),
        title: form.title.trim(),
        description: form.description.trim(),
        story: form.story.trim(),
        category: form.category,
        location: form.location.trim() || "India",
        tone: form.tone || "teal",
        goal: Number(form.goal),
        end_date: endDateIso,
        status: "active",
        rewards: [reward],
        updates: [],
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return mapCampaign(data as RawCampaignRow, new Map());
  },

  async updateCampaign(
    campaignId: string,
    userId: string,
    form: CampaignFormValues,
  ): Promise<Campaign> {
    const validationError = getCampaignValidationError(form, 4, true);
    if (validationError) throw new Error(validationError);

    const supabase = getSupabaseClient();
    const endDateIso = new Date(`${form.end_date}T23:59:59Z`).toISOString();
    const reward: Reward = {
      id: "first",
      title: form.rewardTitle.trim(),
      amount: Number(form.rewardAmount),
      description: form.rewardDescription.trim(),
      delivery: "Creator will share delivery details",
    };

    const { data, error } = await supabase
      .from("campaigns")
      .update({
        title: form.title.trim(),
        description: form.description.trim(),
        story: form.story.trim(),
        category: form.category,
        location: form.location.trim() || "India",
        tone: form.tone || "teal",
        goal: Number(form.goal),
        end_date: endDateIso,
        status: form.status || "active",
        rewards: [reward],
        updated_at: new Date().toISOString(),
      })
      .eq("id", campaignId)
      .eq("user_id", userId)
      .select(
        "*, profiles(id, name, avatar_url), campaign_media(id, campaign_id, user_id, url, type, created_at)",
      )
      .single();

    if (error) throw new Error(error.message);
    const statsMap = await fetchStatsMap([campaignId]);
    return mapCampaign(data as RawCampaignRow, statsMap);
  },

  async uploadCampaignMedia(
    campaignId: string,
    userId: string,
    files: File[],
  ): Promise<CampaignMedia[]> {
    if (!files.length) return [];

    const validated: { file: File; mediaType: "image" | "video" }[] = [];
    for (const file of files) {
      const check = validateMediaFile(file);
      if (!check.valid) throw new Error(check.error);
      validated.push({ file, mediaType: check.mediaType });
    }

    const supabase = getSupabaseClient();
    const inserted: CampaignMedia[] = [];
    let firstImageUrl: string | null = null;

    for (const { file, mediaType } of validated) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
      const path = `${userId}/${campaignId}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("campaign-media")
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Upload failed for ${file.name}: ${uploadError.message}`);
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("campaign-media").getPublicUrl(path);

      const { data: mediaRow, error: dbError } = await supabase
        .from("campaign_media")
        .insert({
          campaign_id: campaignId,
          user_id: userId,
          url: publicUrl,
          type: mediaType,
        })
        .select("id, campaign_id, user_id, url, type, created_at")
        .single();

      if (dbError) {
        throw new Error(
          `Failed saving media record for ${file.name}: ${dbError.message}`,
        );
      }

      if (mediaType === "image" && !firstImageUrl) {
        firstImageUrl = publicUrl;
      }
      inserted.push(mediaRow as CampaignMedia);
    }

    if (firstImageUrl) {
      const { data: current } = await supabase
        .from("campaigns")
        .select("cover_image")
        .eq("id", campaignId)
        .single();

      if (!current?.cover_image) {
        await supabase
          .from("campaigns")
          .update({ cover_image: firstImageUrl })
          .eq("id", campaignId)
          .eq("user_id", userId);
      }
    }

    return inserted;
  },

  async setCoverImage(
    campaignId: string,
    userId: string,
    url: string | null,
  ): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("campaigns")
      .update({ cover_image: url })
      .eq("id", campaignId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  },

  async deleteCampaignMedia(mediaId: string, url: string): Promise<void> {
    const supabase = getSupabaseClient();
    const marker = "/storage/v1/object/public/campaign-media/";
    const idx = url.indexOf(marker);
    if (idx !== -1) {
      const objectPath = decodeURIComponent(url.slice(idx + marker.length));
      await supabase.storage.from("campaign-media").remove([objectPath]);
    }
    const { error } = await supabase
      .from("campaign_media")
      .delete()
      .eq("id", mediaId);
    if (error) throw new Error(error.message);
  },

  async getComments(campaignId: string): Promise<Comment[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("comments")
      .select("id, campaign_id, user_id, content, created_at, profiles(name, avatar_url)")
      .eq("campaign_id", campaignId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []).map((row) => {
      const p = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      return {
        id: row.id,
        campaign_id: row.campaign_id,
        user_id: row.user_id,
        content: row.content,
        created_at: row.created_at,
        author_name: p?.name || "Supporter",
        author_avatar: p?.avatar_url || null,
      };
    });
  },

  async addComment(
    campaignId: string,
    userId: string,
    content: string,
  ): Promise<Comment> {
    const trimmed = content.trim();
    if (!trimmed) throw new Error("Write a comment before posting.");
    if (trimmed.length > 1000) {
      throw new Error("Comment must be 1,000 characters or fewer.");
    }
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("comments")
      .insert({
        campaign_id: campaignId,
        user_id: userId,
        content: trimmed,
      })
      .select("id, campaign_id, user_id, content, created_at, profiles(name, avatar_url)")
      .single();

    if (error) throw new Error(error.message);
    const p = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
    return {
      id: data.id,
      campaign_id: data.campaign_id,
      user_id: data.user_id,
      content: data.content,
      created_at: data.created_at,
      author_name: p?.name || "You",
      author_avatar: p?.avatar_url || null,
    };
  },

  async deleteComment(commentId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("comments")
      .delete()
      .eq("id", commentId);
    if (error) throw new Error(error.message);
  },

  async getMyContributions(userId: string): Promise<Contribution[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("contributions")
      .select(
        "id, user_id, campaign_id, amount, razorpay_order_id, razorpay_payment_id, status, created_at, campaigns(id, title, slug)",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []).map((row) => {
      const c = Array.isArray(row.campaigns) ? row.campaigns[0] : row.campaigns;
      return {
        id: row.id,
        user_id: row.user_id,
        campaign_id: row.campaign_id,
        amount: Number(row.amount) || 0,
        razorpay_order_id: row.razorpay_order_id,
        razorpay_payment_id: row.razorpay_payment_id,
        status: row.status,
        created_at: row.created_at,
        campaign: c ? { id: c.id, title: c.title, slug: c.slug } : null,
      };
    });
  },

  async createOrder(
    campaignId: string,
    amount: number,
  ): Promise<{ key_id: string; order_id: string; amount: number; currency: string }> {
    const data = await postPaymentApi<{
      key_id?: string;
      order_id?: string;
      amount?: number;
      currency?: string;
    }>("/api/create-order", { campaign_id: campaignId, amount });
    const keyId = data.key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
    const orderId = data.order_id;
    const orderAmount = Number(data.amount);
    const currency = data.currency;
    if (
      !/^rzp_(test|live)_/.test(keyId) ||
      typeof orderId !== "string" ||
      !orderId.startsWith("order_") ||
      !Number.isSafeInteger(orderAmount) ||
      orderAmount !== Math.round(amount * 100) ||
      currency !== "INR"
    ) {
      throw new Error(
        "Invalid Razorpay order response. Check the create-order configuration.",
      );
    }
    return {
      key_id: keyId,
      order_id: orderId,
      amount: orderAmount,
      currency,
    };
  },

  async verifyPayment(payload: {
    campaign_id: string;
    amount: number;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }): Promise<{ verified: boolean; contribution: Contribution }> {
    const data = await postPaymentApi<{
      verified?: boolean;
      contribution?: Contribution;
    }>("/api/verify-payment", payload);
    if (!data.verified || !data.contribution) {
      throw new Error("Payment signature verification failed.");
    }
    return { verified: true, contribution: data.contribution };
  },
};
