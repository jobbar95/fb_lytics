import { prisma } from './prisma';
import { AdAccount, Campaign, AdSet, Ad, Page } from '@prisma/client';

const FB = require('fb');

export class FacebookService {
  private accessToken: string;
  private userId: string;

  constructor(accessToken: string, userId: string) {
    this.accessToken = accessToken;
    this.userId = userId;
    FB.setAccessToken(accessToken);
  }

  // Exchange short-lived token for long-lived token
  static async exchangeToken(shortLivedToken: string): Promise<string> {
    try {
      const response = await fetch(
        `https://graph.facebook.com/oauth/access_token?grant_type=fb_exchange_token&client_id=${process.env.FACEBOOK_APP_ID}&client_secret=${process.env.FACEBOOK_APP_SECRET}&fb_exchange_token=${shortLivedToken}`
      );
      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.message);
      }

      return data.access_token;
    } catch (error) {
      console.error('Token exchange error:', error);
      throw error;
    }
  }

  // Get user's Facebook pages
  async getPages(): Promise<any[]> {
    try {
      const response = await FB.api('/me/accounts', 'GET', {
        fields: 'id,name,category,access_token'
      });

      return response.data || [];
    } catch (error) {
      console.error('Error fetching pages:', error);
      throw error;
    }
  }

  // Get user's ad accounts
  async getAdAccounts(): Promise<any[]> {
    try {
      const response = await FB.api('/me/adaccounts', 'GET', {
        fields: 'id,name,currency,timezone_name'
      });

      return response.data || [];
    } catch (error) {
      console.error('Error fetching ad accounts:', error);
      throw error;
    }
  }

  // Sync pages to database
  async syncPages(): Promise<Page[]> {
    try {
      const fbPages = await this.getPages();
      const syncedPages: Page[] = [];

      for (const fbPage of fbPages) {
        const page = await prisma.page.upsert({
          where: {
            userId_facebookPageId: {
              userId: this.userId,
              facebookPageId: fbPage.id,
            },
          },
          update: {
            name: fbPage.name,
            category: fbPage.category,
            accessToken: fbPage.access_token, // This should be encrypted in production
          },
          create: {
            userId: this.userId,
            facebookPageId: fbPage.id,
            name: fbPage.name,
            category: fbPage.category,
            accessToken: fbPage.access_token, // This should be encrypted in production
          },
        });
        syncedPages.push(page);
      }

      return syncedPages;
    } catch (error) {
      console.error('Error syncing pages:', error);
      throw error;
    }
  }

  // Sync ad accounts to database
  async syncAdAccounts(): Promise<AdAccount[]> {
    try {
      const fbAdAccounts = await this.getAdAccounts();
      const syncedAdAccounts: AdAccount[] = [];

      for (const fbAdAccount of fbAdAccounts) {
        const adAccount = await prisma.adAccount.upsert({
          where: {
            userId_facebookAdAccountId: {
              userId: this.userId,
              facebookAdAccountId: fbAdAccount.id,
            },
          },
          update: {
            name: fbAdAccount.name,
            currency: fbAdAccount.currency,
            timezoneName: fbAdAccount.timezone_name,
          },
          create: {
            userId: this.userId,
            facebookAdAccountId: fbAdAccount.id,
            name: fbAdAccount.name,
            currency: fbAdAccount.currency,
            timezoneName: fbAdAccount.timezone_name,
          },
        });
        syncedAdAccounts.push(adAccount);
      }

      return syncedAdAccounts;
    } catch (error) {
      console.error('Error syncing ad accounts:', error);
      throw error;
    }
  }

  // Get campaigns for an ad account
  async getCampaigns(adAccountId: string): Promise<any[]> {
    try {
      const response = await FB.api(`/${adAccountId}/campaigns`, 'GET', {
        fields: 'id,name,status,objective'
      });

      return response.data || [];
    } catch (error) {
      console.error('Error fetching campaigns:', error);
      throw error;
    }
  }

  // Get ad sets for a campaign
  async getAdSets(campaignId: string): Promise<any[]> {
    try {
      const response = await FB.api(`/${campaignId}/adsets`, 'GET', {
        fields: 'id,name,status'
      });

      return response.data || [];
    } catch (error) {
      console.error('Error fetching ad sets:', error);
      throw error;
    }
  }

  // Get ads for an ad set
  async getAds(adSetId: string): Promise<any[]> {
    try {
      const response = await FB.api(`/${adSetId}/ads`, 'GET', {
        fields: 'id,name,status'
      });

      return response.data || [];
    } catch (error) {
      console.error('Error fetching ads:', error);
      throw error;
    }
  }

  // Sync campaigns for an ad account
  async syncCampaigns(adAccountId: string): Promise<Campaign[]> {
    try {
      const fbCampaigns = await this.getCampaigns(adAccountId);
      const syncedCampaigns: Campaign[] = [];

      for (const fbCampaign of fbCampaigns) {
        const campaign = await prisma.campaign.upsert({
          where: {
            userId_facebookCampaignId: {
              userId: this.userId,
              facebookCampaignId: fbCampaign.id,
            },
          },
          update: {
            name: fbCampaign.name,
            status: fbCampaign.status,
            objective: fbCampaign.objective,
          },
          create: {
            userId: this.userId,
            adAccountId,
            facebookCampaignId: fbCampaign.id,
            name: fbCampaign.name,
            status: fbCampaign.status,
            objective: fbCampaign.objective,
          },
        });
        syncedCampaigns.push(campaign);
      }

      return syncedCampaigns;
    } catch (error) {
      console.error('Error syncing campaigns:', error);
      throw error;
    }
  }

  // Sync ad sets for a campaign
  async syncAdSets(campaignId: string): Promise<AdSet[]> {
    try {
      const fbAdSets = await this.getAdSets(campaignId);
      const syncedAdSets: AdSet[] = [];

      for (const fbAdSet of fbAdSets) {
        const adSet = await prisma.adSet.upsert({
          where: {
            userId_facebookAdSetId: {
              userId: this.userId,
              facebookAdSetId: fbAdSet.id,
            },
          },
          update: {
            name: fbAdSet.name,
            status: fbAdSet.status,
          },
          create: {
            userId: this.userId,
            campaignId,
            facebookAdSetId: fbAdSet.id,
            name: fbAdSet.name,
            status: fbAdSet.status,
          },
        });
        syncedAdSets.push(adSet);
      }

      return syncedAdSets;
    } catch (error) {
      console.error('Error syncing ad sets:', error);
      throw error;
    }
  }

  // Sync ads for an ad set
  async syncAds(adSetId: string): Promise<Ad[]> {
    try {
      const fbAds = await this.getAds(adSetId);
      const syncedAds: Ad[] = [];

      for (const fbAd of fbAds) {
        const ad = await prisma.ad.upsert({
          where: {
            userId_facebookAdId: {
              userId: this.userId,
              facebookAdId: fbAd.id,
            },
          },
          update: {
            name: fbAd.name,
            status: fbAd.status,
          },
          create: {
            userId: this.userId,
            adSetId,
            facebookAdId: fbAd.id,
            name: fbAd.name,
            status: fbAd.status,
          },
        });
        syncedAds.push(ad);
      }

      return syncedAds;
    } catch (error) {
      console.error('Error syncing ads:', error);
      throw error;
    }
  }

  // Get insights/metrics for campaigns
  async getCampaignInsights(campaignId: string, datePreset: string = 'last_30d'): Promise<any> {
    try {
      const response = await FB.api(`/${campaignId}/insights`, 'GET', {
        fields: 'campaign_id,campaign_name,spend,impressions,clicks,ctr,cpc,conversions,conversion_values,roas',
        date_preset: datePreset,
        level: 'campaign'
      });

      return response.data || [];
    } catch (error) {
      console.error('Error fetching campaign insights:', error);
      throw error;
    }
  }

  // Get insights/metrics for ad sets
  async getAdSetInsights(adSetId: string, datePreset: string = 'last_30d'): Promise<any> {
    try {
      const response = await FB.api(`/${adSetId}/insights`, 'GET', {
        fields: 'adset_id,adset_name,spend,impressions,clicks,ctr,cpc,conversions,conversion_values',
        date_preset: datePreset,
        level: 'adset'
      });

      return response.data || [];
    } catch (error) {
      console.error('Error fetching ad set insights:', error);
      throw error;
    }
  }

  // Get insights/metrics for ads
  async getAdInsights(adId: string, datePreset: string = 'last_30d'): Promise<any> {
    try {
      const response = await FB.api(`/${adId}/insights`, 'GET', {
        fields: 'ad_id,ad_name,spend,impressions,clicks,ctr,cpc,conversions,conversion_values,roas',
        date_preset: datePreset,
        level: 'ad'
      });

      return response.data || [];
    } catch (error) {
      console.error('Error fetching ad insights:', error);
      throw error;
    }
  }

  // Get page insights
  async getPageInsights(pageId: string, datePreset: string = 'last_30d'): Promise<any> {
    try {
      const response = await FB.api(`/${pageId}/insights`, 'GET', {
        fields: 'page_impressions,page_impressions_unique,page_engaged_users,page_post_engagements,page_fan_adds',
        date_preset: datePreset,
        period: 'day'
      });

      return response.data || [];
    } catch (error) {
      console.error('Error fetching page insights:', error);
      throw error;
    }
  }

  // Get posts for a page
  async getPagePosts(pageId: string, limit: number = 25): Promise<any[]> {
    try {
      const response = await FB.api(`/${pageId}/posts`, 'GET', {
        fields: 'id,message,created_time,updated_time',
        limit
      });

      return response.data || [];
    } catch (error) {
      console.error('Error fetching page posts:', error);
      throw error;
    }
  }
}

// Helper function to get Facebook service instance for a user
export async function getFacebookService(userId: string): Promise<FacebookService | null> {
  try {
    const connection = await prisma.facebookConnection.findFirst({
      where: { userId },
    });

    if (!connection || !connection.accessToken) {
      return null;
    }

    return new FacebookService(connection.accessToken, userId);
  } catch (error) {
    console.error('Error getting Facebook service:', error);
    return null;
  }
}