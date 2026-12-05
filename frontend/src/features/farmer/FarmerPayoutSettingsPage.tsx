import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeIndianRupee, Banknote, Landmark } from "lucide-react";
import { payoutsApi, type PayoutDetails } from "../../api/payouts.api";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { PageHeading } from "../../components/layout/PageHeading";
import { PageSpinner } from "../../components/ui/Spinner";
import { useToast } from "../../components/ui/Toast";

type FormValues = {
  payoutAccountName: string;
  payoutUpiId: string;
  payoutBankName: string;
  payoutAccountNumber: string;
  payoutIfscCode: string;
};

const EMPTY: FormValues = {
  payoutAccountName: "",
  payoutUpiId: "",
  payoutBankName: "",
  payoutAccountNumber: "",
  payoutIfscCode: "",
};

export function FarmerPayoutSettingsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [formError, setFormError] = useState<string | null>(null);
  const detailsQuery = useQuery({
    queryKey: ["farmer", "payout-details"],
    queryFn: payoutsApi.farmerDetails,
  });

  useEffect(() => {
    if (!detailsQuery.data) return;
    setValues({
      payoutAccountName: detailsQuery.data.payoutAccountName ?? "",
      payoutUpiId: detailsQuery.data.payoutUpiId ?? "",
      payoutBankName: detailsQuery.data.payoutBankName ?? "",
      payoutAccountNumber: detailsQuery.data.payoutAccountNumber ?? "",
      payoutIfscCode: detailsQuery.data.payoutIfscCode ?? "",
    });
  }, [detailsQuery.data]);

  const save = useMutation({
    mutationFn: (details: PayoutDetails) => payoutsApi.updateFarmerDetails(details),
    onSuccess: (details) => {
      queryClient.setQueryData(["farmer", "payout-details"], details);
      setFormError(null);
      toast.success("Payout details saved.");
    },
    onError: (error: Error) => setFormError(error.message),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    save.mutate(values);
  };

  if (detailsQuery.isLoading) return <PageSpinner label="Loading payout details" />;

  if (detailsQuery.isError) {
    return (
      <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
        {(detailsQuery.error as Error).message}
      </p>
    );
  }

  return (
    <div>
      <PageHeading
        eyebrow="Farmer workspace"
        title="Payout details"
        description="Save where your online-order earnings should be sent. Your details are shared only with marketplace admins."
      />
      <form onSubmit={submit} className="mt-5 space-y-4 sm:mt-6 sm:space-y-5">
        <section className="surface-card p-4 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-stone-900">
            <BadgeIndianRupee className="h-5 w-5 text-emerald-700" aria-hidden />
            UPI
          </h2>
          <p className="mt-1 text-sm text-stone-500">Enter your UPI ID, for example name@bank.</p>
          <Input
            label="UPI ID"
            value={values.payoutUpiId}
            onChange={(event) => setValues({ ...values, payoutUpiId: event.target.value })}
            placeholder="yourname@bank"
            className="mt-4"
          />
        </section>

        <section className="surface-card p-4 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-stone-900">
            <Landmark className="h-5 w-5 text-emerald-700" aria-hidden />
            Bank account
          </h2>
          <p className="mt-1 text-sm text-stone-500">Optional if you have provided a UPI ID.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Input
              label="Account holder name"
              value={values.payoutAccountName}
              onChange={(event) => setValues({ ...values, payoutAccountName: event.target.value })}
              autoComplete="name"
            />
            <Input
              label="Bank name"
              value={values.payoutBankName}
              onChange={(event) => setValues({ ...values, payoutBankName: event.target.value })}
              autoComplete="organization"
            />
            <Input
              label="Account number"
              value={values.payoutAccountNumber}
              onChange={(event) => setValues({ ...values, payoutAccountNumber: event.target.value })}
              inputMode="numeric"
              autoComplete="off"
            />
            <Input
              label="IFSC code"
              value={values.payoutIfscCode}
              onChange={(event) => setValues({ ...values, payoutIfscCode: event.target.value.toUpperCase() })}
              autoComplete="off"
            />
          </div>
        </section>

        {formError && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
            {formError}
          </p>
        )}
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
          <Banknote className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          Provide a valid UPI ID or a complete bank account, including account holder, bank name and IFSC.
        </div>
        <Button type="submit" loading={save.isPending}>
          Save payout details
        </Button>
      </form>
    </div>
  );
}
