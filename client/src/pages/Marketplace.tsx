import { Layout } from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ShoppingBag,
  ShieldCheck,
  Zap,
  Package,
  Briefcase,
  HeartPulse,
  Star,
  Loader2,
  ExternalLink,
  Cloud,
  CheckCircle2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { getApiUrl } from "@/lib/api-config";
import { Link } from "wouter";

const STANDARDS = [
  {
    id: 1,
    name: "CBK Cybersecurity Framework",
    description: "Central Bank of Kenya IT & Cybersecurity guidelines for regulated financial institutions.",
    category: "Financial Services",
    price: "Included",
    icon: <Briefcase className="w-8 h-8 text-blue-500" />,
    tags: ["CBK", "Banking", "Kenya"]
  },
  {
    id: 2,
    name: "KDPA 2019 & Healthcare Privacy",
    description: "Kenya Data Protection Act §25/§43/§48, POPIA, and HIPAA alignment rulesets.",
    category: "Privacy & Data Protection",
    price: "Included",
    icon: <HeartPulse className="w-8 h-8 text-rose-500" />,
    tags: ["KDPA", "POPIA", "ODPC"]
  },
  {
    id: 3,
    name: "ISO 27001 & GDPR Baseline",
    description: "ISO/IEC 27001:2022 Annex A supplier security controls and GDPR Article 28 DPA checks.",
    category: "Information Security",
    price: "Included",
    icon: <Zap className="w-8 h-8 text-amber-500" />,
    tags: ["ISO 27001", "GDPR", "Annex A"]
  }
];

