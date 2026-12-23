// One namespace for all content IDs: links such as relatedIds carry no kind,
// so an ID shared by two kinds is as ambiguous as one repeated within a kind.
export function createIdRegistry() {
  const entries = new Map();
  return {
    // Returns a problem message when the ID is already taken, otherwise null.
    register(kind, id, file) {
      if (typeof id !== "string") return null; // the schema check reports it
      const owner = entries.get(id);
      if (!owner) {
        entries.set(id, { kind, file });
        return null;
      }
      const label =
        owner.kind === kind
          ? `duplicate ${kind} id`
          : "duplicate id across kinds";
      return `${label}: ${id} (${owner.kind} in ${owner.file}, ${kind} in ${file})`;
    },
  };
}
