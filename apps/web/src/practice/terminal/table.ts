/** `NAME   STATUS` with rows under it: such an answer scrolls sideways, because folded rows cannot be read. */
export const isTable = (output: string) => /^[A-Z][A-Z ]*\S {2,}[A-Z][A-Z ]+/.test(output);
