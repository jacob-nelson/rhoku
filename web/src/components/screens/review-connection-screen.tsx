"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Facts } from "@/components/facts";
import { OptionSelect } from "@/components/forms/option-select";
import { PageHeader } from "@/components/page-header";
import { GoogleStatusBanner } from "@/components/screens/google-status-banner";
import { AccessDenied } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { formatDate, formatDateTime } from "@/lib/format";
import { accessLevel, canManageGoogleConnection } from "@/lib/permissions";
import { DEMO_GOOGLE_ACCOUNT, REVIEW_BRANCHES, connectionLabel } from "@/lib/reviews";
import { useAcademy } from "@/lib/store";

export function ReviewConnectionScreen() {
  const data = useAcademy();
  const level = data.user ? accessLevel(data.user.role, "reviews", data.permissions) : "none";
  const canManage = data.user ? canManageGoogleConnection(data.user.role) : false;
  const [connectOpen, setConnectOpen] = useState(false);
  const [disconnectOpen, setDisconnectOpen] = useState(false);
  const [deleteCache, setDeleteCache] = useState(false);
  const connection = data.googleConnection;

  if (level === "none" || !data.user) return <AccessDenied />;

  async function connect() {
    const result = await data.connectGoogle(data.user!.name);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setConnectOpen(false);
    toast.success("Google account connected");
  }

  async function disconnect() {
    const result = await data.disconnectGoogle(deleteCache, data.user!.name);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setDisconnectOpen(false);
    setDeleteCache(false);
    toast.success(deleteCache ? "Disconnected and reviews deleted" : "Google disconnected");
  }

  async function check() {
    const result = await data.syncGoogleReviews(data.user!.name);
    if (!result.ok) toast.error(result.message);
    else toast.success("Google is up to date");
  }

  async function toggleApproval(required: boolean) {
    const result = await data.setReplyApproval(required, data.user!.name);
    if (!result.ok) toast.error(result.message);
    else toast.success(required ? "Replies now wait for a second approver" : "Replies post without a second approver");
  }

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <PageHeader
        eyebrow="Google reviews"
        title="Google connection"
        description="The academy Google account, the branches it covers, and whether a reply needs a second approver. This prototype keeps the connection in the tab and does not open Google."
        actions={
          <Button asChild variant="outline">
            <Link href="/reviews">All reviews</Link>
          </Button>
        }
      />
      <GoogleStatusBanner connection={connection} canManage={false} />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Account
            <StatusBadge value={connectionLabel(connection.status)} />
          </CardTitle>
          <CardDescription>
            {connection.status === "connected"
              ? `Connected as ${connection.accountEmail}. The sign-in grant stays on the server in the live product and is never shown here.`
              : `Connect ${DEMO_GOOGLE_ACCOUNT} to read reviews and post replies for the linked branches.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Facts
            items={[
              { label: "Connected on", value: formatDate(connection.connectedOn) },
              { label: "Connected by", value: connection.connectedBy },
              {
                label: "Last checked",
                value: connection.lastSyncedAt ? formatDateTime(connection.lastSyncedAt) : "",
              },
            ]}
          />
          {canManage ? (
            <div className="flex flex-wrap gap-2">
              {connection.status === "connected" ? (
                <>
                  <Button type="button" variant="outline" onClick={check}>
                    Check for new reviews
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setDisconnectOpen(true)}>
                    Disconnect
                  </Button>
                </>
              ) : (
                <Button type="button" onClick={() => setConnectOpen(true)}>
                  Connect Google
                </Button>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">An administrator connects Google and maps locations.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Reply approval</CardTitle>
          <CardDescription>
            When this is on, a person other than the author approves a reply or a removal before it is public.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {canManage ? (
            <div className="flex items-center gap-2">
              <Checkbox
                id="reply-approval"
                checked={connection.requireReplyApproval}
                onCheckedChange={(checked) => toggleApproval(checked === true)}
              />
              <Label htmlFor="reply-approval">Require a second approver</Label>
            </div>
          ) : (
            <p className="text-sm">
              {connection.requireReplyApproval
                ? "Replies wait for a second approver."
                : "Replies go public as soon as they are posted."}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {data.googleLocations.map((location) => (
          <Card key={location.id}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                {location.title}
                <StatusBadge value={location.verified ? "Verified" : "Not verified"} />
                <StatusBadge value={location.linked ? "Linked" : "Not linked"} />
              </CardTitle>
              <CardDescription>{location.address}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-[minmax(0,16rem)_1fr] sm:items-center">
              {canManage ? (
                <OptionSelect
                  value={location.branch}
                  onChange={async (branch) => {
                    const result = await data.mapGoogleLocation(location.id, branch, location.linked, data.user!.name);
                    if (!result.ok) toast.error(result.message);
                    else toast.success(`${location.title} mapped to ${branch}`);
                  }}
                  options={[...REVIEW_BRANCHES]}
                />
              ) : (
                <p className="text-sm">{location.branch}</p>
              )}
              {canManage ? (
                <div className="grid gap-1">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={`link-${location.id}`}
                      checked={location.linked}
                      disabled={!location.verified}
                      onCheckedChange={async (checked) => {
                        const result = await data.mapGoogleLocation(
                          location.id,
                          location.branch,
                          checked === true,
                          data.user!.name,
                        );
                        if (!result.ok) toast.error(result.message);
                        else toast.success(checked === true ? `${location.branch} is on the review list` : `${location.branch} is off the review list`);
                      }}
                    />
                    <Label htmlFor={`link-${location.id}`}>Include this branch in reviews</Label>
                  </div>
                  {!location.verified ? (
                    <p className="text-xs text-muted-foreground">
                      Reviews sync after Google verifies this location.
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {location.linked ? "Included in the review list." : "Left off the review list."}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={connectOpen} onOpenChange={setConnectOpen}>
        <DialogContent className="sm:max-w-lg!">
          <DialogHeader>
            <DialogTitle>Connect Google</DialogTitle>
            <DialogDescription>
              This uses the academy account {DEMO_GOOGLE_ACCOUNT}. Location mapping stays as it is. The live product
              would open the Google consent screen for this account only.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConnectOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={connect}>
              Connect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={disconnectOpen}
        onOpenChange={(open) => {
          setDisconnectOpen(open);
          if (!open) setDeleteCache(false);
        }}
      >
        <DialogContent className="sm:max-w-lg!">
          <DialogHeader>
            <DialogTitle>Disconnect Google</DialogTitle>
            <DialogDescription>
              Sync stops and the sign-in grant is removed. Reviews already kept in rhoku stay unless you delete them.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2">
            <Checkbox
              id="delete-reviews"
              checked={deleteCache}
              onCheckedChange={(checked) => setDeleteCache(checked === true)}
            />
            <Label htmlFor="delete-reviews">Also delete the reviews kept in rhoku</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDisconnectOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={disconnect}>
              Disconnect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
