// Schema source of truth (drizzle-kit only; NOT imported at runtime — app uses supabase-js).
import { pgTable, pgEnum, foreignKey, pgPolicy, uuid, text, integer, timestamp, index, uniqueIndex, check, jsonb, primaryKey } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

import { profiles } from "./profiles"
import { rooms } from "./reservations"
import { attendanceStatus } from "./team-activities"
import { teams } from "./teams"

const OWN_TEAM_IDS = sql`(SELECT team_id FROM profiles WHERE id = current_profile_id() AND access_removed_at IS NULL)`
const OWN_TEAM_SESSION_IDS = sql`(SELECT id FROM training_sessions WHERE team_id IN ${OWN_TEAM_IDS})`
const FACILITATED_SESSION_IDS = sql`(SELECT training_session_id FROM training_session_facilitators WHERE profile_id = current_profile_id())`

export const trainingSessions = pgTable("training_sessions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	teamId: uuid("team_id").notNull(),
	topic: text().notNull(),
	description: text(),
	startsAt: timestamp("starts_at", { withTimezone: true, mode: 'string' }).notNull(),
	endsAt: timestamp("ends_at", { withTimezone: true, mode: 'string' }).notNull(),
	roomId: uuid("room_id"),
	locationNote: text("location_note"),
	guestCapacity: integer("guest_capacity").default(0).notNull(),
	cancelledAt: timestamp("cancelled_at", { withTimezone: true, mode: 'string' }),
	cancelledByProfileId: uuid("cancelled_by_profile_id"),
	removedAt: timestamp("removed_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	createdByProfileId: uuid("created_by_profile_id").notNull(),
	updatedByProfileId: uuid("updated_by_profile_id").notNull(),
}, (table) => [
	index("training_sessions_team_starts_at_idx").using("btree", table.teamId.asc().nullsLast().op("uuid_ops"), table.startsAt.asc().nullsLast().op("timestamptz_ops")),
	index("training_sessions_starts_at_idx").using("btree", table.startsAt.asc().nullsLast().op("timestamptz_ops")).where(sql`removed_at IS NULL`),
	check("training_sessions_time_check", sql`ends_at > starts_at`),
	check("training_sessions_capacity_check", sql`guest_capacity >= 0 AND guest_capacity <= 50`),
	check("training_sessions_topic_check", sql`char_length(topic) >= 1 AND char_length(topic) <= 200`),
	check("training_sessions_description_check", sql`description IS NULL OR char_length(description) <= 2000`),
	check("training_sessions_location_note_check", sql`location_note IS NULL OR char_length(location_note) <= 200`),
	foreignKey({ columns: [table.teamId], foreignColumns: [teams.id], name: "training_sessions_team_id_fkey" }).onDelete("cascade"),
	foreignKey({ columns: [table.roomId], foreignColumns: [rooms.id], name: "training_sessions_room_id_fkey" }).onDelete("set null"),
	foreignKey({ columns: [table.cancelledByProfileId], foreignColumns: [profiles.id], name: "training_sessions_cancelled_by_profile_id_fkey" }).onDelete("set null"),
	foreignKey({ columns: [table.createdByProfileId], foreignColumns: [profiles.id], name: "training_sessions_created_by_profile_id_fkey" }).onDelete("restrict"),
	foreignKey({ columns: [table.updatedByProfileId], foreignColumns: [profiles.id], name: "training_sessions_updated_by_profile_id_fkey" }).onDelete("restrict"),
	pgPolicy("Authenticated can view training sessions", { as: "permissive", for: "select", to: ["authenticated"], using: sql`removed_at IS NULL` }),
	pgPolicy("Team members can create training sessions", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`team_id IN ${OWN_TEAM_IDS}` }),
	pgPolicy("Team members can update training sessions", { as: "permissive", for: "update", to: ["authenticated"], using: sql`team_id IN ${OWN_TEAM_IDS}`, withCheck: sql`team_id IN ${OWN_TEAM_IDS}` }),
]).enableRLS()

