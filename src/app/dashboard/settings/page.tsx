"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getAppSettings, saveAppSetting } from "@/lib/services/settings";
import type { AppSettingsMap } from "@/lib/services/settings";
import { toBool } from "@/lib/utils";

type FieldDef = {
  key: string;
  label: string;
  type?: string;
  placeholder?: string;
  /**
   * What a checkbox means before anyone has saved it. Several features ship
   * switched on, and without this the box rendered unchecked while the feature
   * was plainly running — so the screen contradicted the site.
   */
  defaultOn?: boolean;
};

const GROUPS: { group: string; title: string; fields: FieldDef[] }[] = [
  {
    group: "general",
    title: "Company Info",
    fields: [
      { key: "business_name", label: "Business Name" },
      { key: "support_email", label: "Support Email" },
      { key: "support_phone", label: "Support Phone" },
      { key: "gst_number", label: "GST Number" },
      { key: "company_address", label: "Store Address" },
      { key: "store_location", label: "Top header location (short)" },
      { key: "business_hours", label: "Business Hours", placeholder: "9:00 AM – 9:00 PM" },
      { key: "marquee_text", label: "Marquee text (use | to separate items)" },
      {
        key: "marquee_items",
        label: "Marquee items JSON",
        placeholder: '[{"text":"Offer 1","active":true,"priority":1}]',
      },
      { key: "announcement_text", label: "Announcement banner text" },
      // Controls the "Call and Order in" block in the header. It reads
      // `support_phone` above, so turning it on without a number set would show
      // the placeholder.
      {
        key: "header_call_box_enabled",
        label: "Show 'Call and Order in' number in header",
        type: "checkbox",
        defaultOn: true,
      },
      { key: "footer_text", label: "Footer Text" },
    ],
  },
  {
    group: "delivery",
    title: "Delivery",
    fields: [
      { key: "delivery_charge_enabled", label: "Enable delivery charge", type: "checkbox" },
      { key: "delivery_fee", label: "Delivery fee (₹)" },
      { key: "delivery_radius_km", label: "Delivery radius (KM)" },
      { key: "minimum_order", label: "Minimum order (₹)" },
      { key: "store_latitude", label: "Store latitude" },
      { key: "store_longitude", label: "Store longitude" },
      // On by default: an online order cannot be closed as Delivered until the
      // rider types back the code the customer was given.
      {
        key: "delivery_otp_enabled",
        label: "Require customer OTP to confirm delivery",
        type: "checkbox",
        defaultOn: true,
      },
      { key: "delivery_otp_ttl_minutes", label: "Delivery OTP validity (minutes)", placeholder: "180" },
    ],
  },
  {
    group: "payment",
    title: "Payment",
    fields: [
      { key: "razorpay_key_id", label: "Razorpay Key ID" },
      { key: "cod_enabled", label: "COD enabled", type: "checkbox", defaultOn: true },
      { key: "currency", label: "Currency" },
    ],
  },
  {
    group: "social",
    title: "Social Media",
    fields: [
      { key: "facebook_url", label: "Facebook URL" },
      { key: "instagram_url", label: "Instagram URL" },
      { key: "twitter_url", label: "Twitter / X URL" },
      { key: "youtube_url", label: "YouTube URL" },
      { key: "linkedin_url", label: "LinkedIn URL" },
      { key: "whatsapp_url", label: "WhatsApp link" },
      { key: "telegram_url", label: "Telegram link" },
    ],
  },
  {
    group: "notifications",
    title: "Monthly Notification Scheduler",
    fields: [
      { key: "monthly_notify_enabled", label: "Auto-send monthly", type: "checkbox", defaultOn: true },
      { key: "monthly_notify_day", label: "Send day of month (1–28)" },
      { key: "monthly_notify_whatsapp_enabled", label: "Enable WhatsApp", type: "checkbox", defaultOn: true },
      { key: "monthly_notify_email_enabled", label: "Enable Email", type: "checkbox", defaultOn: true },
      // Email is only actually sendable once these are filled in.
      { key: "smtp_host", label: "SMTP host", placeholder: "smtp.gmail.com" },
      { key: "smtp_port", label: "SMTP port", placeholder: "587" },
      { key: "smtp_user", label: "SMTP username / email" },
      { key: "smtp_password", label: "SMTP password / app password", type: "password" },
      { key: "smtp_from", label: "Send emails from", placeholder: "orders@yourdomain.com" },
      { key: "twilio_sid", label: "Twilio Account SID" },
      { key: "twilio_auth", label: "Twilio Auth Token", type: "password" },
      { key: "twilio_whatsapp_from", label: "Twilio WhatsApp number", placeholder: "+14155238886" },
      {
        key: "monthly_notify_template_farmer",
        label: "Farmer template",
        placeholder: "Hello {{name}}, milk summary {{month}}: {{qty}}L, ₹{{amount}}",
      },
      {
        key: "monthly_notify_template_customer",
        label: "Customer template",
        placeholder: "Hello {{name}}, pending {{month}}: ₹{{pending}}",
      },
      {
        key: "monthly_notify_template_employee",
        label: "Employee template",
        placeholder: "Hello {{name}}, salary {{month}}: ₹{{amount}}",
      },
    ],
  },
  {
    group: "seo",
    title: "SEO",
    fields: [
      { key: "seo_title", label: "Meta title" },
      { key: "seo_description", label: "Meta description" },
      { key: "seo_keywords", label: "Keywords (comma separated)" },
    ],
  },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettingsMap>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    getAppSettings()
      .then(setSettings)
      .catch(() => setSettings({}))
      .finally(() => setLoading(false));
  }, []);

  const save = async (key: string, value: unknown, group: string) => {
    setSaving(key);
    try {
      await saveAppSetting(key, value, group);
      setSettings((s) => ({ ...s, [key]: value }));
      toast.success("Setting saved");
    } catch {
      toast.error("Failed to save");
    } finally {
      setSaving(null);
    }
  };

  const saveGroup = async (group: string, fields: FieldDef[]) => {
    // Only persist fields that actually have a value — posting undefined keys
    // would write empty/blank settings for untouched fields.
    for (const f of fields) {
      if (settings[f.key] === undefined) continue;
      await saveAppSetting(f.key, settings[f.key], group);
    }
    toast.success(`${group} settings saved`);
  };

  return (
    <DashboardShell title="Settings">
      {loading ? (
        <div className="dash-skeleton h-48 rounded-lg" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2 max-w-5xl">
          {GROUPS.map(({ group, title, fields }) => (
            <div key={group} className="dash-card">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-medium text-gray-300">{title}</h3>
                <button
                  type="button"
                  className="dash-btn-ghost text-xs"
                  onClick={() => void saveGroup(group, fields)}
                >
                  Save all
                </button>
              </div>
              <div className="space-y-3">
                {fields.map((field) => (
                  <div key={field.key}>
                    <label className="dash-label">{field.label}</label>
                    {field.type === "checkbox" ? (
                      <input
                        type="checkbox"
                        checked={toBool(settings[field.key], Boolean(field.defaultOn))}
                        onChange={(e) => {
                          const v = e.target.checked;
                          setSettings((s) => ({ ...s, [field.key]: v }));
                          void save(field.key, v, group);
                        }}
                      />
                    ) : (
                      <div className="flex gap-2">
                        <input
                          className="dash-input flex-1"
                          // Passwords and tokens are masked so they cannot be
                          // read over someone's shoulder at the counter.
                          type={field.type === "password" ? "password" : "text"}
                          autoComplete={field.type === "password" ? "new-password" : "off"}
                          placeholder={field.placeholder}
                          value={String(settings[field.key] ?? "")}
                          onChange={(e) =>
                            setSettings((s) => ({ ...s, [field.key]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="dash-btn-primary text-sm shrink-0"
                          disabled={saving === field.key}
                          onClick={() => save(field.key, settings[field.key], group)}
                        >
                          Save
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div className="dash-card lg:col-span-2">
            <p className="text-gray-400 text-sm">
              Hero banners and homepage section toggles are managed under{" "}
              <a href="/dashboard/homepage" className="text-[#ff5917]">
                Homepage CMS
              </a>
              . Store locations under Locations.
            </p>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
