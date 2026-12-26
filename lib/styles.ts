// Type and field styles shared by every page.
const shade = "pb-1 bg-gradient-to-r from-foreground to-zinc-500 bg-clip-text text-transparent";
export const pageTitle = `text-4xl sm:text-5xl font-medium tracking-[-0.04em] leading-[1.1] w-fit max-w-full ${shade}`;
export const heading = `text-3xl sm:text-[2.75rem] font-medium tracking-[-0.035em] leading-[1.12] text-center max-w-2xl mx-auto ${shade}`;
export const lead = "mt-4 text-lg text-zinc-500 leading-relaxed text-center text-balance max-w-xl mx-auto";
export const sectionTitle = "text-2xl font-medium tracking-[-0.02em]";
export const fieldLabel = "block text-sm text-zinc-500 mb-2";
export const field =
  "flex h-12 w-full rounded-xl border border-zinc-200 bg-card px-4 text-base placeholder:text-zinc-400 outline-none focus-visible:outline-none focus:border-primary transition-colors disabled:cursor-not-allowed disabled:opacity-50";

// Soft boxes that hold a group of things, and white ones that hold a list.
export const panel = "rounded-[2rem] border border-zinc-100 bg-zinc-50";
export const listCard = "rounded-3xl border border-zinc-100 bg-card overflow-hidden divide-y divide-zinc-100";
// The blue sky behind the call window.
export const sky =
  "bg-[radial-gradient(circle_at_12%_0%,#dcebff,transparent_48%),radial-gradient(circle_at_92%_12%,#8fd0ff,transparent_45%),radial-gradient(circle_at_78%_100%,#2f56e8,transparent_58%),linear-gradient(160deg,#a9c8ff,#5b8bf5)]";
