"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import CustomLineChart from "@/components/charts/line-chart";
import MetricCard from "@/components/charts/metric-card";

interface Post {
  id: string;
  facebookPostId: string;
  message: string | null;
  createdTime: string;
}

interface PageMetrics {
  date: string;
  impressions: number;
  reach: number;
  engagements: number;
  likes: number;
  comments: number;
  shares: number;
}

export default function PageInsights() {
  const { data: session } = useSession();
  const params = useParams();
  const router = useRouter();
  const pageId = params.pageId as string;

  const [posts, setPosts] = useState<Post[]>([]);
  const [metrics, setMetrics] = useState<PageMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'createdTime' | 'engagements'>('createdTime');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    if (pageId) {
      fetchPageData();
    }
  }, [pageId]);

  const fetchPageData = async () => {
    try {
      // Fetch posts
      const postsResponse = await fetch(`/api/facebook/pages/${pageId}/posts`);
      if (postsResponse.ok) {
        const postsData = await postsResponse.json();
        setPosts(postsData.posts || []);
      }

      // Fetch metrics
      const metricsResponse = await fetch(`/api/dashboard/metrics?pageId=${pageId}&datePreset=last_30d`);
      if (metricsResponse.ok) {
        const metricsData = await metricsResponse.json();
        setMetrics(metricsData.metrics.pageMetrics || []);
      }
    } catch (error) {
      console.error('Error fetching page data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredPosts = posts
    .filter(post =>
      !filterText ||
      (post.message && post.message.toLowerCase().includes(filterText.toLowerCase()))
    )
    .sort((a, b) => {
      if (sortBy === 'createdTime') {
        const aTime = new Date(a.createdTime).getTime();
        const bTime = new Date(b.createdTime).getTime();
        return sortOrder === 'asc' ? aTime - bTime : bTime - aTime;
      }
      // For engagements, we'd need to join with metrics data
      return 0;
    });

  const totalMetrics = metrics.reduce(
    (acc, metric) => ({
      impressions: acc.impressions + (metric.impressions || 0),
      reach: acc.reach + (metric.reach || 0),
      engagements: acc.engagements + (metric.engagements || 0),
      likes: acc.likes + (metric.likes || 0),
      comments: acc.comments + (metric.comments || 0),
      shares: acc.shares + (metric.shares || 0),
    }),
    { impressions: 0, reach: 0, engagements: 0, likes: 0, comments: 0, shares: 0 }
  );

  if (!session) {
    return <div>Loading...</div>;
  }

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Page Insights</h1>
            <p className="text-gray-600">Detailed analytics for your Facebook page</p>
          </div>
          <button
            onClick={() => router.back()}
            className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium"
          >
            Back to Dashboard
          </button>
        </div>

        {loading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-white p-6 rounded-lg shadow animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
            <div className="bg-white p-6 rounded-lg shadow animate-pulse">
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          </div>
        ) : (
          <>
            {/* Metrics Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <MetricCard
                title="Total Impressions"
                value={totalMetrics.impressions}
                format="number"
              />
              <MetricCard
                title="Total Reach"
                value={totalMetrics.reach}
                format="number"
              />
              <MetricCard
                title="Total Engagements"
                value={totalMetrics.engagements}
                format="number"
              />
              <MetricCard
                title="Avg Engagement Rate"
                value={totalMetrics.reach > 0 ? (totalMetrics.engagements / totalMetrics.reach * 100) : 0}
                format="percentage"
              />
            </div>

            {/* Metrics Chart */}
            <CustomLineChart
              data={metrics.map(m => ({
                date: m.date,
                impressions: m.impressions || 0,
                reach: m.reach || 0,
                engagements: m.engagements || 0,
              }))}
              lines={[
                { key: 'impressions', name: 'Impressions', color: '#3b82f6' },
                { key: 'reach', name: 'Reach', color: '#10b981' },
                { key: 'engagements', name: 'Engagements', color: '#f59e0b' },
              ]}
              title="Page Performance Over Time"
              height={300}
            />

            {/* Posts Table */}
            <div className="bg-white shadow rounded-lg">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">Recent Posts</h3>
                  <div className="flex items-center space-x-4">
                    <input
                      type="text"
                      placeholder="Search posts..."
                      value={filterText}
                      onChange={(e) => setFilterText(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <select
                      value={`${sortBy}-${sortOrder}`}
                      onChange={(e) => {
                        const [field, order] = e.target.value.split('-');
                        setSortBy(field as 'createdTime' | 'engagements');
                        setSortOrder(order as 'asc' | 'desc');
                      }}
                      className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="createdTime-desc">Newest First</option>
                      <option value="createdTime-asc">Oldest First</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Post Content
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Created
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredPosts.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-6 py-4 text-center text-gray-500">
                          {loading ? 'Loading posts...' : 'No posts found'}
                        </td>
                      </tr>
                    ) : (
                      filteredPosts.map((post) => (
                        <tr key={post.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <div className="text-sm text-gray-900 max-w-md truncate">
                              {post.message || 'No text content'}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(post.createdTime).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button className="text-indigo-600 hover:text-indigo-900">
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-6 py-3 border-t border-gray-200 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-700">
                    Showing {filteredPosts.length} of {posts.length} posts
                  </div>
                  <div className="flex items-center space-x-2">
                    <button className="px-3 py-1 text-sm text-gray-500 bg-white border border-gray-300 rounded hover:bg-gray-50">
                      Previous
                    </button>
                    <button className="px-3 py-1 text-sm text-gray-500 bg-white border border-gray-300 rounded hover:bg-gray-50">
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}