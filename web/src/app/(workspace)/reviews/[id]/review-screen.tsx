"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Facts } from "@/components/facts";
import { Field } from "@/components/field";
import { PageHeader } from "@/components/page-header";
import { StarRating } from "@/components/star-rating";
import { AccessDenied, MissingRecord } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { FIELD_INFO } from "@/lib/field-info";
import { formatDate, formatDateTime } from "@/lib/format";
import { accessLevel, canManageGoogleConnection, canReplyToReviews } from "@/lib/permissions";
import { REVIEW_REPLY_LIMIT, locationFor, replyBlockedReason, replyStatus } from "@/lib/reviews";
import { useAcademy } from "@/lib/store";
import type { GoogleReview } from "@/lib/types";

export function ReviewScreen({ id }: { id: string }) {
  const data = useAcademy();
  const review = data.googleReviews.find((item) => item.id === id);
  const level = data.user ? accessLevel(data.user.role, "reviews", data.permissions) : "none";
  const [declineOpen, setDeclineOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [reason, setReason] = useState("");

  if (level === "none") return <AccessDenied />;
  if (!review || !data.user) return <MissingRecord href="/reviews" label="Back to reviews" />;

  const location = locationFor(data.googleLocations, review.locationId);
  const canReply = canReplyToReviews(data.user.role, data.permissions);
  const blocked = replyBlockedReason(data.googleConnection);
  const branchReady = Boolean(location?.verified && location.linked);
  const status = replyStatus(review);
  const pending = review.approval === "pending";
  const ownRequest = review.draftBy === data.user.name;
  const canDecide = canReply && pending && !ownRequest;
  const canWithdraw = canReply && pending && (ownRequest || canManageGoogleConnection(data.user.role));

  async function approve() {
    const result = await data.approveReviewReply(review!.id, data.user!.name);
    if (!result.ok) toast.error(result.message);
    else toast.success(review!.draftKind === "delete" ? "Reply removed" : "Reply posted");
  }

  async function withdraw() {
    const result = await data.withdrawReviewReply(review!.id, data.user!.name);
    if (!result.ok) toast.error(result.message);
    else toast.success("Request withdrawn");
  }

  async function decline() {
    const result = await data.declineReviewReply(review!.id, reason, data.user!.name);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setReason("");
    setDeclineOpen(false);
    toast.success("Reply declined");
  }

  async function remove() {
    const result = await data.requestReviewReplyRemoval(review!.id, data.user!.name);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setRemoveOpen(false);
    toast.success(data.googleConnection.requireReplyApproval ? "Removal sent for approval" : "Reply removed");
  }

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <PageHeader
        eyebrow={review.id}
        title={review.reviewerName}
        description={`${location?.branch ?? "Unmapped branch"} · ${formatDate(review.reviewedOn)}`}
        actions={
          <>
            <StarRating value={review.rating} />
            <StatusBadge value={status} />
            <Button asChild variant="outline">
              <Link href="/reviews">All reviews</Link>
            </Button>
          </>
        }
      />

      {!branchReady ? (
        <Card>
          <CardHeader>
            <CardTitle>This branch is not collecting replies</CardTitle>
            <CardDescription>
              {location && !location.verified
                ? "Google has not verified this location. Reviews sync after verification, and replies wait until then."
                : "Link this verified location on the connection screen before posting a reply."}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Review</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <p className="text-sm whitespace-pre-wrap">{review.comment}</p>
          <Facts
            items={[
              { label: "Rating", value: `${review.rating} out of 5` },
              { label: "Branch", value: location ? `${location.branch} · ${location.title}` : "Unmapped" },
              { label: "Reviewed", value: formatDate(review.reviewedOn) },
              { label: "Updated", value: formatDate(review.updatedOn) },
            ]}
          />
        </CardContent>
      </Card>

      {review.reply ? (
        <Card>
          <CardHeader>
            <CardTitle>Public reply</CardTitle>
            <CardDescription>
              {review.moderation === "pending"
                ? "Google has not finished checking this reply."
                : review.moderation === "rejected"
                  ? review.moderationReason
                  : `Posted ${formatDate(review.repliedOn)} as ${data.googleConnection.accountEmail || "the connected Google account"}.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <p className="text-sm whitespace-pre-wrap">{review.reply}</p>
            <StatusBadge
              value={
                review.moderation === "rejected"
                  ? "Rejected by Google"
                  : review.moderation === "pending"
                    ? "Pending on Google"
                    : "Replied"
              }
            />
          </CardContent>
        </Card>
      ) : null}

      {pending ? (
        <Card>
          <CardHeader>
            <CardTitle>{review.draftKind === "delete" ? "Removal waiting for approval" : "Reply waiting for approval"}</CardTitle>
            <CardDescription>
              {review.draftBy} asked on {formatDateTime(review.draftAt)}.
              {ownRequest
                ? " A second person with reply access approves it before it is public."
                : " Approving posts it as the connected Google account."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {review.draftKind === "delete" ? (
              <p className="text-sm">This request removes the public reply. The review stays on Google.</p>
            ) : (
              <p className="text-sm whitespace-pre-wrap">{review.draftReply}</p>
            )}
            {canReply ? (
              <div className="flex flex-wrap gap-2">
                {canDecide ? (
                  <>
                    <Button type="button" onClick={approve}>
                      {review.draftKind === "delete" ? "Approve removal" : "Approve and post"}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setDeclineOpen(true)}>
                      Decline
                    </Button>
                  </>
                ) : null}
                {canWithdraw ? (
                  <Button type="button" variant="outline" onClick={withdraw}>
                    Withdraw request
                  </Button>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {review.approval === "rejected" ? (
        <Card>
          <CardHeader>
            <CardTitle>Reply was declined</CardTitle>
            <CardDescription>
              {review.draftBy} asked
              {review.draftAt ? ` on ${formatDateTime(review.draftAt)}` : ""}. {review.approvalReason}
            </CardDescription>
          </CardHeader>
          {review.draftReply ? (
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{review.draftReply}</p>
            </CardContent>
          ) : null}
        </Card>
      ) : null}

      {canReply && branchReady && !blocked && (!pending || (ownRequest && review.draftKind !== "delete")) ? (
        <ReplyComposer
          key={`${review.reply}|${review.draftReply}|${review.approval}|${review.draftAt}`}
          review={review}
          requireApproval={data.googleConnection.requireReplyApproval}
          onSubmit={async (text) => {
            const result = await data.submitReviewReply(review.id, text, data.user!.name);
            if (!result.ok) toast.error(result.message);
            else toast.success(data.googleConnection.requireReplyApproval ? "Sent for approval" : "Reply posted");
            return result.ok;
          }}
          onRemove={review.reply && !pending ? () => setRemoveOpen(true) : undefined}
        />
      ) : null}

      {canReply && blocked ? (
        <Card>
          <CardHeader>
            <CardTitle>Replies are paused</CardTitle>
            <CardDescription>{blocked}</CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      <Dialog open={declineOpen} onOpenChange={setDeclineOpen}>
        <DialogContent className="sm:max-w-lg!">
          <DialogHeader>
            <DialogTitle>Decline this reply</DialogTitle>
            <DialogDescription>The reason is stored on the review and in the audit trail.</DialogDescription>
          </DialogHeader>
          <Field label="Reason" htmlFor="decline-reason" info="Why this draft reply was declined—visible in audit.">
            <Textarea
              id="decline-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={4}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeclineOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={decline}>
              Decline reply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <DialogContent className="sm:max-w-lg!">
          <DialogHeader>
            <DialogTitle>Remove the public reply</DialogTitle>
            <DialogDescription>
              {data.googleConnection.requireReplyApproval
                ? "A second person approves the removal before it leaves Google. The review itself stays."
                : "The reply comes off Google. The review itself stays."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRemoveOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={remove}>
              Remove reply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ReplyComposer({
  review,
  requireApproval,
  onSubmit,
  onRemove,
}: {
  review: GoogleReview;
  requireApproval: boolean;
  onSubmit: (text: string) => boolean | Promise<boolean>;
  onRemove?: () => void;
}) {
  const starting = review.draftKind === "delete" ? review.reply : review.draftReply || review.reply;
  const [text, setText] = useState(starting);
  const editing = Boolean(review.reply);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{editing ? "Edit reply" : "Write a reply"}</CardTitle>
        <CardDescription>
          {requireApproval
            ? "A second person with reply access approves this before it is public. A new reply replaces the previous one."
            : "Posting sends the reply as the connected Google account. A new reply replaces the previous one."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(text);
          }}
        >
          <Field
            label="Reply"
            htmlFor="review-reply"
            info={FIELD_INFO.reviewReply}
            hint={`${text.trim().length} / ${REVIEW_REPLY_LIMIT.toLocaleString("en-IN")} characters`}
          >
            <Textarea
              id="review-reply"
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={5}
              maxLength={REVIEW_REPLY_LIMIT}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">{requireApproval ? "Send for approval" : editing ? "Save reply" : "Post reply"}</Button>
            {onRemove ? (
              <Button type="button" variant="outline" onClick={onRemove}>
                Remove reply
              </Button>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
