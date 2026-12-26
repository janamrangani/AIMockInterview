// app/checkout/success/page.tsx
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import VoiceLine from "@/app/components/voice-line";
import { pageTitle } from "@/lib/styles";

export default function CheckoutSuccessPage() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20">
      <h1 className={`${pageTitle} mx-auto`}>You&apos;re all set.</h1>
      <VoiceLine active className="my-10" />
      <p className="text-zinc-500 text-lg max-w-md leading-relaxed mb-9">
        Your Interview Pack is active for 30 days, with 5 interviews and the full Countdown Kit.
      </p>
      <div className="flex items-center gap-3 flex-wrap justify-center">
        <Link href="/start" className={buttonVariants({ size: "lg" })}>Start an interview</Link>
        <Link href="/kit" className={buttonVariants({ variant: "outline", size: "lg" })}>Open the Kit</Link>
      </div>
    </main>
  );
}
