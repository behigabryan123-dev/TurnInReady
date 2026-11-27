import type { SupabaseClient } from "@supabase/supabase-js";
import { Assignment } from "./types";

type AssignmentRow = { data: Assignment };

export async function fetchAssignments(client: SupabaseClient, userId: string): Promise<Assignment[]> {
  const { data, error } = await client
    .from("assignments")
    .select("data")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ((data ?? []) as AssignmentRow[]).map((row) => row.data);
}

export async function insertAssignment(client: SupabaseClient, userId: string, assignment: Assignment): Promise<void> {
  const { error } = await client
    .from("assignments")
    .insert({ user_id: userId, data: assignment });
  if (error) throw error;
}

export async function insertAssignments(client: SupabaseClient, userId: string, assignments: Assignment[]): Promise<void> {
  if (assignments.length === 0) return;
  const { error } = await client
    .from("assignments")
    .insert(assignments.map((assignment) => ({ user_id: userId, data: assignment })));
  if (error) throw error;
}

export async function updateAssignment(client: SupabaseClient, userId: string, assignment: Assignment): Promise<void> {
  const { error } = await client
    .from("assignments")
    .update({ data: assignment })
    .eq("data->>id", assignment.id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function deleteAssignment(client: SupabaseClient, userId: string, assignmentId: string): Promise<void> {
  const { error } = await client
    .from("assignments")
    .delete()
    .eq("data->>id", assignmentId)
    .eq("user_id", userId);
  if (error) throw error;
}
