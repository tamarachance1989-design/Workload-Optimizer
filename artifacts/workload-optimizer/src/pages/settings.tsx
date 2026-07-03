import { Layout } from "@/components/layout";
import { useListCapacity, useUpdateCapacity, getListCapacityQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Settings2, CalendarDays } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Slider } from "@/components/ui/slider";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function Settings() {
  const { data: capacities, isLoading } = useListCapacity();
  const updateMutation = useUpdateCapacity();
  const queryClient = useQueryClient();

  const handleUpdate = (weekday: number, hours: number) => {
    updateMutation.mutate({ data: { weekday, hours } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCapacityQueryKey() });
      }
    });
  };

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-3xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Settings2 className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Capacity</h1>
            <p className="text-muted-foreground mt-1 text-lg">Define your boundaries to prevent burnout.</p>
          </div>
        </div>

        <Card className="border-border/60 shadow-sm overflow-hidden">
          <CardHeader className="bg-muted/30 border-b border-border/40 pb-6">
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              Weekly Schedule
            </CardTitle>
            <CardDescription className="text-sm">
              Set how many hours you can realistically dedicate to tasks each day. 
              Be honest with yourself—leave room for breaks and unexpected issues.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center p-12"><Loader2 className="animate-spin h-8 w-8 text-primary/60" /></div>
            ) : (
              <div className="divide-y divide-border/40">
                {capacities?.map(cap => {
                  const isWeekend = cap.weekday === 0 || cap.weekday === 6;
                  return (
                    <div key={cap.weekday} className={`p-6 transition-colors hover:bg-muted/20 ${isWeekend ? 'bg-muted/5' : ''}`}>
                      <div className="grid grid-cols-12 gap-6 items-center">
                        <div className="col-span-12 sm:col-span-3">
                          <span className={`font-semibold text-lg ${isWeekend ? 'text-muted-foreground' : 'text-foreground'}`}>
                            {WEEKDAYS[cap.weekday]}
                          </span>
                        </div>
                        <div className="col-span-12 sm:col-span-7 flex items-center gap-4">
                          <Slider 
                            defaultValue={[cap.hours]} 
                            max={12} 
                            step={0.5} 
                            onValueCommit={(val) => handleUpdate(cap.weekday, val[0])}
                            className="flex-1 [&_[role=slider]]:h-5 [&_[role=slider]]:w-5 [&_[role=slider]]:border-primary [&_[role=slider]]:border-2"
                          />
                        </div>
                        <div className="col-span-12 sm:col-span-2 text-left sm:text-right">
                          <div className="inline-flex items-center justify-center bg-primary/10 text-primary font-bold rounded-lg px-3 py-1.5 min-w-[4rem]">
                            {cap.hours} <span className="text-xs ml-1 opacity-70">hrs</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
