import { isoDate } from "@/lib/dates";
import type { GoogleConnection, GoogleLocation, GoogleReview } from "@/lib/types";

export const DEMO_GOOGLE_ACCOUNT = "reviews@gotechmasters.com";
export const REVIEW_REPLY_LIMIT = 4000;

export const REVIEW_BRANCHES = ["Kaloor", "Edappally", "Panampilly Nagar", "Kakkanad"] as const;

export const REPLY_STATUSES = [
  "Unreplied",
  "Awaiting approval",
  "Approval declined",
  "Pending on Google",
  "Replied",
  "Rejected by Google",
] as const;

export type ReplyStatus = (typeof REPLY_STATUSES)[number];

type ReplyResult =
  | { ok: true; review: GoogleReview; action: string; detail: string }
  | { ok: false; message: string };

export function replyStatus(review: GoogleReview): ReplyStatus {
  if (review.approval === "pending") return "Awaiting approval";
  if (review.approval === "rejected" && !review.reply) return "Approval declined";
  if (!review.reply) return "Unreplied";
  if (review.moderation === "rejected") return "Rejected by Google";
  if (review.moderation === "pending") return "Pending on Google";
  return "Replied";
}

export function connectionLabel(status: GoogleConnection["status"]) {
  if (status === "connected") return "Connected";
  if (status === "needs-reconnection") return "Needs reconnection";
  return "Disconnected";
}

export function replyBlockedReason(connection: GoogleConnection) {
  if (connection.status === "connected") return null;
  if (connection.status === "needs-reconnection") {
    return "Google access was revoked. An administrator connects the account again before a reply can be posted.";
  }
  return "Connect Google before posting a reply.";
}

export function linkedLocations(locations: GoogleLocation[]) {
  return locations.filter((location) => location.verified && location.linked);
}

export function visibleReviews(reviews: GoogleReview[], locations: GoogleLocation[]) {
  const ids = new Set(linkedLocations(locations).map((location) => location.id));
  return reviews.filter((review) => ids.has(review.locationId));
}

export function locationFor(locations: GoogleLocation[], locationId: string) {
  return locations.find((location) => location.id === locationId);
}

export function averageRating(reviews: { rating: number }[]) {
  if (reviews.length === 0) return null;
  const mean = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
  return Math.round(mean * 10) / 10;
}

export function formatRating(value: number | null) {
  if (value === null) return "—";
  return value.toFixed(1);
}

export function attentionLabel(review: GoogleReview, today: string) {
  const status = replyStatus(review);
  if (status === "Awaiting approval") return "Waiting for a second approver";
  if (status === "Approval declined") return "Reply was declined";
  if (status === "Rejected by Google") return "Google rejected the reply";
  if (status === "Unreplied" && review.reviewedOn >= shiftDays(today, -7)) return "New review";
  return null;
}

export function isReviewBranch(value: string): value is (typeof REVIEW_BRANCHES)[number] {
  return (REVIEW_BRANCHES as readonly string[]).includes(value);
}

export function clearDraft(review: GoogleReview): GoogleReview {
  return {
    ...review,
    draftReply: "",
    draftKind: "",
    draftBy: "",
    draftAt: "",
    approval: "",
    approvalReason: "",
  };
}

export function requestReply(
  review: GoogleReview,
  text: string,
  actor: string,
  requireApproval: boolean,
  location: GoogleLocation | undefined,
  now: Date,
): ReplyResult {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, message: "Write the reply before posting." };
  if (trimmed.length > REVIEW_REPLY_LIMIT) {
    return { ok: false, message: "Keep the reply within 4,000 characters." };
  }
  if (
    requireApproval &&
    review.approval === "pending" &&
    review.draftKind !== "delete" &&
    trimmed === review.draftReply.trim()
  ) {
    return { ok: false, message: "This reply is already waiting for approval." };
  }
  if (review.moderation === "rejected" && trimmed === review.reply.trim()) {
    return { ok: false, message: "Change the reply before sending it again." };
  }
  if (!requireApproval && trimmed === review.reply.trim() && review.approval !== "pending") {
    return { ok: false, message: "This is already the public reply." };
  }

  const before = review.reply;
  const replacing = Boolean(review.reply);
  if (requireApproval) {
    return {
      ok: true,
      review: {
        ...review,
        draftReply: trimmed,
        draftKind: replacing ? "edit" : "post",
        draftBy: actor,
        draftAt: now.toISOString(),
        approval: "pending",
        approvalReason: "",
      },
      action: "Reply requested",
      detail: `${stamp(review, location)} Before: ${quoteReviewText(before)}. After: ${quoteReviewText(trimmed)}.`,
    };
  }

  return {
    ok: true,
    review: clearDraft({
      ...review,
      reply: trimmed,
      repliedOn: isoDate(now),
      updatedOn: isoDate(now),
      moderation: "pending",
      moderationReason: "",
    }),
    action: replacing ? "Reply edited" : "Reply posted",
    detail: `${stamp(review, location)} Before: ${quoteReviewText(before)}. After: ${quoteReviewText(trimmed)}.`,
  };
}

