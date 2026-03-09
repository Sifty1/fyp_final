"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "@/components/sidebar";
import { useUserRole } from "@/lib/hooks/useUserRole";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, RefreshCw, Search, Users, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { DataTable } from "@/components/data-table";
import { UserAvatar } from "@/components/user-avatar";
import { getRoleBadgeVariant } from "@/lib/utils";

interface User {
  id: string;
  full_name: string;
  email: string;
  role: "admin" | "teacher" | "student";
  added_by?: string;
  created_at: string;
}

export default function UsersPage() {
  const { role } = useUserRole();
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(
        (user) =>
          user.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.role.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredUsers(filtered);
    }
  }, [searchQuery, users]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();

      if (res.ok) {
        setUsers(data.users || []);
        setFilteredUsers(data.users || []);
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to fetch users",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch users",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleDeleteUser = async (userId: string, userEmail: string) => {
    if (!confirm(`Are you sure you want to delete ${userEmail}?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/users?id=${userId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (res.ok) {
        toast({
          title: "Success",
          description: "User deleted successfully",
        });
        fetchUsers();
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to delete user",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete user",
        variant: "destructive",
      });
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchUsers();
  };

  if (role !== "admin") return null;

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
            <h1 className="text-2xl sm:text-3xl font-bold">Users Management</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              View and manage all system users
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

        <div className="space-y-4">
          <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0 gap-3">
            <div className="relative w-full sm:w-auto sm:max-w-sm flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search by name, email, or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 text-sm sm:text-base"
              />
            </div>
            {searchQuery && (
              <Button
                variant="outline"
                onClick={() => setSearchQuery("")}
                size="sm"
                className="w-full sm:w-auto shrink-0"
              >
                Clear Search
              </Button>
            )}
          </div>

          <DataTable
            title={`All Users (${filteredUsers.length})`}
            columns={[
              {
                key: "user",
                label: "User",
                className: "w-[200px]",
                render: (user) => (
                  <UserAvatar
                    name={user.full_name}
                    email={user.email}
                    role={user.role}
                    showBadge
                    variant="primary"
                  />
                ),
              },
              {
                key: "role",
                label: "Role",
                className: "w-[180px]",
                render: (user) => (
                  <Badge variant={getRoleBadgeVariant(user.role)}>
                    {user.role}
                  </Badge>
                ),
              },
              {
                key: "created_at",
                label: "Created At",
                className: "w-[180px]",
                render: (user) => (
                  <div className="flex items-center space-x-2 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      {new Date(user.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ),
              },
              {
                key: "actions",
                label: "Actions",
                className: "w-[100px] text-right",
                render: (user) =>
                  user.role !== "admin" ? (
                    <div className="flex justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteUser(user.id, user.email)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <span className="text-muted-foreground text-sm">—</span>
                  ),
              },
            ]}
            data={filteredUsers}
            loading={loading}
            emptyMessage={
              searchQuery
                ? "No users found matching your search"
                : "No users found"
            }
            emptyIcon={<Users className="w-12 h-12 text-muted-foreground" />}
          />
        </div>
      </div>
    </div>
  );
}