export const trainingSessionFacilitators = pgTable("training_session_facilitators", {
	trainingSessionId: uuid("training_session_id").notNull(),
	profileId: uuid("profile_id").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	createdByProfileId: uuid("created_by_profile_id").notNull(),
}, (table) => [
	primaryKey({ columns: [table.trainingSessionId, table.profileId], name: "training_session_facilitators_pkey" }),
	index("training_session_facilitators_profile_idx").using("btree", table.profileId.asc().nullsLast().op("uuid_ops")),
	foreignKey({ columns: [table.trainingSessionId], foreignColumns: [trainingSessions.id], name: "training_session_facilitators_session_id_fkey" }).onDelete("cascade"),
	foreignKey({ columns: [table.profileId], foreignColumns: [profiles.id], name: "training_session_facilitators_profile_id_fkey" }).onDelete("cascade"),
	foreignKey({ columns: [table.createdByProfileId], foreignColumns: [profiles.id], name: "training_session_facilitators_created_by_profile_id_fkey" }).onDelete("restrict"),
	pgPolicy("Authenticated can view facilitators", { as: "permissive", for: "select", to: ["authenticated"], using: sql`true` }),
	pgPolicy("Team members can add facilitators from their team", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`training_session_id IN ${OWN_TEAM_SESSION_IDS} AND profile_id IN (SELECT p.id FROM profiles p JOIN training_sessions s ON s.team_id = p.team_id WHERE s.id = training_session_id)` }),
	pgPolicy("Team members can remove facilitators", { as: "permissive", for: "delete", to: ["authenticated"], using: sql`training_session_id IN ${OWN_TEAM_SESSION_IDS}` }),
]).enableRLS()

export const preparationKind = pgEnum("preparation_kind", ["rich", "interactive"])

export const trainingSessionPreparations = pgTable("training_session_preparations", {
	trainingSessionId: uuid("training_session_id").primaryKey().notNull(),
	contentJson: jsonb("content_json").notNull(),
	contentText: text("content_text").notNull(),
	publishedAt: timestamp("published_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	createdByProfileId: uuid("created_by_profile_id").notNull(),
	updatedByProfileId: uuid("updated_by_profile_id").notNull(),
	// "interactive" = a sandboxed HTML page (interactive_html) plus a required text summary in content_json.
	kind: preparationKind().default("rich").notNull(),
	interactiveHtml: text("interactive_html"),
}, (table) => [
	check("training_session_preparations_interactive_html_check", sql`kind = 'rich' OR (interactive_html IS NOT NULL AND octet_length(interactive_html) BETWEEN 1 AND 512000)`),
	foreignKey({ columns: [table.trainingSessionId], foreignColumns: [trainingSessions.id], name: "training_session_preparations_session_id_fkey" }).onDelete("cascade"),
	foreignKey({ columns: [table.createdByProfileId], foreignColumns: [profiles.id], name: "training_session_preparations_created_by_profile_id_fkey" }).onDelete("restrict"),
	foreignKey({ columns: [table.updatedByProfileId], foreignColumns: [profiles.id], name: "training_session_preparations_updated_by_profile_id_fkey" }).onDelete("restrict"),
	pgPolicy("Published preparation is public, drafts team only", { as: "permissive", for: "select", to: ["authenticated"], using: sql`published_at IS NOT NULL OR training_session_id IN ${OWN_TEAM_SESSION_IDS} OR is_admin()` }),
	pgPolicy("Facilitators can create preparation", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`(training_session_id IN ${OWN_TEAM_SESSION_IDS} AND training_session_id IN ${FACILITATED_SESSION_IDS}) OR is_admin()` }),
	pgPolicy("Facilitators can update preparation", { as: "permissive", for: "update", to: ["authenticated"], using: sql`(training_session_id IN ${OWN_TEAM_SESSION_IDS} AND training_session_id IN ${FACILITATED_SESSION_IDS}) OR is_admin()`, withCheck: sql`(training_session_id IN ${OWN_TEAM_SESSION_IDS} AND training_session_id IN ${FACILITATED_SESSION_IDS}) OR is_admin()` }),
]).enableRLS()

const PUBLISHED_PREPARATION_SESSION_IDS = sql`(SELECT training_session_id FROM training_session_preparations WHERE published_at IS NOT NULL)`

