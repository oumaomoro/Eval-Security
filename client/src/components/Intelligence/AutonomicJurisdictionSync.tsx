import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Globe, ShieldCheck, Zap, Activity } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface SyncData {
  overallHealth: number;
  activeRegions: Array<{ region: string; status: string; drift: number }>;
  recentShifts: Array<{ time: string; law: string; resolution: string }>;
}

export function AutonomicJurisdictionSync() {
  const { data: syncData, isLoading } = useQuery<SyncData>({
    queryKey: ['/api/regulatory-alerts/live'],
    refetchInterval: 30000,
  });

  if (isLoading) return <div className="animate-pulse bg-slate-900 rounded-2xl h-48"></div>;

  return (
    <Card className="bg-slate-950 border-slate-800 shadow-2xl relative overflow-hidden group">
      <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
      <div className="absolute -right-10 -top-10 w-32 h-32 bg-primary/20 rounded-full blur-3xl group-hover:bg-primary/30 transition-colors" />
      
      <CardHeader className="border-b border-primary/20 bg-slate-950/50 backdrop-blur z-10 relative">
        <div className="flex justify-between items-center">
          <CardTitle className="text-sm font-black text-slate-100 uppercase flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary" />
            Regulatory Standards Status
          </CardTitle>
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
            <Activity className="w-3 h-3 mr-1" /> SYNCED
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <div>
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Standards Coverage</p>
                <div className="text-4xl font-mono font-black text-slate-100 flex items-baseline gap-1 mt-1">
                  {syncData?.overallHealth ?? 100} <span className="text-sm text-primary">%</span>
                </div>
              </div>
              <ShieldCheck className="w-8 h-8 text-primary/50" />
            </div>
            
            <div className="space-y-3 pt-2">
              {syncData?.activeRegions.map((region, i) => (
                <div key={i} className="flex justify-between items-center text-xs">
                  <span className="text-slate-300 font-medium">{region.region}</span>
                  <div className="flex items-center gap-2">
                    {region.drift > 0 ? (
                      <span className="text-[10px] text-amber-500">{region.drift} Pending Check(s)</span>
                    ) : (
                      <span className="text-[10px] text-emerald-500 flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> Verified</span>
                    )}
                    <div className={`w-2 h-2 rounded-full ${region.drift > 0 ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-wider flex items-center gap-1 mb-2">
                <Zap className="w-3 h-3 text-cyan-500" /> Recent Regulatory Checks
              </p>
              <div className="space-y-2">
                {syncData?.recentShifts.map((shift, i) => (
                  <div key={i} className="bg-slate-950 p-2 rounded border border-cyan-500/20 text-xs">
                    <p className="text-cyan-500 font-mono mb-1">{shift.law}</p>
                    <p className="text-slate-400 font-bold">{shift.resolution}</p>
                  </div>
                ))}
                {!syncData?.recentShifts.length && (
                  <p className="text-xs text-slate-500 italic mt-4 text-center">No recent regulatory alerts logged in workspace.</p>
                )}
              </div>
            </div>
            <p className="text-[9px] text-slate-500 mt-4 leading-tight">
              Evaluates uploaded contracts against configured KDPA 2019, CBK, GDPR, and ISO 27001 rulesets.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
