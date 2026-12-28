import { pgTable, pgEnum, foreignKey, pgPolicy, uuid, text, timestamp, index, uniqueIndex, check } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"
import { profiles } from "./profiles"
import { trainingSessions, trainingSessionGuests } from "./training-sessions"

/** Matches the "Typ crossfertilizace" dropdown of the individual portfolio sheet. */
export const crossKind = pgEnum("cross_kind", ["training_session", "business_meeting", "project_meeting", "tap_spirit", "other"])

/**
 * One crossfertilization of one student (portfolio sheet "Crossfertilizace").
 *
 * Two shapes:
 * - TS-linked (`training_session_id` set): the student joined another team's TS as a cross.
 *   Team, date and topic come from the TS; the row only stores what the student adds
 *   (coach, goal, takeaway, Learning Contract link). It references the guest row, so
 *   leaving the TS (or being removed as a cross) deletes it.
 * - Manual (`training_session_id` null): anything Tappka does not know about
 *   (business meeting, TAP Spirit, …); the student fills every column.
 */
export const crossfertilizations = pgTable("crossfertilizations", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	profileId: uuid("profile_id").notNull(),
	trainingSessionId: uuid("training_session_id"),
	kind: crossKind().default("training_session").notNull(),
	hostTeam: text("host_team"),
	startsAt: timestamp("starts_at", { withTimezone: true, mode: 'string' }),
	endsAt: timestamp("ends_at", { withTimezone: true, mode: 'string' }),
	coach: text(),
	topic: text(),
	goal: text(),
	takeaway: text(),
	learningContractLink: text("learning_contract_link"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("crossfertilizations_profile_idx").using("btree", table.profileId.asc().nullsLast().op("uuid_ops")),
	uniqueIndex("crossfertilizations_profile_session_key").using("btree", table.profileId.asc().nullsLast().op("uuid_ops"), table.trainingSessionId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.profileId],
			foreignColumns: [profiles.id],
			name: "crossfertilizations_profile_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.trainingSessionId],
			foreignColumns: [trainingSessions.id],
			name: "crossfertilizations_training_session_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.trainingSessionId, table.profileId],
			foreignColumns: [trainingSessionGuests.trainingSessionId, trainingSessionGuests.profileId],
			name: "crossfertilizations_guest_fkey"
		}).onDelete("cascade"),
	check("crossfertilizations_manual_has_date", sql`training_session_id IS NOT NULL OR starts_at IS NOT NULL`),
	check("crossfertilizations_ends_after_start", sql`ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at`),
	pgPolicy("Users can view their own crossfertilizations", { as: "permissive", for: "select", to: ["authenticated"], using: sql`(profile_id = current_profile_id())` }),
	pgPolicy("Users can create their own crossfertilizations", { as: "permissive", for: "insert", to: ["authenticated"], withCheck: sql`(profile_id = current_profile_id())` }),
	pgPolicy("Users can update their own crossfertilizations", { as: "permissive", for: "update", to: ["authenticated"], using: sql`(profile_id = current_profile_id())`, withCheck: sql`(profile_id = current_profile_id())` }),
	pgPolicy("Users can delete their own crossfertilizations", { as: "permissive", for: "delete", to: ["authenticated"], using: sql`(profile_id = current_profile_id())` }),
]).enableRLS()
