import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Create demo user
  const hashedPassword = await hash("demo123", 12);

  const user = await prisma.user.upsert({
    where: { email: "demo@fblytics.com" },
    update: {},
    create: {
      email: "demo@fblytics.com",
      name: "Demo User",
      password: hashedPassword,
    },
  });

  // Create Facebook connection (mock data)
  await prisma.facebookConnection.upsert({
    where: {
      userId_facebookUserId: {
        userId: user.id,
        facebookUserId: "123456789",
      },
    },
    update: {},
    create: {
      userId: user.id,
      accessToken: "encrypted_mock_token", // In real app, this would be encrypted
      facebookUserId: "123456789",
      facebookUserName: "Demo User",
    },
  });

  // Create demo page
  const page = await prisma.page.upsert({
    where: {
      userId_facebookPageId: {
        userId: user.id,
        facebookPageId: "123456789012345",
      },
    },
    update: {},
    create: {
      userId: user.id,
      facebookPageId: "123456789012345",
      name: "Demo Business Page",
      accessToken: "encrypted_mock_page_token",
    },
  });

  // Create demo ad account
  const adAccount = await prisma.adAccount.upsert({
    where: {
      userId_facebookAdAccountId: {
        userId: user.id,
        facebookAdAccountId: "123456789012345",
      },
    },
    update: {},
    create: {
      userId: user.id,
      facebookAdAccountId: "123456789012345",
      name: "Demo Ad Account",
      currency: "USD",
      timezoneName: "America/New_York",
    },
  });

  // Create demo campaign
  const campaign = await prisma.campaign.upsert({
    where: {
      userId_facebookCampaignId: {
        userId: user.id,
        facebookCampaignId: "123456789012345",
      },
    },
    update: {},
    create: {
      userId: user.id,
      adAccountId: adAccount.id,
      facebookCampaignId: "123456789012345",
      name: "Demo Campaign",
      status: "ACTIVE",
      objective: "CONVERSIONS",
    },
  });

  // Create demo ad set
  const adSet = await prisma.adSet.upsert({
    where: {
      userId_facebookAdSetId: {
        userId: user.id,
        facebookAdSetId: "123456789012345",
      },
    },
    update: {},
    create: {
      userId: user.id,
      campaignId: campaign.id,
      facebookAdSetId: "123456789012345",
      name: "Demo Ad Set",
      status: "ACTIVE",
    },
  });

  // Create demo ad
  const ad = await prisma.ad.upsert({
    where: {
      userId_facebookAdId: {
        userId: user.id,
        facebookAdId: "123456789012345",
      },
    },
    update: {},
    create: {
      userId: user.id,
      adSetId: adSet.id,
      facebookAdId: "123456789012345",
      name: "Demo Ad",
      status: "ACTIVE",
    },
  });

  // Create demo post
  await prisma.post.upsert({
    where: {
      userId_facebookPostId: {
        userId: user.id,
        facebookPostId: "123456789012345_123456789",
      },
    },
    update: {},
    create: {
      userId: user.id,
      pageId: page.id,
      facebookPostId: "123456789012345_123456789",
      message: "This is a demo post for analytics",
      createdTime: new Date("2024-01-01"),
    },
  });

  // Create demo metrics
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  // Page metrics
  await prisma.pageMetric.upsert({
    where: {
      pageId_date: {
        pageId: page.id,
        date: today,
      },
    },
    update: {},
    create: {
      pageId: page.id,
      userId: user.id,
      date: today,
      impressions: 1000,
      reach: 800,
      engagements: 150,
      likes: 50,
      comments: 20,
      shares: 10,
    },
  });

  // Ad metrics
  await prisma.adMetric.upsert({
    where: {
      adId_date: {
        adId: ad.id,
        date: today,
      },
    },
    update: {},
    create: {
      adId: ad.id,
      userId: user.id,
      date: today,
      spend: 50.00,
      impressions: 5000,
      clicks: 100,
      ctr: 2.0,
      cpc: 0.50,
      conversions: 5,
      conversionValue: 250.00,
      roas: 5.0,
    },
  });

  console.log("Demo data seeded successfully");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });