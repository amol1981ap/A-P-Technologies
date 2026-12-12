# WhatsApp automatic messages (Cloud API)

Business WhatsApp number: +91 99218 54199
Meta Business: the same portfolio as the ads and the lead forms (Page ID 826169190590117).

Goal: Control Centre sends approved messages straight from this number (payment reminders,
"your quote is ready", despatch updates, a welcome reply to new Meta leads) without opening WhatsApp.

## Step 1. Add WhatsApp to the Meta app and connect the number
1. developers.facebook.com > My Apps > the app made for lead forms > Add product > WhatsApp > Set up.
   Pick the A P Technologies business portfolio.
2. WhatsApp > API setup shows a free Meta test number first. Ignore it for now.
3. Add phone number > +91 99218 54199. Display name: A P Technologies. Category: Industrial/Manufacturing.
4. Keep the WhatsApp Business app on this number: when Meta offers "connect your existing
   WhatsApp Business app" (coexistence), choose it and confirm on the phone. Chats stay in the app.
   If that option is not offered, STOP: the other route removes the number from the app.
5. Verify with the code Meta sends by SMS or call.
6. Note the Phone number ID and WhatsApp Business Account ID shown on API setup (not secret).

## Step 2. Business verification
Business settings > Security Centre > Start verification. Have the GST certificate or Udyam
certificate and the business address ready. Until verified, sending is limited to a small daily number.
The display name is reviewed too.

## Step 3. Message templates (drafted with Claude, approved by Meta)
Messages to someone who has not written in the last 24 hours must use an approved template.
Planned: payment_reminder, quote_ready, despatch_update, new_lead_welcome.

## Step 4. Permanent key
Business settings > Users > System users > Add (Admin) > Assign assets: the app and the WhatsApp
account (full control) > Generate token, expiry Never, permissions whatsapp_business_messaging and
whatsapp_business_management.
Save in Supabase > Edge Functions > Secrets (never in chat):
- WHATSAPP_TOKEN: the system user token
- WHATSAPP_PHONE_NUMBER_ID: from step 1.6

## Step 5. Claude builds the sending
A server function sends the templates, Send buttons in the app use it, and delivery ticks show on
the lead or invoice.
