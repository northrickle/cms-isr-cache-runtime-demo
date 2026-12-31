import { rm } from "node:fs/promises";
import type { TestProject } from "vitest/node";
import { createWorkspace } from "./application";

declare module "vitest" {
  export interface ProvidedContext {
    workspace: string;
  }
}

export default async function setup(project: TestProject) {
  const workspace = await createWorkspace();
  project.provide("workspace", workspace);
  return () => rm(workspace, { recursive: true, force: true });
}
