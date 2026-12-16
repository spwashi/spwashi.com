export type ProjectDiagnostic = {
  fileName: string | undefined;
  pos: number;
  end: number;
  code: number;
  text: string;
  messageChain: ProjectDiagnostic[];
};

export type ProjectView = {
  setup(): ProjectDiagnostic[];
  global(): ProjectDiagnostic[];
  syntactic(file?: string): ProjectDiagnostic[];
  semantic(file?: string): ProjectDiagnostic[];
};

export function withProject<T>(configPath: string, options: { cwd: string }, read: (project: ProjectView) => T): T;