// Per-person data an interactive preparation stores through its localStorage shim.
// Private: only the owner reads or writes their row, on any device. Keyed by session
// (not preparation) so answers survive edits to the HTML.
export const trainingSessionPreparationState = pgTable("training_session_preparation_state", {
	trainingSessionId: uuid("training_session_id").notNull(),
	profileId: uuid("profile_id").notNull(),
	data: jsonb().default({}).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	primaryKey({ columns: [table.trainingSessionId, table.profileId], name: "training_session_preparation_state_pkey" }),
	check("training_session_preparation_state_data_size_check", sql`pg_column_size(data) <= 131072`),
	foreignKey({ columns: [table.trainingSessionId], foreignColumns: [trainingSessions.id], name: "training_session_preparation_state_session_id_fkey" }).onDelete("cascade"),
	foreignKey({ columns: [table.profileId], foreignColumns: [profiles.id], name: "training_session_preparation_state_profile_id_fkey" }).onDelete("cascade"),
	pgPolicy("Own preparation state is readable", { as: "permissive", for: "select", to: ["authenticated"], using: sql`profile_id = current_profile_id()` }),
	pgPolicy("Own preparation state can be created", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`profile_id = current_profile_id() AND (training_session_id IN ${PUBLISHED_PREPARATION_SESSION_IDS} OR training_session_id IN ${OWN_TEAM_SESSION_IDS} OR is_admin())` }),
	pgPolicy("Own preparation state can be updated", { as: "permissive", for: "update", to: ["authenticated"], using: sql`profile_id = current_profile_id()`, withCheck: sql`profile_id = current_profile_id() AND (training_session_id IN ${PUBLISHED_PREPARATION_SESSION_IDS} OR training_session_id IN ${OWN_TEAM_SESSION_IDS} OR is_admin())` }),
	pgPolicy("Own preparation state can be deleted", { as: "permissive", for: "delete", to: ["authenticated"], using: sql`profile_id = current_profile_id()` }),
]).enableRLS()

// Supporting files for a preparation (books, articles, worksheets) — never the preparation itself.
// Visible exactly like the preparation: everyone once published, the owning team always.
// Admins may read and write any session's preparation and attachments (is_admin()).
export const trainingSessionAttachments = pgTable("training_session_attachments", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	trainingSessionId: uuid("training_session_id").notNull(),
	label: text().notNull(),
	filePath: text("file_path").notNull(),
	fileName: text("file_name").notNull(),
	fileSize: integer("file_size").notNull(),
	contentType: text("content_type").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	createdByProfileId: uuid("created_by_profile_id").notNull(),
}, (table) => [
	index("training_session_attachments_session_idx").using("btree", table.trainingSessionId.asc().nullsLast().op("uuid_ops"), table.createdAt.asc().nullsLast().op("timestamptz_ops")),
	uniqueIndex("training_session_attachments_file_path_idx").using("btree", table.filePath.asc().nullsLast().op("text_ops")),
	check("training_session_attachments_label_check", sql`char_length(trim(label)) >= 1 AND char_length(label) <= 120`),
	check("training_session_attachments_file_name_check", sql`char_length(file_name) >= 1 AND char_length(file_name) <= 255`),
	check("training_session_attachments_file_size_check", sql`file_size > 0`),
	foreignKey({ columns: [table.trainingSessionId], foreignColumns: [trainingSessions.id], name: "training_session_attachments_session_id_fkey" }).onDelete("cascade"),
	foreignKey({ columns: [table.createdByProfileId], foreignColumns: [profiles.id], name: "training_session_attachments_created_by_profile_id_fkey" }).onDelete("restrict"),
	pgPolicy("Attachments follow preparation visibility", { as: "permissive", for: "select", to: ["authenticated"], using: sql`training_session_id IN ${PUBLISHED_PREPARATION_SESSION_IDS} OR training_session_id IN ${OWN_TEAM_SESSION_IDS} OR is_admin()` }),
	pgPolicy("Facilitators can add attachments", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`created_by_profile_id = current_profile_id() AND ((training_session_id IN ${OWN_TEAM_SESSION_IDS} AND training_session_id IN ${FACILITATED_SESSION_IDS}) OR is_admin())` }),
	pgPolicy("Facilitators can remove attachments", { as: "permissive", for: "delete", to: ["authenticated"], using: sql`(training_session_id IN ${OWN_TEAM_SESSION_IDS} AND training_session_id IN ${FACILITATED_SESSION_IDS}) OR is_admin()` }),
]).enableRLS()