export default function Marketplace() {
  const { toast } = useToast();

  const { data: listings, isLoading: listingsLoading } = useQuery<any[]>({
    queryKey: ["/api/marketplace/listings"],
    queryFn: async () => {
      const res = await fetch(getApiUrl("/api/marketplace/listings"), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch listings");
      return res.json();
    }
  });

  const { data: partners } = useQuery<any[]>({
    queryKey: ["/api/partners"],
    queryFn: async () => {
      const res = await fetch(getApiUrl("/api/partners"), { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    }
  });

  const purchaseMutation = useMutation({
    mutationFn: async (listingId: number) => {
      const res = await fetch(getApiUrl("/api/marketplace/purchase"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId }),
      });
      if (!res.ok) throw new Error("Purchase failed");
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Clause Added",
        description: "The template has been added to your Clause Library.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/clauses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clause-library"] });
    },
    onError: (err: any) => {
      toast({
        title: "Purchase Notice",
        description: err.message || "Unable to complete checkout for this item.",
        variant: "destructive"
      });
    }
  });

  const trackPartnerClick = (partnerId: string) => {
    if (typeof window !== "undefined" && (window as any).gtag) {
      (window as any).gtag("event", "affiliate_click", { partner: partnerId, placement: "marketplace" });
    }
  };

  return (
    <Layout>
      <div className="flex flex-col gap-8 pb-12">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-primary font-black uppercase tracking-[0.2em] text-[10px]">
              <Package className="w-3 h-3" /> Compliance Packs & Verified Partners
            </div>
            <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">
              Governance <span className="text-primary italic">Marketplace</span>
            </h1>
          </div>
          <div className="flex gap-3">
            <Link href="/clauses">
              <Button className="bg-primary/10 border-primary/20 text-primary hover:bg-primary/20 rounded-xl font-black uppercase text-xs h-10 px-6 gap-2">
                Open Clause Library
              </Button>
            </Link>
          </div>
        </header>

        <Tabs defaultValue="partners" className="w-full">
          <TabsList className="bg-slate-900/50 border border-slate-800 p-1 h-14 rounded-2xl mb-8">
            <TabsTrigger value="partners" className="rounded-xl px-8 font-black uppercase tracking-tighter italic h-full data-[state=active]:bg-primary data-[state=active]:text-slate-950">
              Verified Partners
            </TabsTrigger>
            <TabsTrigger value="standards" className="rounded-xl px-8 font-black uppercase tracking-tighter italic h-full data-[state=active]:bg-primary data-[state=active]:text-slate-950">
              Compliance Frameworks
            </TabsTrigger>
            <TabsTrigger value="clauses" className="rounded-xl px-8 font-black uppercase tracking-tighter italic h-full data-[state=active]:bg-primary data-[state=active]:text-slate-950">
              Clause Packs
            </TabsTrigger>
          </TabsList>

          {/* Verified Technology Partners (Cloudways + ESET ready) */}
          <TabsContent value="partners" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {(partners && partners.length > 0 ? partners : [
                {
                  id: "cloudways",
                  name: "Cloudways Managed Cloud Hosting",
                  category: "Cloud Infrastructure",
                  tagline: "Managed cloud servers without multi-year lock-in or surprise enterprise markups",
                  description: "Deploy managed workloads across AWS, Google Cloud, or DigitalOcean with predictable monthly billing, automated backups, and built-in firewall controls.",
                  benefits: [
                    "Transparent pay-as-you-go cloud hosting",
                    "Automated backups & server-level security patching",
                    "Supports cleaner vendor exit & multi-cloud flexibility"
                  ],
                  active: true,
                  redirectPath: "/go/cloudways"
                }
              ]).map((partner: any) => (
                <Card key={partner.id} className="bg-slate-900/50 border-slate-800 rounded-3xl overflow-hidden flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[9px] uppercase font-black">
                        {partner.category}
                      </Badge>
                      <Badge variant="outline" className="text-[9px] uppercase border-slate-700 text-slate-400">
                        {partner.active ? "Verified Partner" : "Onboarding Soon"}
                      </Badge>
                    </div>
                    <CardTitle className="text-white font-black italic uppercase tracking-tight mt-4 flex items-center gap-2">
                      <Cloud className="w-5 h-5 text-primary" />
                      {partner.name}
                    </CardTitle>
                    <CardDescription className="text-slate-400 text-xs">{partner.tagline}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-xs text-slate-300 leading-relaxed">{partner.description}</p>
                    <ul className="space-y-1.5">
                      {(partner.benefits || []).map((b: string, i: number) => (
                        <li key={i} className="flex items-center gap-2 text-xs text-slate-400">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter className="bg-slate-950/50 border-t border-slate-800 flex items-center justify-between gap-4">
                    <span className="text-[10px] text-slate-500">
                      Partner Disclosure: Referral fee may apply at no extra cost.
                    </span>
                    {partner.active ? (
                      <Button asChild className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl font-black uppercase text-xs h-10 px-5 shrink-0">
                        <a
                          href={getApiUrl(`${partner.redirectPath}?src=marketplace`)}
                          target="_blank"
                          rel="sponsored noopener noreferrer"
                          onClick={() => trackPartnerClick(partner.id)}
                        >
                          Explore {partner.id === "cloudways" ? "Cloudways" : partner.name}
                          <ExternalLink className="w-3.5 h-3.5 ml-2" />
                        </a>
                      </Button>
                    ) : (
                      <Button disabled variant="outline" className="rounded-xl text-xs h-10 px-5 shrink-0">
                        Link Pending
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="standards">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {STANDARDS.map((pb) => (
                <Card key={pb.id} className="bg-slate-900/40 border-slate-800 rounded-3xl overflow-hidden group">
                  <CardHeader>
                    <div className="mb-4 text-primary">{pb.icon}</div>
                    <CardTitle className="text-white font-black italic uppercase tracking-tight">{pb.name}</CardTitle>
                    <CardDescription className="text-slate-500 font-bold text-xs uppercase">{pb.category}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-slate-400 font-medium mb-4">{pb.description}</p>
                    <div className="flex gap-2">
                      {pb.tags.map(t => <Badge key={t} variant="outline" className="text-[8px] uppercase">{t}</Badge>)}
                    </div>
                  </CardContent>
                  <CardFooter className="bg-slate-950/40 border-t border-slate-800 flex justify-between">
                    <span className="text-white font-black uppercase italic text-sm">{pb.price}</span>
                    <Link href="/compliance">
                      <Button className="rounded-xl font-black uppercase text-xs h-9 px-4">Open Audit</Button>
                    </Link>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="clauses">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {listingsLoading ? (
                <div className="col-span-full py-20 flex justify-center"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>
              ) : !listings || listings.length === 0 ? (
                <Card className="col-span-full bg-slate-900/40 border-slate-800 p-8 text-center rounded-3xl">
                  <p className="text-sm text-slate-400">Built-in statutory clauses are already loaded in your Clause Library.</p>
                </Card>
              ) : (
                listings?.map((listing) => (
                  <Card key={listing.id} className="bg-slate-900/40 border-slate-800 rounded-3xl overflow-hidden group hover:border-primary/40 transition-colors">
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <Badge className="bg-primary/10 text-primary border-primary/20 text-[9px] uppercase font-black">{listing.category}</Badge>
                        <div className="flex items-center gap-1 text-yellow-500">
                          <Star className="w-3 h-3 fill-current" />
                          <span className="text-[10px] font-black">Verified</span>
                        </div>
                      </div>
                      <CardTitle className="text-white font-black italic uppercase tracking-tight mt-4">{listing.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-xs text-slate-400 font-medium line-clamp-3">{listing.description || "Pre-vetted statutory contract clause template."}</p>
                      <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="text-white font-black text-xs">Paystack & PayPal Protected Checkout</p>
                        </div>
                        <ShieldCheck className="w-5 h-5 text-emerald-500" />
                      </div>
                    </CardContent>
                    <CardFooter className="bg-slate-950/40 border-t border-slate-800 flex justify-between items-center">
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black text-slate-500 font-semibold">Price</span>
                        <span className="text-lg font-black text-primary italic tracking-tighter">${listing.price}</span>
                      </div>
                      <Button
                        onClick={() => purchaseMutation.mutate(listing.id)}
                        disabled={purchaseMutation.isPending}
                        className="bg-primary text-slate-950 rounded-xl font-black uppercase text-xs h-10 px-6 hover:bg-white transition-colors"
                      >
                        {purchaseMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingBag className="w-4 h-4 mr-2" />}
                        Add to Library
                      </Button>
                    </CardFooter>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
