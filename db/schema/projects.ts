// Schema source of truth (drizzle-kit only; NOT imported at runtime — app uses supabase-js).
// Please look at CONTRIBUTING.md for more information on how to change the schema.
//
// Design: docs/superpowers/specs/2026-12-08-projekty-design.md
//
// Projekty — registr projektů (karta projektu z individuálního portfolia).
// - A project exists once and is public to every signed-in profile.
// - It belongs (účetně / fakturačně) to exactly one team company: `accounting_team_id`.
//   Members may come from any team (crossprojekty).
// - Anyone joins a project by themselves (no approval).
// - Visibility is split by table, because RLS is row-level:
//     project_members            role + role description  → everyone
//     project_member_shares      share % / Kč             → members of the project, coaches, admins
//     project_member_reflections self-evaluation, feedback, ATP → the person, coaches, admins
// - Photos of the project (gallery) are public; members, coaches and admins add / remove them.
// - Learning cycle (playbook): Premotorola before the project (columns `pre_*` on the private
//   reflection), Postmotorola after each milestone (project_postmotorolas, private), and ATP
//   linked to the person's published essays (project_member_essays, public like the essays).
// - Hours come from Čas: every project owns one `time_tags` row (direction `project`).
//
// Not modelled here (custom migration):
// - Trigger `projects_sync_time_tag` — creates / renames the project's Čas tag.
// - Function `project_member_hours(uuid[])` — tracked hours per member across team boundaries.
import { sql } from "drizzle-orm"
import {
	bigint,
	check,
	date,
	foreignKey,
	index,
	integer,
	numeric,
	pgPolicy,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core"

import { essays } from "./essays"
import { profiles } from "./profiles"
import { teams } from "./teams"

/** Project ids the caller is a member of. */
const MY_PROJECTS = sql`(SELECT pm.project_id FROM project_members pm WHERE pm.profile_id = current_profile_id())`

export const projects = pgTable("projects", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: text().notNull(),
	description: text(),
	/** Storage key in the `avatars` bucket (same as `teams.picture`). */
	logo: text(),
	websiteUrl: text("website_url"),
	instagramUrl: text("instagram_url"),
	facebookUrl: text("facebook_url"),
	linkedinUrl: text("linkedin_url"),
	tiktokUrl: text("tiktok_url"),
	startedOn: date("started_on"),
	/** NULL = still running. */
	endedOn: date("ended_on"),
	/** Team company the project is invoiced / booked under. */
	accountingTeamId: uuid("accounting_team_id").notNull(),
	/** Total revenue of the project in whole CZK (public). */
	revenueCzk: bigint("revenue_czk", { mode: "number" }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	createdByProfileId: uuid("created_by_profile_id"),
	updatedByProfileId: uuid("updated_by_profile_id"),
}, (table) => [
	/** One project per name (case- and whitespace-insensitive): no duplicates. */
	uniqueIndex("projects_name_key").using("btree", sql`lower(btrim(${table.name}))`),
	index("projects_accounting_team_idx").using("btree", table.accountingTeamId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.accountingTeamId],
			foreignColumns: [teams.id],
			name: "projects_accounting_team_id_fkey"
		}).onDelete("restrict"),
	foreignKey({
			columns: [table.createdByProfileId],
			foreignColumns: [profiles.id],
			name: "projects_created_by_profile_id_fkey"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.updatedByProfileId],
			foreignColumns: [profiles.id],
			name: "projects_updated_by_profile_id_fkey"
		}).onDelete("set null"),
	check("projects_name_check", sql`char_length(btrim(${table.name})) BETWEEN 1 AND 60`),
	check("projects_description_check", sql`${table.description} IS NULL OR char_length(${table.description}) <= 2000`),
	check("projects_dates_check", sql`${table.endedOn} IS NULL OR ${table.startedOn} IS NULL OR ${table.endedOn} >= ${table.startedOn}`),
	check("projects_revenue_check", sql`${table.revenueCzk} IS NULL OR ${table.revenueCzk} >= 0`),
	pgPolicy("Authenticated users can view projects", { as: "permissive", for: "select", to: ["authenticated"], using: sql`true` }),
	pgPolicy("Users can create projects", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`(created_by_profile_id = current_profile_id())` }),
	pgPolicy("Members, coaches and admins can update projects", { as: "permissive", for: "update", to: ["authenticated"], using: sql`(is_coach_or_admin() OR id IN ${MY_PROJECTS})`, withCheck: sql`(is_coach_or_admin() OR id IN ${MY_PROJECTS})` }),
	pgPolicy("Coaches and admins can delete projects", { as: "permissive", for: "delete", to: ["authenticated"], using: sql`is_coach_or_admin()` }),
]).enableRLS()

