import { db } from "./db";
import { users, tasks, paymentChannels, platformSettings, countries } from "@shared/schema";
import {
  DEFAULT_HOME_POPUP_BUTTON_LABEL,
  DEFAULT_HOME_POPUP_IMAGE_PATH,
  LEGACY_DEFAULT_HOME_POPUP_BUTTON_LABEL,
} from "@shared/home-popup-content";
import {
  INVITATION_TASK_CFA_REWARDS,
  INVITATION_TASK_DEFAULTS,
  INVITATION_TASK_KEY_PREFIX,
} from "./invitation-tasks";
import bcrypt from "bcrypt";
import { and, eq, inArray, isNotNull, or, sql } from "drizzle-orm";
import { hashAdminPin, isBcryptHash, verifyAdminPin, verifyPassword } from "./password-utils";
import {
  mayProvisionExistingAdmin,
  resolveAdminBootstrapPhone,
} from "./admin-bootstrap-policy";

export async function seed() {
  console.log("Seeding database...");

  // One-time migration: existing single-wallet balances become non-withdrawable deposit balance.
  const walletSplitMigrationKey = "userWalletSplitV1";
  const walletSplitMigration = await db.select({ key: platformSettings.key })
    .from(platformSettings)
    .where(eq(platformSettings.key, walletSplitMigrationKey))
    .limit(1);
  if (walletSplitMigration.length === 0) {
    await db.transaction(async (tx) => {
      await tx.update(users).set({
        depositBalance: users.balance,
        withdrawalBalance: "0",
      });
      await tx.insert(platformSettings).values({ key: walletSplitMigrationKey, value: "1" });
    });
    console.log("Existing balances moved to the non-withdrawable deposit wallet");
  }

  // Create session table for connect-pg-simple (if not exists)
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "session" (
      "sid" varchar NOT NULL COLLATE "default",
      "sess" json NOT NULL,
      "expire" timestamp(6) NOT NULL,
      CONSTRAINT "session_pkey" PRIMARY KEY ("sid") NOT DEFERRABLE INITIALLY IMMEDIATE
    ) WITH (OIDS=FALSE)
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire")
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "security_rate_limits" (
      "key_hash" text PRIMARY KEY,
      "window_started_at" timestamptz NOT NULL DEFAULT NOW(),
      "hit_count" integer NOT NULL DEFAULT 0
    )
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "security_rate_limits_window_started_at_idx"
      ON "security_rate_limits" ("window_started_at")
  `);
  await db.execute(sql`
    DELETE FROM "security_rate_limits"
    WHERE "window_started_at" < NOW() - INTERVAL '1 day'
  `);
  await db.execute(sql`
    ALTER TABLE "products"
      ADD COLUMN IF NOT EXISTS "purchase_limit_per_user" boolean NOT NULL DEFAULT false
  `);
  await db.execute(sql`
    ALTER TABLE "payment_numbers" ALTER COLUMN "phone" DROP NOT NULL
  `).catch(() => undefined);
  await db.execute(sql`
    ALTER TABLE "payment_numbers" ADD COLUMN IF NOT EXISTS "payment_link" text
  `).catch(() => undefined);
  await db.execute(sql`
    ALTER TABLE "deposits"
      ADD COLUMN IF NOT EXISTS "drimpay_reference" text,
      ADD COLUMN IF NOT EXISTS "drimpay_order_id" text
  `);
  await db.execute(sql`
    ALTER TABLE "withdrawals"
      ADD COLUMN IF NOT EXISTS "drimpay_reference" text,
      ADD COLUMN IF NOT EXISTS "drimpay_external_ref" text
  `);
  await db.execute(sql`
    ALTER TABLE "deposits"
      ADD COLUMN IF NOT EXISTS "clapay_transaction_id" text,
      ADD COLUMN IF NOT EXISTS "clapay_signature" text
  `);
  await db.execute(sql`
    ALTER TABLE "withdrawals"
      ADD COLUMN IF NOT EXISTS "clapay_transaction_id" text,
      ADD COLUMN IF NOT EXISTS "clapay_signature" text
  `);
  await db.execute(sql`
    ALTER TABLE "deposits"
      ADD COLUMN IF NOT EXISTS "claude_pay_order_id" text,
      ADD COLUMN IF NOT EXISTS "claude_pay_status_check_count" integer NOT NULL DEFAULT 0
  `);
  await db.execute(sql`
    ALTER TABLE "withdrawals"
      ADD COLUMN IF NOT EXISTS "claude_pay_order_id" text,
      ADD COLUMN IF NOT EXISTS "claude_pay_status_check_count" integer NOT NULL DEFAULT 0
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "deposits_drimpay_reference_idx" ON "deposits" ("drimpay_reference")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "deposits_drimpay_order_id_idx" ON "deposits" ("drimpay_order_id")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "withdrawals_drimpay_reference_idx" ON "withdrawals" ("drimpay_reference")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "withdrawals_drimpay_external_ref_idx" ON "withdrawals" ("drimpay_external_ref")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "deposits_clapay_transaction_id_idx" ON "deposits" ("clapay_transaction_id")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "deposits_clapay_signature_idx" ON "deposits" ("clapay_signature")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "withdrawals_clapay_transaction_id_idx" ON "withdrawals" ("clapay_transaction_id")
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "withdrawals_clapay_signature_idx" ON "withdrawals" ("clapay_signature")
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "deposits_claude_pay_order_id_unique" ON "deposits" ("claude_pay_order_id")
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "withdrawals_claude_pay_order_id_unique" ON "withdrawals" ("claude_pay_order_id")
  `);

  // Ensure countries table exists
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "countries" (
      "id" serial PRIMARY KEY,
      "code" text NOT NULL UNIQUE,
      "name" text NOT NULL,
      "currency" text NOT NULL,
      "phone_prefix" text NOT NULL,
      "operators" text NOT NULL DEFAULT '[]',
      "is_active" boolean NOT NULL DEFAULT true
    )
  `);

  // Never promote a predictable fallback account in production. Missing
  // configuration must leave stored administrator roles unchanged.
  const adminPhone = resolveAdminBootstrapPhone(process.env.ADMIN_PHONE, process.env.NODE_ENV);
  if (!adminPhone) {
    console.warn("ADMIN_PHONE is required for production administrator provisioning; existing roles were left unchanged.");
  } else {
    const existingAdmin = await db.select().from(users).where(eq(users.phone, adminPhone));
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminPin = process.env.ADMIN_PIN;

    if (existingAdmin.length === 0) {
      if (!adminPassword) {
        console.warn("No administrator exists yet; set ADMIN_PASSWORD to provision the initial admin.");
      } else {
        const hashedPassword = await bcrypt.hash(adminPassword, 12);
        await db.insert(users).values({
          fullName: "Super Admin",
          phone: adminPhone,
          country: "PH",
          password: hashedPassword,
          referralCode: "ADMIN1",
          balance: "0",
          isAdmin: true,
          isSuperAdmin: true,
          adminPin: adminPin ? await hashAdminPin(adminPin) : null,
        });
        console.log("Super admin created");
        if (adminPin) console.log("Super admin PIN configured");
      }
    } else if (!mayProvisionExistingAdmin(existingAdmin[0])) {
      console.warn("ADMIN_PHONE matches a non-admin account; startup left its role and credentials unchanged.");
    } else {
      const updateData: any = { country: "PH" };
      let adminPasswordChanged = false;
      let adminPinChanged = false;
      if (adminPassword) {
        const passwordMatches = isBcryptHash(existingAdmin[0].password)
          && await verifyPassword(adminPassword, existingAdmin[0].password);
        if (!passwordMatches) {
          updateData.password = await bcrypt.hash(adminPassword, 12);
          adminPasswordChanged = true;
          console.log("Super admin password updated");
        }
      }
      if (adminPin) {
        const storedPinMatches = existingAdmin[0].adminPin
          ? await verifyAdminPin(adminPin, existingAdmin[0].adminPin)
          : false;
        if (!storedPinMatches) {
          updateData.adminPin = await hashAdminPin(adminPin);
          adminPinChanged = true;
          console.log("Super admin PIN updated");
        }
      }
      await db.update(users)
        .set(updateData)
        .where(eq(users.phone, adminPhone));
      if (adminPinChanged || adminPasswordChanged) {
        await db.execute(sql`DELETE FROM "session" WHERE sess->>'userId' = ${String(existingAdmin[0].id)}`);
      }
      console.log(existingAdmin[0].isSuperAdmin || adminPassword
        ? "Super admin access verified"
        : "Administrator access preserved");
    }
  }

  const configuredPins = await db.select({ id: users.id, adminPin: users.adminPin })
    .from(users)
    .where(isNotNull(users.adminPin));
  for (const account of configuredPins) {
    if (!account.adminPin || isBcryptHash(account.adminPin)) continue;
    const hashedPin = await hashAdminPin(account.adminPin);
    await db.update(users)
      .set({ adminPin: hashedPin })
      .where(and(eq(users.id, account.id), eq(users.adminPin, account.adminPin)));
  }

  // Seed the Philippines as the only public country on a fresh install.
  const existingCountries = await db.select().from(countries);
  if (existingCountries.length === 0) {
    await db.insert(countries).values({
      code: "PH",
      name: "Philippines",
      currency: "PHP",
      phonePrefix: "63",
      operators: "[]",
      isActive: true,
    });
    console.log("Country added: Philippines");
  } else {
    console.log(`Countries skipped — ${existingCountries.length} existing countries preserved`);
  }

  // One-time country launch migration: keep historical country/account records,
  // but expose only the Philippines and PHP to new app flows.
  const philippinesMigrationKey = "philippinesLaunchV2";
  const philippinesMigration = await db.select({ key: platformSettings.key })
    .from(platformSettings)
    .where(eq(platformSettings.key, philippinesMigrationKey))
    .limit(1);
  if (philippinesMigration.length === 0) {
    await db.transaction(async (tx) => {
      const [philippines] = await tx.select({ id: countries.id })
        .from(countries)
        .where(eq(countries.code, "PH"))
        .limit(1);
      if (philippines) {
        await tx.update(countries)
          .set({
            name: "Philippines",
            currency: "PHP",
            phonePrefix: "63",
            isActive: true,
          })
          .where(eq(countries.id, philippines.id));
      } else {
        await tx.insert(countries).values({
          code: "PH",
          name: "Philippines",
          currency: "PHP",
          phonePrefix: "63",
          operators: "[]",
          isActive: true,
        });
      }
      await tx.update(countries)
        .set({ isActive: false })
        .where(sql`upper(${countries.code}) <> 'PH'`);
      await tx.update(users)
        .set({ country: "PH" })
        .where(sql`upper(${users.country}) <> 'PH'`);

      const migratedDefaults = [
        { key: "signupBonus", oldValue: "200", value: "20" },
        { key: "signupBonus", oldValue: "500", value: "20" },
        { key: "minWithdrawal", oldValue: "1000", value: "30" },
        { key: "minWithdrawal", oldValue: "1200", value: "30" },
        { key: "minWithdrawal", oldValue: "1500", value: "30" },
        { key: "withdrawalFees", oldValue: "15", value: "0" },
        { key: "withdrawalFees", oldValue: "18", value: "0" },
        { key: "withdrawalStartHour", oldValue: "8", value: "9" },
        { key: "ashtechEnabled", oldValue: "true", value: "false" },
        { key: "ashtechCountries", oldValue: "BF,TG,CM,BJ", value: "" },
        { key: "ppayprosPayinCountries", oldValue: "BJ", value: "" },
        { key: "supportLabel", oldValue: "Service client", value: "Customer support" },
        { key: "support2Label", oldValue: "Service client 2", value: "Customer support 2" },
        { key: "channelLabel", oldValue: "Chaîne officielle", value: "Official channel" },
        { key: "groupLabel", oldValue: "Groupe de discussion", value: "Discussion group" },
        {
          key: "noticeText",
          oldValue: "Scotgold Resources Ltd. explore des projets aurifères en Écosse, dont la mine de Cononish dans les Highlands.",
          value: "Scotgold Resources Ltd. explores gold projects in Scotland, including the Cononish mine in the Highlands.",
        },
      ];
      for (const setting of migratedDefaults) {
        await tx.update(platformSettings)
          .set({ value: setting.value })
          .where(and(
            eq(platformSettings.key, setting.key),
            eq(platformSettings.value, setting.oldValue),
          ));
      }
      await tx.update(platformSettings)
        .set({ value: "Asia/Manila" })
        .where(and(
          eq(platformSettings.key, "withdrawalTimezone"),
          eq(platformSettings.value, "Africa/Ndjamena"),
        ));
      await tx.insert(platformSettings)
        .values({ key: philippinesMigrationKey, value: "1" })
        .onConflictDoNothing();
    });
    console.log("Philippines defaults applied; historical country and transaction records preserved");
  }

  // One-time migration: replace old invitation tiers while preserving claimed-task history.
  const invitationTaskMigrationKey = "invitationTaskTiersV2";
  const invitationTaskMigration = await db.select({ key: platformSettings.key })
    .from(platformSettings)
    .where(eq(platformSettings.key, invitationTaskMigrationKey))
    .limit(1);
  if (invitationTaskMigration.length === 0) {
    const existingTasks = await db.select().from(tasks);
    const retainedTaskIds = new Set<number>();

    for (const { taskKey, ...tier } of INVITATION_TASK_DEFAULTS) {
      const existing = existingTasks.find(task => task.name === taskKey);
      if (existing) {
        await db.update(tasks).set(tier).where(eq(tasks.id, existing.id));
        retainedTaskIds.add(existing.id);
      } else {
        const [inserted] = await db.insert(tasks)
          .values(tier)
          .returning({ id: tasks.id });
        if (inserted) retainedTaskIds.add(inserted.id);
      }
    }

    const legacyTaskNames = new Set([
      "Parrain Bronze",
      "Parrain Argent",
      "Parrain Or",
      "Parrain Platine",
      "Parrain Diamant",
      "Parrain Elite",
    ]);
    const obsoleteTaskIds = existingTasks
      .filter(task => (
        task.name.startsWith(INVITATION_TASK_KEY_PREFIX) || legacyTaskNames.has(task.name)
      ) && !retainedTaskIds.has(task.id))
      .map(task => task.id);
    if (obsoleteTaskIds.length > 0) {
      await db.update(tasks).set({ isActive: false }).where(inArray(tasks.id, obsoleteTaskIds));
    }

    await db.insert(platformSettings).values({ key: invitationTaskMigrationKey, value: "1" });
    console.log("Invitation task tiers migrated to the five requested milestones");
  }

  // Convert existing invitation rewards from CFA to PHP once, without changing claimed rewards or custom task edits.
  const invitationRewardConversionKey = "invitationTaskCfaToPhpV1";
  const invitationRewardConversion = await db.select({ key: platformSettings.key })
    .from(platformSettings)
    .where(eq(platformSettings.key, invitationRewardConversionKey))
    .limit(1);
  if (invitationRewardConversion.length === 0) {
    await db.transaction(async (tx) => {
      for (const tier of INVITATION_TASK_CFA_REWARDS) {
        const convertedTask = INVITATION_TASK_DEFAULTS.find(task => task.taskKey === tier.taskKey);
        if (!convertedTask) continue;

        await tx.update(tasks)
          .set({ reward: convertedTask.reward })
          .where(and(
            eq(tasks.name, tier.taskKey),
            eq(tasks.isActive, true),
            eq(tasks.reward, tier.rewardCfa),
          ));

        await tx.update(tasks)
          .set({ description: convertedTask.description })
          .where(and(
            eq(tasks.name, tier.taskKey),
            eq(tasks.isActive, true),
            eq(tasks.description, `Inviter ${tier.requiredInvites} personnes à investir`),
          ));
      }

      await tx.insert(platformSettings)
        .values({ key: invitationRewardConversionKey, value: "1" })
        .onConflictDoNothing();
    });
    console.log("Invitation task rewards converted from CFA to PHP");
  }

  // Retire only the old demo payment links. Do not invent a Philippine payment provider.
  const paymentSetupMigrationKey = "philippinesPaymentSetupV1";
  const paymentSetupMigration = await db.select({ key: platformSettings.key })
    .from(platformSettings)
    .where(eq(platformSettings.key, paymentSetupMigrationKey))
    .limit(1);
  if (paymentSetupMigration.length === 0) {
    await db.transaction(async (tx) => {
      await tx.update(paymentChannels)
        .set({ isActive: false })
        .where(or(
          and(
            eq(paymentChannels.name, "LeekPay"),
            eq(paymentChannels.redirectUrl, "https://leekpay.com/pay"),
          ),
          and(
            eq(paymentChannels.name, "FedaPay"),
            eq(paymentChannels.redirectUrl, "https://fedapay.com/payment"),
          ),
        ));
      await tx.insert(platformSettings)
        .values({ key: paymentSetupMigrationKey, value: "1" })
        .onConflictDoNothing();
    });
  }

  // Check if settings exist - apply new values for new keys or update existing
  const existingSettings = await db.select().from(platformSettings);
  const requiredSettings = [
    { key: "supportLink", value: "https://t.me/sybotx" },
    { key: "supportType", value: "telegram" },
    { key: "supportLabel", value: "Customer support" },
    { key: "support2Link", value: "https://t.me/sybotx" },
    { key: "support2Type", value: "telegram" },
    { key: "support2Label", value: "Customer support 2" },
    { key: "channelLink", value: "https://t.me/sybotx" },
    { key: "channelType", value: "telegram" },
    { key: "channelLabel", value: "Official channel" },
    { key: "groupLink", value: "https://t.me/sybotx" },
    { key: "groupType", value: "telegram" },
    { key: "groupLabel", value: "Discussion group" },
    { key: "popupButtonLabel", value: DEFAULT_HOME_POPUP_BUTTON_LABEL },
    { key: "noticeText", value: "Scotgold Resources Ltd. explores gold projects in Scotland, including the Cononish mine in the Highlands." },
    { key: "supportEnabled", value: "true" },
    { key: "support2Enabled", value: "true" },
    { key: "channelEnabled", value: "true" },
    { key: "groupEnabled", value: "true" },
    { key: "minDeposit", value: "300" },
    { key: "minWithdrawal", value: "30" },
    { key: "withdrawalFees", value: "0" },
    { key: "withdrawalStartHour", value: "9" },
    { key: "withdrawalEndHour", value: "17" },
    { key: "maxWithdrawalsPerDay", value: "1" },
    { key: "level1Commission", value: "25" },
    { key: "level2Commission", value: "3" },
    { key: "level3Commission", value: "2" },
    { key: "signupBonus", value: "20" },
    { key: "withdrawalTimezone", value: "Asia/Manila" },
    { key: "omnipayEnabled", value: "false" },
    { key: "omnipayChannelName", value: "OmniPay" },
    { key: "omnipayCallbackKey", value: "" },
    { key: "sendavapayEnabled", value: "false" },
    { key: "sendavapayChannelName", value: "SendavaPay" },
    { key: "sendavapayWebhookSecret", value: "" },
    { key: "westpayEnabled", value: "false" },
    { key: "westpayChannelName", value: "WestPay" },
    { key: "westpayCountries", value: "" },
    { key: "westpayWebhookSecret", value: "" },
    { key: "ashtechEnabled", value: "false" },
    { key: "ashtechChannelName", value: "AshtechPay" },
    { key: "ashtechCountries", value: "" },
    { key: "ashtechWebhookSecret", value: "" },
    { key: "ppayprosPayinCountries", value: "" },
    { key: "ppayprosPayinCiConfirmed", value: "false" },
    { key: "ppayprosPayoutCiConfirmed", value: "false" },
    { key: "inpayEnabled", value: "false" },
    { key: "inpayChannelName", value: "InPay" },
    { key: "inpayCountries", value: "" },
    { key: "clapayPayinEnabled", value: "false" },
    { key: "clapayPayinCountries", value: "" },
    { key: "clapayPayoutEnabled", value: "false" },
    { key: "clapayPayoutCountries", value: "" },
    { key: "claudePayPayinEnabled", value: "false" },
    { key: "claudePayPayinCountries", value: "PH" },
    { key: "claudePayPayoutEnabled", value: "false" },
    { key: "claudePayPayoutCountries", value: "PH" },
    { key: "claudePayPayoutPaymayaBankCode", value: "" },
  ];

  for (const settingData of requiredSettings) {
    const existing = existingSettings.find(s => s.key === settingData.key);
    const isSensitive = /secret|key|token|password/i.test(settingData.key);
    if (!existing) {
      await db.insert(platformSettings).values(settingData);
      console.log(`Setting added: ${settingData.key}${isSensitive ? "" : ` = ${settingData.value}`}`);
    } else if (
      settingData.key === "noticeText" &&
      /roboticsfund|sybotx|zijin mining|disney|walt|pixar|marvel|star wars/i.test(existing.value)
    ) {
      await db.update(platformSettings)
        .set({ value: settingData.value })
        .where(eq(platformSettings.key, settingData.key));
      console.log(`Setting updated: ${settingData.key} = ${settingData.value}`);
    } else {
      console.log(`Setting preserved: ${existing.key}${isSensitive ? "" : ` = ${existing.value}`}`);
    }
  }

  const depositMinimumMigrationKey = "depositMinimumPhp300V1";
  const depositMinimumMigration = await db.select({ key: platformSettings.key })
    .from(platformSettings)
    .where(eq(platformSettings.key, depositMinimumMigrationKey))
    .limit(1);
  if (depositMinimumMigration.length === 0) {
    await db.transaction(async (tx) => {
      const currentMinimum = await tx.select({ value: platformSettings.value })
        .from(platformSettings)
        .where(eq(platformSettings.key, "minDeposit"))
        .limit(1);
      if (currentMinimum[0] && ["3000", "4000"].includes(currentMinimum[0].value.trim())) {
        await tx.update(platformSettings)
          .set({ value: "300" })
          .where(eq(platformSettings.key, "minDeposit"));
        console.log("Setting updated: minDeposit = 300");
      }
      await tx.insert(platformSettings)
        .values({ key: depositMinimumMigrationKey, value: "1" })
        .onConflictDoNothing();
    });
  }

  const popupImageDefaultMigrationKey = "homePopupDefaultImageV1";
  const popupImageDefaultMigration = await db.select({ key: platformSettings.key })
    .from(platformSettings)
    .where(eq(platformSettings.key, popupImageDefaultMigrationKey))
    .limit(1);
  if (popupImageDefaultMigration.length === 0) {
    await db.transaction(async (tx) => {
      const popupImageSetting = await tx.select({ value: platformSettings.value })
        .from(platformSettings)
        .where(eq(platformSettings.key, "popupImage"))
        .limit(1);

      if (popupImageSetting.length === 0) {
        await tx.insert(platformSettings)
          .values({ key: "popupImage", value: DEFAULT_HOME_POPUP_IMAGE_PATH })
          .onConflictDoNothing();
      } else if (!popupImageSetting[0].value.trim()) {
        await tx.update(platformSettings)
          .set({ value: DEFAULT_HOME_POPUP_IMAGE_PATH })
          .where(eq(platformSettings.key, "popupImage"));
      }

      await tx.insert(platformSettings)
        .values({ key: popupImageDefaultMigrationKey, value: "1" })
        .onConflictDoNothing();
    });
  }

  const popupButtonLabelMigrationKey = "homePopupButtonLabelEnglishV1";
  const popupButtonLabelMigration = await db.select({ key: platformSettings.key })
    .from(platformSettings)
    .where(eq(platformSettings.key, popupButtonLabelMigrationKey))
    .limit(1);
  if (popupButtonLabelMigration.length === 0) {
    await db.transaction(async (tx) => {
      const popupButtonLabelSetting = await tx.select({ value: platformSettings.value })
        .from(platformSettings)
        .where(eq(platformSettings.key, "popupButtonLabel"))
        .limit(1);

      if (popupButtonLabelSetting.length === 0) {
        await tx.insert(platformSettings)
          .values({ key: "popupButtonLabel", value: DEFAULT_HOME_POPUP_BUTTON_LABEL })
          .onConflictDoNothing();
      } else if (popupButtonLabelSetting[0].value.trim() === LEGACY_DEFAULT_HOME_POPUP_BUTTON_LABEL) {
        await tx.update(platformSettings)
          .set({ value: DEFAULT_HOME_POPUP_BUTTON_LABEL })
          .where(eq(platformSettings.key, "popupButtonLabel"));
      }

      await tx.insert(platformSettings)
        .values({ key: popupButtonLabelMigrationKey, value: "1" })
        .onConflictDoNothing();
    });
  }
  console.log("Settings check complete");

  console.log("Database seeding complete!");
}
