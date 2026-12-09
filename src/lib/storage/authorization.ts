import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { StorageContext } from "./types";

type AuthProfile = {
  id: string;
  team_id: string | null;
  role: string | null;
};

export function authorizeAction(
  context: StorageContext,
  entityId: string,
  profile: AuthProfile,
): string | null {
  if (context === "personality-test") {
    if (entityId !== profile.id) {
      return "Nemůžeš nahrát soubor pro jinou osobu";
    }
    return null;
  }

  if (context === "profile") {
    if (entityId !== profile.id) {
      return "Nemáš oprávnění provést tuto akci";
    }
    return null;
  }

  if (context === "team") {
    const isMember = profile.team_id === entityId;
    const isAdmin = profile.role === "admin";
    if (!isMember && !isAdmin) {
      return "Nejsi členem:kou tohoto týmu ani administrátorem:kou";
    }
    return null;
  }

  return "Neplatný kontext";
}

const PROJECT_FORBIDDEN_MESSAGE = "Logo a fotky projektu může měnit jen člověk z projektu, kouč:ka nebo admin";

/**
 * `authorizeAction` plus contexts that need the database: a project's logo and photos may be
 * changed by the project's members, coaches and admins (the same rule as the `projects` update
 * policy).
 */
export async function authorizeContextAction(
  supabase: SupabaseClient<Database>,
  context: StorageContext,
  entityId: string,
  profile: AuthProfile,
): Promise<string | null> {
  if (context !== "project" && context !== "project-image") return authorizeAction(context, entityId, profile);
  if (profile.role === "admin" || profile.role === "coach") return null;

  const { data, error } = await supabase
    .from("project_members")
    .select("project_id")
    .eq("project_id", entityId)
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (error || !data) return PROJECT_FORBIDDEN_MESSAGE;
  return null;
}

export async function getCurrentPictureKey(
  supabase: SupabaseClient<Database>,
  context: StorageContext,
  entityId: string,
): Promise<string | null> {
  if (context === "profile") {
    const { data } = await supabase
      .from("profiles")
      .select("picture")
      .eq("id", entityId)
      .single();
    return data?.picture ?? null;
  }

  if (context === "team") {
    const { data } = await supabase
      .from("teams")
      .select("picture")
      .eq("id", entityId)
      .single();
    return data?.picture ?? null;
  }

  if (context === "project") {
    const { data } = await supabase.from("projects").select("logo").eq("id", entityId).single();
    return data?.logo ?? null;
  }

  return null;
}

export async function clearPictureRef(
  supabase: SupabaseClient<Database>,
  context: StorageContext,
  entityId: string,
): Promise<{ error?: string }> {
  if (context === "profile") {
    const { error } = await supabase
      .from("profiles")
      .update({ picture: null })
      .eq("id", entityId);
    if (error) return { error: "Nepodařilo se odstranit obrázek z databáze" };
    return {};
  }

  if (context === "team") {
    const { error } = await supabase
      .from("teams")
      .update({ picture: null })
      .eq("id", entityId);
    if (error) return { error: "Nepodařilo se odstranit obrázek z databáze" };
    return {};
  }

  if (context === "project") {
    const { error } = await supabase.from("projects").update({ logo: null }).eq("id", entityId);
    if (error) return { error: "Nepodařilo se odstranit logo projektu" };
    return {};
  }

  return { error: "Neplatný kontext" };
}

export async function setPictureRef(
  supabase: SupabaseClient<Database>,
  context: StorageContext,
  entityId: string,
  key: string,
  select?: boolean,
): Promise<{ data?: unknown; error?: string }> {
  if (context === "profile") {
    const query = supabase.from("profiles").update({ picture: key }).eq("id", entityId);
    if (select) {
      const { data, error } = await query.select();
      if (error) return { error: "Nepodařilo se aktualizovat profilový obrázek" };
      return { data };
    }
    const { error } = await query;
    if (error) return { error: "Nepodařilo se aktualizovat profilový obrázek" };
    return {};
  }

  if (context === "team") {
    const { error } = await supabase
      .from("teams")
      .update({ picture: key })
      .eq("id", entityId);
    if (error) return { error: "Nepodařilo se aktualizovat obrázek týmu" };
    return {};
  }

  if (context === "project") {
    const { error } = await supabase.from("projects").update({ logo: key }).eq("id", entityId);
    if (error) return { error: "Nepodařilo se uložit logo projektu" };
    return {};
  }

  return { error: "Neplatný kontext" };
}
