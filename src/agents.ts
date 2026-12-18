import type { AgentInfo } from "herdr";
import type { Agent } from "./types.js";

interface TerminalLink {
  [key: string]: unknown;
  address?: unknown;
  parent?: unknown;
}

// Follow terminal ancestry even when an intermediate shell is not itself an agent.
export function linkAgents(agents: AgentInfo[], terminals: TerminalLink[]): Agent[] {
  const parents = new Map<string, string>();
  for (const { address, parent } of terminals) {
    if (typeof address === "string" && typeof parent === "string" && parent) parents.set(address, parent);
  }
  const byId = new Map(agents.map((a) => [a.address, a]));
  const children = new Map<string, Agent[]>();
  const roots: Agent[] = [];
  for (const a of agents) {
    let parent = parents.get(a.address);
    const seen = new Set([a.address]);
    while (parent && !seen.has(parent) && !byId.has(parent)) {
      seen.add(parent);
      parent = parents.get(parent);
    }
    if (!parent || seen.has(parent) || !byId.has(parent)) roots.push(a);
    else {
      const group = children.get(parent) ?? [];
      group.push({ ...a, parent });
      children.set(parent, group);
    }
  }
  const ordered: Agent[] = [];
  const visited = new Set<string>();
  function append(a: Agent, space: string) {
    if (visited.has(a.address)) return;
    visited.add(a.address);
    ordered.push({ ...a, space });
    for (const child of children.get(a.address) ?? []) append(child, space || child.space);
  }
  for (const root of roots) append(root, root.space);
  for (const a of agents) append(a, a.space);
  return ordered;
}

export function agentKey(a: Agent) {
  return a.pane && !a.parent ? `pane:${a.pane}` : `terminal:${a.address}`;
}

export function focusTarget(a: Agent) {
  if (!a.pane || a.parent) return { command: "agent.focus", args: { terminal: a.address } };
  return { command: "pane.focus", args: { pane: a.pane } };
}
