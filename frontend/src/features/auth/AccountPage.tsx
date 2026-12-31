import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { useAuth } from "./AuthContext";
import { usersApi } from "../../api/users.api";
import { ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { Container } from "../../components/layout/Container";

export function AccountPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!user || user.role === "ADMIN") return null;

  const closeModal = () => {
    if (deleting) return;
    setModalOpen(false);
    setConfirmText("");
    setDeleteError(null);
  };

  const handleDelete = async (event?: FormEvent) => {
    event?.preventDefault();
    if (confirmText.trim().toUpperCase() !== "DELETE") {
      setDeleteError('Type "DELETE" to confirm.');
      return;
    }
    setDeleteError(null);
    setDeleting(true);
    try {
      const response = await usersApi.deleteMyAccount();
      logout();
      toast.success(response.message || "Your account has been deleted.");
      navigate("/", { replace: true });
    } catch (error) {
      setDeleteError(
        error instanceof ApiError
          ? error.message
          : "Unable to delete your account right now. Please try again.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Container className="w-full max-w-3xl py-8 sm:py-12">
      <p className="section-eyebrow">Account &amp; privacy</p>
      <h1 className="mt-1.5 text-2xl font-black tracking-tight text-stone-950 sm:text-3xl">
        Your profile
      </h1>
      <p className="mt-1 text-sm text-stone-500">
        Manage the details linked to your AgriMarket {user.role.toLowerCase()} account.
      </p>

      <section className="surface-card mt-6 p-4 sm:p-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="avatar-chip flex h-11 w-11 shrink-0 items-center justify-center">
            <UserRound className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-stone-900">{user.name}</p>
            <p className="truncate text-xs text-stone-500 break-all">{user.email}</p>
          </div>
          <span className="ml-auto rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 uppercase">
            {user.role}
          </span>
        </div>
        <dl className="mt-5 grid gap-3 border-t border-stone-100 pt-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-stone-500">Mobile</dt>
            <dd className="mt-0.5 font-semibold text-stone-800 break-all">{user.phone || "Not provided"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-500">Account status</dt>
            <dd className="mt-0.5 font-semibold text-stone-800">{user.status}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-500">City / State</dt>
            <dd className="mt-0.5 font-semibold text-stone-800 break-all">
              {[user.city, user.state].filter(Boolean).join(", ") || "Not provided"}
            </dd>
          </div>
          {user.farmName && (
            <div>
              <dt className="text-xs font-medium text-stone-500">Farm name</dt>
              <dd className="mt-0.5 font-semibold text-stone-800 break-all">{user.farmName}</dd>
            </div>
          )}
        </dl>
      </section>

      <section className="mt-8 rounded-3xl border border-rose-200 bg-rose-50/40 p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
            <AlertTriangle className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-rose-900">Danger zone</h2>
            <p className="mt-1 text-sm leading-relaxed text-rose-800/80">
              Deleting your account signs you out, removes your cart and active listings, and releases your
              email address for reuse. Past order records are anonymized and kept for marketplace reporting.
              This action cannot be undone.
            </p>
            <Button
              type="button"
              variant="outline"
              size="md"
              leftIcon={<Trash2 className="h-4 w-4" aria-hidden />}
              onClick={() => setModalOpen(true)}
              className="mt-4 border-rose-300 bg-white text-rose-700 hover:border-rose-400 hover:bg-rose-50"
            >
              Delete Account
            </Button>
          </div>
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="Delete your account?"
        description="This is permanent and cannot be undone."
        size="sm"
        footer={
          <>
            <Button type="button" variant="outline" onClick={closeModal} disabled={deleting}>
              Cancel
            </Button>
            <Button type="button" variant="danger" onClick={() => void handleDelete()} loading={deleting}>
              Delete My Account
            </Button>
          </>
        }
      >
        <form id="delete-account-form" onSubmit={handleDelete} className="space-y-3" noValidate>
          <p className="text-sm leading-relaxed text-stone-600">
            Your profile, cart items, and {user.role === "FARMER" ? "product listings" : "saved details"} will
            be removed. To confirm, type <strong className="font-bold text-rose-700">DELETE</strong> below.
          </p>
          <Input
            label='Type "DELETE" to confirm'
            value={confirmText}
            onChange={(event) => {
              setConfirmText(event.target.value);
              if (deleteError) setDeleteError(null);
            }}
            placeholder="DELETE"
            autoComplete="off"
            autoFocus
            error={deleteError ?? undefined}
            disabled={deleting}
          />
          <p className="flex items-center gap-1.5 text-xs text-stone-500">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
            Past orders are anonymized so transaction history stays intact.
          </p>
        </form>
      </Modal>
    </Container>
  );
}
