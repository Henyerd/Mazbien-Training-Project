"use client";

import { createContext, useContext, useMemo } from "react";
import type { Catalog } from "@/lib/blueprint-data";
import { createBlueprint, type Blueprint } from "@/lib/blueprint-logic";

const BlueprintContext = createContext<Blueprint | null>(null);

/** Gives pages the packages, pains, add-ons and delivery options that a layout read from the database. */
export function BlueprintProvider({
  catalog,
  children,
}: {
  catalog: Catalog;
  children: React.ReactNode;
}) {
  const blueprint = useMemo(() => createBlueprint(catalog), [catalog]);
  return <BlueprintContext.Provider value={blueprint}>{children}</BlueprintContext.Provider>;
}

export function useBlueprint(): Blueprint {
  const ctx = useContext(BlueprintContext);
  if (!ctx) throw new Error("useBlueprint must be used inside BlueprintProvider");
  return ctx;
}
