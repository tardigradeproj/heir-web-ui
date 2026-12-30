import { RuntimeDraft } from '../../api/runtimeTypes';
import { ValidationIssue } from '../../runtime/validation';

/** Props shared by every Create/Edit tab. `set` writes a path on the whole Runtime object. */
export interface TabProps {
  runtime: RuntimeDraft;
  set: (path: (string | number)[], value: any) => void;
  issues: ValidationIssue[];
}

export function issueFor(issues: ValidationIssue[], path: string): string | undefined {
  return issues.find(i => i.path === path)?.message;
}
