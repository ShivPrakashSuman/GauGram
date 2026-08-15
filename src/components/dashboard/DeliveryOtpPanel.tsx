"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { fetchApi, postApi } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/utils";

interface OtpState {
  enabled: boolean;
  issued: boolean;
  verified: boolean;
  verifiedAt?: string;
  expired: boolean;
  expiresAt?: string;
  attempts: number;
  attemptsLeft: number;
  lastSentAt?: string;
  sendCount: number;
  channels: string[];
}

interface DeliveryOtpPanelProps {
  orderId: string;
  orderStatus: string;
  /** Counter and POS sales are handed over in person and carry no code. */
  channel?: string;
  onVerified: () => void;
}

export function DeliveryOtpPanel({ orderId, orderStatus, channel, onVerified }: DeliveryOtpPanelProps) {
  const [state, setState] = useState<OtpState | null>(null);
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const load = useCallback(async () => {
    try {
      setState(await fetchApi<OtpState>(`/orders/${orderId}/delivery-otp`));
    } catch {
      setState(null);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function send() {
    setSending(true);
    try {
      const res = await postApi<OtpState & { delivered: boolean }>(
        `/orders/${orderId}/delivery-otp`,
        {}
      );
      setState(res);
      toast.success(
        res.delivered
          ? `Code sent to the customer (${res.channels.join(", ")})`
          : "Code generated — ask the customer to open their order page to read it"
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setVerifying(true);
    try {
      await postApi(`/orders/${orderId}/delivery-otp/verify`, { code });
      toast.success("Delivery confirmed — order marked Delivered");
      setCode("");
      await load();
      onVerified();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      // The attempt counter moved even on a wrong code, so refresh it.
      await load();
    } finally {
      setVerifying(false);
    }
  }

  if (channel && channel !== "online") return null;
  if (!state?.enabled) return null;

  const cancelled = orderStatus === "Cancelled";

  return (
    <div className="dash-card lg:col-span-2">
      <h3 className="font-semibold mb-1">Delivery confirmation</h3>
      <p className="text-sm text-gray-400 mb-4">
        The customer gets a 6-digit code. Ask for it at the door and enter it here to complete the
        order.
      </p>

      {state.verified ? (
        <p className="text-sm text-green-400">
          ✓ Delivery confirmed with the customer&apos;s code
          {state.verifiedAt ? ` on ${new Date(state.verifiedAt).toLocaleString()}` : ""}.
        </p>
      ) : cancelled ? (
        <p className="text-sm text-gray-400">This order was cancelled.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <button type="button" className="dash-btn-ghost text-sm" onClick={send} disabled={sending}>
              {sending ? "Sending…" : state.issued ? "Send a new code" : "Send code to customer"}
            </button>
            {state.issued && !state.expired && (
              <span className="text-xs text-gray-400">
                Sent {state.channels.length ? `via ${state.channels.join(", ")}` : "— not delivered by email/WhatsApp, the customer can read it on their order page"}
                {state.expiresAt ? ` · expires ${new Date(state.expiresAt).toLocaleTimeString()}` : ""}
              </span>
            )}
            {state.issued && state.expired && (
              <span className="text-xs text-amber-400">That code expired — send a new one.</span>
            )}
          </div>

          <form onSubmit={verify} className="flex flex-col sm:flex-row gap-3 flex-wrap">
            <input
              className="dash-input w-auto min-w-[160px] tracking-[0.3em] text-center"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              placeholder="——————"
              aria-label="Customer's delivery code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              disabled={!state.issued || state.expired}
            />
            <button
              type="submit"
              className="dash-btn-primary"
              disabled={verifying || code.length !== 6 || !state.issued || state.expired}
            >
              {verifying ? "Checking…" : "Confirm delivery"}
            </button>
          </form>

          {!state.issued && (
            <p className="text-xs text-gray-500 mt-2">Send the code first.</p>
          )}
          {state.issued && state.attempts > 0 && (
            <p className="text-xs text-amber-400 mt-2">
              {state.attemptsLeft > 0
                ? `${state.attemptsLeft} ${state.attemptsLeft === 1 ? "attempt" : "attempts"} left before a new code is needed.`
                : "No attempts left — send a new code."}
            </p>
          )}
        </>
      )}
    </div>
  );
}
