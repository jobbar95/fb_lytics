"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import MetricCard from "@/components/charts/metric-card";
import CustomLineChart from "@/components/charts/line-chart";

interface Campaign {
  id: string;
  name: string;
  status: string;
  objective: string | null;
  adSets: {
    id: string;
    name: string;
    status: string;
    ads: {
      id: string;
      name: string;
      status: string;
    }[];
  }[];
}

interface AdMetrics {
  adId: string;
  adName: string;
  spend: number;
  impressions: number;
  clicks: number;
  ctr: number;
  cpc: number;
  conversions: number;
  conversionValue: number;
  roas: number;
}

export default function AdPerformance() {
  const { data: session } = useSession();
  const params = useParams();
  const router = useRouter();
  const adAccountId = params.adAccountId as string;

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const [selectedAdSet, setSelectedAdSet] = useState<string | null>(null);
  const [adMetrics, setAdMetrics] = useState<AdMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (adAccountId) {
      fetchAdAccountData();
    }
  }, [adAccountId]);

  const fetchAdAccountData = async () => {
    try {
      // Fetch campaigns
      const campaignsResponse = await fetch(`/api/facebook/adaccounts/${adAccountId}/campaigns`);
      if (campaignsResponse.ok) {
        const campaignsData = await campaignsResponse.json();
        setCampaigns(campaignsData.campaigns || []);
      }

      // Fetch ad metrics
      const metricsResponse = await fetch(`/api/dashboard/metrics?adAccountId=${adAccountId}&datePreset=last_30d`);
      if (metricsResponse.ok) {
        const metricsData = await metricsResponse.json();
        setAdMetrics(metricsData.metrics.adMetrics || []);
      }
    } catch (error) {
      console.error('Error fetching ad account data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSyncCampaigns = async () => {
    setSyncing(true);
    try {
      const response = await fetch(`/api/facebook/adaccounts/${adAccountId}/campaigns`, {
        method: 'POST',
      });

      if (response.ok) {
        await fetchAdAccountData(); // Refresh data
        alert('Campaigns synced successfully!');
      } else {
        alert('Failed to sync campaigns');
      }
    } catch (error) {
      console.error('Sync error:', error);
      alert('Failed to sync campaigns');
    } finally {
      setSyncing(false);
    }
  };

  const getFilteredMetrics = () => {
    if (!selectedCampaign) return adMetrics;

    let filtered = adMetrics;

    if (selectedCampaign) {
      // Filter by campaign (through ad sets)
      const campaign = campaigns.find(c => c.id === selectedCampaign);
      if (campaign) {
        const adSetIds = campaign.adSets.map(as => as.id);
        const adIds = campaign.adSets.flatMap(as => as.ads.map(ad => ad.id));
        filtered = adMetrics.filter(metric => adIds.includes(metric.adId));
      }
    }

    if (selectedAdSet) {
      const adSet = campaigns
        .find(c => c.id === selectedCampaign)
        ?.adSets.find(as => as.id === selectedAdSet);
      if (adSet) {
        const adIds = adSet.ads.map(ad => ad.id);
        filtered = filtered.filter(metric => adIds.includes(metric.adId));
      }
    }

    return filtered;
  };

  const filteredMetrics = getFilteredMetrics();
  const totalMetrics = filteredMetrics.reduce(
    (acc, metric) => ({
      spend: acc.spend + (metric.spend || 0),
      impressions: acc.impressions + (metric.impressions || 0),
      clicks: acc.clicks + (metric.clicks || 0),
      conversions: acc.conversions + (metric.conversions || 0),
      conversionValue: acc.conversionValue + (metric.conversionValue || 0),
    }),
    { spend: 0, impressions: 0, clicks: 0, conversions: 0, conversionValue: 0 }
  );

  if (!session) {
    return <div>Loading...</div>;
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Ad Performance</h1>
            <p className="text-gray-600">Monitor your advertising campaigns performance</p>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={handleSyncCampaigns}
              disabled={syncing}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md text-sm font-medium"
            >
              {syncing ? 'Syncing...' : 'Sync Campaigns'}
            </button>
            <button
              onClick={() => router.back()}
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium"
            >
              Back to Dashboard
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Hierarchy Navigation */}
          <div className="lg:col-span-1">
            <div className="bg-white shadow rounded-lg p-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Campaign Hierarchy</h3>

              {loading ? (
                <div className="space-y-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-8 bg-gray-200 rounded animate-pulse"></div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {campaigns.map((campaign) => (
                    <div key={campaign.id}>
                      <button
                        onClick={() => {
                          setSelectedCampaign(campaign.id === selectedCampaign ? null : campaign.id);
                          setSelectedAdSet(null);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium ${
                          selectedCampaign === campaign.id
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <div className="flex items-center">
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                          </svg>
                          {campaign.name}
                        </div>
                      </button>

                      {selectedCampaign === campaign.id && (
                        <div className="ml-4 mt-2 space-y-1">
                          {campaign.adSets.map((adSet) => (
                            <button
                              key={adSet.id}
                              onClick={() => setSelectedAdSet(adSet.id === selectedAdSet ? null : adSet.id)}
                              className={`w-full text-left px-3 py-2 rounded-md text-sm ${
                                selectedAdSet === adSet.id
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'text-gray-600 hover:bg-gray-100'
                              }`}
                            >
                              <div className="flex items-center">
                                <svg className="w-3 h-3 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                </svg>
                                {adSet.name}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Summary Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <MetricCard
                title="Total Spend"
                value={totalMetrics.spend}
                format="currency"
              />
              <MetricCard
                title="Total Impressions"
                value={totalMetrics.impressions}
                format="number"
              />
              <MetricCard
                title="Total Clicks"
                value={totalMetrics.clicks}
                format="number"
              />
              <MetricCard
                title="Total Conversions"
                value={totalMetrics.conversions}
                format="number"
              />
            </div>

            {/* Performance Chart */}
            <CustomLineChart
              data={filteredMetrics.slice(0, 30).map((metric, index) => ({
                date: `Day ${index + 1}`,
                spend: metric.spend,
                clicks: metric.clicks,
                conversions: metric.conversions,
              }))}
              lines={[
                { key: 'spend', name: 'Spend ($)', color: '#3b82f6' },
                { key: 'clicks', name: 'Clicks', color: '#10b981' },
                { key: 'conversions', name: 'Conversions', color: '#f59e0b' },
              ]}
              title="Performance Trends"
              height={300}
            />

            {/* Detailed Metrics Table */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">Ad Performance Details</h3>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Ad Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Spend
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Impressions
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Clicks
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        CTR
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        CPC
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Conversions
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        ROAS
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredMetrics.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-4 text-center text-gray-500">
                          {loading ? 'Loading metrics...' : 'No ad metrics found'}
                        </td>
                      </tr>
                    ) : (
                      filteredMetrics.map((metric) => (
                        <tr key={metric.adId} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {metric.adName}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            ${metric.spend?.toFixed(2) || '0.00'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {metric.impressions?.toLocaleString() || '0'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {metric.clicks?.toLocaleString() || '0'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {metric.ctr?.toFixed(2)}%
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            ${metric.cpc?.toFixed(2) || '0.00'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {metric.conversions || 0}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {metric.roas?.toFixed(2)}x
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}