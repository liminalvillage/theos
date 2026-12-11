// The sector under the pointer or keyboard focus, shared by the wheel and
// the list beside it so each lights the other.
export const pointed = $state<{ slug: string | null }>({ slug: null });