/** Public part of a member's project card: who is in the project and in which role. */
export const projectMembers = pgTable("project_members", {
	projectId: uuid("project_id").notNull(),
	profileId: uuid("profile_id").notNull(),
	role: text(),
	roleDescription: text("role_description"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	primaryKey({ columns: [table.projectId, table.profileId], name: "project_members_pkey" }),
	index("project_members_profile_idx").using("btree", table.profileId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "project_members_project_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.profileId],
			foreignColumns: [profiles.id],
			name: "project_members_profile_id_fkey"
		}).onDelete("cascade"),
	check("project_members_role_check", sql`${table.role} IS NULL OR char_length(${table.role}) <= 80`),
	check("project_members_role_description_check", sql`${table.roleDescription} IS NULL OR char_length(${table.roleDescription}) <= 2000`),
	pgPolicy("Authenticated users can view project members", { as: "permissive", for: "select", to: ["authenticated"], using: sql`true` }),
	pgPolicy("Users can join projects", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`(profile_id = current_profile_id() OR is_coach_or_admin())` }),
	pgPolicy("Users can update own project membership", { as: "permissive", for: "update", to: ["authenticated"], using: sql`(profile_id = current_profile_id() OR is_coach_or_admin())`, withCheck: sql`(profile_id = current_profile_id() OR is_coach_or_admin())` }),
	pgPolicy("Users can leave projects", { as: "permissive", for: "delete", to: ["authenticated"], using: sql`(profile_id = current_profile_id() OR is_coach_or_admin())` }),
]).enableRLS()

/** A member's share of the project revenue: visible inside the project only. */
export const projectMemberShares = pgTable("project_member_shares", {
	projectId: uuid("project_id").notNull(),
	profileId: uuid("profile_id").notNull(),
	sharePercent: numeric("share_percent", { precision: 5, scale: 2 }),
	shareCzk: bigint("share_czk", { mode: "number" }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	primaryKey({ columns: [table.projectId, table.profileId], name: "project_member_shares_pkey" }),
	foreignKey({
			columns: [table.projectId, table.profileId],
			foreignColumns: [projectMembers.projectId, projectMembers.profileId],
			name: "project_member_shares_member_fkey"
		}).onDelete("cascade"),
	check("project_member_shares_percent_check", sql`${table.sharePercent} IS NULL OR (${table.sharePercent} >= 0 AND ${table.sharePercent} <= 100)`),
	check("project_member_shares_czk_check", sql`${table.shareCzk} IS NULL OR ${table.shareCzk} >= 0`),
	pgPolicy("Project members, coaches and admins can view shares", { as: "permissive", for: "select", to: ["authenticated"], using: sql`(profile_id = current_profile_id() OR is_coach_or_admin() OR project_id IN ${MY_PROJECTS})` }),
	pgPolicy("Users can create own share", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`(profile_id = current_profile_id() OR is_coach_or_admin())` }),
	pgPolicy("Users can update own share", { as: "permissive", for: "update", to: ["authenticated"], using: sql`(profile_id = current_profile_id() OR is_coach_or_admin())`, withCheck: sql`(profile_id = current_profile_id() OR is_coach_or_admin())` }),
	pgPolicy("Users can delete own share", { as: "permissive", for: "delete", to: ["authenticated"], using: sql`(profile_id = current_profile_id() OR is_coach_or_admin())` }),
]).enableRLS()

