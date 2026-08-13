"use client";

import { uploadDashboardFile } from "@/lib/dashboard/api";
import type { AvatarField } from "@/lib/dashboard/entities";

interface AvatarUploadFieldProps {
  value?: AvatarField;
  onChange: (avatar: AvatarField | undefined) => void;
  folder?: string;
  label?: string;
}

export function AvatarUploadField({
  value,
  onChange,
  folder = "avatars",
  label = "Photo",
}: AvatarUploadFieldProps) {
  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadDashboardFile(file, folder);
      onChange({ url: res.url, fileId: res.fileId });
    } catch (err) {
      const { toast } = await import("sonner");
      const { getApiErrorMessage } = await import("@/lib/utils");
      toast.error(getApiErrorMessage(err, "Image upload failed"));
    }
    e.target.value = "";
  }

  return (
    <div>
      <label className="dash-label">{label}</label>
      {value?.url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value.url} alt="" className="dash-thumb w-16 h-16 rounded-full mb-2 object-cover" />
      )}
      <input type="file" accept="image/*" onChange={onPick} className="text-sm" />
    </div>
  );
}
