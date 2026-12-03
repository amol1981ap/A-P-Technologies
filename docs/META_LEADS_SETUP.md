# Meta lead forms to Control Centre

Webhook URL: https://bdghrsdaueqvnvsgtxmy.supabase.co/functions/v1/meta-leads

Every lead from a Facebook or Instagram Instant Form is added to Leads with source Facebook or Instagram, the campaign name, and the ad name, email and other answers in the notes. It shows on Today as a new lead. A repeat delivery from Meta is ignored.

## Secrets (Supabase > Edge Functions > Secrets)
- META_VERIFY_TOKEN: any long random text you choose. Use the same text in step 3.
- META_APP_SECRET: Meta app > Settings > Basic > App secret.
- META_PAGE_TOKEN: a long-lived Page access token for the A P Technologies page.

## Meta setup
1. developers.facebook.com > Create app (type Business). Add the Webhooks product.
2. Permissions: leads_retrieval, pages_manage_metadata, pages_show_list, pages_read_engagement. In development mode they work for the people who have a role on the app.
3. Webhooks > Page > Callback URL = the URL above, Verify token = META_VERIFY_TOKEN > Verify and save. Subscribe to the leadgen field.
4. Subscribe the app to the Page (Graph API: POST /{page-id}/subscribed_apps?subscribed_fields=leadgen).
5. Test with Meta's Lead Ads Testing Tool (developers.facebook.com/tools/lead-ads-testing).

Leads that came in before this was connected (for example 2 Dec) are not sent again. Add those by hand or import them.
