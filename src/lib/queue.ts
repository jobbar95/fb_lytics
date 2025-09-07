import { Queue, Worker } from 'bullmq';
import { FacebookService, getFacebookService } from './facebook';
import { prisma } from './prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from './auth';

// Queue for data syncing
export const dataSyncQueue = new Queue('data-sync', {
  connection: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
  },
  defaultJobOptions: {
    removeOnComplete: 50,
    removeOnFail: 100,
  },
});

// Note: QueueScheduler is not needed in newer versions of BullMQ

// Job types
export interface SyncJobData {
  userId: string;
  type: 'full-sync' | 'pages-sync' | 'adaccounts-sync' | 'campaigns-sync' | 'adsets-sync' | 'ads-sync' | 'metrics-sync';
  adAccountId?: string;
  campaignId?: string;
  adSetId?: string;
  pageId?: string;
}

// Add job to queue
export async function addSyncJob(data: SyncJobData) {
  const jobId = `${data.type}-${data.userId}-${Date.now()}`;

  await dataSyncQueue.add(
    'sync-data',
    data,
    {
      jobId,
      delay: 1000, // 1 second delay
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
    }
  );

  return jobId;
}

// Worker to process sync jobs
const worker = new Worker(
  'data-sync',
  async (job) => {
    const { userId, type, adAccountId, campaignId, adSetId, pageId } = job.data as SyncJobData;

    console.log(`Processing ${type} job for user ${userId}`);

    const fbService = await getFacebookService(userId);

    if (!fbService) {
      throw new Error('Facebook service not available for user');
    }

    try {
      switch (type) {
        case 'full-sync':
          await Promise.all([
            fbService.syncPages(),
            fbService.syncAdAccounts(),
          ]);
          break;

        case 'pages-sync':
          await fbService.syncPages();
          break;

        case 'adaccounts-sync':
          await fbService.syncAdAccounts();
          break;

        case 'campaigns-sync':
          if (!adAccountId) throw new Error('adAccountId required for campaigns sync');
          await fbService.syncCampaigns(adAccountId);
          break;

        case 'adsets-sync':
          if (!campaignId) throw new Error('campaignId required for adsets sync');
          await fbService.syncAdSets(campaignId);
          break;

        case 'ads-sync':
          if (!adSetId) throw new Error('adSetId required for ads sync');
          await fbService.syncAds(adSetId);
          break;

        case 'metrics-sync':
          await syncMetrics(fbService, userId, adAccountId, pageId);
          break;

        default:
          throw new Error(`Unknown sync type: ${type}`);
      }

      console.log(`Completed ${type} job for user ${userId}`);
    } catch (error) {
      console.error(`Error in ${type} job for user ${userId}:`, error);
      throw error;
    }
  },
  {
    connection: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
    },
    concurrency: 5, // Process up to 5 jobs concurrently
  }
);

// Handle job completion
worker.on('completed', (job) => {
  console.log(`Job ${job.id} completed successfully`);
});

// Handle job failure
worker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err);
});

// Sync metrics function
async function syncMetrics(
  fbService: FacebookService,
  userId: string,
  adAccountId?: string,
  pageId?: string
) {
  try {
    // Sync ad metrics
    if (adAccountId) {
      const campaigns = await prisma.campaign.findMany({
        where: { adAccountId, userId },
      });

      for (const campaign of campaigns) {
        try {
          const insights = await fbService.getCampaignInsights(campaign.facebookCampaignId);

          for (const insight of insights) {
            const date = new Date(insight.date_start);

            // Get ad sets for this campaign
            const adSets = await prisma.adSet.findMany({
              where: { campaignId: campaign.id },
            });

            for (const adSet of adSets) {
              // Get ads for this ad set
              const ads = await prisma.ad.findMany({
                where: { adSetId: adSet.id },
              });

              for (const ad of ads) {
                await prisma.adMetric.upsert({
                  where: {
                    adId_date: {
                      adId: ad.id,
                      date,
                    },
                  },
                  update: {
                    spend: parseFloat(insight.spend || '0'),
                    impressions: parseInt(insight.impressions || '0'),
                    clicks: parseInt(insight.clicks || '0'),
                    ctr: parseFloat(insight.ctr || '0'),
                    cpc: parseFloat(insight.cpc || '0'),
                    conversions: parseInt(insight.conversions || '0'),
                    conversionValue: parseFloat(insight.conversion_values || '0'),
                    roas: parseFloat(insight.roas || '0'),
                  },
                  create: {
                    adId: ad.id,
                    userId,
                    date,
                    spend: parseFloat(insight.spend || '0'),
                    impressions: parseInt(insight.impressions || '0'),
                    clicks: parseInt(insight.clicks || '0'),
                    ctr: parseFloat(insight.ctr || '0'),
                    cpc: parseFloat(insight.cpc || '0'),
                    conversions: parseInt(insight.conversions || '0'),
                    conversionValue: parseFloat(insight.conversion_values || '0'),
                    roas: parseFloat(insight.roas || '0'),
                  },
                });
              }
            }
          }
        } catch (error) {
          console.error(`Error syncing campaign ${campaign.id} metrics:`, error);
        }
      }
    }

    // Sync page metrics
    if (pageId) {
      const page = await prisma.page.findFirst({
        where: { id: pageId, userId },
      });

      if (page) {
        try {
          const insights = await fbService.getPageInsights(page.facebookPageId);

          for (const insight of insights) {
            const date = new Date(insight.end_time);

            await prisma.pageMetric.upsert({
              where: {
                pageId_date: {
                  pageId: page.id,
                  date,
                },
              },
              update: {
                impressions: parseInt(insight.page_impressions || '0'),
                reach: parseInt(insight.page_impressions_unique || '0'),
                engagements: parseInt(insight.page_engaged_users || '0'),
              },
              create: {
                pageId: page.id,
                userId,
                date,
                impressions: parseInt(insight.page_impressions || '0'),
                reach: parseInt(insight.page_impressions_unique || '0'),
                engagements: parseInt(insight.page_engaged_users || '0'),
              },
            });
          }
        } catch (error) {
          console.error(`Error syncing page ${page.id} metrics:`, error);
        }
      }
    }
  } catch (error) {
    console.error('Error syncing metrics:', error);
    throw error;
  }
}

// Schedule recurring sync jobs
export async function scheduleRecurringSyncs() {
  // Get all users with Facebook connections
  const connections = await prisma.facebookConnection.findMany({
    include: {
      user: true,
    },
  });

  for (const connection of connections) {
    // Schedule daily full sync
    await dataSyncQueue.add(
      'daily-full-sync',
      { userId: connection.userId, type: 'full-sync' },
      {
        jobId: `daily-full-sync-${connection.userId}`,
        repeat: {
          pattern: '0 2 * * *', // Every day at 2 AM
        },
      }
    );

    // Schedule hourly metrics sync
    await dataSyncQueue.add(
      'hourly-metrics-sync',
      { userId: connection.userId, type: 'metrics-sync' },
      {
        jobId: `hourly-metrics-sync-${connection.userId}`,
        repeat: {
          pattern: '0 * * * *', // Every hour
        },
      }
    );
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('Shutting down gracefully...');
  await worker.close();
  await dataSyncQueue.close();
});

process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await worker.close();
  await dataSyncQueue.close();
});