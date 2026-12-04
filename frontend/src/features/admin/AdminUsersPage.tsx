import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, ShieldCheck, UserRound, Users } from "lucide-react";
import { adminApi } from "../../api/admin.api";
import { useAuth } from "../auth/AuthContext";
import { useDebounce } from "../../hooks/useDebounce";
import { PAGE_SIZE } from "../../lib/constants";
import { formatDate, initials } from "../../lib/format";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input, Select, Textarea } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Pagination } from "../../components/ui/Pagination";
import { PageSpinner } from "../../components/ui/Spinner";
import { PageHeading } from "../../components/layout/PageHeading";
import { useToast } from "../../components/ui/Toast";
import type { AccountStatus, Role } from "../../types/api";
import type { AdminUser } from "../../types/admin";

const statusTone: Record<AccountStatus, "emerald" | "amber" | "rose"> = {
  ACTIVE: "emerald",
  PENDING: "amber",
  BLOCKED: "rose",
};

const roleTone: Record<Role, "indigo" | "emerald" | "sky"> = {
  ADMIN: "indigo",
  FARMER: "emerald",
  BUYER: "sky",
};

interface PendingAction {
  user: AdminUser;
  status: Extract<AccountStatus, "ACTIVE" | "BLOCKED">;
}

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [role, setRole] = useState<Role | "">("");
  const [status, setStatus] = useState<AccountStatus | "">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [action, setAction] = useState<PendingAction | null>(null);
  const [reason, setReason] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const queryClient = useQueryClient();
  const toast = useToast();

  const usersQuery = useQuery({
    queryKey: ["admin", "users", { role, status, q: debouncedSearch, page }],
    queryFn: () =>
      adminApi.users({
        role: role || undefined,
        status: status || undefined,
        q: debouncedSearch.trim() || undefined,
        page,
        size: PAGE_SIZE,
      }),
  });

  const updateStatus = useMutation({
    mutationFn: ({ user, status: next, reason: note }: PendingAction & { reason?: string }) =>
      adminApi.updateUserStatus(user.id, next, note),
    onSuccess: (updated, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      const result =
        variables.user.role === "FARMER" &&
        variables.user.status === "PENDING" &&
        variables.status === "BLOCKED"
          ? "rejected"
          : variables.status === "ACTIVE"
            ? "active"
            : "blocked";
      toast.success(`${updated.name} is now ${result}.`);
      setAction(null);
      setReason("");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const users = usersQuery.data?.content ?? [];
  const busy = updateStatus.isPending;
  const requestStatusChange = (
    user: AdminUser,
    status: Extract<AccountStatus, "ACTIVE" | "BLOCKED">,
  ) => {
    setAction({ user, status });
    setReason("");
  };

  return (
    <div>
      <PageHeading
        eyebrow="Admin console"
        title="Users"
        description="Approve pending farmers, block abusive accounts and unblock appeals."
      />

      <div className="mt-5 grid gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm sm:mt-6 sm:grid-cols-2 sm:p-4 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
          <Input
            label="Search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            placeholder="Name, email or phone"
            className="pl-9"
          />
        </div>
        <Select
          label="Role"
          value={role}
          onChange={(event) => {
            setRole(event.target.value as Role | "");
            setPage(0);
          }}
        >
          <option value="">All roles</option>
          <option value="ADMIN">Admin</option>
          <option value="FARMER">Farmer</option>
          <option value="BUYER">Buyer</option>
        </Select>
        <Select
          label="Status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as AccountStatus | "");
            setPage(0);
          }}
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="PENDING">Pending approval</option>
          <option value="BLOCKED">Blocked</option>
        </Select>
        <div className="flex items-end">
          <Button
            variant="outline"
            fullWidth
            onClick={() => {
              setSearch("");
              setRole("");
              setStatus("");
              setPage(0);
            }}
          >
            Clear filters
          </Button>
        </div>
      </div>

      {usersQuery.isLoading ? (
        <PageSpinner label="Loading users" />
      ) : usersQuery.isError ? (
        <p className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {(usersQuery.error as Error).message}
        </p>
      ) : users.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<Users className="h-7 w-7" />}
            title="No users match"
            description="Try a different role, status or search term."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {users.map((user) => {
            const self = currentUser?.id === user.id;
            const pendingFarmer = user.role === "FARMER" && user.status === "PENDING";
            const nextStatus: Extract<AccountStatus, "ACTIVE" | "BLOCKED"> =
              user.status === "BLOCKED" ? "ACTIVE" : "BLOCKED";
            const label =
              user.status === "BLOCKED" ? "Unblock" : "Block";
            return (
              <article
                key={user.id}
                className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-4 lg:flex-row lg:items-center"
              >
                <span                 className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-xs font-semibold text-stone-600 sm:h-11 sm:w-11 sm:text-sm sm:font-extrabold">
                  {initials(user.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-stone-900">{user.name}</p>
                    {self && <Badge tone="stone">You</Badge>}
                    <Badge tone={roleTone[user.role]}>{user.role}</Badge>
                    <Badge tone={statusTone[user.status]}>{user.status}</Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-stone-500">
                    {user.email} · {user.phone ?? "no phone"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-400">
                    {user.role === "FARMER" ? user.farmName ?? "Farm name missing" : "Marketplace buyer"}
                    {user.city ? ` · ${user.city}` : ""}
                    {user.state ? `, ${user.state}` : ""} · Joined {formatDate(user.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {user.role === "FARMER" && (
                    <span className="flex items-center gap-1 text-[11px] text-stone-400">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                      {user.status === "PENDING" ? "Needs approval" : "Farmer account"}
                    </span>
                  )}
                  {!self && pendingFarmer && (
                    <>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => requestStatusChange(user, "ACTIVE")}
                        leftIcon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden />}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => requestStatusChange(user, "BLOCKED")}
                        leftIcon={<UserRound className="h-3.5 w-3.5" aria-hidden />}
                      >
                        Reject
                      </Button>
                    </>
                  )}
                  {!self && !pendingFarmer && (
                    <Button
                      size="sm"
                      variant={nextStatus === "BLOCKED" ? "danger" : "primary"}
                      onClick={() => requestStatusChange(user, nextStatus)}
                      leftIcon={<UserRound className="h-3.5 w-3.5" aria-hidden />}
                    >
                      {label}
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={usersQuery.data?.totalPages ?? 0}
        totalElements={usersQuery.data?.totalElements}
        onChange={(next) => {
          setPage(next);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      <Modal
        open={action !== null}
        onClose={() => setAction(null)}
        title={
          action
            ? action.status === "ACTIVE"
              ? action.user.status === "PENDING"
                ? `Approve ${action.user.name}?`
                : `Unblock ${action.user.name}?`
              : action.user.role === "FARMER" && action.user.status === "PENDING"
                ? `Reject ${action.user.name}?`
                : `Block ${action.user.name}?`
            : "Update account"
        }
        description={
          action?.status === "BLOCKED"
            ? action.user.role === "FARMER" && action.user.status === "PENDING"
              ? "This farmer will be rejected and will not be able to access the marketplace."
              : "They will be signed out on their next request and cannot log in until unblocked."
            : "They will regain access immediately."
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setAction(null)}>
              Cancel
            </Button>
            <Button
              variant={action?.status === "BLOCKED" ? "danger" : "primary"}
              loading={busy}
              onClick={() =>
                action &&
                updateStatus.mutate({
                  user: action.user,
                  status: action.status,
                  reason: reason.trim() || undefined,
                })
              }
            >
              {action?.status === "BLOCKED"
                ? action.user.role === "FARMER" && action.user.status === "PENDING"
                  ? "Reject farmer"
                  : "Block account"
                : "Confirm"}
            </Button>
          </>
        }
      >
        <Textarea
          label={action?.status === "BLOCKED" ? "Reason (optional, audit only)" : "Note (optional)"}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={300}
          rows={3}
          placeholder={
            action?.status === "BLOCKED"
              ? "Why is this account being blocked?"
              : "Anything to remember about this approval?"
          }
          hint={`${reason.length}/300 characters`}
        />
      </Modal>
    </div>
  );
}
