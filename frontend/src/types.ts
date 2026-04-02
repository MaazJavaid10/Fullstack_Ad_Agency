export type CampaignRow = {
  id: string;
  name: string;
  client: string;
  status: string;
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  trend: { day: string; impressions: number; clicks: number }[];
};

export type MockBundle = {
  clients: string[];
  campaigns: CampaignRow[];
};

export type AlertItem = {
  id: number;
  campaign_id: number;
  rule_id: number | null;
  severity: string;
  message: string;
  read_at: string | null;
  created_at: string;
};