/** Private part of a member's project card: self-evaluation, feedback from others, ATP. */
export const projectMemberReflections = pgTable("project_member_reflections", {
	projectId: uuid("project_id").notNull(),
	profileId: uuid("profile_id").notNull(),
	selfEvaluation: text("self_evaluation"),
	peerFeedback: text("peer_feedback"),
	/** Applying Theory to Practice: which theory the person applied in the project and how it went. */
	atp: text(),
	/** Premotorola — what I want to learn in this project. */
	preLearningGoals: text("pre_learning_goals"),
	/** Premotorola — which theory (books, TS) I want to try here. */
	preTheory: text("pre_theory"),
	/** Premotorola — which skills I want to practise. */
	preSkills: text("pre_skills"),
	/** Premotorola — how I will know it worked. */
	preSuccessCriteria: text("pre_success_criteria"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	primaryKey({ columns: [table.projectId, table.profileId], name: "project_member_reflections_pkey" }),
	foreignKey({
			columns: [table.projectId, table.profileId],
			foreignColumns: [projectMembers.projectId, projectMembers.profileId],
			name: "project_member_reflections_member_fkey"
		}).onDelete("cascade"),
	check("project_member_reflections_self_evaluation_check", sql`${table.selfEvaluation} IS NULL OR char_length(${table.selfEvaluation}) <= 5000`),
	check("project_member_reflections_peer_feedback_check", sql`${table.peerFeedback} IS NULL OR char_length(${table.peerFeedback}) <= 5000`),
	check("project_member_reflections_atp_check", sql`${table.atp} IS NULL OR char_length(${table.atp}) <= 5000`),
	check("project_member_reflections_premotorola_check", sql`(${table.preLearningGoals} IS NULL OR char_length(${table.preLearningGoals}) <= 3000)
		AND (${table.preTheory} IS NULL OR char_length(${table.preTheory}) <= 3000)
		AND (${table.preSkills} IS NULL OR char_length(${table.preSkills}) <= 3000)
		AND (${table.preSuccessCriteria} IS NULL OR char_length(${table.preSuccessCriteria}) <= 3000)`),
	pgPolicy("Owners, coaches and admins can view reflections", { as: "permissive", for: "select", to: ["authenticated"], using: sql`(profile_id = current_profile_id() OR is_coach_or_admin())` }),
	pgPolicy("Users can create own reflection", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`(profile_id = current_profile_id())` }),
	pgPolicy("Users can update own reflection", { as: "permissive", for: "update", to: ["authenticated"], using: sql`(profile_id = current_profile_id())`, withCheck: sql`(profile_id = current_profile_id())` }),
	pgPolicy("Users can delete own reflection", { as: "permissive", for: "delete", to: ["authenticated"], using: sql`(profile_id = current_profile_id() OR is_coach_or_admin())` }),
]).enableRLS()

/** Photos of the project for its page (gallery); files live in the public `images` bucket. */
export const projectImages = pgTable("project_images", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	projectId: uuid("project_id").notNull(),
	/** `project-image/<project_id>/<file>` in the `images` bucket. */
	storageKey: text("storage_key").notNull(),
	width: integer(),
	height: integer(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	createdByProfileId: uuid("created_by_profile_id"),
}, (table) => [
	index("project_images_project_idx").using("btree", table.projectId.asc().nullsLast().op("uuid_ops"), table.createdAt.asc().nullsLast().op("timestamptz_ops")),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "project_images_project_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.createdByProfileId],
			foreignColumns: [profiles.id],
			name: "project_images_created_by_profile_id_fkey"
		}).onDelete("set null"),
	// A row may only point at a file uploaded for its own project.
	check("project_images_storage_key_check", sql`${table.storageKey} LIKE ('project-image/' || ${table.projectId}::text || '/%')`),
	check("project_images_size_check", sql`(${table.width} IS NULL OR ${table.width} > 0) AND (${table.height} IS NULL OR ${table.height} > 0)`),
	pgPolicy("Authenticated users can view project images", { as: "permissive", for: "select", to: ["authenticated"], using: sql`true` }),
	pgPolicy("Members, coaches and admins can add project images", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`(created_by_profile_id = current_profile_id() AND (is_coach_or_admin() OR project_id IN ${MY_PROJECTS}))` }),
	pgPolicy("Members, coaches and admins can delete project images", { as: "permissive", for: "delete", to: ["authenticated"], using: sql`(is_coach_or_admin() OR project_id IN ${MY_PROJECTS})` }),
]).enableRLS()

