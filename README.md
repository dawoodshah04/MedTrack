# MedTrack — Simple Medicine Reminder & Caregiver Companion

> **GDG on Campus COMSATS Lahore — Problem to Product Hackathon (2026)**
> **Theme 02:** Health & Human Wellbeing

> **Disclaimer:** MedTrack is strictly a daily medicine reminder and adherence tracking tool. It does **not** provide medical advice, prescriptions, or diagnoses.

---

## Problem Statement

Elderly parents and patients managing multiple daily prescriptions (blood pressure, diabetes, vitamins) frequently confuse **morning/evening timings**, forget whether they already took a dose, or run out of tablets unexpectedly. Meanwhile, family members living or studying away have no simple way to check if daily doses were taken without calling repeatedly.

## Our Solution

**MedTrack** is an elderly-friendly Android app built with **Expo (React Native + TypeScript)**, **Clerk Authentication**, **On-Device Encrypted Storage**, and **100% Local Android Notifications** that focuses on one clean, reliable daily workflow:

1. **Elderly-Friendly Daily Schedule (`Today`):** Large high-contrast cards grouped by **Morning (8:00 AM)**, **Afternoon (2:00 PM)**, **Evening (6:00 PM)**, and **Night (10:00 PM)** with meal instructions (*Before / After / With Meal*) and big 1-tap **Mark as Taken / Undo** buttons.
2. **Real Android Local Reminders (`Medicines`):** Automatically schedules daily repeating on-device Android notifications via `expo-notifications` (works completely offline — no push server needed), plus a **"Test Reminder Now"** button that fires a real notification in 2 seconds for instant verification.
3. **Automatic Refill Tracking:** Every time a dose is marked as taken, remaining tablet inventory automatically decrements and surfaces **Low-Stock Refill Alerts**.
4. **1-Tap Caregiver Report (`Caregiver`):** Generates a clean WhatsApp/SMS-ready daily adherence summary + 7-day adherence bar chart so family caregivers stay updated effortlessly.

---

## Tech Stack

- **Mobile Framework:** Expo SDK 52, React Native, TypeScript, Expo Router
- **Authentication:** Clerk (`@clerk/clerk-expo` + `expo-secure-store`)
- **On-Device Storage:** Local encrypted storage via `expo-secure-store` (scoped per signed-in user, offline-first)
- **Local Notifications:** `expo-notifications` (Android high-priority notification channel — 100% on-device)
- **Distribution:** Standalone Android APK via EAS Build

---

## Folder Structure

```text
MedTrack/
├── app/
│   ├── _layout.tsx            # Root ClerkProvider + MedTrackProvider + Stack
│   ├── index.tsx              # Auth redirect gate
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── sign-in.tsx        # Clerk Sign-In + 1-tap Demo Account filler
│   │   └── sign-up.tsx        # Clerk Sign-Up + email code verification
│   └── (tabs)/
│       ├── _layout.tsx        # Bottom tab navigator (Today, Medicines, Caregiver)
│       ├── index.tsx          # Today's grouped dose schedule & progress bar
│       ├── medicines.tsx      # Prescription CRUD + Android reminder controls
│       └── caregiver.tsx      # 7-day adherence chart, refill alerts & Share report
├── components/
│   ├── DisclaimerBanner.tsx   # Health theme non-diagnosis disclaimer
│   ├── DoseCard.tsx           # High-contrast 1-tap Take / Undo / Skip card
│   ├── MedicineFormModal.tsx  # Add / Edit prescription modal
│   └── ProgressHeader.tsx     # Daily completion header & progress bar
├── constants/
│   └── theme.ts               # Accessible color palette, time slots & date helpers
├── context/
│   └── MedTrackContext.tsx    # Local state, persistence & automatic reminder sync
├── lib/
│   ├── storage.ts             # On-device persistent storage for medicines & dose logs
│   ├── notifications.ts       # expo-notifications local scheduling & instant test trigger
│   ├── sampleData.ts          # Realistic sample medicines for quick demos
│   ├── shareReport.ts         # WhatsApp/SMS caregiver summary generator
│   └── tokenCache.ts          # Expo SecureStore cache for Clerk tokens
├── types/
│   └── medicine.ts            # TypeScript data models
├── app.json                   # Expo & Android permissions configuration
├── eas.json                   # EAS Build APK profile configuration
└── .env.example               # Required environment variables template
```

---

## Demo Instructions (For Judges)

1. **Download & Install the Android APK** from the [GitHub Releases](https://github.com/dawoodshah04/MedTrack/releases) page.
2. **Sign In:** Tap **"Fill Judge Demo Account"** on the Sign-In screen (or sign up with your own email).
   - **Demo Email:** `demo@medtrack.app`
   - **Demo Password:** `MedTrackDemo123!`
3. **Explore the Core Flow:**
   - If the account is empty, tap **"Load Sample Medicines"** on the `Today` tab.
   - Tap **"Mark as Taken"** on any medicine and watch the daily progress bar & remaining tablet count update immediately.
   - Open the **`Medicines`** tab and tap **"Test Reminder Now"** to receive a real Android notification in 2 seconds.
   - Open the **`Caregiver`** tab and tap **"Share Caregiver Summary"** to generate a WhatsApp/SMS report.

---

## Local Setup & Running

1. **Clone the repository:**
   ```bash
   git clone https://github.com/dawoodshah04/MedTrack.git
   cd MedTrack
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your Clerk publishable key (`.env` is gitignored):
   ```bash
   cp .env.example .env
   ```

4. **Start Expo:**
   ```bash
   npx expo start
   ```

5. **Build Android APK with EAS (no global install required):**
   ```bash
   npx -y eas-cli@latest login
   npx -y eas-cli@latest env:push preview --path .env
   npx -y eas-cli@latest build --platform android --profile preview
   ```
