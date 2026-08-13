import { fetchApi, postApi } from "@/lib/api";

export type AppSettingsMap = Record<string, unknown>;

export async function getAppSettings() {
  return fetchApi<AppSettingsMap>("/settings/app");
}

export async function saveAppSetting(key: string, value: unknown, group?: string) {
  return postApi("/settings/app", { key, value, group });
}
