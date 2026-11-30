import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { useContracts, useCreateContract, useUploadContractFile } from "@/hooks/use-contracts";
import { useClients } from "@/hooks/use-clients";
import { useWorkspace } from "@/hooks/use-workspace";
import { Link } from "wouter";
import { StatusBadge } from "@/components/StatusBadge";
import { Plus, Search, UploadCloud, Loader2, FileText, Files, AlertTriangle, CheckCircle, Shield } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { InsertContract } from "@shared/schema";
import { EmptyState } from "@/components/ui/empty-state";
import { SEO } from "@/components/SEO";
import { getApiUrl } from "@/lib/api-config";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";

/** Risk score badge - colour coded */
function RiskBadge({ score }: { score?: number }) {
  if (score === undefined || score === null) return <span className="text-xs text-slate-400">—</span>;
  const pct = Math.min(100, Math.max(0, Number(score)));
  const cls =
    pct >= 70
      ? "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800"
      : pct >= 40
      ? "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
      : "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800";
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${cls}`}>
      {pct >= 70 ? <AlertTriangle className="w-3 h-3" /> : pct >= 40 ? <Shield className="w-3 h-3" /> : <CheckCircle className="w-3 h-3" />}
      {pct}
    </span>
  );
}

/** Compliance grade badge */
function GradeBadge({ grade }: { grade?: string }) {
  if (!grade) return null;
  const g = grade.trim().toUpperCase();
  const cls =
    g === "A"
      ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
      : g === "B"
      ? "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
      : g === "C"
      ? "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
      : "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${cls}`}>
      {g}
    </span>
  );
}

