"use client";

import { useEffect } from "react";

import { useAppStore } from "@/stores/app-store";

/** Rehydrates persisted Zustand state on the client to avoid SSR mismatches. */
export function StoreHydration() {
  useEffect(() => {
    useAppStore.persist.rehydrate();
  }, []);

  return null;
}
