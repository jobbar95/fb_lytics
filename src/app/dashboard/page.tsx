"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import MetricCard from "@/components/charts/metric-card";
import CustomLineChart from "@/components/charts/line-chart";
import CustomBarChart from "@/components/charts/bar-chart";

interface DashboardMetrics {
  totalSpend: number;
  totalImpressions: number;
  totalClicks: number;
  totalConversions: number;
  avgCTR: number;
  avgCPC: number;
  avgROAS: number;
}

interface ChartData {
  date: string;
  spend: number;
  impressions: number;
  clicks: number;
  ctr: number;
}

export default function Dashboard() {
  const { data: session } = useSession();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      const response = await fetch('/api/dashboard/metrics?datePreset=last_30d');
      if (response.ok) {
        const data = await response.json();
        setMetrics(data.metrics.summary);

        // Generate sample chart data (in real app, this would come from API)
        const sampleData: ChartData[] = [];
        for (let i = 29; i >= 0; i--) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          sampleData.push({
            date: date.toISOString().split('T')[0],
            spend: Math.random() * 100 + 50,
            impressions: Math.random() * 10000 + 5000,
            clicks: Math.random() * 200 + 50,
            ctr: Math.random() * 5 + 1,
          });
        }
        setChartData(sampleData);
      }
    } catch (error) {
      console.error('Error fetching metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!session) {
    return <div>Loading...</div>;
  }

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
          <p className="text-gray-600">Your Facebook marketing analytics at a glance</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white p-6 rounded-lg shadow animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : metrics ? (
          <>
            {/* Metric Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <MetricCard
                title="Total Spend"
                value={metrics.totalSpend}
                format="currency"
                icon={
                  <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                }
              />

              <MetricCard
                title="Total Impressions"
                value={metrics.totalImpressions}
                format="number"
                icon={
                  <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                }
              />

              <MetricCard
                title="Total Clicks"
                value={metrics.totalClicks}
                format="number"
                icon={
                  <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
                  </svg>
                }
              />

              <MetricCard
                title="Avg CTR"
                value={metrics.avgCTR}
                format="percentage"
                icon={
                  <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                }
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <CustomLineChart
                data={chartData}
                lines={[
                  { key: 'spend', name: 'Spend ($)', color: '#3b82f6' },
                  { key: 'clicks', name: 'Clicks', color: '#10b981' },
                ]}
                title="Spend & Clicks Over Time"
                height={300}
              />

              <CustomBarChart
                data={chartData.slice(-7).map(item => ({
                  name: new Date(item.date).toLocaleDateString('en-US', { weekday: 'short' }),
                  impressions: item.impressions,
                  ctr: item.ctr,
                }))}
                bars={[
                  { key: 'impressions', name: 'Impressions', color: '#8b5cf6' },
                ]}
                title="Daily Impressions (Last 7 Days)"
                height={300}
              />
            </div>

            {/* Additional Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <MetricCard
                title="Avg CPC"
                value={metrics.avgCPC}
                format="currency"
              />

              <MetricCard
                title="Total Conversions"
                value={metrics.totalConversions}
                format="number"
              />

              <MetricCard
                title="Avg ROAS"
                value={metrics.avgROAS}
                format="number"
              />
            </div>

            {/* AI Insights */}
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-medium text-gray-900 mb-4">AI Insights</h3>
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Recommendation:</strong> Your ad "Spring Sale" has a CTR 2.5x higher than your account average.
                  Consider increasing its budget by 20% to maximize performance.
                </p>
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white p-8 rounded-lg shadow text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Data Available
            </h3>
            <p className="text-gray-500 mb-4">
              Connect your Facebook account and sync your data to see analytics.
            </p>
            <button
              onClick={() => window.location.href = '/onboarding'}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
            >
              Connect Facebook Account
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}