export default function Contracts() {
  const [search, setSearch] = useState("");
  const { data: contracts, isLoading } = useContracts();

  const filteredContracts = useMemo(() => {
    return contracts?.filter(
      (c) =>
        c.vendorName.toLowerCase().includes(search.toLowerCase()) ||
        c.category.toLowerCase().includes(search.toLowerCase())
    );
  }, [contracts, search]);

  return (
    <Layout
      header={
        <div className="flex items-center justify-between w-full">
          <SEO
            title="Contract Inventory"
            description="Manage and analyze your master service agreements and vendor contracts with AI-powered precision."
          />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Contracts & DPAs</h1>
            <p className="text-sm text-muted-foreground">
              Manage and analyze your enterprise agreements with Intelligence-powered precision.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search vendor or category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 w-64 h-10 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
              />
            </div>
            <BulkUploadDialog />
            <CreateContractDialog />
          </div>
        </div>
      }
    >
      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary/50" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-card border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
                    <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-400">Vendor</th>
                    <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-400">Category</th>
                    <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-400 text-center">Risk</th>
                    <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-400 text-center">Grade</th>
                    <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-400 text-right">Annual Cost</th>
                    <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-400 text-center">Renewal</th>
                    <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-400">Status</th>
                    <th className="px-6 py-4 font-semibold text-slate-600 dark:text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {filteredContracts?.map((contract) => {
                    const ia = contract.intelligenceAnalysis as any;
                    return (
                      <tr
                        key={contract.id}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40 transition-colors group"
                      >
                        <td className="px-6 py-4">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{contract.vendorName}</div>
                          <div className="text-xs text-slate-500 truncate max-w-[180px]">{contract.productService}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider border border-slate-200 dark:border-slate-700">
                            {contract.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <RiskBadge score={ia?.riskScore} />
                        </td>
                        <td className="px-6 py-4 text-center">
                          <GradeBadge grade={ia?.complianceGrade} />
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-slate-900 dark:text-slate-100">
                          ${contract.annualCost?.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-center text-slate-600 dark:text-slate-400 font-mono text-xs">
                          {contract.renewalDate ?? "—"}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={contract.status || "active"} />
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link href={`/contracts/${contract.id}`}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-primary hover:text-primary hover:bg-primary/5"
                            >
                              Details
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {(!filteredContracts || filteredContracts.length === 0) && (
              <div className="py-12 border-t border-slate-100 dark:border-slate-800">
                <EmptyState
                  icon={FileText}
                  title="No Contracts Found"
                  description="Start by adding your first vendor contract or MSA for automated AI intelligence analysis."
                />
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}

/* ─── Single-contract upload dialog ─────────────────────────────────────────── */
function CreateContractDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const { mutateAsync: uploadFile, isPending: isUploading } = useUploadContractFile();
  const { mutate: createContract, isPending: isCreating } = useCreateContract();
  const { data: clients } = useClients();
  const { activeWorkspaceId } = useWorkspace();
  const { register, handleSubmit } = useForm<InsertContract>();
  const { toast } = useToast();

  const onSubmit = async (data: InsertContract) => {
    try {
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        if (activeWorkspaceId) formData.append("workspaceId", String(activeWorkspaceId));
        if (data.vendorName) formData.append("vendorName", data.vendorName);
        if (data.productService) formData.append("productService", data.productService);
        if (data.category) formData.append("category", data.category);
        if (data.annualCost) formData.append("annualCost", String(data.annualCost));
        if (data.contractStartDate) formData.append("contractStartDate", String(data.contractStartDate));
        if (data.renewalDate) formData.append("renewalDate", String(data.renewalDate));
        if (data.contractTermMonths) formData.append("contractTermMonths", String(data.contractTermMonths));
        // Pass clientId if we have one — backend will auto-provision if missing
        const defaultClientId = clients && clients.length > 0 ? clients[0].id : undefined;
        if (defaultClientId) formData.append("clientId", String(defaultClientId));

        toast({ title: "Analyzing Contract", description: "AI is extracting compliance insights, risk flags, and savings opportunities…" });
        await uploadFile(formData);
        setIsOpen(false);
        toast({ title: "✅ Contract Analyzed", description: "AI analysis complete. Check the contract details for insights." });
        return;
      }

      // Manual entry (no file) — backend auto-provisions clientId if needed
      const defaultClientId = clients && clients.length > 0 ? clients[0].id : 1;

      createContract(
        {
          ...data,
          fileUrl: "",
          clientId: defaultClientId,
          workspaceId: activeWorkspaceId || undefined,
          annualCost: Number(data.annualCost),
          contractTermMonths: Number(data.contractTermMonths),
        },
        {
          onSuccess: () => {
            setIsOpen(false);
            toast({ title: "Contract Added", description: "Contract registered. Upload a PDF to trigger AI analysis." });
          },
          onError: (err: any) => {
            toast({ title: "Submission Failed", description: err.message || "Failed to process contract", variant: "destructive" });
          },
        }
      );
    } catch (e: any) {
      toast({ title: "Unexpected Error", description: e.message || "An error occurred during upload.", variant: "destructive" });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="bg-primary hover:bg-primary/90 text-white shadow-sm ring-1 ring-primary/20">
          <Plus className="w-4 h-4 mr-2" />
          Add Contract
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 sm:max-w-xl p-0 overflow-hidden rounded-xl">
        <DialogHeader className="p-6 border-b border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900/10">
          <DialogTitle className="text-xl font-bold tracking-tight">Add New Contract</DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">Upload a PDF for instant AI analysis, or enter details manually.</p>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Vendor Name</label>
              <Input {...register("vendorName", { required: true })} placeholder="e.g. Amazon Web Services" className="h-10 border-slate-200 dark:border-slate-800" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Product / Service</label>
              <Input {...register("productService", { required: true })} placeholder="e.g. Infrastructure Hosting" className="h-10 border-slate-200 dark:border-slate-800" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Category</label>
              <select {...register("category", { required: true })} className="w-full h-10 px-3 rounded-md border border-slate-200 dark:border-slate-800 bg-background text-sm focus:ring-2 focus:ring-primary/20 focus:outline-none transition-shadow">
                <option value="software">Software</option>
                <option value="hardware">Hardware</option>
                <option value="services">Services</option>
                <option value="security">Security</option>
                <option value="cloud">Cloud Infrastructure</option>
                <option value="network_security">Network Security</option>
                <option value="endpoint_protection">Endpoint Protection</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Annual Cost (USD)</label>
              <Input type="number" {...register("annualCost")} placeholder="0.00" className="h-10 border-slate-200 dark:border-slate-800" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Effective Date</label>
              <Input type="date" {...register("contractStartDate")} className="h-10 border-slate-200 dark:border-slate-800" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Renewal Date</label>
              <Input type="date" {...register("renewalDate")} className="h-10 border-slate-200 dark:border-slate-800" />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Contract Document (PDF)</label>
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-all cursor-pointer relative group">
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="absolute inset-0 opacity-0 cursor-pointer z-10"
              />
              <div className="flex flex-col items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {file ? file.name : "Drop PDF / DOCX here or click to browse"}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    AI will extract KDPA, CBK & GDPR compliance findings automatically
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-900 -mx-6 -mb-6 p-6 bg-slate-50/30 dark:bg-slate-900/10">
            <Button variant="ghost" type="button" onClick={() => setIsOpen(false)} className="h-10 font-medium">Cancel</Button>
            <Button type="submit" disabled={isUploading || isCreating} className="h-10 px-6 font-semibold bg-primary text-white hover:bg-primary/90 shadow-sm">
              {(isUploading || isCreating) ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Analyzing…</>
              ) : (
                file ? "Upload & Analyze" : "Save Contract"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Bulk upload dialog ─────────────────────────────────────────────────────── */
function BulkUploadDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [files, setFiles] = useState<FileList | null>(null);
  const [results, setResults] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();
  const { activeWorkspaceId } = useWorkspace();
  const queryClient = useQueryClient();

  const handleBulkUpload = async () => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setResults([]);
    try {
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append("files", files[i]);
      }
      if (activeWorkspaceId) formData.append("workspaceId", String(activeWorkspaceId));

      const res = await fetch(getApiUrl("/api/contracts/bulk-upload"), {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Bulk upload failed");

      const rows = data.contracts || data.results || [];
      setResults(rows);
      queryClient.invalidateQueries({ queryKey: [api.contracts.list.path] });
      toast({
        title: `✅ Bulk Upload Complete`,
        description: `${data.summary?.accepted ?? rows.filter((r: any) => r.status === "completed").length} contracts analyzed successfully.`,
      });
    } catch (e: any) {
      toast({ title: "Bulk Upload Failed", description: e.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="border-slate-200 dark:border-slate-800">
          <Files className="w-4 h-4 mr-2" />
          Bulk Upload
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 sm:max-w-2xl p-0 overflow-hidden rounded-xl">
        <DialogHeader className="p-6 border-b border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900/10">
          <DialogTitle className="text-xl font-bold tracking-tight">Bulk Contract Ingestion</DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">Upload up to 20 contracts at once. AI analyzes each for KDPA, CBK & risk exposure simultaneously.</p>
        </DialogHeader>
        <div className="p-6 space-y-5">
          <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center relative group hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-all cursor-pointer">
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              multiple
              onChange={(e) => { setFiles(e.target.files); setResults([]); }}
              className="absolute inset-0 opacity-0 cursor-pointer z-10"
            />
            <div className="flex flex-col items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                <Files className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {files && files.length > 0 ? `${files.length} file${files.length > 1 ? "s" : ""} selected` : "Drop PDFs / DOCXs here or click to browse"}
                </p>
                <p className="text-xs text-slate-500 mt-1">Maximum 20 contracts per batch</p>
              </div>
            </div>
          </div>

          {results.length > 0 && (
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="bg-slate-50 dark:bg-slate-900/50 px-4 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                Analysis Results
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
                {results.map((r: any, i: number) => (
                  <div key={i} className="px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{r.vendorName || r.filename}</p>
                      <p className="text-xs text-slate-500 truncate">{r.filename}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {r.riskScore !== undefined && <RiskBadge score={r.riskScore} />}
                      {r.complianceGrade && <GradeBadge grade={r.complianceGrade} />}
                      <span className={`text-xs font-medium ${r.status === "completed" ? "text-emerald-600" : r.status === "failed" ? "text-red-500" : "text-amber-500"}`}>
                        {r.status === "completed" ? "✓" : r.status === "failed" ? "✗" : "…"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-900">
            <Button variant="ghost" onClick={() => setIsOpen(false)}>Close</Button>
            <Button
              onClick={handleBulkUpload}
              disabled={isUploading || !files || files.length === 0}
              className="bg-primary hover:bg-primary/90 text-white"
            >
              {isUploading ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Analyzing {files?.length} contracts…</>
              ) : (
                `Analyze ${files?.length ?? 0} Contract${(files?.length ?? 0) !== 1 ? "s" : ""}`
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