export const trainingSessionReflections = pgTable("training_session_reflections", {
	trainingSessionId: uuid("training_session_id").primaryKey().notNull(),
	contentJson: jsonb("content_json").notNull(),
	contentText: text("content_text").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	createdByProfileId: uuid("created_by_profile_id").notNull(),
	updatedByProfileId: uuid("updated_by_profile_id").notNull(),
}, (table) => [
	foreignKey({ columns: [table.trainingSessionId], foreignColumns: [trainingSessions.id], name: "training_session_reflections_session_id_fkey" }).onDelete("cascade"),
	foreignKey({ columns: [table.createdByProfileId], foreignColumns: [profiles.id], name: "training_session_reflections_created_by_profile_id_fkey" }).onDelete("restrict"),
	foreignKey({ columns: [table.updatedByProfileId], foreignColumns: [profiles.id], name: "training_session_reflections_updated_by_profile_id_fkey" }).onDelete("restrict"),
	pgPolicy("Team members can view reflection", { as: "permissive", for: "select", to: ["authenticated"], using: sql`training_session_id IN ${OWN_TEAM_SESSION_IDS}` }),
	pgPolicy("Team members can create reflection", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`training_session_id IN ${OWN_TEAM_SESSION_IDS}` }),
	pgPolicy("Team members can update reflection", { as: "permissive", for: "update", to: ["authenticated"], using: sql`training_session_id IN ${OWN_TEAM_SESSION_IDS}`, withCheck: sql`training_session_id IN ${OWN_TEAM_SESSION_IDS}` }),
]).enableRLS()

export const trainingSessionAttendees = pgTable("training_session_attendees", {
	trainingSessionId: uuid("training_session_id").notNull(),
	profileId: uuid("profile_id").notNull(),
	status: attendanceStatus().default("present").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	createdByProfileId: uuid("created_by_profile_id").notNull(),
	updatedByProfileId: uuid("updated_by_profile_id").notNull(),
}, (table) => [
	primaryKey({ columns: [table.trainingSessionId, table.profileId], name: "training_session_attendees_pkey" }),
	foreignKey({ columns: [table.trainingSessionId], foreignColumns: [trainingSessions.id], name: "training_session_attendees_session_id_fkey" }).onDelete("cascade"),
	foreignKey({ columns: [table.profileId], foreignColumns: [profiles.id], name: "training_session_attendees_profile_id_fkey" }).onDelete("cascade"),
	foreignKey({ columns: [table.createdByProfileId], foreignColumns: [profiles.id], name: "training_session_attendees_created_by_profile_id_fkey" }).onDelete("restrict"),
	foreignKey({ columns: [table.updatedByProfileId], foreignColumns: [profiles.id], name: "training_session_attendees_updated_by_profile_id_fkey" }).onDelete("restrict"),
	pgPolicy("Team members can view attendance", { as: "permissive", for: "select", to: ["authenticated"], using: sql`training_session_id IN ${OWN_TEAM_SESSION_IDS}` }),
	pgPolicy("Team members can record attendance of members and guests", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`training_session_id IN ${OWN_TEAM_SESSION_IDS} AND (profile_id IN (SELECT p.id FROM profiles p JOIN training_sessions s ON s.team_id = p.team_id WHERE s.id = training_session_id) OR profile_id IN (SELECT g.profile_id FROM training_session_guests g WHERE g.training_session_id = training_session_attendees.training_session_id))` }),
	pgPolicy("Team members can update attendance", { as: "permissive", for: "update", to: ["authenticated"], using: sql`training_session_id IN ${OWN_TEAM_SESSION_IDS}`, withCheck: sql`training_session_id IN ${OWN_TEAM_SESSION_IDS}` }),
	pgPolicy("Team members can delete attendance", { as: "permissive", for: "delete", to: ["authenticated"], using: sql`training_session_id IN ${OWN_TEAM_SESSION_IDS}` }),
]).enableRLS()

export const trainingSessionGuests = pgTable("training_session_guests", {
	trainingSessionId: uuid("training_session_id").notNull(),
	profileId: uuid("profile_id").notNull(),
	joinedAt: timestamp("joined_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	primaryKey({ columns: [table.trainingSessionId, table.profileId], name: "training_session_guests_pkey" }),
	index("training_session_guests_profile_idx").using("btree", table.profileId.asc().nullsLast().op("uuid_ops")),
	foreignKey({ columns: [table.trainingSessionId], foreignColumns: [trainingSessions.id], name: "training_session_guests_session_id_fkey" }).onDelete("cascade"),
	foreignKey({ columns: [table.profileId], foreignColumns: [profiles.id], name: "training_session_guests_profile_id_fkey" }).onDelete("cascade"),
	// Writes only via join_training_session / leave_training_session (SECURITY DEFINER).
	pgPolicy("Authenticated can view guests", { as: "permissive", for: "select", to: ["authenticated"], using: sql`true` }),
]).enableRLS()
