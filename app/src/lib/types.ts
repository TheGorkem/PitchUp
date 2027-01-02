
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id": string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocks_blocked_id_fkey"
      columns: ["blocked_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"card_objections": {
                  Row: {
                    "attribute": string,"closed_at": string | null,"created_at": string,"group_id": string,"id": string,"note": string,"raised_by": string | null,"status": string,"suggested": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attribute": string,"closed_at"?: string | null,"created_at"?: string,"group_id": string,"id"?: string,"note": string,"raised_by"?: string | null,"status"?: string,"suggested"?: number | null,"user_id": string
                  }
                  Update: {
                    "attribute"?: string,"closed_at"?: string | null,"created_at"?: string,"group_id"?: string,"id"?: string,"note"?: string,"raised_by"?: string | null,"status"?: string,"suggested"?: number | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "card_objections_group_id_user_id_fkey"
      columns: ["group_id","user_id"]
isOneToOne: false
      referencedRelation: "player_cards"
      referencedColumns: ["group_id","user_id"]
    },{
      foreignKeyName: "card_objections_raised_by_fkey"
      columns: ["raised_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"court_cases": {
                  Row: {
                    "accused_participant_id": string,"accuser_participant_id": string,"charge": string,"closes_at": string,"created_at": string,"defense": string | null,"defense_started_at": string | null,"id": string,"match_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accused_participant_id": string,"accuser_participant_id": string,"charge": string,"closes_at"?: string,"created_at"?: string,"defense"?: string | null,"defense_started_at"?: string | null,"id"?: string,"match_id": string
                  }
                  Update: {
                    "accused_participant_id"?: string,"accuser_participant_id"?: string,"charge"?: string,"closes_at"?: string,"created_at"?: string,"defense"?: string | null,"defense_started_at"?: string | null,"id"?: string,"match_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_cases_accused_participant_id_fkey"
      columns: ["accused_participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_cases_accuser_participant_id_fkey"
      columns: ["accuser_participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_cases_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    }
                  ]
                },"court_votes": {
                  Row: {
                    "case_id": string,"verdict": string,"voter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "case_id": string,"verdict": string,"voter_id": string
                  }
                  Update: {
                    "case_id"?: string,"verdict"?: string,"voter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_votes_case_id_fkey"
      columns: ["case_id"]
isOneToOne: false
      referencedRelation: "court_cases"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_votes_voter_id_fkey"
      columns: ["voter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"duel_votes": {
                  Row: {
                    "group_id": string,"player_hi": string,"player_lo": string,"updated_at": string,"voter": string,"winner": string
                  }
                  ComputedFields: never
                  Insert: {
                    "group_id": string,"player_hi": string,"player_lo": string,"updated_at"?: string,"voter": string,"winner": string
                  }
                  Update: {
                    "group_id"?: string,"player_hi"?: string,"player_lo"?: string,"updated_at"?: string,"voter"?: string,"winner"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "duel_votes_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "duel_votes_player_hi_fkey"
      columns: ["player_hi"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "duel_votes_player_lo_fkey"
      columns: ["player_lo"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "duel_votes_voter_fkey"
      columns: ["voter"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "duel_votes_winner_fkey"
      columns: ["winner"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"event_disputes": {
                  Row: {
                    "closed_at": string | null,"created_at": string,"goal_event_id": string,"id": string,"note": string | null,"raised_by": string | null,"status": Database["public"]['Enums']["dispute_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string | null,"created_at"?: string,"goal_event_id": string,"id"?: string,"note"?: string | null,"raised_by"?: string | null,"status"?: Database["public"]['Enums']["dispute_status"]
                  }
                  Update: {
                    "closed_at"?: string | null,"created_at"?: string,"goal_event_id"?: string,"id"?: string,"note"?: string | null,"raised_by"?: string | null,"status"?: Database["public"]['Enums']["dispute_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_disputes_goal_event_id_fkey"
      columns: ["goal_event_id"]
isOneToOne: false
      referencedRelation: "goal_events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_disputes_raised_by_fkey"
      columns: ["raised_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"fantasy_squads": {
                  Row: {
                    "created_at": string,"group_id": string,"month": string,"players": (string)[],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"group_id": string,"month": string,"players": (string)[],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"group_id"?: string,"month"?: string,"players"?: (string)[],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fantasy_squads_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fantasy_squads_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"forma_predictions": {
                  Row: {
                    "match_id": string,"target_participant_id": string,"voter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "match_id": string,"target_participant_id": string,"voter_id": string
                  }
                  Update: {
                    "match_id"?: string,"target_participant_id"?: string,"voter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "forma_predictions_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "forma_predictions_target_participant_id_fkey"
      columns: ["target_participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "forma_predictions_voter_id_fkey"
      columns: ["voter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"fun_votes": {
                  Row: {
                    "category": string,"match_id": string,"nominee_participant_id": string | null,"voter_participant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"match_id": string,"nominee_participant_id"?: string | null,"voter_participant_id": string
                  }
                  Update: {
                    "category"?: string,"match_id"?: string,"nominee_participant_id"?: string | null,"voter_participant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fun_votes_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fun_votes_nominee_participant_id_fkey"
      columns: ["nominee_participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fun_votes_voter_participant_id_fkey"
      columns: ["voter_participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    }
                  ]
                },"goal_events": {
                  Row: {
                    "assist_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"id": string,"key_pass_id": string | null,"match_id": string,"minute": number | null,"own_goal": boolean,"scorer_id": string,"team": Database["public"]['Enums']["team_side"]
                  }
                  ComputedFields: never
                  Insert: {
                    "assist_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id": string,"key_pass_id"?: string | null,"match_id": string,"minute"?: number | null,"own_goal"?: boolean,"scorer_id": string,"team": Database["public"]['Enums']["team_side"]
                  }
                  Update: {
                    "assist_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"id"?: string,"key_pass_id"?: string | null,"match_id"?: string,"minute"?: number | null,"own_goal"?: boolean,"scorer_id"?: string,"team"?: Database["public"]['Enums']["team_side"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "goal_events_assist_id_fkey"
      columns: ["assist_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "goal_events_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "goal_events_key_pass_id_fkey"
      columns: ["key_pass_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "goal_events_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "goal_events_scorer_id_fkey"
      columns: ["scorer_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    }
                  ]
                },"goal_predictions": {
                  Row: {
                    "goals": number,"match_id": string,"target_participant_id": string,"voter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "goals": number,"match_id": string,"target_participant_id": string,"voter_id": string
                  }
                  Update: {
                    "goals"?: number,"match_id"?: string,"target_participant_id"?: string,"voter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "goal_predictions_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "goal_predictions_target_participant_id_fkey"
      columns: ["target_participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "goal_predictions_voter_id_fkey"
      columns: ["voter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"group_members": {
                  Row: {
                    "group_id": string,"joined_at": string,"role": Database["public"]['Enums']["group_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "group_id": string,"joined_at"?: string,"role"?: Database["public"]['Enums']["group_role"],"user_id": string
                  }
                  Update: {
                    "group_id"?: string,"joined_at"?: string,"role"?: Database["public"]['Enums']["group_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "group_members_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"groups": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"invite_code": string,"name": string,"visibility": Database["public"]['Enums']["group_visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"invite_code": string,"name": string,"visibility"?: Database["public"]['Enums']["group_visibility"]
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"invite_code"?: string,"name"?: string,"visibility"?: Database["public"]['Enums']["group_visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "groups_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"match_excuses": {
                  Row: {
                    "body": string,"created_at": string,"match_id": string,"participant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"match_id": string,"participant_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"match_id"?: string,"participant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_excuses_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_excuses_participant_id_fkey"
      columns: ["participant_id"]
isOneToOne: true
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    }
                  ]
                },"match_participants": {
                  Row: {
                    "attendance": Database["public"]['Enums']["attendance"],"guest_name": string | null,"id": string,"match_id": string,"responded_at": string,"role": Database["public"]['Enums']["participant_role"],"slot": string | null,"team": Database["public"]['Enums']["team_side"] | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attendance": Database["public"]['Enums']["attendance"],"guest_name"?: string | null,"id"?: string,"match_id": string,"responded_at"?: string,"role": Database["public"]['Enums']["participant_role"],"slot"?: string | null,"team"?: Database["public"]['Enums']["team_side"] | null,"user_id"?: string | null
                  }
                  Update: {
                    "attendance"?: Database["public"]['Enums']["attendance"],"guest_name"?: string | null,"id"?: string,"match_id"?: string,"responded_at"?: string,"role"?: Database["public"]['Enums']["participant_role"],"slot"?: string | null,"team"?: Database["public"]['Enums']["team_side"] | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_participants_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_participants_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"match_player_scores": {
                  Row: {
                    "counts_for_rating": boolean,"is_mvp": boolean,"match_id": string,"participant_id": string,"rater_count": number,"score": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "counts_for_rating"?: boolean,"is_mvp"?: boolean,"match_id": string,"participant_id": string,"rater_count"?: number,"score"?: number | null
                  }
                  Update: {
                    "counts_for_rating"?: boolean,"is_mvp"?: boolean,"match_id"?: string,"participant_id"?: string,"rater_count"?: number,"score"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_player_scores_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_scores_participant_id_fkey"
      columns: ["participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    }
                  ]
                },"match_stat_lines": {
                  Row: {
                    "assists": number,"goals": number,"key_passes": number,"match_id": string,"participant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assists"?: number,"goals"?: number,"key_passes"?: number,"match_id": string,"participant_id": string
                  }
                  Update: {
                    "assists"?: number,"goals"?: number,"key_passes"?: number,"match_id"?: string,"participant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_stat_lines_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_stat_lines_participant_id_fkey"
      columns: ["participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    }
                  ]
                },"matches": {
                  Row: {
                    "captain_a": string | null,"captain_b": string | null,"created_at": string,"created_by": string | null,"ended_at": string | null,"ends_at": string,"fee_note": string | null,"forma_goal_participant_id": string | null,"formation_a": string | null,"formation_b": string | null,"group_id": string,"id": string,"map_url": string | null,"players_per_team": number,"reminder_sent_at": string | null,"reminder_soon_sent_at": string | null,"score_a": number | null,"score_b": number | null,"score_confirmed_at": string | null,"score_state": string,"score_submitted_at": string | null,"score_submitted_by": string | null,"score_version": number,"scorekeeper_id": string | null,"started_at": string | null,"starts_at": string,"status": Database["public"]['Enums']["match_status"],"teams_locked": boolean,"venue_address": string | null,"venue_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "captain_a"?: string | null,"captain_b"?: string | null,"created_at"?: string,"created_by"?: string | null,"ended_at"?: string | null,"ends_at": string,"fee_note"?: string | null,"forma_goal_participant_id"?: string | null,"formation_a"?: string | null,"formation_b"?: string | null,"group_id": string,"id"?: string,"map_url"?: string | null,"players_per_team": number,"reminder_sent_at"?: string | null,"reminder_soon_sent_at"?: string | null,"score_a"?: number | null,"score_b"?: number | null,"score_confirmed_at"?: string | null,"score_state"?: string,"score_submitted_at"?: string | null,"score_submitted_by"?: string | null,"score_version"?: number,"scorekeeper_id"?: string | null,"started_at"?: string | null,"starts_at": string,"status"?: Database["public"]['Enums']["match_status"],"teams_locked"?: boolean,"venue_address"?: string | null,"venue_name": string
                  }
                  Update: {
                    "captain_a"?: string | null,"captain_b"?: string | null,"created_at"?: string,"created_by"?: string | null,"ended_at"?: string | null,"ends_at"?: string,"fee_note"?: string | null,"forma_goal_participant_id"?: string | null,"formation_a"?: string | null,"formation_b"?: string | null,"group_id"?: string,"id"?: string,"map_url"?: string | null,"players_per_team"?: number,"reminder_sent_at"?: string | null,"reminder_soon_sent_at"?: string | null,"score_a"?: number | null,"score_b"?: number | null,"score_confirmed_at"?: string | null,"score_state"?: string,"score_submitted_at"?: string | null,"score_submitted_by"?: string | null,"score_version"?: number,"scorekeeper_id"?: string | null,"started_at"?: string | null,"starts_at"?: string,"status"?: Database["public"]['Enums']["match_status"],"teams_locked"?: boolean,"venue_address"?: string | null,"venue_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_captain_a_fkey"
      columns: ["captain_a"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_captain_b_fkey"
      columns: ["captain_b"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_forma_goal_participant_id_fkey"
      columns: ["forma_goal_participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_score_submitted_by_fkey"
      columns: ["score_submitted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_scorekeeper_id_fkey"
      columns: ["scorekeeper_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"mvp_votes": {
                  Row: {
                    "created_at": string,"match_id": string,"nominee_participant_id": string,"voter_participant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"match_id": string,"nominee_participant_id": string,"voter_participant_id": string
                  }
                  Update: {
                    "created_at"?: string,"match_id"?: string,"nominee_participant_id"?: string,"voter_participant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mvp_votes_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mvp_votes_nominee_participant_id_fkey"
      columns: ["nominee_participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mvp_votes_voter_participant_id_fkey"
      columns: ["voter_participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "created_at": string,"id": number,"kind": string,"payload": NonNullable<Json>,"sent_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: number,"kind": string,"payload"?: NonNullable<Json>,"sent_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: number,"kind"?: string,"payload"?: NonNullable<Json>,"sent_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"player_cards": {
                  Row: {
                    "created_at": string,"defending": number,"finishing": number,"group_id": string,"pace": number,"passing": number,"position": Database["public"]['Enums']["position"],"shooting": number,"stamina": number,"status": string,"updated_at": string,"user_id": string,"window_matches": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"defending": number,"finishing": number,"group_id": string,"pace": number,"passing": number,"position": Database["public"]['Enums']["position"],"shooting": number,"stamina": number,"status"?: string,"updated_at"?: string,"user_id": string,"window_matches"?: number
                  }
                  Update: {
                    "created_at"?: string,"defending"?: number,"finishing"?: number,"group_id"?: string,"pace"?: number,"passing"?: number,"position"?: Database["public"]['Enums']["position"],"shooting"?: number,"stamina"?: number,"status"?: string,"updated_at"?: string,"user_id"?: string,"window_matches"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_cards_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_cards_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"player_group_stats": {
                  Row: {
                    "assists": number,"goals": number,"group_id": string,"key_passes": number,"last5": (number)[],"matches": number,"mvps": number,"rated_matches": number,"rating": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assists"?: number,"goals"?: number,"group_id": string,"key_passes"?: number,"last5"?: (number)[],"matches"?: number,"mvps"?: number,"rated_matches"?: number,"rating"?: number | null,"user_id": string
                  }
                  Update: {
                    "assists"?: number,"goals"?: number,"group_id"?: string,"key_passes"?: number,"last5"?: (number)[],"matches"?: number,"mvps"?: number,"rated_matches"?: number,"rating"?: number | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_group_stats_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_group_stats_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"display_name": string,"id": string,"nickname": string | null,"preferred_position": Database["public"]['Enums']["position"] | null,"shirt_number": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"display_name": string,"id": string,"nickname"?: string | null,"preferred_position"?: Database["public"]['Enums']["position"] | null,"shirt_number"?: number | null
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"display_name"?: string,"id"?: string,"nickname"?: string | null,"preferred_position"?: Database["public"]['Enums']["position"] | null,"shirt_number"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"push_tokens": {
                  Row: {
                    "platform": string,"token": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "platform": string,"token": string,"user_id": string
                  }
                  Update: {
                    "platform"?: string,"token"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_tokens_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ratings": {
                  Row: {
                    "created_at": string,"match_id": string,"ratee_participant_id": string,"rater_participant_id": string,"score": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"match_id": string,"ratee_participant_id": string,"rater_participant_id": string,"score": number
                  }
                  Update: {
                    "created_at"?: string,"match_id"?: string,"ratee_participant_id"?: string,"rater_participant_id"?: string,"score"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "ratings_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ratings_ratee_participant_id_fkey"
      columns: ["ratee_participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ratings_rater_participant_id_fkey"
      columns: ["rater_participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"group_id": string | null,"id": string,"note": string | null,"reason": string,"reporter_id": string,"target_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"group_id"?: string | null,"id"?: string,"note"?: string | null,"reason": string,"reporter_id": string,"target_id": string
                  }
                  Update: {
                    "created_at"?: string,"group_id"?: string | null,"id"?: string,"note"?: string | null,"reason"?: string,"reporter_id"?: string,"target_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_target_id_fkey"
      columns: ["target_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"score_approvals": {
                  Row: {
                    "created_at": string,"decision": string,"match_id": string,"note": string | null,"participant_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decision": string,"match_id": string,"note"?: string | null,"participant_id": string,"version": number
                  }
                  Update: {
                    "created_at"?: string,"decision"?: string,"match_id"?: string,"note"?: string | null,"participant_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "score_approvals_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "score_approvals_participant_id_fkey"
      columns: ["participant_id"]
isOneToOne: false
      referencedRelation: "match_participants"
      referencedColumns: ["id"]
    }
                  ]
                },"tournament_fixtures": {
                  Row: {
                    "away_score": number | null,"away_team": string | null,"home_score": number | null,"home_team": string | null,"id": string,"round": number,"slot": number,"tournament_id": string,"winner_team": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "away_score"?: number | null,"away_team"?: string | null,"home_score"?: number | null,"home_team"?: string | null,"id"?: string,"round": number,"slot": number,"tournament_id": string,"winner_team"?: string | null
                  }
                  Update: {
                    "away_score"?: number | null,"away_team"?: string | null,"home_score"?: number | null,"home_team"?: string | null,"id"?: string,"round"?: number,"slot"?: number,"tournament_id"?: string,"winner_team"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tournament_fixtures_away_team_fkey"
      columns: ["away_team"]
isOneToOne: false
      referencedRelation: "tournament_teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_fixtures_home_team_fkey"
      columns: ["home_team"]
isOneToOne: false
      referencedRelation: "tournament_teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_fixtures_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_fixtures_winner_team_fkey"
      columns: ["winner_team"]
isOneToOne: false
      referencedRelation: "tournament_teams"
      referencedColumns: ["id"]
    }
                  ]
                },"tournament_team_members": {
                  Row: {
                    "team_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "team_id": string,"user_id": string
                  }
                  Update: {
                    "team_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tournament_team_members_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "tournament_teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_team_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"tournament_teams": {
                  Row: {
                    "id": string,"idx": number,"name": string,"tournament_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"idx": number,"name": string,"tournament_id": string
                  }
                  Update: {
                    "id"?: string,"idx"?: number,"name"?: string,"tournament_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tournament_teams_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    }
                  ]
                },"tournaments": {
                  Row: {
                    "created_at": string,"created_by": string | null,"format": string,"group_id": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"format": string,"group_id": string,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"format"?: string,"group_id"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tournaments_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournaments_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "_advance_knockout":
{ Args: { "p_fixture": string }; Returns: undefined
                           },
"_after_leave":
{ Args: { "p_had_team": boolean,"p_match": string }; Returns: undefined
                           },
"_auto_end_matches":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"_call_function":
{ Args: { "p_name": string }; Returns: undefined
                           },
"_can_edit_goals":
{ Args: { "p_match": string }; Returns: boolean
                           },
"_check_player":
{ Args: { "p_match": string,"p_participant": string }; Returns: undefined
                           },
"_confirm_score":
{ Args: { "p_match": string }; Returns: undefined
                           },
"_delete_push_tokens":
{ Args: { "p_tokens": (string)[] }; Returns: undefined
                           },
"_due_matches":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"_end_match":
{ Args: { "p_match": string }; Returns: undefined
                           },
"_finalize_match":
{ Args: { "p_counts": boolean,"p_match": string,"p_mvp": string,"p_scores": Json }; Returns: undefined
                           },
"_fun_badges":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"_fun_winners":
{ Args: { "p_match": string }; Returns: {
              "category": string,"nominee_participant_id": string,"votes": number
            }[]
                           },
"_going_count":
{ Args: { "p_match": string }; Returns: number
                           },
"_group_rating_mean":
{ Args: { "p_group": string }; Returns: number
                           },
"_in_review_window":
{ Args: { "p_match": string }; Returns: boolean
                           },
"_is_playing":
{ Args: { "p_match": string,"p_participant": string }; Returns: boolean
                           },
"_mark_notifications_sent":
{ Args: { "p_ids": (number)[] }; Returns: undefined
                           },
"_match_over":
{ Args: { "p_match": string }; Returns: boolean
                           },
"_maybe_confirm":
{ Args: { "p_match": string }; Returns: undefined
                           },
"_new_invite_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"_notify":
{ Args: { "p_kind": string,"p_payload": Json,"p_user": string }; Returns: undefined
                           },
"_pending_notifications":
{ Args: { "p_limit": number }; Returns: Json[]
                           },
"_queue_reminders":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"_rating_inputs":
{ Args: { "p_match": string }; Returns: Json
                           },
"_recompute_player_stats":
{ Args: { "p_group": string,"p_user": string }; Returns: undefined
                           },
"_require_member":
{ Args: { "g": string }; Returns: undefined
                           },
"_require_scorekeeper":
{ Args: { "p_scorekeeper": string }; Returns: undefined
                           },
"_score_needed":
{ Args: { "p_match": string }; Returns: number
                           },
"add_guest":
{ Args: { "p_match": string,"p_name": string }; Returns: {
              "attendance": Database["public"]['Enums']["attendance"],
"guest_name": string | null,
"id": string,
"match_id": string,
"responded_at": string,
"role": Database["public"]['Enums']["participant_role"],
"slot": string | null,
"team": Database["public"]['Enums']["team_side"] | null,
"user_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "match_participants"
        isOneToOne: true
        isSetofReturn: false
      } },
"badge_collection":
{ Args: { "p_group": string,"p_user": string }; Returns: {
              "badge": string,"times": number
            }[]
                           },
"block_user":
{ Args: { "p_user": string }; Returns: undefined
                           },
"can_manage_match":
{ Args: { "m": string }; Returns: boolean
                           },
"create_group":
{ Args: { "p_name": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"id": string,
"invite_code": string,
"name": string,
"visibility": Database["public"]['Enums']["group_visibility"]
            }
                          SetofOptions: {
        from: "*"
        to: "groups"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_match":
{ Args: { "p_ends_at": string,"p_fee_note": string,"p_group": string,"p_map_url": string,"p_players_per_team": number,"p_starts_at": string,"p_venue_address": string,"p_venue_name": string }; Returns: {
              "captain_a": string | null,
"captain_b": string | null,
"created_at": string,
"created_by": string | null,
"ended_at": string | null,
"ends_at": string,
"fee_note": string | null,
"forma_goal_participant_id": string | null,
"formation_a": string | null,
"formation_b": string | null,
"group_id": string,
"id": string,
"map_url": string | null,
"players_per_team": number,
"reminder_sent_at": string | null,
"reminder_soon_sent_at": string | null,
"score_a": number | null,
"score_b": number | null,
"score_confirmed_at": string | null,
"score_state": string,
"score_submitted_at": string | null,
"score_submitted_by": string | null,
"score_version": number,
"scorekeeper_id": string | null,
"started_at": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["match_status"],
"teams_locked": boolean,
"venue_address": string | null,
"venue_name": string
            }
                          SetofOptions: {
        from: "*"
        to: "matches"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_tournament":
{ Args: { "p_fixtures": Json,"p_format": string,"p_group": string,"p_name": string,"p_teams": Json }; Returns: string
                           },
"delete_case":
{ Args: { "p_case": string }; Returns: undefined
                           },
"delete_goal":
{ Args: { "p_id": string }; Returns: undefined
                           },
"arcade_leaderboard":
{ Args: { "p_game": string,"p_group"?: string,"p_weekly"?: boolean }; Returns: {
              "avatar_url": string | null,"best": number,"name": string,"user_id": string
            }[]
                           },
"submit_arcade_score":
{ Args: { "p_game": string,"p_played_at": string,"p_score": number }; Returns: undefined
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"duel_results":
{ Args: { "p_group": string }; Returns: {
              "loser": string,"winner": string
            }[]
                           },
"end_match":
{ Args: { "p_match": string }; Returns: undefined
                           },
"is_group_admin":
{ Args: { "g": string }; Returns: boolean
                           },
"is_group_member":
{ Args: { "g": string }; Returns: boolean
                           },
"join_group_by_code":
{ Args: { "p_code": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"id": string,
"invite_code": string,
"name": string,
"visibility": Database["public"]['Enums']["group_visibility"]
            }
                          SetofOptions: {
        from: "*"
        to: "groups"
        isOneToOne: true
        isSetofReturn: false
      } },
"link_guest":
{ Args: { "p_participant": string,"p_user": string }; Returns: undefined
                           },
"list_excuses":
{ Args: { "p_match": string }; Returns: {
              "body": string,"participant_id": string
            }[]
                           },
"match_awards":
{ Args: { "p_match": string }; Returns: {
              "category": string,"nominee_participant_id": string,"votes": number
            }[]
                           },
"match_court":
{ Args: { "p_match": string }; Returns: Json
                           },
"match_predictions":
{ Args: { "p_match": string }; Returns: Json
                           },
"my_blocks":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"my_fun_votes":
{ Args: { "p_match": string }; Returns: Json
                           },
"my_mvp_vote":
{ Args: { "p_match": string }; Returns: string
                           },
"my_rating_status":
{ Args: { "p_match": string }; Returns: {
              "rated": boolean,"ratee_participant_id": string
            }[]
                           },
"object_card":
{ Args: { "p_attribute": string,"p_group": string,"p_note": string,"p_suggested": number,"p_user": string }; Returns: {
              "attribute": string,
"closed_at": string | null,
"created_at": string,
"group_id": string,
"id": string,
"note": string,
"raised_by": string | null,
"status": string,
"suggested": number | null,
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "card_objections"
        isOneToOne: true
        isSetofReturn: false
      } },
"open_case":
{ Args: { "p_accused": string,"p_charge": string,"p_match": string }; Returns: string
                           },
"raise_dispute":
{ Args: { "p_goal": string,"p_note": string }; Returns: {
              "closed_at": string | null,
"created_at": string,
"goal_event_id": string,
"id": string,
"note": string | null,
"raised_by": string | null,
"status": Database["public"]['Enums']["dispute_status"]
            }
                          SetofOptions: {
        from: "*"
        to: "event_disputes"
        isOneToOne: true
        isSetofReturn: false
      } },
"record_goal":
{ Args: { "p_assist": string,"p_id": string,"p_key_pass": string,"p_match": string,"p_minute": number,"p_own_goal": boolean,"p_scorer": string,"p_team": Database["public"]['Enums']["team_side"] }; Returns: {
              "assist_id": string | null,
"created_at": string,
"created_by": string | null,
"deleted_at": string | null,
"id": string,
"key_pass_id": string | null,
"match_id": string,
"minute": number | null,
"own_goal": boolean,
"scorer_id": string,
"team": Database["public"]['Enums']["team_side"]
            }
                          SetofOptions: {
        from: "*"
        to: "goal_events"
        isOneToOne: true
        isSetofReturn: false
      } },
"register_push_token":
{ Args: { "p_platform": string,"p_token": string }; Returns: undefined
                           },
"remove_participant":
{ Args: { "p_participant": string }; Returns: undefined
                           },
"report_user":
{ Args: { "p_group": string,"p_note": string,"p_reason": string,"p_user": string }; Returns: undefined
                           },
"resolve_dispute":
{ Args: { "p_action": string,"p_dispute": string }; Returns: undefined
                           },
"respond_score":
{ Args: { "p_match": string,"p_note": string,"p_ok": boolean }; Returns: undefined
                           },
"save_excuse":
{ Args: { "p_body": string,"p_match": string }; Returns: undefined
                           },
"save_my_card":
{ Args: { "p_card": Json,"p_group": string }; Returns: {
              "created_at": string,
"defending": number,
"finishing": number,
"group_id": string,
"pace": number,
"passing": number,
"position": Database["public"]['Enums']["position"],
"shooting": number,
"stamina": number,
"status": string,
"updated_at": string,
"user_id": string,
"window_matches": number
            }
                          SetofOptions: {
        from: "*"
        to: "player_cards"
        isOneToOne: true
        isSetofReturn: false
      } },
"save_my_team":
{ Args: { "p_formation": string,"p_match": string,"p_slots": Json }; Returns: undefined
                           },
"save_predictions":
{ Args: { "p_forma": string,"p_goals": Json,"p_match": string }; Returns: undefined
                           },
"save_teams":
{ Args: { "p_assignments": Json,"p_formation_a": string,"p_formation_b": string,"p_match": string }; Returns: undefined
                           },
"set_attendance":
{ Args: { "p_choice": string,"p_match": string }; Returns: {
              "attendance": Database["public"]['Enums']["attendance"],
"guest_name": string | null,
"id": string,
"match_id": string,
"responded_at": string,
"role": Database["public"]['Enums']["participant_role"],
"slot": string | null,
"team": Database["public"]['Enums']["team_side"] | null,
"user_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "match_participants"
        isOneToOne: true
        isSetofReturn: false
      } },
"set_captains":
{ Args: { "p_captain_a": string,"p_captain_b": string,"p_match": string }; Returns: undefined
                           },
"set_fantasy_squad":
{ Args: { "p_group": string,"p_players": (string)[] }; Returns: undefined
                           },
"set_fixture_result":
{ Args: { "p_away": number,"p_fixture": string,"p_home": number,"p_winner": string }; Returns: undefined
                           },
"set_forma_goal":
{ Args: { "p_match": string,"p_participant": string }; Returns: undefined
                           },
"set_member_role":
{ Args: { "p_group": string,"p_role": Database["public"]['Enums']["group_role"],"p_user": string }; Returns: undefined
                           },
"shares_group_with":
{ Args: { "u": string }; Returns: boolean
                           },
"start_defense":
{ Args: { "p_case": string }; Returns: number
                           },
"start_match":
{ Args: { "p_match": string }; Returns: undefined
                           },
"submit_defense":
{ Args: { "p_case": string,"p_text": string }; Returns: undefined
                           },
"submit_fun_votes":
{ Args: { "p_match": string,"p_votes": Json }; Returns: undefined
                           },
"submit_mvp_vote":
{ Args: { "p_match": string,"p_nominee": string }; Returns: undefined
                           },
"submit_ratings":
{ Args: { "p_match": string,"p_scores": Json }; Returns: number
                           },
"submit_score":
{ Args: { "p_lines": Json,"p_match": string }; Returns: {
              "captain_a": string | null,
"captain_b": string | null,
"created_at": string,
"created_by": string | null,
"ended_at": string | null,
"ends_at": string,
"fee_note": string | null,
"forma_goal_participant_id": string | null,
"formation_a": string | null,
"formation_b": string | null,
"group_id": string,
"id": string,
"map_url": string | null,
"players_per_team": number,
"reminder_sent_at": string | null,
"reminder_soon_sent_at": string | null,
"score_a": number | null,
"score_b": number | null,
"score_confirmed_at": string | null,
"score_state": string,
"score_submitted_at": string | null,
"score_submitted_by": string | null,
"score_version": number,
"scorekeeper_id": string | null,
"started_at": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["match_status"],
"teams_locked": boolean,
"venue_address": string | null,
"venue_name": string
            }
                          SetofOptions: {
        from: "*"
        to: "matches"
        isOneToOne: true
        isSetofReturn: false
      } },
"transfer_scorekeeper":
{ Args: { "p_match": string,"p_to_user": string }; Returns: undefined
                           },
"unblock_user":
{ Args: { "p_user": string }; Returns: undefined
                           },
"update_match":
{ Args: { "p_ends_at": string,"p_fee_note": string,"p_map_url": string,"p_match": string,"p_players_per_team": number,"p_starts_at": string,"p_venue_address": string,"p_venue_name": string }; Returns: {
              "captain_a": string | null,
"captain_b": string | null,
"created_at": string,
"created_by": string | null,
"ended_at": string | null,
"ends_at": string,
"fee_note": string | null,
"forma_goal_participant_id": string | null,
"formation_a": string | null,
"formation_b": string | null,
"group_id": string,
"id": string,
"map_url": string | null,
"players_per_team": number,
"reminder_sent_at": string | null,
"reminder_soon_sent_at": string | null,
"score_a": number | null,
"score_b": number | null,
"score_confirmed_at": string | null,
"score_state": string,
"score_submitted_at": string | null,
"score_submitted_by": string | null,
"score_version": number,
"scorekeeper_id": string | null,
"started_at": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["match_status"],
"teams_locked": boolean,
"venue_address": string | null,
"venue_name": string
            }
                          SetofOptions: {
        from: "*"
        to: "matches"
        isOneToOne: true
        isSetofReturn: false
      } },
"vote_case":
{ Args: { "p_case": string,"p_verdict": string }; Returns: undefined
                           },
"vote_duel":
{ Args: { "p_group": string,"p_loser": string,"p_winner": string }; Returns: undefined
                           }
          }
          Enums: {
            "attendance": "going"|"not_going"|"waitlist","dispute_status": "open"|"resolved"|"dismissed"|"expired","group_role": "admin"|"member","group_visibility": "closed"|"open","match_status": "planned"|"live"|"ended"|"finalized","participant_role": "player"|"guest"|"spectator","position": "gk"|"def"|"mid"|"fwd","team_side": "A"|"B"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "attendance": ["going", "not_going", "waitlist"],"dispute_status": ["open", "resolved", "dismissed", "expired"],"group_role": ["admin", "member"],"group_visibility": ["closed", "open"],"match_status": ["planned", "live", "ended", "finalized"],"participant_role": ["player", "guest", "spectator"],"position": ["gk", "def", "mid", "fwd"],"team_side": ["A", "B"]
          }
        }
} as const
