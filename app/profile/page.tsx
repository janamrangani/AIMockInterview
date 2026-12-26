"use client";
// app/profile/page.tsx
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { forgetSession } from "@/lib/supabase-browser";
import LoadError from "@/app/components/load-error";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { listCard, pageTitle, panel, sectionTitle } from "@/lib/styles";
import Link from "next/link";

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

type ProfileData = {
  email: string;
  plan: string;
  pack_expires_at: string | null;
  resume_filename: string | null;
  resume_text: string | null;
  member_since: string;
  session_count: number;
};

const PLAN_NAMES: Record<string, string> = { admin: "Admin", pack: "Interview Pack" };

async function extractTextFromPDF(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const texts: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item: any) => ("str" in item ? item.str : ""))
      .join(" ");
    texts.push(pageText);
  }

  return texts.join("\n").trim();
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace("/login"); return; }
      const res = await fetch("/api/profile", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (res.status === 401) { await forgetSession(); router.replace("/login"); return; }
      if (!res.ok) { setLoading(false); return; }
      setProfile(await res.json());
      setLoading(false);
    });
  }, [router]);

  async function uploadResume(file: File) {
    if (file.size > 2 * 1024 * 1024) {
      setUploadError("File must be under 2MB.");
      return;
    }

    setUploading(true);
    setUploadError(null);
    setUploadSuccess(false);

    try {
      let resumeText = "";
      if (file.type === "application/pdf") {
        resumeText = await extractTextFromPDF(file);
      } else {
        resumeText = await file.text();
      }

      if (!resumeText.trim()) {
        setUploadError("Could not extract text from this file.");
        setUploading(false);
        return;
      }

      const supabase = getSupabase();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const res = await fetch("/api/profile/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accessToken: session.access_token,
          resumeText,
          filename: file.name,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        setUploadError(json.error ?? "Upload failed.");
      } else {
        setUploadSuccess(true);
        setExtractedText(resumeText.slice(0, 4000));
        setProfile((prev) => prev ? { ...prev, resume_filename: file.name, resume_text: resumeText } : prev);
      }
    } catch (err) {
      console.error(err);
      setUploadError("Failed to read file.");
    }

    setUploading(false);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) uploadResume(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadResume(file);
  }

  if (loading) {
    return (
      <main className="w-full max-w-3xl mx-auto px-6 py-16" aria-busy="true">
        <div className="h-12 w-48 bg-zinc-100 rounded-lg animate-pulse mb-14" />
        <div className="h-40 bg-zinc-50 rounded-lg animate-pulse" />
      </main>
    );
  }

  if (!profile) return <LoadError />;

  const details = [
    { label: "Email", value: profile.email },
    { label: "Plan", value: PLAN_NAMES[profile.plan] ?? "Free" },
    { label: "Interviews", value: String(profile.session_count) },
    {
      label: "Member since",
      value: new Date(profile.member_since).toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    },
  ];
  const resumeText = extractedText ?? profile.resume_text;

  return (
    <main className="w-full max-w-3xl mx-auto px-6 py-14 sm:py-16">
      <h1 className={`${pageTitle} mb-12`}>Profile</h1>

      <dl className={`${listCard} mb-14`}>
        {details.map((d) => (
          <div key={d.label} className="py-4 px-5 sm:px-7 grid grid-cols-[120px_1fr] sm:grid-cols-[200px_1fr] gap-4">
            <dt className="text-zinc-500">{d.label}</dt>
            <dd className="break-words min-w-0">{d.value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h2 className={sectionTitle}>Resume</h2>
        <p className="text-zinc-500 mt-2 mb-7 max-w-lg leading-relaxed">
          Add your resume and behavioral questions will be about your own experience.
        </p>

        {/* Paid plans only */}
        {profile.plan === "free" ? (
          <div className={`${panel} p-7`}>
            <p className="mb-5">This comes with the Interview Pack.</p>
            <Link href="/pricing" className={buttonVariants({ size: "lg", variant: "outline" })}>See plans</Link>
          </div>
        ) : (
          <>
            {profile.resume_filename && (
              <details className="rounded-2xl border border-zinc-100 bg-card px-5 py-4 mb-4">
                <summary className="cursor-pointer break-words">
                  {profile.resume_filename}
                  <span className="text-sm text-zinc-500 ml-3">{uploadSuccess ? "Saved" : "In use"}</span>
                </summary>
                {resumeText && (
                  <p className="mt-4 max-h-60 overflow-y-auto text-sm text-zinc-500 leading-relaxed whitespace-pre-wrap break-words">
                    {resumeText}
                  </p>
                )}
              </details>
            )}

            {uploadError && <p role="alert" className="text-sm text-destructive mb-4">{uploadError}</p>}

            <div
              className={cn(
                "border border-dashed rounded-[2rem] px-6 py-12 text-center transition-colors",
                dragOver ? "border-primary bg-card" : "border-zinc-200 bg-zinc-50"
              )}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <Button
                size="lg"
                variant={profile.resume_filename ? "outline" : "default"}
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? "Reading your resume" : profile.resume_filename ? "Replace resume" : "Choose a file"}
              </Button>
              <p className="text-sm text-zinc-500 mt-4">Or drop it here. PDF or TXT, up to 2MB.</p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt"
              aria-label="Resume file"
              className="hidden"
              onChange={handleFileChange}
            />
          </>
        )}
      </section>
    </main>
  );
}
