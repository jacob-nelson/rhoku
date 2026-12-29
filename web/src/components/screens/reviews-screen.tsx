"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { DataTable, type AppColumn } from "@/components/data-table";
import { OptionSelect } from "@/components/forms/option-select";
import { HeaderSearch, PageHeader } from "@/components/page-header";
import { PeriodFilter } from "@/components/period-filter";
import { GoogleStatusBanner } from "@/components/screens/google-status-banner";
import { StarRating } from "@/components/star-rating";
import { AccessDenied, EmptyState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { inPeriod, isoDate, periodBounds, type Period } from "@/lib/dates";
import { formatDate, formatDateTime } from "@/lib/format";
import { accessLevel, canManageGoogleConnection } from "@/lib/permissions";
import {
  REPLY_STATUSES,
  attentionLabel,
  averageRating,
  formatRating,
  linkedLocations,
  locationFor,
  replyStatus,
  visibleReviews,
  type ReplyStatus,
} from "@/lib/reviews";
import { useAcademy } from "@/lib/store";
import type { GoogleReview } from "@/lib/types";
import { cn } from "@/lib/utils";

type ReviewRow = GoogleReview & { branch: string; replyState: ReplyStatus };

export function ReviewsScreen() {
  const data = useAcademy();
  const router = useRouter();
  const level = data.user ? accessLevel(data.user.role, "reviews", data.permissions) : "none";
  const canManage = data.user ? canManageGoogleConnection(data.user.role) : false;
  const [query, setQuery] = useState("");
  const [branch, setBranch] = useState("all");
  const [rating, setRating] = useState("all");
  const [reply, setReply] = useState("all");
  const [period, setPeriod] = useState<Period>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const locations = data.googleLocations;
  const linked = linkedLocations(locations);
  const reviews = useMemo(
    () => visibleReviews(data.googleReviews, locations),
    [data.googleReviews, locations],
  );
  const bounds = periodBounds(period, from, to);
  const branches = useMemo(
    () => Array.from(new Set(linked.map((location) => location.branch))),
    [linked],
  );

  const rows = useMemo<ReviewRow[]>(() => {
    return reviews
      .filter((review) => {
        const place = locationFor(locations, review.locationId);
        const status = replyStatus(review);
        if (branch !== "all" && place?.branch !== branch) return false;
        if (rating === "low" && review.rating > 3) return false;
        if (rating !== "all" && rating !== "low" && String(review.rating) !== rating) return false;
        if (reply !== "all" && status !== reply) return false;
        return inPeriod(review.reviewedOn, bounds.from, bounds.to);
      })
      .map((review) => ({
        ...review,
        branch: locationFor(locations, review.locationId)?.branch ?? "Unmapped",
        replyState: replyStatus(review),
      }));
  }, [reviews, locations, branch, rating, reply, bounds.from, bounds.to]);

  const columns = useMemo<AppColumn<ReviewRow>[]>(
    () => [
      {
        accessorKey: "reviewedOn",
        header: "Date",
        sortFn: "alphanumeric",
        cell: (info) => formatDate(String(info.getValue())),
      },
      {
        accessorKey: "branch",
        header: "Branch",
        sortFn: "text",
      },
      {
        accessorKey: "reviewerName",
        header: "Reviewer",
        sortFn: "text",
        cell: (info) => <span className="font-medium">{String(info.getValue())}</span>,
      },
      {
        accessorKey: "rating",
        header: "Rating",
        sortFn: "alphanumeric",
        cell: (info) => <StarRating value={Number(info.getValue())} />,
      },
      {
        accessorKey: "comment",
        header: "Review",
        sortFn: "text",
        cell: (info) => <span className="line-clamp-2 max-w-sm">{String(info.getValue())}</span>,
      },
      {
        accessorKey: "replyState",
        header: "Reply",
        sortFn: "text",
        cell: (info) => <StatusBadge value={String(info.getValue())} />,
      },
    ],
    [],
  );

  if (level === "none") return <AccessDenied />;

  const today = isoDate(new Date());
  const average = averageRating(reviews);
  const unreplied = reviews.filter((review) => replyStatus(review) === "Unreplied").length;
  const waitingApproval = reviews.filter((review) => replyStatus(review) === "Awaiting approval").length;
  const attention = reviews.flatMap((review) => {
    const label = attentionLabel(review, today);
    if (!label) return [];
    const place = locationFor(locations, review.locationId);
    return [{ review, label, branch: place?.branch ?? "Unmapped" }];
  });
  const unverified = locations.filter((location) => !location.verified);

  function toggleReply(next: string) {
    setReply((current) => (current === next ? "all" : next));
  }

  function toggleBranch(next: string) {
    setBranch((current) => (current === next ? "all" : next));
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6">
      <PageHeader
        eyebrow="Google reviews"
        title="Reviews"
        description="Reviews from every linked branch, newest first. Search and filters use the copy kept in rhoku. A public reply is sent as the connected Google account."
        actions={
          reviews.length === 0 ? (
            <Button asChild variant="outline">
              <Link href="/reviews/connection">Google connection</Link>
            </Button>
          ) : (
            <HeaderSearch
              action={
                <Button asChild variant="outline">
                  <Link href="/reviews/connection">Google connection</Link>
                </Button>
              }
              value={query}
              onChange={setQuery}
              placeholder="Search reviews"
            />
          )
        }
      />
      <GoogleStatusBanner connection={data.googleConnection} canManage={canManage} />
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-xs text-muted-foreground">
          {data.googleConnection.lastSyncedAt
            ? `Last checked ${formatDateTime(data.googleConnection.lastSyncedAt)}`
            : "Google has not been checked yet"}
          {data.googleConnection.accountEmail ? ` · ${data.googleConnection.accountEmail}` : ""}
          {data.googleConnection.requireReplyApproval
            ? " · A second person approves each reply before it is public."
            : " · Replies go public as soon as they are posted."}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={async () => {
            if (!data.user) return;
            const result = await data.syncGoogleReviews(data.user.name);
            if (!result.ok) toast.error(result.message);
            else toast.success("Google is up to date");
          }}
        >
          Check for new reviews
        </Button>
      </div>
      {reviews.length === 0 ? (
        <EmptyState
          title="No reviews yet"
          description="Link a Google location and check for new reviews to start replies."
          action={
            <Button asChild className="w-fit" variant="outline">
              <Link href="/reviews/connection">Google connection</Link>
            </Button>
          }
        />
      ) : (
        <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Average rating"
          value={formatRating(average)}
          hint={`Across ${reviews.length} reviews`}
          pressed={false}
        />
        <SummaryCard
          label="Reviews"
          value={String(reviews.length)}
          hint="Linked branches"
          pressed={false}
          onClick={async () => {
            setReply("all");
            setBranch("all");
            setRating("all");
            setPeriod("all");
          }}
        />
        <SummaryCard
          label="Waiting for a reply"
          value={String(unreplied)}
          hint="No public reply yet"
          pressed={reply === "Unreplied"}
          onClick={() => toggleReply("Unreplied")}
        />
        <SummaryCard
          label="Awaiting approval"
          value={String(waitingApproval)}
          hint="A second person still has to approve"
          pressed={reply === "Awaiting approval"}
          onClick={() => toggleReply("Awaiting approval")}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {linked.map((location) => {
          const branchReviews = reviews.filter((review) => review.locationId === location.id);
          const branchAverage = averageRating(branchReviews);
          return (
            <SummaryCard
              key={location.id}
              label={location.branch}
              value={formatRating(branchAverage)}
              hint={`${branchReviews.length} review${branchReviews.length === 1 ? "" : "s"} · ${location.title}`}
              pressed={branch === location.branch}
              onClick={() => toggleBranch(location.branch)}
            />
          );
        })}
      </div>
      {unverified.length > 0 ? (
        <p className="text-sm text-muted-foreground">
          {unverified.map((location) => location.title).join(", ")}{" "}
          {unverified.length === 1 ? "is" : "are"} unverified on Google. Reviews sync after Google verifies{" "}
          {unverified.length === 1 ? "it." : "them."}
        </p>
      ) : null}
      {attention.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Needs attention</CardTitle>
            <CardDescription>New reviews and replies that still need a person or a rewrite.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {attention.map((item) => (
              <Link
                key={item.review.id}
                href={`/reviews/${item.review.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 ring-1 ring-foreground/10 hover:bg-muted"
              >
                <span>
                  <span className="block text-sm font-medium">
                    {item.review.reviewerName} · {item.branch}
                  </span>
                  <span className="text-xs text-muted-foreground">{item.label}</span>
                </span>
                <StarRating value={item.review.rating} />
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}
      <DataTable
        data={rows}
        columns={columns}
        hideSearch
        filter={query}
        pageSize={20}
        initialSorting={[{ id: "reviewedOn", desc: true }]}
        onRowClick={(row) => router.push(`/reviews/${row.id}`)}
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <PeriodFilter
              period={period}
              from={from}
              to={to}
              onPeriod={setPeriod}
              onFrom={setFrom}
              onTo={setTo}
            />
            <OptionSelect
              className="w-48"
              value={branch}
              onChange={setBranch}
              options={[{ value: "all", label: "All branches" }, ...branches]}
            />
            <OptionSelect
              className="w-44"
              value={rating}
              onChange={setRating}
              options={[
                { value: "all", label: "All ratings" },
                { value: "5", label: "5 stars" },
                { value: "4", label: "4 stars" },
                { value: "3", label: "3 stars" },
                { value: "2", label: "2 stars" },
                { value: "1", label: "1 star" },
                { value: "low", label: "3 stars or below" },
              ]}
            />
            <OptionSelect
              className="w-52"
              value={reply}
              onChange={setReply}
              options={[{ value: "all", label: "All replies" }, ...REPLY_STATUSES]}
            />
          </div>
        }
      />
        </>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  pressed,
  onClick,
}: {
  label: string;
  value: string;
  hint: string;
  pressed: boolean;
  onClick?: () => void;
}) {
  const card = (
    <Card className={cn("h-full text-left", pressed && onClick && "ring-foreground/30", onClick && "transition hover:ring-foreground/20")}>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="font-heading text-3xl tabular-nums">{value}</CardTitle>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">{hint}</CardContent>
    </Card>
  );
  if (!onClick) return card;
  return (
    <button type="button" onClick={onClick} aria-pressed={pressed} className="block text-left">
      {card}
    </button>
  );
}
