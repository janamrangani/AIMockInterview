import { Button } from "@/components/ui/button";

export default function LoadError() {
  return (
    <main className="w-full max-w-3xl mx-auto px-6 py-24 text-center" role="alert">
      <p className="text-lg mb-6">This page didn&apos;t load. Check your connection and try again.</p>
      <Button size="lg" onClick={() => window.location.reload()}>Try again</Button>
    </main>
  );
}
