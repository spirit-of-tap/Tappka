export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      birth_giving_events: {
        Row: {
          assignment_file_name: string | null
          assignment_file_size: number | null
          assignment_mime_type: string | null
          assignment_state: Database["public"]["Enums"]["birth_giving_assignment_state"]
          assignment_storage_path: string | null
          assignment_uploaded_at: string | null
          assignment_uploaded_by_profile_id: string | null
          created_at: string
          created_by_profile_id: string
          customer: string
          duration: Database["public"]["Enums"]["birth_giving_duration"]
          id: string
          name: string
          organizer_profile_ids: string[]
          removed_at: string | null
          removed_by_profile_id: string | null
          starts_at: string
          status: Database["public"]["Enums"]["birth_giving_event_status"]
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          assignment_file_name?: string | null
          assignment_file_size?: number | null
          assignment_mime_type?: string | null
          assignment_state?: Database["public"]["Enums"]["birth_giving_assignment_state"]
          assignment_storage_path?: string | null
          assignment_uploaded_at?: string | null
          assignment_uploaded_by_profile_id?: string | null
          created_at?: string
          created_by_profile_id: string
          customer: string
          duration: Database["public"]["Enums"]["birth_giving_duration"]
          id?: string
          name: string
          organizer_profile_ids: string[]
          removed_at?: string | null
          removed_by_profile_id?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["birth_giving_event_status"]
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          assignment_file_name?: string | null
          assignment_file_size?: number | null
          assignment_mime_type?: string | null
          assignment_state?: Database["public"]["Enums"]["birth_giving_assignment_state"]
          assignment_storage_path?: string | null
          assignment_uploaded_at?: string | null
          assignment_uploaded_by_profile_id?: string | null
          created_at?: string
          created_by_profile_id?: string
          customer?: string
          duration?: Database["public"]["Enums"]["birth_giving_duration"]
          id?: string
          name?: string
          organizer_profile_ids?: string[]
          removed_at?: string | null
          removed_by_profile_id?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["birth_giving_event_status"]
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "birth_giving_events_assignment_uploaded_by_fkey"
            columns: ["assignment_uploaded_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "birth_giving_events_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "birth_giving_events_removed_by_profile_id_fkey"
            columns: ["removed_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "birth_giving_events_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      birth_giving_team_members: {
        Row: {
          confirmed_at: string
          created_at: string
          created_by_profile_id: string
          event_id: string
          id: string
          profile_id: string
          reflection_contribution: string | null
          reflection_learning: string | null
          reflection_submitted_at: string | null
          team_id: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          confirmed_at?: string
          created_at?: string
          created_by_profile_id: string
          event_id: string
          id?: string
          profile_id: string
          reflection_contribution?: string | null
          reflection_learning?: string | null
          reflection_submitted_at?: string | null
          team_id: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          confirmed_at?: string
          created_at?: string
          created_by_profile_id?: string
          event_id?: string
          id?: string
          profile_id?: string
          reflection_contribution?: string | null
          reflection_learning?: string | null
          reflection_submitted_at?: string | null
          team_id?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "birth_giving_team_members_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "birth_giving_team_members_event_team_fkey"
            columns: ["event_id", "team_id"]
            isOneToOne: false
            referencedRelation: "birth_giving_teams"
            referencedColumns: ["event_id", "id"]
          },
          {
            foreignKeyName: "birth_giving_team_members_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "birth_giving_team_members_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      birth_giving_teams: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          created_at: string
          created_by_profile_id: string
          event_id: string
          id: string
          is_winner: boolean
          name: string
          result_files: Json
          result_state: Database["public"]["Enums"]["birth_giving_team_result_state"]
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          created_by_profile_id: string
          event_id: string
          id?: string
          is_winner?: boolean
          name: string
          result_files?: Json
          result_state?: Database["public"]["Enums"]["birth_giving_team_result_state"]
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          created_by_profile_id?: string
          event_id?: string
          id?: string
          is_winner?: boolean
          name?: string
          result_files?: Json
          result_state?: Database["public"]["Enums"]["birth_giving_team_result_state"]
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "birth_giving_teams_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "birth_giving_teams_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "birth_giving_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "birth_giving_teams_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      book_loans: {
        Row: {
          borrowed_at: string
          borrower_id: string
          created_at: string
          due_at: string
          id: string
          library_book_id: string
          returned_at: string | null
          updated_at: string
        }
        Insert: {
          borrowed_at: string
          borrower_id: string
          created_at?: string
          due_at: string
          id?: string
          library_book_id: string
          returned_at?: string | null
          updated_at?: string
        }
        Update: {
          borrowed_at?: string
          borrower_id?: string
          created_at?: string
          due_at?: string
          id?: string
          library_book_id?: string
          returned_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_loans_borrower_id_fkey"
            columns: ["borrower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "book_loans_library_book_id_fkey"
            columns: ["library_book_id"]
            isOneToOne: false
            referencedRelation: "library_books"
            referencedColumns: ["id"]
          },
        ]
      }
      book_tags: {
        Row: {
          book_id: string
          created_at: string
          created_by_profile_id: string
          tag_id: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          book_id: string
          created_at?: string
          created_by_profile_id: string
          tag_id: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          book_id?: string
          created_at?: string
          created_by_profile_id?: string
          tag_id?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_tags_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "book_tags_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books_with_essay_count"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "book_tags_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "book_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "book_tags_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      book_wishlist: {
        Row: {
          book_id: string
          created_at: string
          profile_id: string
        }
        Insert: {
          book_id: string
          created_at?: string
          profile_id: string
        }
        Update: {
          book_id?: string
          created_at?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_wishlist_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "book_wishlist_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books_with_essay_count"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "book_wishlist_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      books: {
        Row: {
          author: string
          book_points: number | null
          created_at: string
          created_by_profile_id: string
          description: string | null
          external_id: string | null
          google_books_cover_url: string | null
          highlight_category_id: string | null
          id: string
          is_rocket_model: boolean
          isbn_13: string | null
          list_status: Database["public"]["Enums"]["book_list_status"]
          list_status_changed_at: string | null
          list_status_changed_by_profile_id: string | null
          list_status_reason: string | null
          page_count: number | null
          preview_link: string | null
          source: Database["public"]["Enums"]["book_source"]
          title_cs: string
          title_en: string | null
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          author: string
          book_points?: number | null
          created_at?: string
          created_by_profile_id: string
          description?: string | null
          external_id?: string | null
          google_books_cover_url?: string | null
          highlight_category_id?: string | null
          id?: string
          is_rocket_model?: boolean
          isbn_13?: string | null
          list_status?: Database["public"]["Enums"]["book_list_status"]
          list_status_changed_at?: string | null
          list_status_changed_by_profile_id?: string | null
          list_status_reason?: string | null
          page_count?: number | null
          preview_link?: string | null
          source?: Database["public"]["Enums"]["book_source"]
          title_cs: string
          title_en?: string | null
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          author?: string
          book_points?: number | null
          created_at?: string
          created_by_profile_id?: string
          description?: string | null
          external_id?: string | null
          google_books_cover_url?: string | null
          highlight_category_id?: string | null
          id?: string
          is_rocket_model?: boolean
          isbn_13?: string | null
          list_status?: Database["public"]["Enums"]["book_list_status"]
          list_status_changed_at?: string | null
          list_status_changed_by_profile_id?: string | null
          list_status_reason?: string | null
          page_count?: number | null
          preview_link?: string | null
          source?: Database["public"]["Enums"]["book_source"]
          title_cs?: string
          title_en?: string | null
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "books_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "books_highlight_category_id_fkey"
            columns: ["highlight_category_id"]
            isOneToOne: false
            referencedRelation: "highlight_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "books_list_status_changed_by_profile_id_fkey"
            columns: ["list_status_changed_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "books_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_sources: {
        Row: {
          created_at: string
          created_by_profile_id: string
          creator: string | null
          description: string | null
          external_url: string | null
          id: string
          kind: Database["public"]["Enums"]["content_source_kind"]
          points: number | null
          status: Database["public"]["Enums"]["content_source_status"]
          status_changed_at: string | null
          status_changed_by_profile_id: string | null
          title: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          creator?: string | null
          description?: string | null
          external_url?: string | null
          id?: string
          kind: Database["public"]["Enums"]["content_source_kind"]
          points?: number | null
          status?: Database["public"]["Enums"]["content_source_status"]
          status_changed_at?: string | null
          status_changed_by_profile_id?: string | null
          title: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          creator?: string | null
          description?: string | null
          external_url?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["content_source_kind"]
          points?: number | null
          status?: Database["public"]["Enums"]["content_source_status"]
          status_changed_at?: string | null
          status_changed_by_profile_id?: string | null
          title?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_sources_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_sources_status_changed_by_profile_id_fkey"
            columns: ["status_changed_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_sources_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_meetings: {
        Row: {
          company: string
          contact_person: string
          created_at: string
          created_by_profile_id: string
          id: string
          meeting_at: string | null
          objective: string
          position: string
          post_mortem: string | null
          profile_id: string
          removed_at: string | null
          team_share: string | null
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          company: string
          contact_person: string
          created_at?: string
          created_by_profile_id: string
          id?: string
          meeting_at?: string | null
          objective: string
          position: string
          post_mortem?: string | null
          profile_id: string
          removed_at?: string | null
          team_share?: string | null
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          company?: string
          contact_person?: string
          created_at?: string
          created_by_profile_id?: string
          id?: string
          meeting_at?: string | null
          objective?: string
          position?: string
          post_mortem?: string | null
          profile_id?: string
          removed_at?: string | null
          team_share?: string | null
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_meetings_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_meetings_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_meetings_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dashboard_layouts: {
        Row: {
          created_at: string
          created_by_profile_id: string
          profile_id: string
          updated_at: string
          updated_by_profile_id: string
          widgets: Json
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          profile_id: string
          updated_at?: string
          updated_by_profile_id: string
          widgets?: Json
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          profile_id?: string
          updated_at?: string
          updated_by_profile_id?: string
          widgets?: Json
        }
        Relationships: [
          {
            foreignKeyName: "dashboard_layouts_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dashboard_layouts_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dashboard_layouts_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      essay_coach_reads: {
        Row: {
          coach_profile_id: string
          created_at: string
          created_by_profile_id: string
          essay_id: string
          read_at: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          coach_profile_id: string
          created_at?: string
          created_by_profile_id: string
          essay_id: string
          read_at?: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          coach_profile_id?: string
          created_at?: string
          created_by_profile_id?: string
          essay_id?: string
          read_at?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "essay_coach_reads_coach_profile_id_fkey"
            columns: ["coach_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_coach_reads_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_coach_reads_essay_id_fkey"
            columns: ["essay_id"]
            isOneToOne: false
            referencedRelation: "essays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_coach_reads_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      essay_comments: {
        Row: {
          author_profile_id: string
          body: string
          created_at: string
          created_by_profile_id: string
          essay_id: string
          id: string
          parent_id: string | null
          removed_at: string | null
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          author_profile_id: string
          body: string
          created_at?: string
          created_by_profile_id: string
          essay_id: string
          id?: string
          parent_id?: string | null
          removed_at?: string | null
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          author_profile_id?: string
          body?: string
          created_at?: string
          created_by_profile_id?: string
          essay_id?: string
          id?: string
          parent_id?: string | null
          removed_at?: string | null
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "essay_comments_author_profile_id_fkey"
            columns: ["author_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_comments_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_comments_essay_id_fkey"
            columns: ["essay_id"]
            isOneToOne: false
            referencedRelation: "essays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "essay_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_comments_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      essay_revisions: {
        Row: {
          content_json: Json
          created_at: string
          created_by_profile_id: string
          essay_id: string
          invalid_since: string | null
          revision_no: number
          title: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          content_json: Json
          created_at?: string
          created_by_profile_id: string
          essay_id: string
          invalid_since?: string | null
          revision_no: number
          title: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          content_json?: Json
          created_at?: string
          created_by_profile_id?: string
          essay_id?: string
          invalid_since?: string | null
          revision_no?: number
          title?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "essay_revisions_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_revisions_essay_id_fkey"
            columns: ["essay_id"]
            isOneToOne: false
            referencedRelation: "essays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_revisions_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      essay_views: {
        Row: {
          created_at: string
          created_by_profile_id: string
          essay_id: string
          first_viewed_at: string
          last_viewed_at: string
          updated_at: string
          updated_by_profile_id: string
          viewer_profile_id: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          essay_id: string
          first_viewed_at?: string
          last_viewed_at?: string
          updated_at?: string
          updated_by_profile_id: string
          viewer_profile_id: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          essay_id?: string
          first_viewed_at?: string
          last_viewed_at?: string
          updated_at?: string
          updated_by_profile_id?: string
          viewer_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "essay_views_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_views_essay_id_fkey"
            columns: ["essay_id"]
            isOneToOne: false
            referencedRelation: "essays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_views_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_views_viewer_profile_id_fkey"
            columns: ["viewer_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      essay_votes: {
        Row: {
          created_at: string
          created_by_profile_id: string
          essay_id: string
          updated_at: string
          updated_by_profile_id: string
          voter_profile_id: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          essay_id: string
          updated_at?: string
          updated_by_profile_id: string
          voter_profile_id: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          essay_id?: string
          updated_at?: string
          updated_by_profile_id?: string
          voter_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "essay_votes_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_votes_essay_id_fkey"
            columns: ["essay_id"]
            isOneToOne: false
            referencedRelation: "essays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_votes_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essay_votes_voter_profile_id_fkey"
            columns: ["voter_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      essays: {
        Row: {
          author_profile_id: string
          book_id: string | null
          content_source_id: string | null
          created_at: string
          created_by_profile_id: string
          external_id: string | null
          frozen_book_points: number | null
          id: string
          pinned_at: string | null
          pinned_by_profile_id: string | null
          published_at: string | null
          removed_at: string | null
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          author_profile_id: string
          book_id?: string | null
          content_source_id?: string | null
          created_at?: string
          created_by_profile_id: string
          external_id?: string | null
          frozen_book_points?: number | null
          id?: string
          pinned_at?: string | null
          pinned_by_profile_id?: string | null
          published_at?: string | null
          removed_at?: string | null
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          author_profile_id?: string
          book_id?: string | null
          content_source_id?: string | null
          created_at?: string
          created_by_profile_id?: string
          external_id?: string | null
          frozen_book_points?: number | null
          id?: string
          pinned_at?: string | null
          pinned_by_profile_id?: string | null
          published_at?: string | null
          removed_at?: string | null
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "essays_author_profile_id_fkey"
            columns: ["author_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essays_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essays_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books_with_essay_count"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essays_content_source_id_fkey"
            columns: ["content_source_id"]
            isOneToOne: false
            referencedRelation: "content_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essays_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essays_pinned_by_profile_id_fkey"
            columns: ["pinned_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "essays_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          author_profile_id: string
          body: string
          created_at: string
          created_by_profile_id: string
          github_issue_number: number | null
          github_issue_url: string | null
          id: string
          resolved_at: string | null
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          author_profile_id: string
          body: string
          created_at?: string
          created_by_profile_id: string
          github_issue_number?: number | null
          github_issue_url?: string | null
          id?: string
          resolved_at?: string | null
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          author_profile_id?: string
          body?: string
          created_at?: string
          created_by_profile_id?: string
          github_issue_number?: number | null
          github_issue_url?: string | null
          id?: string
          resolved_at?: string | null
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_author_profile_id_fkey"
            columns: ["author_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      highlight_categories: {
        Row: {
          created_at: string
          created_by_profile_id: string
          description: string | null
          id: string
          name: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "highlight_categories_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "highlight_categories_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      individual_coaching_sessions: {
        Row: {
          action_steps: string | null
          coach_profile_id: string | null
          created_at: string
          created_by_profile_id: string
          external_coach_name: string | null
          id: string
          key_takeaways: string | null
          profile_id: string
          removed_at: string | null
          session_at: string | null
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          action_steps?: string | null
          coach_profile_id?: string | null
          created_at?: string
          created_by_profile_id: string
          external_coach_name?: string | null
          id?: string
          key_takeaways?: string | null
          profile_id: string
          removed_at?: string | null
          session_at?: string | null
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          action_steps?: string | null
          coach_profile_id?: string | null
          created_at?: string
          created_by_profile_id?: string
          external_coach_name?: string | null
          id?: string
          key_takeaways?: string | null
          profile_id?: string
          removed_at?: string | null
          session_at?: string | null
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "individual_coaching_sessions_coach_profile_id_fkey"
            columns: ["coach_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "individual_coaching_sessions_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "individual_coaching_sessions_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "individual_coaching_sessions_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      library_books: {
        Row: {
          book_id: string
          created_at: string
          created_by_profile_id: string
          id: string
          label_code: number | null
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          book_id: string
          created_at?: string
          created_by_profile_id: string
          id?: string
          label_code?: number | null
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          book_id?: string
          created_at?: string
          created_by_profile_id?: string
          id?: string
          label_code?: number | null
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_books_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_books_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books_with_essay_count"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_books_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_books_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          book_submitted_email: boolean
          created_at: string
          created_by_profile_id: string
          essay_coach_read_email: boolean
          essay_comment_email: boolean
          essay_vote_email: boolean
          profile_id: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          book_submitted_email?: boolean
          created_at?: string
          created_by_profile_id: string
          essay_coach_read_email?: boolean
          essay_comment_email?: boolean
          essay_vote_email?: boolean
          profile_id: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          book_submitted_email?: boolean
          created_at?: string
          created_by_profile_id?: string
          essay_coach_read_email?: boolean
          essay_comment_email?: boolean
          essay_vote_email?: boolean
          profile_id?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_preferences_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_preferences_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      personality_tests: {
        Row: {
          created_at: string
          created_by_profile_id: string
          file_name: string
          file_path: string
          file_size: number
          id: string
          profile_id: string
          removed_at: string | null
          test_type: Database["public"]["Enums"]["personality_test_type"]
          test_type_other: string | null
          tested_on: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          file_name: string
          file_path: string
          file_size: number
          id?: string
          profile_id: string
          removed_at?: string | null
          test_type: Database["public"]["Enums"]["personality_test_type"]
          test_type_other?: string | null
          tested_on: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          profile_id?: string
          removed_at?: string | null
          test_type?: Database["public"]["Enums"]["personality_test_type"]
          test_type_other?: string | null
          tested_on?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personality_tests_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personality_tests_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personality_tests_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          access_removed_at: string | null
          access_removed_by_profile_id: string | null
          beta_access_granted_at: string | null
          beta_cohort: Database["public"]["Enums"]["beta_cohort"]
          bio_json: Json | null
          created_at: string
          created_by_profile_id: string | null
          date_of_birth: string | null
          former_team_id: string | null
          id: string
          name: string | null
          personal_email: string | null
          phone_number: string | null
          picture: string | null
          preferred_name: string | null
          role: Database["public"]["Enums"]["profile_role"]
          team_id: string | null
          team_left_at: string | null
          team_removed_by_profile_id: string | null
          updated_at: string
          updated_by_profile_id: string | null
          user_id: string | null
          work_email: string
        }
        Insert: {
          access_removed_at?: string | null
          access_removed_by_profile_id?: string | null
          beta_access_granted_at?: string | null
          beta_cohort?: Database["public"]["Enums"]["beta_cohort"]
          bio_json?: Json | null
          created_at?: string
          created_by_profile_id?: string | null
          date_of_birth?: string | null
          former_team_id?: string | null
          id?: string
          name?: string | null
          personal_email?: string | null
          phone_number?: string | null
          picture?: string | null
          preferred_name?: string | null
          role?: Database["public"]["Enums"]["profile_role"]
          team_id?: string | null
          team_left_at?: string | null
          team_removed_by_profile_id?: string | null
          updated_at?: string
          updated_by_profile_id?: string | null
          user_id?: string | null
          work_email: string
        }
        Update: {
          access_removed_at?: string | null
          access_removed_by_profile_id?: string | null
          beta_access_granted_at?: string | null
          beta_cohort?: Database["public"]["Enums"]["beta_cohort"]
          bio_json?: Json | null
          created_at?: string
          created_by_profile_id?: string | null
          date_of_birth?: string | null
          former_team_id?: string | null
          id?: string
          name?: string | null
          personal_email?: string | null
          phone_number?: string | null
          picture?: string | null
          preferred_name?: string | null
          role?: Database["public"]["Enums"]["profile_role"]
          team_id?: string | null
          team_left_at?: string | null
          team_removed_by_profile_id?: string | null
          updated_at?: string
          updated_by_profile_id?: string | null
          user_id?: string | null
          work_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_access_removed_by_profile_id_fkey"
            columns: ["access_removed_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_former_team_id_fkey"
            columns: ["former_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_team_removed_by_profile_id_fkey"
            columns: ["team_removed_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      project_images: {
        Row: {
          created_at: string
          created_by_profile_id: string | null
          height: number | null
          id: string
          project_id: string
          storage_key: string
          width: number | null
        }
        Insert: {
          created_at?: string
          created_by_profile_id?: string | null
          height?: number | null
          id?: string
          project_id: string
          storage_key: string
          width?: number | null
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string | null
          height?: number | null
          id?: string
          project_id?: string
          storage_key?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "project_images_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_images_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_member_essays: {
        Row: {
          created_at: string
          essay_id: string
          profile_id: string
          project_id: string
        }
        Insert: {
          created_at?: string
          essay_id: string
          profile_id: string
          project_id: string
        }
        Update: {
          created_at?: string
          essay_id?: string
          profile_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_member_essays_essay_id_fkey"
            columns: ["essay_id"]
            isOneToOne: false
            referencedRelation: "essays"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_member_essays_member_fkey"
            columns: ["project_id", "profile_id"]
            isOneToOne: false
            referencedRelation: "project_members"
            referencedColumns: ["project_id", "profile_id"]
          },
        ]
      }
      project_member_reflections: {
        Row: {
          atp: string | null
          created_at: string
          peer_feedback: string | null
          pre_learning_goals: string | null
          pre_skills: string | null
          pre_success_criteria: string | null
          pre_theory: string | null
          profile_id: string
          project_id: string
          self_evaluation: string | null
          updated_at: string
        }
        Insert: {
          atp?: string | null
          created_at?: string
          peer_feedback?: string | null
          pre_learning_goals?: string | null
          pre_skills?: string | null
          pre_success_criteria?: string | null
          pre_theory?: string | null
          profile_id: string
          project_id: string
          self_evaluation?: string | null
          updated_at?: string
        }
        Update: {
          atp?: string | null
          created_at?: string
          peer_feedback?: string | null
          pre_learning_goals?: string | null
          pre_skills?: string | null
          pre_success_criteria?: string | null
          pre_theory?: string | null
          profile_id?: string
          project_id?: string
          self_evaluation?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_member_reflections_member_fkey"
            columns: ["project_id", "profile_id"]
            isOneToOne: true
            referencedRelation: "project_members"
            referencedColumns: ["project_id", "profile_id"]
          },
        ]
      }
      project_member_shares: {
        Row: {
          created_at: string
          profile_id: string
          project_id: string
          share_czk: number | null
          share_percent: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          profile_id: string
          project_id: string
          share_czk?: number | null
          share_percent?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          profile_id?: string
          project_id?: string
          share_czk?: number | null
          share_percent?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_member_shares_member_fkey"
            columns: ["project_id", "profile_id"]
            isOneToOne: true
            referencedRelation: "project_members"
            referencedColumns: ["project_id", "profile_id"]
          },
        ]
      }
      project_members: {
        Row: {
          created_at: string
          profile_id: string
          project_id: string
          role: string | null
          role_description: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          profile_id: string
          project_id: string
          role?: string | null
          role_description?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          profile_id?: string
          project_id?: string
          role?: string | null
          role_description?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_members_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_postmotorolas: {
        Row: {
          created_at: string
          do_better: string | null
          id: string
          into_practice: string | null
          learned: string | null
          milestone: string
          occurred_on: string
          profile_id: string
          project_id: string
          updated_at: string
          went_badly: string | null
          went_well: string | null
        }
        Insert: {
          created_at?: string
          do_better?: string | null
          id?: string
          into_practice?: string | null
          learned?: string | null
          milestone: string
          occurred_on: string
          profile_id: string
          project_id: string
          updated_at?: string
          went_badly?: string | null
          went_well?: string | null
        }
        Update: {
          created_at?: string
          do_better?: string | null
          id?: string
          into_practice?: string | null
          learned?: string | null
          milestone?: string
          occurred_on?: string
          profile_id?: string
          project_id?: string
          updated_at?: string
          went_badly?: string | null
          went_well?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_postmotorolas_member_fkey"
            columns: ["project_id", "profile_id"]
            isOneToOne: false
            referencedRelation: "project_members"
            referencedColumns: ["project_id", "profile_id"]
          },
        ]
      }
      projects: {
        Row: {
          accounting_team_id: string
          created_at: string
          created_by_profile_id: string | null
          description: string | null
          ended_on: string | null
          facebook_url: string | null
          id: string
          instagram_url: string | null
          linkedin_url: string | null
          logo: string | null
          name: string
          revenue_czk: number | null
          started_on: string | null
          tiktok_url: string | null
          updated_at: string
          updated_by_profile_id: string | null
          website_url: string | null
        }
        Insert: {
          accounting_team_id: string
          created_at?: string
          created_by_profile_id?: string | null
          description?: string | null
          ended_on?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          linkedin_url?: string | null
          logo?: string | null
          name: string
          revenue_czk?: number | null
          started_on?: string | null
          tiktok_url?: string | null
          updated_at?: string
          updated_by_profile_id?: string | null
          website_url?: string | null
        }
        Update: {
          accounting_team_id?: string
          created_at?: string
          created_by_profile_id?: string | null
          description?: string | null
          ended_on?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          linkedin_url?: string | null
          logo?: string | null
          name?: string
          revenue_czk?: number | null
          started_on?: string | null
          tiktok_url?: string | null
          updated_at?: string
          updated_by_profile_id?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_accounting_team_id_fkey"
            columns: ["accounting_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      recurring_schedules: {
        Row: {
          created_at: string
          created_by_profile_id: string
          day_of_week: number
          end_time: string
          id: string
          removed_at: string | null
          room_id: string
          schedule_type: Database["public"]["Enums"]["schedule_type"]
          start_time: string
          team_id: string | null
          updated_at: string
          updated_by_profile_id: string
          valid_from: string
          valid_until: string | null
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          day_of_week: number
          end_time: string
          id?: string
          removed_at?: string | null
          room_id: string
          schedule_type: Database["public"]["Enums"]["schedule_type"]
          start_time: string
          team_id?: string | null
          updated_at?: string
          updated_by_profile_id: string
          valid_from: string
          valid_until?: string | null
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          day_of_week?: number
          end_time?: string
          id?: string
          removed_at?: string | null
          room_id?: string
          schedule_type?: Database["public"]["Enums"]["schedule_type"]
          start_time?: string
          team_id?: string | null
          updated_at?: string
          updated_by_profile_id?: string
          valid_from?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recurring_schedules_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_schedules_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_schedules_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_schedules_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          cancelled_at: string | null
          cancelled_by_profile_id: string | null
          created_at: string
          created_by_profile_id: string
          end_at: string
          id: string
          owner_profile_id: string | null
          person_count: number | null
          room_id: string
          start_at: string
          title: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          cancelled_at?: string | null
          cancelled_by_profile_id?: string | null
          created_at?: string
          created_by_profile_id: string
          end_at: string
          id?: string
          owner_profile_id?: string | null
          person_count?: number | null
          room_id: string
          start_at: string
          title: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          cancelled_at?: string | null
          cancelled_by_profile_id?: string | null
          created_at?: string
          created_by_profile_id?: string
          end_at?: string
          id?: string
          owner_profile_id?: string | null
          person_count?: number | null
          room_id?: string
          start_at?: string
          title?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservations_cancelled_by_profile_id_fkey"
            columns: ["cancelled_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_owner_profile_id_fkey"
            columns: ["owner_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rocket_categories: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          order_index: number
          title: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          order_index?: number
          title: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          order_index?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      rocket_individual_history: {
        Row: {
          created_at: string
          created_by_profile_id: string
          id: string
          is_checked: boolean
          item_id: string
          profile_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          id?: string
          is_checked: boolean
          item_id: string
          profile_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          id?: string
          is_checked?: boolean
          item_id?: string
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rocket_individual_history_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rocket_individual_history_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "rocket_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rocket_individual_history_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rocket_individual_states: {
        Row: {
          created_at: string
          is_checked: boolean
          item_id: string
          profile_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          is_checked?: boolean
          item_id: string
          profile_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          is_checked?: boolean
          item_id?: string
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rocket_individual_states_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "rocket_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rocket_individual_states_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rocket_items: {
        Row: {
          category_id: string
          created_at: string
          id: string
          is_active: boolean
          order_index: number
          text_cs: string
          updated_at: string
        }
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          order_index?: number
          text_cs: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          order_index?: number
          text_cs?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rocket_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "rocket_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      rocket_team_checks: {
        Row: {
          checked_by_profile_id: string | null
          created_at: string
          is_checked: boolean
          item_id: string
          team_id: string
          updated_at: string
        }
        Insert: {
          checked_by_profile_id?: string | null
          created_at?: string
          is_checked?: boolean
          item_id: string
          team_id: string
          updated_at?: string
        }
        Update: {
          checked_by_profile_id?: string | null
          created_at?: string
          is_checked?: boolean
          item_id?: string
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rocket_team_checks_checked_by_profile_id_fkey"
            columns: ["checked_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rocket_team_checks_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "rocket_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rocket_team_checks_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      rocket_team_history: {
        Row: {
          created_at: string
          created_by_profile_id: string
          id: string
          is_checked: boolean
          item_id: string
          team_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          id?: string
          is_checked: boolean
          item_id: string
          team_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          id?: string
          is_checked?: boolean
          item_id?: string
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rocket_team_history_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rocket_team_history_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "rocket_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rocket_team_history_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          available_days: number[] | null
          can_have_ts: boolean
          code: string
          created_at: string
          created_by_profile_id: string
          description: string | null
          id: string
          name: string
          removed_at: string | null
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          available_days?: number[] | null
          can_have_ts?: boolean
          code: string
          created_at?: string
          created_by_profile_id: string
          description?: string | null
          id?: string
          name: string
          removed_at?: string | null
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          available_days?: number[] | null
          can_have_ts?: boolean
          code?: string
          created_at?: string
          created_by_profile_id?: string
          description?: string | null
          id?: string
          name?: string
          removed_at?: string | null
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rooms_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rooms_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_breaks: {
        Row: {
          created_at: string
          created_by_profile_id: string
          end_date: string
          id: string
          name: string
          start_date: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          end_date: string
          id?: string
          name: string
          start_date: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          end_date?: string
          id?: string
          name?: string
          start_date?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_breaks_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_breaks_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          created_at: string
          created_by_profile_id: string
          id: string
          name: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          id?: string
          name: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          id?: string
          name?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tags_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tags_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      team_activities: {
        Row: {
          activity_type: string
          created_at: string
          created_by_profile_id: string
          id: string
          image_path: string | null
          occurred_at: string
          participants: string | null
          reason: string | null
          reflection: string | null
          removed_at: string | null
          team_id: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          activity_type: string
          created_at?: string
          created_by_profile_id: string
          id?: string
          image_path?: string | null
          occurred_at: string
          participants?: string | null
          reason?: string | null
          reflection?: string | null
          removed_at?: string | null
          team_id: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          activity_type?: string
          created_at?: string
          created_by_profile_id?: string
          id?: string
          image_path?: string | null
          occurred_at?: string
          participants?: string | null
          reason?: string | null
          reflection?: string | null
          removed_at?: string | null
          team_id?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_activities_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_activities_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_activities_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      team_activity_attendees: {
        Row: {
          activity_id: string
          created_at: string
          created_by_profile_id: string
          id: string
          profile_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          activity_id: string
          created_at?: string
          created_by_profile_id: string
          id?: string
          profile_id: string
          status?: Database["public"]["Enums"]["attendance_status"]
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          created_by_profile_id?: string
          id?: string
          profile_id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_activity_attendees_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "team_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_activity_attendees_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_activity_attendees_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_activity_attendees_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      team_annual_reflection_entries: {
        Row: {
          annual_reflection_id: string
          created_at: string
          id: string
          topic: Database["public"]["Enums"]["annual_reflection_topic"]
          updated_at: string
          updated_by_profile_id: string | null
          what_didnt_go_well: string | null
          what_next_time: string | null
          what_went_well: string | null
        }
        Insert: {
          annual_reflection_id: string
          created_at?: string
          id?: string
          topic: Database["public"]["Enums"]["annual_reflection_topic"]
          updated_at?: string
          updated_by_profile_id?: string | null
          what_didnt_go_well?: string | null
          what_next_time?: string | null
          what_went_well?: string | null
        }
        Update: {
          annual_reflection_id?: string
          created_at?: string
          id?: string
          topic?: Database["public"]["Enums"]["annual_reflection_topic"]
          updated_at?: string
          updated_by_profile_id?: string | null
          what_didnt_go_well?: string | null
          what_next_time?: string | null
          what_went_well?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_annual_reflection_entries_annual_reflection_id_fkey"
            columns: ["annual_reflection_id"]
            isOneToOne: false
            referencedRelation: "team_annual_reflections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_annual_reflection_entries_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      team_annual_reflections: {
        Row: {
          created_at: string
          created_by_profile_id: string
          id: string
          reflection_month: string
          removed_at: string | null
          team_id: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          id?: string
          reflection_month: string
          removed_at?: string | null
          team_id: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          id?: string
          reflection_month?: string
          removed_at?: string | null
          team_id?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_annual_reflections_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_annual_reflections_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_annual_reflections_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      team_document_versions: {
        Row: {
          change_note: string | null
          created_at: string
          created_by_profile_id: string
          document_id: string
          effective_from: string | null
          file_name: string
          file_path: string
          file_size: number
          id: string
          version_no: number
        }
        Insert: {
          change_note?: string | null
          created_at?: string
          created_by_profile_id: string
          document_id: string
          effective_from?: string | null
          file_name: string
          file_path: string
          file_size: number
          id?: string
          version_no: number
        }
        Update: {
          change_note?: string | null
          created_at?: string
          created_by_profile_id?: string
          document_id?: string
          effective_from?: string | null
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          version_no?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_document_versions_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "team_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      team_documents: {
        Row: {
          created_at: string
          created_by_profile_id: string
          doc_type: Database["public"]["Enums"]["team_document_type"]
          id: string
          removed_at: string | null
          team_id: string
          title: string | null
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          doc_type: Database["public"]["Enums"]["team_document_type"]
          id?: string
          removed_at?: string | null
          team_id: string
          title?: string | null
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          doc_type?: Database["public"]["Enums"]["team_document_type"]
          id?: string
          removed_at?: string | null
          team_id?: string
          title?: string | null
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_documents_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_documents_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_documents_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      team_google_calendars: {
        Row: {
          calendar_id: string
          calendar_name: string
          connected_at: string
          connected_by_profile_id: string | null
          last_synced_at: string | null
          team_id: string
        }
        Insert: {
          calendar_id: string
          calendar_name: string
          connected_at?: string
          connected_by_profile_id?: string | null
          last_synced_at?: string | null
          team_id: string
        }
        Update: {
          calendar_id?: string
          calendar_name?: string
          connected_at?: string
          connected_by_profile_id?: string | null
          last_synced_at?: string | null
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_google_calendars_connected_by_profile_id_fkey"
            columns: ["connected_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_google_calendars_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: true
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_reflection_action_steps: {
        Row: {
          assignee_profile_id: string | null
          created_at: string
          created_by_profile_id: string | null
          custom_assignee: string | null
          description: string
          id: string
          order_index: number
          removed_at: string | null
          team_reflection_id: string
          updated_at: string
        }
        Insert: {
          assignee_profile_id?: string | null
          created_at?: string
          created_by_profile_id?: string | null
          custom_assignee?: string | null
          description: string
          id?: string
          order_index?: number
          removed_at?: string | null
          team_reflection_id: string
          updated_at?: string
        }
        Update: {
          assignee_profile_id?: string | null
          created_at?: string
          created_by_profile_id?: string | null
          custom_assignee?: string | null
          description?: string
          id?: string
          order_index?: number
          removed_at?: string | null
          team_reflection_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_reflection_action_steps_assignee_profile_id_fkey"
            columns: ["assignee_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_reflection_action_steps_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_reflection_action_steps_team_reflection_id_fkey"
            columns: ["team_reflection_id"]
            isOneToOne: false
            referencedRelation: "team_reflections"
            referencedColumns: ["id"]
          },
        ]
      }
      team_reflections: {
        Row: {
          created_at: string
          created_by_profile_id: string
          id: string
          month: string
          planned_action_steps: string | null
          removed_at: string | null
          responsible_person: string | null
          team_id: string
          updated_at: string
          updated_by_profile_id: string
          what_didnt_go_well: string | null
          what_we_do_differently: string | null
          what_went_well: string | null
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          id?: string
          month: string
          planned_action_steps?: string | null
          removed_at?: string | null
          responsible_person?: string | null
          team_id: string
          updated_at?: string
          updated_by_profile_id: string
          what_didnt_go_well?: string | null
          what_we_do_differently?: string | null
          what_went_well?: string | null
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          id?: string
          month?: string
          planned_action_steps?: string | null
          removed_at?: string | null
          responsible_person?: string | null
          team_id?: string
          updated_at?: string
          updated_by_profile_id?: string
          what_didnt_go_well?: string | null
          what_we_do_differently?: string | null
          what_went_well?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_reflections_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_reflections_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_reflections_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          color: string | null
          created_at: string
          created_by_profile_id: string | null
          group_picture: string | null
          ico: string | null
          id: string
          instagram_url: string | null
          linkedin_url: string | null
          name: string
          onboardingYear: number | null
          picture: string | null
          removed_at: string | null
          updated_at: string
          updated_by_profile_id: string | null
          website_url: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string
          created_by_profile_id?: string | null
          group_picture?: string | null
          ico?: string | null
          id?: string
          instagram_url?: string | null
          linkedin_url?: string | null
          name: string
          onboardingYear?: number | null
          picture?: string | null
          removed_at?: string | null
          updated_at?: string
          updated_by_profile_id?: string | null
          website_url?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string
          created_by_profile_id?: string | null
          group_picture?: string | null
          ico?: string | null
          id?: string
          instagram_url?: string | null
          linkedin_url?: string | null
          name?: string
          onboardingYear?: number | null
          picture?: string | null
          removed_at?: string | null
          updated_at?: string
          updated_by_profile_id?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      time_entries: {
        Row: {
          attendance_id: string | null
          created_at: string
          created_by_profile_id: string
          direction: Database["public"]["Enums"]["time_direction"]
          duration_ms: number | null
          ended_at: string | null
          id: string
          profile_id: string
          source: Database["public"]["Enums"]["time_entry_source"]
          started_at: string
          tag_id: string | null
          title: string | null
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          attendance_id?: string | null
          created_at?: string
          created_by_profile_id: string
          direction: Database["public"]["Enums"]["time_direction"]
          duration_ms?: number | null
          ended_at?: string | null
          id?: string
          profile_id: string
          source?: Database["public"]["Enums"]["time_entry_source"]
          started_at: string
          tag_id?: string | null
          title?: string | null
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          attendance_id?: string | null
          created_at?: string
          created_by_profile_id?: string
          direction?: Database["public"]["Enums"]["time_direction"]
          duration_ms?: number | null
          ended_at?: string | null
          id?: string
          profile_id?: string
          source?: Database["public"]["Enums"]["time_entry_source"]
          started_at?: string
          tag_id?: string | null
          title?: string | null
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_entries_attendance_id_fkey"
            columns: ["attendance_id"]
            isOneToOne: false
            referencedRelation: "team_activity_attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_tag_direction_fkey"
            columns: ["tag_id", "direction"]
            isOneToOne: false
            referencedRelation: "time_tags"
            referencedColumns: ["id", "direction"]
          },
          {
            foreignKeyName: "time_entries_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "time_tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_entries_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      time_tag_selections: {
        Row: {
          created_at: string
          profile_id: string
          tag_id: string
        }
        Insert: {
          created_at?: string
          profile_id: string
          tag_id: string
        }
        Update: {
          created_at?: string
          profile_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_tag_selections_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_tag_selections_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "time_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      time_tags: {
        Row: {
          created_at: string
          created_by_profile_id: string | null
          direction: Database["public"]["Enums"]["time_direction"]
          id: string
          name: string
          project_id: string | null
          system_key: string | null
          team_id: string | null
          updated_at: string
          updated_by_profile_id: string | null
        }
        Insert: {
          created_at?: string
          created_by_profile_id?: string | null
          direction: Database["public"]["Enums"]["time_direction"]
          id?: string
          name: string
          project_id?: string | null
          system_key?: string | null
          team_id?: string | null
          updated_at?: string
          updated_by_profile_id?: string | null
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string | null
          direction?: Database["public"]["Enums"]["time_direction"]
          id?: string
          name?: string
          project_id?: string | null
          system_key?: string | null
          team_id?: string | null
          updated_at?: string
          updated_by_profile_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "time_tags_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_tags_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_tags_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_tags_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      time_tracking_preferences: {
        Row: {
          created_at: string
          profile_id: string
          tags_reviewed_at: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          profile_id: string
          tags_reviewed_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          profile_id?: string
          tags_reviewed_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_tracking_preferences_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tools_techniques: {
        Row: {
          created_at: string
          created_by_profile_id: string
          id: string
          name: string
          profile_id: string
          reflection: string
          removed_at: string | null
          tool_type: Database["public"]["Enums"]["tool_type"]
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          id?: string
          name: string
          profile_id: string
          reflection: string
          removed_at?: string | null
          tool_type: Database["public"]["Enums"]["tool_type"]
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          id?: string
          name?: string
          profile_id?: string
          reflection?: string
          removed_at?: string | null
          tool_type?: Database["public"]["Enums"]["tool_type"]
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tools_techniques_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tools_techniques_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tools_techniques_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      training_session_attachments: {
        Row: {
          content_type: string
          created_at: string
          created_by_profile_id: string
          file_name: string
          file_path: string
          file_size: number
          id: string
          label: string
          training_session_id: string
        }
        Insert: {
          content_type: string
          created_at?: string
          created_by_profile_id: string
          file_name: string
          file_path: string
          file_size: number
          id?: string
          label: string
          training_session_id: string
        }
        Update: {
          content_type?: string
          created_at?: string
          created_by_profile_id?: string
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          label?: string
          training_session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_session_attachments_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_session_attachments_session_id_fkey"
            columns: ["training_session_id"]
            isOneToOne: false
            referencedRelation: "training_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      training_session_attendees: {
        Row: {
          created_at: string
          created_by_profile_id: string
          profile_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          training_session_id: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          profile_id: string
          status?: Database["public"]["Enums"]["attendance_status"]
          training_session_id: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          profile_id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          training_session_id?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_session_attendees_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_session_attendees_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_session_attendees_session_id_fkey"
            columns: ["training_session_id"]
            isOneToOne: false
            referencedRelation: "training_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_session_attendees_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      training_session_calendar_events: {
        Row: {
          attempted_at: string
          error_message: string | null
          status: Database["public"]["Enums"]["calendar_sync_status"]
          team_id: string
          training_session_id: string
        }
        Insert: {
          attempted_at?: string
          error_message?: string | null
          status: Database["public"]["Enums"]["calendar_sync_status"]
          team_id: string
          training_session_id: string
        }
        Update: {
          attempted_at?: string
          error_message?: string | null
          status?: Database["public"]["Enums"]["calendar_sync_status"]
          team_id?: string
          training_session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_session_calendar_events_session_id_fkey"
            columns: ["training_session_id"]
            isOneToOne: true
            referencedRelation: "training_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_session_calendar_events_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      training_session_facilitators: {
        Row: {
          created_at: string
          created_by_profile_id: string
          profile_id: string
          training_session_id: string
        }
        Insert: {
          created_at?: string
          created_by_profile_id: string
          profile_id: string
          training_session_id: string
        }
        Update: {
          created_at?: string
          created_by_profile_id?: string
          profile_id?: string
          training_session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_session_facilitators_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_session_facilitators_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_session_facilitators_session_id_fkey"
            columns: ["training_session_id"]
            isOneToOne: false
            referencedRelation: "training_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      training_session_guests: {
        Row: {
          joined_at: string
          profile_id: string
          training_session_id: string
        }
        Insert: {
          joined_at?: string
          profile_id: string
          training_session_id: string
        }
        Update: {
          joined_at?: string
          profile_id?: string
          training_session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_session_guests_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_session_guests_session_id_fkey"
            columns: ["training_session_id"]
            isOneToOne: false
            referencedRelation: "training_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      training_session_preparations: {
        Row: {
          content_json: Json
          content_text: string
          created_at: string
          created_by_profile_id: string
          published_at: string | null
          training_session_id: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          content_json: Json
          content_text: string
          created_at?: string
          created_by_profile_id: string
          published_at?: string | null
          training_session_id: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          content_json?: Json
          content_text?: string
          created_at?: string
          created_by_profile_id?: string
          published_at?: string | null
          training_session_id?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_session_preparations_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_session_preparations_session_id_fkey"
            columns: ["training_session_id"]
            isOneToOne: true
            referencedRelation: "training_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_session_preparations_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      training_session_reflections: {
        Row: {
          content_json: Json
          content_text: string
          created_at: string
          created_by_profile_id: string
          training_session_id: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          content_json: Json
          content_text: string
          created_at?: string
          created_by_profile_id: string
          training_session_id: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          content_json?: Json
          content_text?: string
          created_at?: string
          created_by_profile_id?: string
          training_session_id?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_session_reflections_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_session_reflections_session_id_fkey"
            columns: ["training_session_id"]
            isOneToOne: true
            referencedRelation: "training_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_session_reflections_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      training_sessions: {
        Row: {
          cancelled_at: string | null
          cancelled_by_profile_id: string | null
          created_at: string
          created_by_profile_id: string
          description: string | null
          ends_at: string
          guest_capacity: number
          id: string
          location_note: string | null
          removed_at: string | null
          room_id: string | null
          starts_at: string
          team_id: string
          topic: string
          updated_at: string
          updated_by_profile_id: string
        }
        Insert: {
          cancelled_at?: string | null
          cancelled_by_profile_id?: string | null
          created_at?: string
          created_by_profile_id: string
          description?: string | null
          ends_at: string
          guest_capacity?: number
          id?: string
          location_note?: string | null
          removed_at?: string | null
          room_id?: string | null
          starts_at: string
          team_id: string
          topic: string
          updated_at?: string
          updated_by_profile_id: string
        }
        Update: {
          cancelled_at?: string | null
          cancelled_by_profile_id?: string | null
          created_at?: string
          created_by_profile_id?: string
          description?: string | null
          ends_at?: string
          guest_capacity?: number
          id?: string
          location_note?: string | null
          removed_at?: string | null
          room_id?: string | null
          starts_at?: string
          team_id?: string
          topic?: string
          updated_at?: string
          updated_by_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_sessions_cancelled_by_profile_id_fkey"
            columns: ["cancelled_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_sessions_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_sessions_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_sessions_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_sessions_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          auth_user_id: string | null
          created_at: string
          google_email: string
          id: string
          last_otp_sent_at: string | null
          suggested_work_email: string | null
          updated_at: string
          verified_work_email: string | null
          verified_work_email_at: string | null
        }
        Insert: {
          auth_user_id?: string | null
          created_at?: string
          google_email: string
          id?: string
          last_otp_sent_at?: string | null
          suggested_work_email?: string | null
          updated_at?: string
          verified_work_email?: string | null
          verified_work_email_at?: string | null
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string
          google_email?: string
          id?: string
          last_otp_sent_at?: string | null
          suggested_work_email?: string | null
          updated_at?: string
          verified_work_email?: string | null
          verified_work_email_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      books_with_essay_count: {
        Row: {
          author: string | null
          book_points: number | null
          created_at: string | null
          created_by_profile_id: string | null
          description: string | null
          essay_count: number | null
          external_id: string | null
          google_books_cover_url: string | null
          highlight_category_id: string | null
          id: string | null
          is_rocket_model: boolean | null
          isbn_13: string | null
          list_status: Database["public"]["Enums"]["book_list_status"] | null
          list_status_changed_at: string | null
          list_status_changed_by_profile_id: string | null
          list_status_reason: string | null
          page_count: number | null
          preview_link: string | null
          source: Database["public"]["Enums"]["book_source"] | null
          title_cs: string | null
          title_en: string | null
          updated_at: string | null
          updated_by_profile_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "books_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "books_highlight_category_id_fkey"
            columns: ["highlight_category_id"]
            isOneToOne: false
            referencedRelation: "highlight_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "books_list_status_changed_by_profile_id_fkey"
            columns: ["list_status_changed_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "books_updated_by_profile_id_fkey"
            columns: ["updated_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      before_user_created_hook: { Args: { event: Json }; Returns: Json }
      birth_giving_active_profile_id: { Args: never; Returns: string }
      birth_giving_add_result_file: {
        Args: {
          p_event_id: string
          p_file_size: number
          p_mime_type: string
          p_original_file_name: string
          p_storage_path: string
          p_team_id: string
        }
        Returns: string
      }
      birth_giving_create_team: {
        Args: {
          p_event_id: string
          p_member_profile_ids: string[]
          p_name: string
        }
        Returns: string
      }
      birth_giving_dedupe_profile_ids: {
        Args: { p_ids: string[] }
        Returns: string[]
      }
      birth_giving_delete_team: {
        Args: { p_event_id: string; p_team_id: string }
        Returns: undefined
      }
      birth_giving_get_visible_assignment: {
        Args: { p_event_id: string }
        Returns: {
          assignment_file_name: string
          assignment_file_size: number
          assignment_mime_type: string
          assignment_state: Database["public"]["Enums"]["birth_giving_assignment_state"]
          assignment_storage_path: string
          assignment_uploaded_at: string
          assignment_uploaded_by_profile_id: string
        }[]
      }
      birth_giving_mark_result_missing: {
        Args: { p_event_id: string; p_team_id: string }
        Returns: string[]
      }
      birth_giving_publish_event: {
        Args: { p_event_id: string }
        Returns: undefined
      }
      birth_giving_remove_event: {
        Args: { p_event_id: string }
        Returns: undefined
      }
      birth_giving_remove_result_file: {
        Args: { p_result_file_id: string }
        Returns: string
      }
      birth_giving_save_event: {
        Args: {
          p_customer: string
          p_duration: Database["public"]["Enums"]["birth_giving_duration"]
          p_event_id: string
          p_name: string
          p_organizer_profile_ids: string[]
          p_starts_at: string
        }
        Returns: string
      }
      birth_giving_set_assignment: {
        Args: {
          p_event_id: string
          p_file_size: number
          p_mime_type: string
          p_original_file_name: string
          p_state: Database["public"]["Enums"]["birth_giving_assignment_state"]
          p_storage_path: string
        }
        Returns: string
      }
      birth_giving_update_team: {
        Args: {
          p_event_id: string
          p_is_winner: boolean
          p_member_profile_ids: string[]
          p_name: string
          p_team_id: string
        }
        Returns: undefined
      }
      birth_giving_upsert_reflection: {
        Args: { p_contribution: string; p_event_id: string; p_learning: string }
        Returns: undefined
      }
      coach_can_review_essay: { Args: { p_essay_id: string }; Returns: boolean }
      coach_review_filtered_ids: {
        Args: {
          p_coach_profile_id: string
          p_page: number
          p_page_size: number
          p_points: string
          p_reply: string
          p_rocket: string
          p_search?: string
          p_tab: string
          p_team_id: string
        }
        Returns: Json
      }
      current_profile_id: { Args: never; Returns: string }
      get_best_books_per_category: {
        Args: { top_n?: number }
        Returns: {
          author: string
          book_points: number
          cover_path: string
          description: string
          essay_count: number
          id: string
          preview_link: string
          tag: string
          tags: string[]
          title: string
        }[]
      }
      get_notification_preferences: {
        Args: { p_profile_id: string }
        Returns: {
          book_submitted_email: boolean
          essay_coach_read_email: boolean
          essay_comment_email: boolean
          essay_vote_email: boolean
        }[]
      }
      get_teams_with_member_stats: {
        Args: never
        Returns: {
          book_points: number
          essay_count: number
          profile_id: string
          profile_name: string
          profile_picture: string
          team_id: string
          team_name: string
        }[]
      }
      immutable_unaccent: { Args: { p_text: string }; Returns: string }
      is_admin: { Args: never; Returns: boolean }
      is_coach_or_admin: { Args: never; Returns: boolean }
      join_training_session: { Args: { p_session_id: string }; Returns: number }
      leave_training_session: {
        Args: { p_session_id: string }
        Returns: number
      }
      project_member_hours: {
        Args: { p_project_ids: string[] }
        Returns: {
          profile_id: string
          project_id: string
          total_ms: number
        }[]
      }
      reassign_content_source_essays: {
        Args: {
          p_source_content_source_id: string
          p_target_book_id: string
          p_target_content_source_id: string
          p_updated_by_profile_id: string
        }
        Returns: number
      }
      reassign_essays_to_book: {
        Args: {
          p_source_book_id: string
          p_target_book_id: string
          p_updated_by_profile_id: string
        }
        Returns: number
      }
      reassign_essays_to_content_source: {
        Args: {
          p_source_book_id: string
          p_target_content_source_id: string
          p_updated_by_profile_id: string
        }
        Returns: number
      }
      record_essay_view: { Args: { p_essay_id: string }; Returns: undefined }
      remove_training_session: {
        Args: { p_session_id: string }
        Returns: undefined
      }
      remove_training_session_guest: {
        Args: { p_profile_id: string; p_session_id: string }
        Returns: number
      }
      search_training_sessions: { Args: { p_query: string }; Returns: string[] }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      unaccent: { Args: { "": string }; Returns: string }
    }
    Enums: {
      annual_reflection_topic:
        | "predmety_zkousky_vyucujici"
        | "metodika_a_metriky"
        | "kouci_a_mentori"
        | "tymy_a_tymove_spolecnosti"
        | "individualni_prinos"
        | "komunita"
        | "komunitni_role"
        | "komunitni_akce"
        | "komunitni_a_cross_projekty"
        | "zacleneni_tucnaku"
        | "dalsi"
      attendance_status: "present" | "absent" | "excused" | "late"
      beta_cohort: "A" | "B"
      birth_giving_assignment_state: "present" | "missing" | "none"
      birth_giving_duration: "8h" | "24h"
      birth_giving_event_status: "draft" | "published"
      birth_giving_team_result_state: "pending" | "present" | "missing"
      book_list_status: "processing" | "shortlist" | "longlist" | "archived"
      book_source: "manual" | "google_books" | "open_library"
      calendar_sync_status: "synced" | "removed" | "failed"
      content_source_kind: "podcast" | "conference" | "program" | "other"
      content_source_status: "pending_review" | "approved" | "archived"
      personality_test_type:
        | "gallup"
        | "mbti"
        | "disc"
        | "big_five"
        | "enneagram"
        | "belbin"
        | "other"
      profile_role: "student" | "mentor" | "coach" | "admin"
      schedule_type: "training_session" | "houston_calling"
      team_document_type: "team_contract" | "financial_policy" | "other"
      time_direction: "training" | "reading" | "practise" | "project"
      time_entry_source: "timer" | "manual" | "attendance"
      tool_type: "model" | "technique" | "tool"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      annual_reflection_topic: [
        "predmety_zkousky_vyucujici",
        "metodika_a_metriky",
        "kouci_a_mentori",
        "tymy_a_tymove_spolecnosti",
        "individualni_prinos",
        "komunita",
        "komunitni_role",
        "komunitni_akce",
        "komunitni_a_cross_projekty",
        "zacleneni_tucnaku",
        "dalsi",
      ],
      attendance_status: ["present", "absent", "excused", "late"],
      beta_cohort: ["A", "B"],
      birth_giving_assignment_state: ["present", "missing", "none"],
      birth_giving_duration: ["8h", "24h"],
      birth_giving_event_status: ["draft", "published"],
      birth_giving_team_result_state: ["pending", "present", "missing"],
      book_list_status: ["processing", "shortlist", "longlist", "archived"],
      book_source: ["manual", "google_books", "open_library"],
      calendar_sync_status: ["synced", "removed", "failed"],
      content_source_kind: ["podcast", "conference", "program", "other"],
      content_source_status: ["pending_review", "approved", "archived"],
      personality_test_type: [
        "gallup",
        "mbti",
        "disc",
        "big_five",
        "enneagram",
        "belbin",
        "other",
      ],
      profile_role: ["student", "mentor", "coach", "admin"],
      schedule_type: ["training_session", "houston_calling"],
      team_document_type: ["team_contract", "financial_policy", "other"],
      time_direction: ["training", "reading", "practise", "project"],
      time_entry_source: ["timer", "manual", "attendance"],
      tool_type: ["model", "technique", "tool"],
    },
  },
} as const

