/**
 * One declaration for the Razorpay checkout widget.
 *
 * Both the shop checkout and the khata payment page open it; declaring
 * `Window.Razorpay` in each file made TypeScript see two conflicting shapes for
 * the same global.
 */
interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (resp?: unknown) => void) => void;
}

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface Window {
  Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
}
