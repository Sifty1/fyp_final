"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/sidebar";
import { Loader2, RefreshCw, Calendar, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { DataTable } from "@/components/data-table";
import { UserAvatar } from "@/components/user-avatar";
import { getRoleBadgeVariant } from "@/lib/utils";

interface ActivityLog {
  id: string;
  action: string;
  entity: string;
  actor_role: string;
  actor_id?: string;
  metadata?: any;
  created_at: string;
  actor_details?: {
    name: string;
    email: string;
  } | null;
  entity_details?: {
    name: string;
    email: string;
  } | null;
}

export default function LogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { toast } = useToast();

  const fetchLogs = async () => {
    try {
      const res = await fetch("/api/admin/logs");
      const data = await res.json();

      if (res.ok) {
        setLogs(data.logs || []);
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to fetch logs",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch logs",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchLogs();
  };

  const getActionBadgeVariant = (action: string) => {
    switch (action.toUpperCase()) {
      case "CREATE":
        return "default";
      case "UPDATE":
        return "secondary";
      case "DELETE":
        return "destructive";
      default:
        return "outline";
    }
  };

  return (
    <div className="flex">
      <Sidebar userRole="admin" />
      <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8"
        >
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Activity Logs</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Monitor all system activities and user actions
            </p>
          </div>
          <Button
            onClick={handleRefresh}
            variant="outline"
            disabled={loading || refreshing}
            className="w-full sm:w-auto shrink-0"
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </motion.div>

        <DataTable
          title={
            <div className="flex items-center space-x-2">
              <FileText className="w-5 h-5 text-primary" />
              <span>Recent Activities ({logs.length})</span>
            </div>
          }
          columns={[
            {
              key: "action",
              label: "Action",
              className: "w-[100px]",
              render: (log) => (
                <Badge variant={getActionBadgeVariant(log.action)}>
                  {log.action}
                </Badge>
              ),
            },
            {
              key: "entity",
              label: "Entity",
              className: "w-[120px]",
              render: (log) => (
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <FileText className="w-4 h-4 text-primary" />
                  </div>
                  <span className="font-medium capitalize">{log.entity}</span>
                </div>
              ),
            },
            {
              key: "entity_details",
              label: "Who Was Added",
              className: "min-w-[150px]",
              render: (log) =>
                log.entity_details ? (
                  <UserAvatar
                    name={log.entity_details.name}
                    email={log.entity_details.email}
                    variant="primary"
                  />
                ) : (
                  <span className="text-muted-foreground text-sm">—</span>
                ),
            },
            {
              key: "actor",
              label: "Who Added",
              className: "min-w-[150px]",
              render: (log) =>
                log.actor_details ? (
                  <UserAvatar
                    name={log.actor_details.name}
                    email={log.actor_details.email}
                    role={log.actor_role}
                    showBadge
                    variant="primary"
                  />
                ) : (
                  <Badge variant={getRoleBadgeVariant(log.actor_role)}>
                    {log.actor_role}
                  </Badge>
                ),
            },
            {
              key: "date",
              label: "Date & Time",
              className: "w-[180px]",
              render: (log) => (
                <div className="flex flex-col">
                  <div className="flex items-center space-x-2 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">
                      {new Date(log.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground ml-6">
                    {new Date(log.created_at).toLocaleTimeString()}
                  </span>
                </div>
              ),
            },
          ]}
          data={logs}
          loading={loading}
          emptyMessage="No activity logs found"
          emptyIcon={<FileText className="w-12 h-12 text-muted-foreground" />}
        />
      </div>
    </div>
  );
}
