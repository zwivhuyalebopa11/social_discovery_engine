CREATE INDEX idx_campaigns_user_id ON campaigns(user_id);

CREATE INDEX idx_creators_display_name_trgm
ON creators USING gin (display_name gin_trgm_ops);

CREATE INDEX idx_creators_search_document
ON creators USING gin (search_document);

CREATE INDEX idx_creator_profiles_creator_id ON creator_profiles(creator_id);
CREATE INDEX idx_creator_profiles_platform ON creator_profiles(platform);
CREATE INDEX idx_creator_profiles_last_scraped_at ON creator_profiles(last_scraped_at);
CREATE INDEX idx_creator_profiles_is_stale ON creator_profiles(is_stale);
CREATE INDEX idx_creator_profiles_followers_count ON creator_profiles(followers_count);
CREATE INDEX idx_creator_profiles_engagement_rate ON creator_profiles(engagement_rate);

CREATE INDEX idx_creator_metrics_daily_profile_date
ON creator_metrics_daily(creator_profile_id, metric_date DESC);

CREATE INDEX idx_creator_content_profile_id ON creator_content(creator_profile_id);
CREATE INDEX idx_creator_content_published_at ON creator_content(published_at DESC);

CREATE INDEX idx_raw_scrape_results_profile_id ON raw_scrape_results(creator_profile_id);
CREATE INDEX idx_raw_scrape_results_platform ON raw_scrape_results(platform);

CREATE INDEX idx_sync_jobs_status_priority_scheduled
ON sync_jobs(status, priority DESC, scheduled_at ASC);

CREATE INDEX idx_campaign_matches_campaign_id ON campaign_matches(campaign_id);
CREATE INDEX idx_campaign_matches_creator_id ON campaign_matches(creator_id);
CREATE INDEX idx_campaign_matches_score ON campaign_matches(match_score DESC);

CREATE INDEX idx_shortlist_entries_campaign_id ON shortlist_entries(campaign_id);
CREATE INDEX idx_shortlist_entries_creator_id ON shortlist_entries(creator_id);