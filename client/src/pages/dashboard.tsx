import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Mail,
  Users,
  AlertCircle,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import type { Email, Person, Issue, Sms } from "@shared/schema";

interface DashboardStats {
  emailCount: number;
  peopleCount: number;
  openIssuesCount: number;
  smsCount: number;
  recentEmails: Email[];
  recentIssues: Issue[];
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Overview of Alina's care coordination
          </p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const urgencyIcon = (urgency: string | null) => {
    switch (urgency) {
      case "high":
        return <AlertTriangle className="h-3 w-3 text-destructive" />;
      case "medium":
        return <Clock className="h-3 w-3 text-yellow-500" />;
      default:
        return <CheckCircle2 className="h-3 w-3 text-green-500" />;
    }
  };

  const statusBadge = (status: string | null) => {
    switch (status) {
      case "open":
        return <Badge variant="destructive" className="text-xs">Open</Badge>;
      case "waiting":
        return <Badge variant="secondary" className="text-xs">Waiting</Badge>;
      case "resolved":
        return <Badge variant="outline" className="text-xs">Resolved</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">{status}</Badge>;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-dashboard-title">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overview of Alina's care coordination
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Emails</CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-email-count">
              {stats?.emailCount ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">Total processed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">People</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-people-count">
              {stats?.peopleCount ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">Care contacts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Issues</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-issues-count">
              {stats?.openIssuesCount ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">Need attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">SMS Messages</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-sms-count">
              {stats?.smsCount ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">Conversations</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Emails</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats?.recentEmails && stats.recentEmails.length > 0 ? (
              stats.recentEmails.map((email) => (
                <div
                  key={email.id}
                  className="flex items-start gap-3 p-3 rounded-md bg-muted/50 hover-elevate"
                  data-testid={`email-item-${email.id}`}
                >
                  <div className="flex-shrink-0 mt-1">
                    {urgencyIcon(email.aiUrgency)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm truncate">
                        {email.fromName || email.fromEmail || "Unknown"}
                      </span>
                      {email.aiCategory && (
                        <Badge variant="outline" className="text-xs">
                          {email.aiCategory}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {email.subject}
                    </p>
                    {email.aiSummary && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {email.aiSummary}
                      </p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Mail className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No emails yet</p>
                <p className="text-xs">Connect Gmail to start monitoring</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Active Issues</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats?.recentIssues && stats.recentIssues.length > 0 ? (
              stats.recentIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="flex items-start gap-3 p-3 rounded-md bg-muted/50 hover-elevate"
                  data-testid={`issue-item-${issue.id}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{issue.title}</span>
                      {statusBadge(issue.status)}
                    </div>
                    {issue.description && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {issue.description}
                      </p>
                    )}
                    {issue.category && (
                      <Badge variant="outline" className="text-xs mt-2">
                        {issue.category}
                      </Badge>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No open issues</p>
                <p className="text-xs">All caught up!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
