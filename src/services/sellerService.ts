import { apiClient } from "@/api/client";
import type { SellerStoreResponse } from "@/types/models";

export const getSellerBySlugOrId = (slugOrId: string) =>
  apiClient.get(`/sellers/${encodeURIComponent(slugOrId)}`) as Promise<SellerStoreResponse>;

