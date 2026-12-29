# SAIF JARVIS

Android-first Expo React Native starter for the SAIF JARVIS personal command centre.

## Included
- Dark command-centre home screen
- Jarvis chat interface with text-to-speech
- Business, personal-life and plugin-hub starter screens
- Local preference storage

## Important
The plugin switches are local UI preferences only. Gmail, Outlook, WhatsApp, Instagram, LeadRat, TEAM SAIF, Google Drive and Supabase are not connected until their official APIs/OAuth flows and a secure backend are implemented. Do not put API secrets in the mobile app.

## Build an Android APK
1. Install Node.js and EAS CLI in a development environment.
2. Run `npm install`.
3. Run `npx eas login`.
4. Run `npx eas build --platform android --profile preview`.
5. Download the APK from the EAS build page after the cloud build finishes.

This ZIP is the source project, not an APK. Expo Snack preview does not itself produce a standalone installable APK.
