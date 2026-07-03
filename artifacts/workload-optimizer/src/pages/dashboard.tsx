import { Layout } from "@/components/layout";
import { 
  useGetWorkloadSummary, 
  useGetWorkloadSchedule, 
  useGetPriorityBreakdown, 
  useGetCategoryBreakdown, 
  useGetRecommendations 
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, AlertCircle, Info, AlertTriangle, Briefcase, Clock, CalendarDays, BarChart3 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetWorkloadSummary();
  const { data: schedule, isLoading: loadingSchedule } = useGetWorkloadSchedule();
  const { data: priorities, isLoading: loadingPriorities } = useGetPriorityBreakdown();
  const { data: categories, isLoading: loadingCategories } = useGetCategoryBreakdown();
  const { data: recommendations, isLoading: loadingRecs } = useGetRecommendations();

  if (loadingSummary || loadingSchedule || loadingPriorities || loadingCategories || loadingRecs) {
    return (
      <Layout>
        <div className="flex h-[80vh] items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary/60" />
        </div>
      </Layout>
    );
  }

  const chartData = schedule?.slice(0, 7).map(s => ({
    name: s.date.split("-").slice(1).join("/"),
    scheduled: s.scheduledHours,
    capacity: s.capacityHours,
    isOverloaded: s.isOverloaded
  }));

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground">Command Center</h1>
          <p className="text-muted-foreground mt-2 text-lg">Your workload at a glance. Breathe. It's manageable.</p>
        </div>

        {recommendations && recommendations.length > 0 && (
          <div className="space-y-4">
            {recommendations.map(rec => (
              <Alert 
                key={rec.id} 
                variant={rec.severity === 'critical' ? 'destructive' : 'default'} 
                className={`border-l-4 ${
                  rec.severity === 'warning' 
                    ? 'border-l-amber-500 border-amber-500/20 bg-amber-500/10 text-amber-900 dark:text-amber-200' 
                    : rec.severity === 'info' 
                      ? 'border-l-blue-500 border-blue-500/20 bg-blue-500/10 text-blue-900 dark:text-blue-200'
                      : ''
                }`}
              >
                {rec.severity === 'critical' && <AlertCircle className="h-5 w-5" />}
                {rec.severity === 'warning' && <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />}
                {rec.severity === 'info' && <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />}
                <AlertTitle className="capitalize font-semibold tracking-wide">{rec.severity} Insight</AlertTitle>
                <AlertDescription className="text-sm mt-1 opacity-90">{rec.message}</AlertDescription>
              </Alert>
            ))}
          </div>
        )}

        {summary && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-card shadow-sm hover:shadow-md transition-shadow border-primary/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Open Tasks</CardTitle>
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <Briefcase className="h-4 w-4 text-primary" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground">{summary.totalOpenTasks}</div>
                <p className="text-sm text-muted-foreground mt-1 font-medium">{summary.totalOpenHours} hours estimated</p>
              </CardContent>
            </Card>
            <Card className="bg-card shadow-sm hover:shadow-md transition-shadow border-destructive/20">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Overdue</CardTitle>
                <div className="h-8 w-8 rounded-full bg-destructive/10 flex items-center justify-center">
                  <AlertCircle className="h-4 w-4 text-destructive" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-destructive">{summary.overdueCount}</div>
                <p className="text-sm text-muted-foreground mt-1 font-medium">tasks need attention</p>
              </CardContent>
            </Card>
            <Card className="bg-card shadow-sm hover:shadow-md transition-shadow border-chart-2/20">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
                <div className="h-8 w-8 rounded-full bg-chart-2/10 flex items-center justify-center">
                  <Clock className="h-4 w-4 text-chart-2" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-chart-2">{summary.completedThisWeek}</div>
                <p className="text-sm text-muted-foreground mt-1 font-medium">tasks done this week</p>
              </CardContent>
            </Card>
            <Card className="bg-card shadow-sm hover:shadow-md transition-shadow border-primary/20">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Completion Rate</CardTitle>
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <BarChart3 className="h-4 w-4 text-primary" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground">{Math.round(summary.completionRate)}%</div>
                <Progress value={summary.completionRate} className="mt-3 h-2 bg-primary/10" />
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-7">
          <Card className="md:col-span-4 shadow-sm border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-primary" />
                7-Day Outlook
              </CardTitle>
              <CardDescription>Scheduled hours vs available capacity</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[250px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }} />
                    <Tooltip 
                      cursor={{ fill: 'var(--color-muted)', opacity: 0.2 }}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                    <Bar dataKey="scheduled" radius={[4, 4, 0, 0]} maxBarSize={40}>
                      {chartData?.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.isOverloaded ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="md:col-span-3 space-y-6">
            {priorities && (
              <Card className="shadow-sm border-border/50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Priority Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {priorities.map(p => (
                      <div key={p.priority} className="flex items-center">
                        <div className={`w-2 h-2 rounded-full mr-3 ${
                          p.priority === 'urgent' ? 'bg-red-500' : 
                          p.priority === 'high' ? 'bg-orange-500' : 
                          p.priority === 'medium' ? 'bg-blue-500' : 'bg-gray-400'
                        }`} />
                        <span className="capitalize font-medium flex-1">{p.priority}</span>
                        <div className="text-right">
                          <span className="text-sm font-semibold">{p.taskCount}</span>
                          <span className="text-xs text-muted-foreground ml-1">tasks</span>
                        </div>
                        <div className="text-right w-16">
                          <span className="text-sm font-semibold">{p.totalHours}</span>
                          <span className="text-xs text-muted-foreground ml-1">h</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {categories && categories.length > 0 && (
              <Card className="shadow-sm border-border/50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Top Categories</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {categories.slice(0, 4).map(c => (
                      <div key={c.category} className="flex items-center justify-between">
                        <span className="font-medium text-sm truncate max-w-[120px]">{c.category}</span>
                        <div className="flex-1 mx-4 h-2 bg-muted rounded-full overflow-hidden">
                          <div className="h-full bg-chart-1 rounded-full" style={{ width: `${Math.min(100, (c.totalHours / (summary?.totalOpenHours || 1)) * 100)}%` }} />
                        </div>
                        <span className="text-sm font-medium w-12 text-right">{c.totalHours}h</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
