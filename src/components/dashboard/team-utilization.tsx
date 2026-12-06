'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TeamHealthMetric } from '@/types';

interface TeamUtilizationProps {
  data: TeamHealthMetric[];
}

const COLORS = ['#0c8ce9', '#7cc4ff', '#36a6ff', '#bae0ff', '#e0efff'];

export function TeamUtilization({ data }: TeamUtilizationProps) {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-muted-foreground">
        <p>No team data available</p>
      </div>
    );
  }

  const chartData = data.map((team, index) => ({
    name: team.teamName,
    utilization: team.utilization,
    overallocated: team.overallocatedCount,
    risks: team.openRisks,
    color: COLORS[index % COLORS.length],
  }));

  return (
    <div className="space-y-6">
      {/* Utilization Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
            <YAxis type="category" dataKey="name" width={120} />
            <Tooltip
              formatter={(value: number) => [`${value}%`, 'Utilization']}
              labelFormatter={(label) => label}
            />
            <Bar dataKey="utilization" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Team Summary Table */}
      <div className="space-y-3">
        <h4 className="font-medium text-sm text-muted-foreground">Team Details</h4>
        <div className="rounded-lg border divide-y">
          {data.map((team) => (
            <div key={team.teamId} className="flex items-center justify-between p-3 hover:bg-muted/50">
              <div className="flex items-center space-x-3">
                <div
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: COLORS[data.indexOf(team) % COLORS.length] }}
                />
                <span className="font-medium text-sm">{team.teamName}</span>
              </div>
              <div className="flex items-center space-x-4 text-sm">
                <span className="text-muted-foreground">
                  Utilization: <span className="font-medium text-foreground">{team.utilization}%</span>
                </span>
                {team.overallocatedCount > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {team.overallocatedCount} overallocated
                  </Badge>
                )}
                {team.openRisks > 0 && (
                  <Badge variant="warning" className="text-xs">
                    {team.openRisks} risks
                  </Badge>
                )}
                <Badge variant={team.trend === 'up' ? 'success' : team.trend === 'down' ? 'destructive' : 'secondary'} className="text-xs">
                  {team.trend === 'up' ? '↑ Improving' : team.trend === 'down' ? '↓ Declining' : '→ Stable'}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}