export function requestRemoval(
  review: GoogleReview,
  actor: string,
  requireApproval: boolean,
  location: GoogleLocation | undefined,
  now: Date,
): ReplyResult {
  if (!review.reply) return { ok: false, message: "There is no public reply to remove." };
  if (review.approval === "pending" && review.draftKind === "delete") {
    return { ok: false, message: "Removal is already waiting for approval." };
  }
  const before = review.reply;
  if (requireApproval) {
    return {
      ok: true,
      review: {
        ...review,
        draftReply: "",
        draftKind: "delete",
        draftBy: actor,
        draftAt: now.toISOString(),
        approval: "pending",
        approvalReason: "",
      },
      action: "Removal requested",
      detail: `${stamp(review, location)} Before: ${quoteReviewText(before)}. After: empty.`,
    };
  }
  return {
    ok: true,
    review: clearDraft({
      ...review,
      reply: "",
      repliedOn: "",
      updatedOn: isoDate(now),
      moderation: "",
      moderationReason: "",
    }),
    action: "Reply removed",
    detail: `${stamp(review, location)} Before: ${quoteReviewText(before)}. After: empty.`,
  };
}

export function approveReply(
  review: GoogleReview,
  actor: string,
  location: GoogleLocation | undefined,
  now: Date,
): ReplyResult {
  if (review.approval !== "pending") {
    return { ok: false, message: "There is no reply waiting for approval." };
  }
  if (actor === review.draftBy) {
    return { ok: false, message: "A second person with reply access approves this." };
  }
  const before = review.reply;
  if (review.draftKind === "delete") {
    return {
      ok: true,
      review: clearDraft({
        ...review,
        reply: "",
        repliedOn: "",
        updatedOn: isoDate(now),
        moderation: "",
        moderationReason: "",
      }),
      action: "Reply removed",
      detail: `${stamp(review, location)} Approved by ${actor}. Before: ${quoteReviewText(before)}. After: empty.`,
    };
  }
  const text = review.draftReply.trim();
  if (!text) return { ok: false, message: "The reply waiting for approval is empty." };
  return {
    ok: true,
    review: clearDraft({
      ...review,
      reply: text,
      repliedOn: isoDate(now),
      updatedOn: isoDate(now),
      moderation: "pending",
      moderationReason: "",
    }),
    action: review.draftKind === "edit" ? "Reply edited" : "Reply posted",
    detail: `${stamp(review, location)} Approved by ${actor}. Before: ${quoteReviewText(before)}. After: ${quoteReviewText(text)}.`,
  };
}

export function declineReply(
  review: GoogleReview,
  actor: string,
  reason: string,
  location: GoogleLocation | undefined,
): ReplyResult {
  const trimmed = reason.trim();
  if (!trimmed) return { ok: false, message: "Write a reason before declining." };
  if (review.approval !== "pending") {
    return { ok: false, message: "There is no reply waiting for approval." };
  }
  if (actor === review.draftBy) {
    return { ok: false, message: "A second person with reply access declines this." };
  }
  const proposed = review.draftKind === "delete" ? "remove the public reply" : quoteReviewText(review.draftReply);
  return {
    ok: true,
    review: { ...review, approval: "rejected", approvalReason: trimmed },
    action: "Reply declined",
    detail: `${stamp(review, location)} ${actor} declined ${proposed}. Reason: ${quoteReviewText(trimmed)}.`,
  };
}

export function withdrawReply(
  review: GoogleReview,
  actor: string,
  isAdmin: boolean,
  location: GoogleLocation | undefined,
): ReplyResult {
  if (review.approval !== "pending") {
    return { ok: false, message: "There is no reply request to withdraw." };
  }
  if (actor !== review.draftBy && !isAdmin) {
    return { ok: false, message: "The person who asked, or an administrator, can withdraw this request." };
  }
  return {
    ok: true,
    review: clearDraft(review),
    action: "Reply withdrawn",
    detail: `${stamp(review, location)} ${actor} withdrew the reply request.`,
  };
}

function stamp(review: GoogleReview, location: GoogleLocation | undefined) {
  return `${review.id} · ${review.reviewerName} · ${location?.branch ?? "Unmapped"}.`;
}

function quoteReviewText(text: string) {
  const clipped = text.replace(/\s+/g, " ").trim();
  if (!clipped) return "empty";
  return clipped.length > 160 ? `${clipped.slice(0, 157)}…` : clipped;
}

function shiftDays(iso: string, days: number) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return isoDate(date);
}
