import type { Topic } from "@/lib/subject-api";

export interface TopicNode extends Topic {
  children: TopicNode[];
}

/** Builds a parent/child tree from the flat topic list the API returns. */
export function buildTopicTree(topics: Topic[]): TopicNode[] {
  const nodesById = new Map<number, TopicNode>();
  for (const topic of topics) {
    nodesById.set(topic.id, { ...topic, children: [] });
  }

  const roots: TopicNode[] = [];
  for (const topic of topics) {
    const node = nodesById.get(topic.id)!;
    if (topic.parent_topic_id !== null && nodesById.has(topic.parent_topic_id)) {
      nodesById.get(topic.parent_topic_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export function findNodeById(nodes: TopicNode[], id: number): TopicNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findNodeById(node.children, id);
    if (found) return found;
  }
  return null;
}

export function countDescendants(node: TopicNode): number {
  return node.children.reduce((total, child) => total + 1 + countDescendants(child), 0);
}

export interface FlatTopicOption {
  id: number;
  name: string;
  depth: number;
}

/**
 * Flattens the tree in display order for a "choose a parent" dropdown.
 * When `excludeId` is given, that topic and its entire subtree are skipped
 * so a topic can never become its own parent or descendant.
 */
export function flattenTopicOptions(nodes: TopicNode[], excludeId?: number, depth = 0): FlatTopicOption[] {
  const options: FlatTopicOption[] = [];
  for (const node of nodes) {
    if (node.id === excludeId) continue;
    options.push({ id: node.id, name: node.name, depth });
    options.push(...flattenTopicOptions(node.children, excludeId, depth + 1));
  }
  return options;
}

function topicMatchesQuery(topic: Topic, query: string): boolean {
  return (
    topic.name.toLowerCase().includes(query) ||
    (topic.description?.toLowerCase().includes(query) ?? false)
  );
}

/**
 * Returns a new tree containing only topics that match the query, plus any
 * ancestors needed to keep them in context (e.g. a matching subtopic keeps
 * its non-matching parent visible). Never mutates the input tree.
 */
export function filterTopicTree(nodes: TopicNode[], query: string): TopicNode[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return nodes;

  function filterNode(node: TopicNode): TopicNode | null {
    const filteredChildren = node.children
      .map(filterNode)
      .filter((child): child is TopicNode => child !== null);

    if (topicMatchesQuery(node, trimmed) || filteredChildren.length > 0) {
      return { ...node, children: filteredChildren };
    }
    return null;
  }

  return nodes.map(filterNode).filter((node): node is TopicNode => node !== null);
}

/**
 * Counts topics whose own name/description actually match the query -
 * unlike the filtered tree's root count, this doesn't count ancestors that
 * are only shown for context.
 */
export function countMatchingTopics(nodes: TopicNode[], query: string): number {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return 0;

  let count = 0;
  function walk(node: TopicNode) {
    if (topicMatchesQuery(node, trimmed)) count++;
    node.children.forEach(walk);
  }
  nodes.forEach(walk);
  return count;
}