/** Postmotorola: a person's reflection after a milestone of the project (private, like the reflection). */
export const projectPostmotorolas = pgTable("project_postmotorolas", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	projectId: uuid("project_id").notNull(),
	profileId: uuid("profile_id").notNull(),
	/** What the reflection is about: a milestone, event, customer delivery, or the end of the project. */
	milestone: text().notNull(),
	occurredOn: date("occurred_on").notNull(),
	wentWell: text("went_well"),
	wentBadly: text("went_badly"),
	learned: text(),
	doBetter: text("do_better"),
	intoPractice: text("into_practice"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("project_postmotorolas_member_idx").using("btree", table.projectId.asc().nullsLast().op("uuid_ops"), table.profileId.asc().nullsLast().op("uuid_ops"), table.occurredOn.desc().nullsFirst().op("date_ops")),
	foreignKey({
			columns: [table.projectId, table.profileId],
			foreignColumns: [projectMembers.projectId, projectMembers.profileId],
			name: "project_postmotorolas_member_fkey"
		}).onDelete("cascade"),
	check("project_postmotorolas_milestone_check", sql`char_length(btrim(${table.milestone})) BETWEEN 1 AND 120`),
	check("project_postmotorolas_text_check", sql`(${table.wentWell} IS NULL OR char_length(${table.wentWell}) <= 3000)
		AND (${table.wentBadly} IS NULL OR char_length(${table.wentBadly}) <= 3000)
		AND (${table.learned} IS NULL OR char_length(${table.learned}) <= 3000)
		AND (${table.doBetter} IS NULL OR char_length(${table.doBetter}) <= 3000)
		AND (${table.intoPractice} IS NULL OR char_length(${table.intoPractice}) <= 3000)`),
	pgPolicy("Owners, coaches and admins can view postmotorolas", { as: "permissive", for: "select", to: ["authenticated"], using: sql`(profile_id = current_profile_id() OR is_coach_or_admin())` }),
	pgPolicy("Users can create own postmotorolas", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`(profile_id = current_profile_id())` }),
	pgPolicy("Users can update own postmotorolas", { as: "permissive", for: "update", to: ["authenticated"], using: sql`(profile_id = current_profile_id())`, withCheck: sql`(profile_id = current_profile_id())` }),
	pgPolicy("Users can delete own postmotorolas", { as: "permissive", for: "delete", to: ["authenticated"], using: sql`(profile_id = current_profile_id())` }),
]).enableRLS()

/**
 * ATP: the person's own published essays whose theory they applied in the project. Public like
 * the essays themselves (the essays RLS still hides anything unpublished).
 */
export const projectMemberEssays = pgTable("project_member_essays", {
	projectId: uuid("project_id").notNull(),
	profileId: uuid("profile_id").notNull(),
	essayId: uuid("essay_id").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	primaryKey({ columns: [table.projectId, table.profileId, table.essayId], name: "project_member_essays_pkey" }),
	index("project_member_essays_essay_idx").using("btree", table.essayId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.projectId, table.profileId],
			foreignColumns: [projectMembers.projectId, projectMembers.profileId],
			name: "project_member_essays_member_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.essayId],
			foreignColumns: [essays.id],
			name: "project_member_essays_essay_id_fkey"
		}).onDelete("cascade"),
	pgPolicy("Authenticated users can view project essays", { as: "permissive", for: "select", to: ["authenticated"], using: sql`true` }),
	pgPolicy("Users can link own published essays", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`(profile_id = current_profile_id() AND essay_id IN (SELECT e.id FROM essays e WHERE e.author_profile_id = current_profile_id() AND e.published_at IS NOT NULL))` }),
	pgPolicy("Users can unlink own essays", { as: "permissive", for: "delete", to: ["authenticated"], using: sql`(profile_id = current_profile_id())` }),
]).enableRLS()
