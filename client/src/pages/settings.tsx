import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import {
  Settings,
  Plus,
  Trash2,
  BookOpen,
  Mail,
  MessageSquare,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type { Instruction } from "@shared/schema";

const instructionFormSchema = z.object({
  rule: z.string().min(1, "Rule is required"),
  reason: z.string().optional(),
});

type InstructionFormValues = z.infer<typeof instructionFormSchema>;

interface SystemStatus {
  gmailConnected: boolean;
  twilioConnected: boolean;
  emailCount: number;
  peopleCount: number;
}

export default function SettingsPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: instructions, isLoading: loadingInstructions } = useQuery<Instruction[]>({
    queryKey: ["/api/instructions"],
  });

  const { data: status, isLoading: loadingStatus } = useQuery<SystemStatus>({
    queryKey: ["/api/status"],
  });

  const form = useForm<InstructionFormValues>({
    resolver: zodResolver(instructionFormSchema),
    defaultValues: {
      rule: "",
      reason: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InstructionFormValues) => {
      return apiRequest("POST", "/api/instructions", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/instructions"] });
      setDialogOpen(false);
      form.reset();
      toast({ title: "Instruction added successfully" });
    },
    onError: () => {
      toast({ title: "Failed to add instruction", variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      return apiRequest("PATCH", `/api/instructions/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/instructions"] });
    },
    onError: () => {
      toast({ title: "Failed to update instruction", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/instructions/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/instructions"] });
      toast({ title: "Instruction removed" });
    },
    onError: () => {
      toast({ title: "Failed to remove instruction", variant: "destructive" });
    },
  });

  const handleSubmit = (data: InstructionFormValues) => {
    createMutation.mutate(data);
  };

  if (loadingInstructions || loadingStatus) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Settings</h1>
          <p className="text-sm text-muted-foreground">Configure the assistant</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-settings-title">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure the assistant's behavior
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              System Status
            </CardTitle>
            <CardDescription>Connection status and statistics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Gmail Connection</span>
              </div>
              {status?.gmailConnected ? (
                <Badge variant="outline" className="gap-1">
                  <CheckCircle2 className="h-3 w-3 text-green-500" />
                  Connected
                </Badge>
              ) : (
                <Badge variant="secondary" className="gap-1">
                  <XCircle className="h-3 w-3 text-muted-foreground" />
                  Not Connected
                </Badge>
              )}
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Twilio SMS</span>
              </div>
              {status?.twilioConnected ? (
                <Badge variant="outline" className="gap-1">
                  <CheckCircle2 className="h-3 w-3 text-green-500" />
                  Connected
                </Badge>
              ) : (
                <Badge variant="secondary" className="gap-1">
                  <XCircle className="h-3 w-3 text-muted-foreground" />
                  Not Connected
                </Badge>
              )}
            </div>
            <div className="border-t pt-4 mt-4">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold">{status?.emailCount ?? 0}</p>
                  <p className="text-xs text-muted-foreground">Emails Processed</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">{status?.peopleCount ?? 0}</p>
                  <p className="text-xs text-muted-foreground">Contacts</p>
                </div>
              </div>
            </div>
            {!status?.gmailConnected && (
              <Button className="w-full mt-4" asChild>
                <a href="/api/auth/google" data-testid="link-connect-gmail">
                  Connect Gmail
                </a>
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                AI Instructions
              </CardTitle>
              <CardDescription>Rules the AI follows when processing</CardDescription>
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" data-testid="button-add-instruction">
                  <Plus className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Add New Instruction</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="rule"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Rule *</FormLabel>
                          <FormControl>
                            <Textarea
                              rows={3}
                              placeholder="e.g., Always flag emails from @domain.com as relevant"
                              {...field}
                              data-testid="input-instruction-rule"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="reason"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reason</FormLabel>
                          <FormControl>
                            <Input placeholder="Why this rule matters" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={createMutation.isPending}
                        data-testid="button-save-instruction"
                      >
                        {createMutation.isPending ? "Saving..." : "Add Instruction"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent className="space-y-3">
            {instructions && instructions.length > 0 ? (
              instructions.map((inst) => (
                <div
                  key={inst.id}
                  className={`p-3 rounded-md border ${
                    inst.isActive ? "bg-background" : "bg-muted/50 opacity-60"
                  }`}
                  data-testid={`instruction-item-${inst.id}`}
                >
                  <div className="flex items-start gap-3">
                    <Switch
                      checked={inst.isActive ?? true}
                      onCheckedChange={(checked) =>
                        toggleMutation.mutate({ id: inst.id, isActive: checked })
                      }
                      className="mt-0.5"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm">{inst.rule}</p>
                      {inst.reason && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {inst.reason}
                        </p>
                      )}
                      <Badge
                        variant="outline"
                        className="text-xs mt-2"
                      >
                        {inst.createdVia}
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(inst.id)}
                      className="flex-shrink-0"
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No instructions yet</p>
                <p className="text-xs">Add rules for the AI to follow</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
