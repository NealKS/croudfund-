import {
  projects,
  categories,
  type Project,
  type Category,
  type Reward,
} from "./mock";

export type Session = { name: string; email: string };
export type Contribution = {
  id: string;
  projectId: string;
  name: string;
  amount: number;
  date: string;
  reward: string;
};
export type Comment = {
  id: string;
  projectId: string;
  name: string;
  body: string;
  date: string;
};
export type Draft = {
  title: string;
  description: string;
  category: Category;
  story: string;
  goal: string;
  deadline: string;
  rewardTitle: string;
  rewardAmount: string;
  rewardDescription: string;
};
const key = "boldside-v1";
type Store = {
  projects: Project[];
  contributions: Contribution[];
  comments: Comment[];
  session: Session | null;
  draft: Draft | null;
};
const empty = (): Store => ({
  projects: [],
  contributions: [],
  comments: [],
  session: null,
  draft: null,
});
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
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
function isCategory(value: unknown): value is Category {
  return typeof value === "string" && categories.includes(value as Category);
}
function isDate(value: unknown): value is string {
  return isText(value, 100) && Number.isFinite(Date.parse(value));
}
function isSession(value: unknown): value is Session {
  return (
    isRecord(value) &&
    isText(value.name, 80) &&
    isText(value.email, 254) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)
  );
}
function isReward(value: unknown): value is Reward {
  return (
    isRecord(value) &&
    isText(value.id, 100) &&
    isText(value.title, 70) &&
    isNumber(value.amount, 1, 100000) &&
    Number.isInteger(value.amount) &&
    isText(value.description, 1000) &&
    isText(value.delivery, 150)
  );
}
function isProject(value: unknown): value is Project {
  if (!isRecord(value)) return false;
  return (
    isText(value.id, 100) &&
    isText(value.slug, 150) &&
    /^[a-z0-9-]+$/.test(value.slug) &&
    isText(value.title, 70) &&
    isText(value.description, 220) &&
    isCategory(value.category) &&
    isText(value.creator, 100) &&
    isText(value.location, 150) &&
    isText(value.image, 2000) &&
    /^(https:\/\/|\/(?!\/))/.test(value.image) &&
    isText(value.imageAlt, 500) &&
    ["teal", "pink", "periwinkle", "yellow", "orange"].includes(
      String(value.tone),
    ) &&
    isNumber(value.raised, 0) &&
    isNumber(value.goal, 100, 10000000) &&
    isNumber(value.backers, 0) &&
    Number.isInteger(value.backers) &&
    isNumber(value.daysLeft, 0) &&
    Number.isInteger(value.daysLeft) &&
    isText(value.story, 10000) &&
    Array.isArray(value.rewards) &&
    value.rewards.length > 0 &&
    value.rewards.every(isReward) &&
    Array.isArray(value.updates) &&
    value.updates.every(
      (u) =>
        isRecord(u) &&
        isDate(u.date) &&
        isText(u.title, 200) &&
        isText(u.body, 10000),
    )
  );
}
function isContribution(value: unknown): value is Contribution {
  return (
    isRecord(value) &&
    isText(value.id, 100) &&
    isText(value.projectId, 100) &&
    isText(value.name, 80) &&
    isNumber(value.amount, 1, 100000) &&
    Number.isInteger(value.amount) &&
    isDate(value.date) &&
    isText(value.reward, 70)
  );
}
function isComment(value: unknown): value is Comment {
  return (
    isRecord(value) &&
    isText(value.id, 100) &&
    isText(value.projectId, 100) &&
    isText(value.name, 80) &&
    isText(value.body, 1000) &&
    isDate(value.date)
  );
}
function isDraft(value: unknown): value is Draft {
  return (
    isRecord(value) &&
    isCategory(value.category) &&
    [
      "title",
      "description",
      "story",
      "goal",
      "deadline",
      "rewardTitle",
      "rewardAmount",
      "rewardDescription",
    ].every((k) => typeof value[k] === "string")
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
  )
    return NaN;
  return date.getTime();
}
// The same checks protect each form step and the final persistence boundary.
export function getDraftError(draft: Draft, throughStep = 4): string | null {
  if (!isDraft(draft))
    return "Choose a valid category and complete the project fields.";
  if (!isText(draft.title, 70) || !isText(draft.description, 220))
    return "Add a title (up to 70 characters) and a pitch (up to 220 characters).";
  if (throughStep >= 1 && !isText(draft.story, 10000, 30))
    return "Write a story between 30 and 10,000 characters.";
  if (throughStep >= 2) {
    const goal = Number(draft.goal);
    if (!isNumber(goal, 100, 10000000) || !Number.isInteger(goal))
      return "Choose a whole-dollar funding goal between $100 and $10,000,000.";
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const deadline = deadlineTime(draft.deadline);
    if (!Number.isFinite(deadline) || deadline <= today.getTime())
      return "Choose a valid deadline after today.";
  }
  if (throughStep >= 3) {
    if (
      !isText(draft.rewardTitle, 70) ||
      !isText(draft.rewardDescription, 1000)
    )
      return "Add a reward name and describe what your backers will receive.";
    const amount = Number(draft.rewardAmount);
    if (!isNumber(amount, 1, 100000) || !Number.isInteger(amount))
      return "Choose a whole-dollar reward amount between $1 and $100,000.";
  }
  return null;
}
function read(): Store {
  if (typeof window === "undefined") return empty();
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) || "null");
    if (!isRecord(raw)) return empty();
    const ids = new Set(projects.map((p) => p.id));
    const slugs = new Set(projects.map((p) => p.slug));
    const savedProjects = Array.isArray(raw.projects)
      ? raw.projects.filter(isProject).filter((p) => {
          if (ids.has(p.id) || slugs.has(p.slug)) return false;
          ids.add(p.id);
          slugs.add(p.slug);
          return true;
        })
      : [];
    return {
      projects: savedProjects,
      contributions: Array.isArray(raw.contributions)
        ? raw.contributions
            .filter(isContribution)
            .filter((c) => ids.has(c.projectId))
        : [],
      comments: Array.isArray(raw.comments)
        ? raw.comments.filter(isComment).filter((c) => ids.has(c.projectId))
        : [],
      session: isSession(raw.session) ? raw.session : null,
      draft: isDraft(raw.draft) ? raw.draft : null,
    };
  } catch {
    return empty();
  }
}
function write(data: Store) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    throw new Error(
      "Your browser could not save this change. Enable local storage and try again.",
    );
  }
}
export const api = {
  getProjects(): Project[] {
    const data = read();
    return [...data.projects, ...projects].map((p) => {
      const pledges = data.contributions.filter((c) => c.projectId === p.id);
      return {
        ...p,
        raised: p.raised + pledges.reduce((n, c) => n + c.amount, 0),
        backers: p.backers + pledges.length,
      };
    });
  },
  getProject(slug: string) {
    return this.getProjects().find((p) => p.slug === slug);
  },
  getSession() {
    return read().session;
  },
  signIn(name: string, email: string) {
    if (!isSession({ name, email }))
      throw new Error("Please enter a valid name and email.");
    const data = read();
    data.session = { name: name.trim(), email };
    write(data);
    return data.session;
  },
  signOut() {
    const data = read();
    data.session = null;
    write(data);
  },
  contribute(projectId: string, amount: number, name: string, reward: string) {
    if (!isNumber(amount, 1, 100000) || !Number.isInteger(amount))
      throw new Error("Choose a whole-dollar amount between $1 and $100,000.");
    if (typeof name !== "string" || name.length > 80)
      throw new Error("Use a name of up to 80 characters.");
    const data = read();
    const project = [...data.projects, ...projects].find(
      (p) => p.id === projectId,
    );
    if (!project) throw new Error("This project is no longer available.");
    const tier = project.rewards.find((r) => r.title === reward);
    if (reward !== "No reward" && !tier)
      throw new Error("Choose an available reward.");
    if (tier && amount < tier.amount)
      throw new Error(`This reward starts at $${tier.amount}.`);
    data.contributions.push({
      id: crypto.randomUUID(),
      projectId,
      amount,
      name: name.trim() || "A bold backer",
      reward,
      date: new Date().toISOString(),
    });
    write(data);
  },
  getContributions() {
    return read().contributions;
  },
  getComments(projectId: string) {
    return read().comments.filter((c) => c.projectId === projectId);
  },
  addComment(projectId: string, body: string) {
    const data = read();
    if (!data.session) throw new Error("Log in to join the conversation.");
    if (![...data.projects, ...projects].some((p) => p.id === projectId))
      throw new Error("This project is no longer available.");
    if (!isText(body, 1000))
      throw new Error("Write a comment between 1 and 1,000 characters.");
    data.comments.push({
      id: crypto.randomUUID(),
      projectId,
      body: body.trim(),
      name: data.session.name,
      date: new Date().toISOString(),
    });
    write(data);
  },
  saveDraft(draft: Draft) {
    if (!isDraft(draft)) throw new Error("This draft contains invalid fields.");
    const data = read();
    data.draft = draft;
    write(data);
  },
  getDraft() {
    return read().draft;
  },
  publish(draft: Draft) {
    const data = read();
    const id = crypto.randomUUID();
    const error = getDraftError(draft);
    if (error) throw new Error(error);
    const days = Math.ceil(
      (deadlineTime(draft.deadline) - Date.now()) / 86400000,
    );
    const project: Project = {
      id,
      slug: `${
        draft.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "project"
      }-${id.slice(0, 6)}`,
      title: draft.title,
      description: draft.description,
      category: draft.category,
      creator: data.session?.name || "You",
      location: "Independent creator",
      image: projects[6].image,
      imageAlt: "Handmade creative objects representing an independent project",
      tone: "pink",
      raised: 0,
      goal: Number(draft.goal),
      backers: 0,
      daysLeft: days,
      story: draft.story,
      rewards: [
        {
          id: "first",
          title: draft.rewardTitle,
          amount: Number(draft.rewardAmount),
          description: draft.rewardDescription,
          delivery: "Creator will share delivery details",
        },
      ],
      updates: [],
    };
    data.projects.unshift(project);
    data.draft = null;
    write(data);
    return project;
  },
  getMyProjects() {
    const ownIds = read().projects.map((p) => p.id);
    return this.getProjects().filter((p) => ownIds.includes(p.id));
  },
};
