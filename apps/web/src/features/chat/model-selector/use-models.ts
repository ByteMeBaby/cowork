import { useQuery } from "@tanstack/react-query";
import { apiClient } from "~/lib/api-client";
import type { ChatModel } from "./types";

const MODELS_KEY = ["models"] as const;

export function useModels() {
  return useQuery({
    queryKey: MODELS_KEY,
    queryFn: async (): Promise<ChatModel[]> => {
      const res = await apiClient.models.$get();
      const data = await res.json();
      return data.models;
    },
  });
}
