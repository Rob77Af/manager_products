"use client";

import { useEffect, useState } from "react";
import type { Project } from "@/db/schema";

const STORAGE_KEY = "mp_default_project_id";

export function useDefaultProject(projects: Project[]) {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id ?? "");
  const [defaultProjectId, setDefaultProjectId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && projects.some((p) => p.id === saved)) {
        setDefaultProjectId(saved);
        setSelectedProjectId(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, [projects]);

  function setAsDefault(projectId: string) {
    setDefaultProjectId(projectId);
    setSelectedProjectId(projectId);
    try {
      window.localStorage.setItem(STORAGE_KEY, projectId);
    } catch {
      // Ignore storage errors
    }
  }

  return {
    selectedProjectId,
    setSelectedProjectId,
    defaultProjectId,
    isCurrentDefault: Boolean(selectedProjectId && defaultProjectId === selectedProjectId),
    setAsDefault,
  };
}
