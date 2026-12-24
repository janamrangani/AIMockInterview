"use client";
// app/profile/page.tsx
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { Upload, FileText, CheckCircle2, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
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

function PlanBadge({ plan }: { plan: string }) {
  if (plan === "admin") return <Badge className="bg-foreground text-background border-foreground">Admin</Badge>;
  if (plan === "pack") return <Badge className="bg-emerald-50 text-emerald-600 border-emerald-100">Pack</Badge>;
  return <Badge variant="outline" className="text-zinc-500">Free</Badge>;
}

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
      const data = await res.json();
      setProfile(data);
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
      <main className="w-full max-w-2xl mx-auto px-6 py-12">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-zinc-50 animate-pulse" />
          ))}
        </div>
      </main>
    );
  }

  if (!profile) return null;

  const memberSince = new Date(profile.member_since).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <main className="w-full max-w-2xl mx-auto px-6 py-12">
      <p className="text-xs font-medium uppercase tracking-widest text-zinc-400 mb-2">Account</p>
      <h1 className="text-4xl font-bold tracking-tight mb-10">Profile</h1>

      {/* User details */}
      <div className="rounded-2xl border border-zinc-100 bg-white p-6 mb-4">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center flex-shrink-0">
            <User className="w-5 h-5 text-zinc-600" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">{profile.email}</p>
            <p className="text-xs text-zinc-500">Member since {memberSince}</p>
          </div>
        </div>
        <div className="flex items-center justify-between text-sm border-t border-zinc-100 pt-4">
          <div className="flex items-center gap-2">
            <span className="text-zinc-500">Plan</span>
            <PlanBadge plan={profile.plan} />
          </div>
          <span className="text-zinc-500">{profile.session_count} interview{profile.session_count !== 1 ? "s" : ""} completed</span>
        </div>
      </div>

      {/* Resume upload — paid plans only */}
      {profile.plan === "free" ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 px-8 py-10 text-center">
          <p className="text-sm font-medium mb-1">Resume upload is a paid feature</p>
          <p className="text-xs text-zinc-500 mb-4">Upgrade to Pack to upload your resume and get questions tailored to your experience.</p>
          <Link href="/pricing" className={buttonVariants({ size: "sm", variant: "outline" })}>
            View plans →
          </Link>
        </div>
      ) : (
      <div className="rounded-2xl border border-zinc-100 bg-white p-6">
        <h2 className="font-semibold text-base mb-1">Resume</h2>
        <p className="text-xs text-zinc-500 mb-4">
          Upload your resume and we'll tailor behavioral questions to your actual experience.
        </p>

        {(profile.resume_filename) && (
          <div className="mb-4">
            <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2">
              <FileText className="w-4 h-4 flex-shrink-0" />
              <span className="truncate font-medium">{profile.resume_filename}</span>
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 ml-auto" />
            </div>
            {(extractedText ?? profile.resume_text) && (
              <textarea
                readOnly
                value={extractedText ?? profile.resume_text ?? ""}
                className="w-full h-32 mt-2 rounded-lg border border-zinc-100 bg-zinc-50 px-3 py-2 text-xs text-zinc-500 resize-none focus:outline-none"
              />
            )}
          </div>
        )}

        {uploadError && (
          <p className="text-xs text-red-600 mb-3">{uploadError}</p>
        )}

        <div
          className={`border border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
            dragOver ? "border-foreground/40 bg-zinc-50" : "border-zinc-200 hover:bg-zinc-50"
          }`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <Upload className="w-6 h-6 mx-auto mb-2 text-zinc-500" />
          <p className="text-sm font-medium mb-1">
            {uploading ? "Processing…" : "Drop your resume here or click to browse"}
          </p>
          <p className="text-xs text-zinc-500">PDF or TXT · Max 2MB</p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>
      )}
    </main>
  );
}
