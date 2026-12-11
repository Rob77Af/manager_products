import type { Project } from "@/db/schema";
import { BaseProjectConnector } from "./base-connector";

type ConnectorFactory = (project: Project) => BaseProjectConnector;

/**
 * Register custom connectors per project slug here as each of your 4 projects
 * develops specialized admin endpoints or custom auth headers.
 */
const customConnectors: Record<string, ConnectorFactory> = {
  // Example:
  // "projeto-1": (project) => new Projeto1Connector(project),
};

export function getConnectorForProject(project: Project): BaseProjectConnector {
  const factory = customConnectors[project.slug];
  if (factory) {
    return factory(project);
  }
  return new BaseProjectConnector(project);
}
