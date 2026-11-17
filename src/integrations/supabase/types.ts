export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ads: {
        Row: {
          amount: number
          body: string
          business: string
          created_at: string
          currency: string
          email: string
          ends_at: string | null
          headline: string
          id: string
          image_url: string
          link_url: string
          placement: string
          reference: string
          starts_at: string | null
          status: string
          weeks: number
        }
        Insert: {
          amount: number
          body: string
          business: string
          created_at?: string
          currency?: string
          email: string
          ends_at?: string | null
          headline: string
          id?: string
          image_url?: string
          link_url?: string
          placement: string
          reference: string
          starts_at?: string | null
          status?: string
          weeks: number
        }
        Update: {
          amount?: number
          body?: string
          business?: string
          created_at?: string
          currency?: string
          email?: string
          ends_at?: string | null
          headline?: string
          id?: string
          image_url?: string
          link_url?: string
          placement?: string
          reference?: string
          starts_at?: string | null
          status?: string
          weeks?: number
        }
        Relationships: []
      }
      assessment_submissions: {
        Row: {
          assessment_id: string
          deadline: string
          grade: string
          id: string
          percent: number
          picks: Json
          score: number
          started_at: string
          student_id: string
          student_name: string
          submitted_at: string | null
          total: number
        }
        Insert: {
          assessment_id: string
          deadline: string
          grade?: string
          id?: string
          percent?: number
          picks?: Json
          score?: number
          started_at?: string
          student_id: string
          student_name?: string
          submitted_at?: string | null
          total?: number
        }
        Update: {
          assessment_id?: string
          deadline?: string
          grade?: string
          id?: string
          percent?: number
          picks?: Json
          score?: number
          started_at?: string
          student_id?: string
          student_name?: string
          submitted_at?: string | null
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "assessment_submissions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "lecturer_assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          author_id: string
          author_name: string
          body: string
          created_at: string
          id: string
          post_id: string
          status: string
        }
        Insert: {
          author_id?: string
          author_name: string
          body: string
          created_at?: string
          id?: string
          post_id: string
          status?: string
        }
        Update: {
          author_id?: string
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      direct_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          read: boolean
          recipient_id: string
          sender_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          read?: boolean
          recipient_id: string
          sender_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read?: boolean
          recipient_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      event_registrations: {
        Row: {
          created_at: string
          event_key: string
          full_name: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          event_key: string
          full_name: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_key?: string
          full_name?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        Insert: {
          created_at?: string
          follower_id?: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: []
      }
      invite_attempts: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      job_applications: {
        Row: {
          created_at: string
          cv_path: string
          email: string
          full_name: string
          id: string
          kind: string
          note: string
          phone: string
          post_id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          cv_path?: string
          email?: string
          full_name?: string
          id?: string
          kind?: string
          note?: string
          phone?: string
          post_id: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          cv_path?: string
          email?: string
          full_name?: string
          id?: string
          kind?: string
          note?: string
          phone?: string
          post_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      lecturer_assessments: {
        Row: {
          author_id: string
          author_name: string
          course_code: string
          created_at: string
          department: string
          duration_minutes: number
          ends_at: string | null
          id: string
          level: string
          mode: string
          published: boolean
          questions: Json
          show_results: boolean
          starts_at: string | null
          title: string
        }
        Insert: {
          author_id: string
          author_name?: string
          course_code: string
          created_at?: string
          department?: string
          duration_minutes?: number
          ends_at?: string | null
          id?: string
          level?: string
          mode?: string
          published?: boolean
          questions?: Json
          show_results?: boolean
          starts_at?: string | null
          title: string
        }
        Update: {
          author_id?: string
          author_name?: string
          course_code?: string
          created_at?: string
          department?: string
          duration_minutes?: number
          ends_at?: string | null
          id?: string
          level?: string
          mode?: string
          published?: boolean
          questions?: Json
          show_results?: boolean
          starts_at?: string | null
          title?: string
        }
        Relationships: []
      }
      lecturer_handouts: {
        Row: {
          author_id: string
          course_code: string
          created_at: string
          file_path: string
          id: string
          kind: string
          link_url: string
          title: string
        }
        Insert: {
          author_id: string
          course_code?: string
          created_at?: string
          file_path?: string
          id?: string
          kind?: string
          link_url: string
          title: string
        }
        Update: {
          author_id?: string
          course_code?: string
          created_at?: string
          file_path?: string
          id?: string
          kind?: string
          link_url?: string
          title?: string
        }
        Relationships: []
      }
      lecturer_notices: {
        Row: {
          author_id: string
          author_name: string
          body: string
          course_code: string
          created_at: string
          department: string
          extra_departments: string[]
          faculty: string
          id: string
          kind: string
          level: string
          title: string
        }
        Insert: {
          author_id: string
          author_name?: string
          body?: string
          course_code?: string
          created_at?: string
          department?: string
          extra_departments?: string[]
          faculty?: string
          id?: string
          kind?: string
          level?: string
          title: string
        }
        Update: {
          author_id?: string
          author_name?: string
          body?: string
          course_code?: string
          created_at?: string
          department?: string
          extra_departments?: string[]
          faculty?: string
          id?: string
          kind?: string
          level?: string
          title?: string
        }
        Relationships: []
      }
      live_session_attendance: {
        Row: {
          active_seconds: number
          added_by_lecturer: boolean
          device_label: string
          device_seen_at: string | null
          device_token: string
          duration_mins: number
          id: string
          joined_after_minutes: number
          joined_at: string
          last_seen_at: string
          lecturer_note: string
          matric_no: string
          override_status: string
          pin_attempt_round: string | null
          pin_attempts: number
          pin_checks: number
          pin_last_round: string | null
          session_id: string
          student_id: string
          transfer_label: string
          transfer_requested_at: string | null
          transfer_token: string
        }
        Insert: {
          active_seconds?: number
          added_by_lecturer?: boolean
          device_label?: string
          device_seen_at?: string | null
          device_token?: string
          duration_mins?: number
          id?: string
          joined_after_minutes?: number
          joined_at?: string
          last_seen_at?: string
          lecturer_note?: string
          matric_no?: string
          override_status?: string
          pin_attempt_round?: string | null
          pin_attempts?: number
          pin_checks?: number
          pin_last_round?: string | null
          session_id: string
          student_id: string
          transfer_label?: string
          transfer_requested_at?: string | null
          transfer_token?: string
        }
        Update: {
          active_seconds?: number
          added_by_lecturer?: boolean
          device_label?: string
          device_seen_at?: string | null
          device_token?: string
          duration_mins?: number
          id?: string
          joined_after_minutes?: number
          joined_at?: string
          last_seen_at?: string
          lecturer_note?: string
          matric_no?: string
          override_status?: string
          pin_attempt_round?: string | null
          pin_attempts?: number
          pin_checks?: number
          pin_last_round?: string | null
          session_id?: string
          student_id?: string
          transfer_label?: string
          transfer_requested_at?: string | null
          transfer_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_session_attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "live_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      live_session_pins: {
        Row: {
          expires_at: string
          pin: string
          round: string
          session_id: string
        }
        Insert: {
          expires_at: string
          pin: string
          round: string
          session_id: string
        }
        Update: {
          expires_at?: string
          pin?: string
          round?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_session_pins_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "live_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      live_session_questions: {
        Row: {
          body: string
          created_at: string
          id: string
          is_answered: boolean
          session_id: string
          student_id: string
          student_name: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_answered?: boolean
          session_id: string
          student_id: string
          student_name?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_answered?: boolean
          session_id?: string
          student_id?: string
          student_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_session_questions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "live_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      live_sessions: {
        Row: {
          attendance_enabled: boolean
          attendance_late_after_minutes: number
          attendance_late_policy: string
          attendance_min_minutes: number
          attendance_require_matric: boolean
          course_code: string
          created_at: string
          department: string
          ended_at: string | null
          extra_departments: string[]
          faculty: string
          id: string
          lecturer_id: string
          level: string
          pin_expires_at: string | null
          pin_round: string | null
          pin_rounds: number
          playback_url: string
          recording_url: string
          scheduled_at: string
          started_at: string | null
          status: string
          stream_provider: string
          stream_room: string
          title: string
          university: string
          updated_at: string
        }
        Insert: {
          attendance_enabled?: boolean
          attendance_late_after_minutes?: number
          attendance_late_policy?: string
          attendance_min_minutes?: number
          attendance_require_matric?: boolean
          course_code: string
          created_at?: string
          department?: string
          ended_at?: string | null
          extra_departments?: string[]
          faculty?: string
          id?: string
          lecturer_id: string
          level?: string
          pin_expires_at?: string | null
          pin_round?: string | null
          pin_rounds?: number
          playback_url?: string
          recording_url?: string
          scheduled_at: string
          started_at?: string | null
          status?: string
          stream_provider?: string
          stream_room?: string
          title: string
          university?: string
          updated_at?: string
        }
        Update: {
          attendance_enabled?: boolean
          attendance_late_after_minutes?: number
          attendance_late_policy?: string
          attendance_min_minutes?: number
          attendance_require_matric?: boolean
          course_code?: string
          created_at?: string
          department?: string
          ended_at?: string | null
          extra_departments?: string[]
          faculty?: string
          id?: string
          lecturer_id?: string
          level?: string
          pin_expires_at?: string | null
          pin_round?: string | null
          pin_rounds?: number
          playback_url?: string
          recording_url?: string
          scheduled_at?: string
          started_at?: string | null
          status?: string
          stream_provider?: string
          stream_room?: string
          title?: string
          university?: string
          updated_at?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          author_id: string
          author_name: string
          body: string
          created_at: string
          file_name: string
          file_path: string
          id: string
          kind: string
          pinned: boolean
          resource_url: string
          room_id: string
        }
        Insert: {
          author_id?: string
          author_name: string
          body: string
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          kind?: string
          pinned?: boolean
          resource_url?: string
          room_id: string
        }
        Update: {
          author_id?: string
          author_name?: string
          body?: string
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          kind?: string
          pinned?: boolean
          resource_url?: string
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_signups: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          link: string
          read: boolean
          title: string
          user_id: string
        }
        Insert: {
          body?: string
          created_at?: string
          id?: string
          link?: string
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          link?: string
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      poll_votes: {
        Row: {
          choice: string
          poll_id: string
          user_id: string
        }
        Insert: {
          choice: string
          poll_id: string
          user_id?: string
        }
        Update: {
          choice?: string
          poll_id?: string
          user_id?: string
        }
        Relationships: []
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          post_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          author_name: string
          blog_section: string
          body: string
          category: string
          correction: string
          created_at: string
          deadline: string | null
          department: string
          event_date: string | null
          faculty: string
          id: string
          image_url: string
          level: string
          link_url: string
          location: string
          source: string
          sponsored: boolean
          status: string
          title: string
          updated_at: string
          views: number
        }
        Insert: {
          author_id?: string
          author_name?: string
          blog_section?: string
          body: string
          category?: string
          correction?: string
          created_at?: string
          deadline?: string | null
          department?: string
          event_date?: string | null
          faculty?: string
          id?: string
          image_url?: string
          level?: string
          link_url?: string
          location?: string
          source: string
          sponsored?: boolean
          status?: string
          title: string
          updated_at?: string
          views?: number
        }
        Update: {
          author_id?: string
          author_name?: string
          blog_section?: string
          body?: string
          category?: string
          correction?: string
          created_at?: string
          deadline?: string | null
          department?: string
          event_date?: string | null
          faculty?: string
          id?: string
          image_url?: string
          level?: string
          link_url?: string
          location?: string
          source?: string
          sponsored?: boolean
          status?: string
          title?: string
          updated_at?: string
          views?: number
        }
        Relationships: []
      }
      practice_attempts: {
        Row: {
          course_code: string
          created_at: string
          credit_units: number
          department: string
          grade: string
          grade_point: number
          id: string
          level: string
          percent: number
          phase: number
          score: number
          topic_stats: Json
          total: number
          user_id: string
        }
        Insert: {
          course_code: string
          created_at?: string
          credit_units?: number
          department?: string
          grade: string
          grade_point: number
          id?: string
          level?: string
          percent: number
          phase?: number
          score: number
          topic_stats?: Json
          total: number
          user_id?: string
        }
        Update: {
          course_code?: string
          created_at?: string
          credit_units?: number
          department?: string
          grade?: string
          grade_point?: number
          id?: string
          level?: string
          percent?: number
          phase?: number
          score?: number
          topic_stats?: Json
          total?: number
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_type: string
          avatar_url: string
          department: string
          digest_daily: boolean
          digest_weekly: boolean
          directory_visible: boolean
          display_name: string
          dm_policy: string
          faculty: string
          id: string
          level: string
          office_hours: string
          office_location: string
          staff_title: string
          username: string | null
          welcome_email_sent_at: string | null
        }
        Insert: {
          account_type?: string
          avatar_url?: string
          department?: string
          digest_daily?: boolean
          digest_weekly?: boolean
          directory_visible?: boolean
          display_name?: string
          dm_policy?: string
          faculty?: string
          id: string
          level?: string
          office_hours?: string
          office_location?: string
          staff_title?: string
          username?: string | null
          welcome_email_sent_at?: string | null
        }
        Update: {
          account_type?: string
          avatar_url?: string
          department?: string
          digest_daily?: boolean
          digest_weekly?: boolean
          directory_visible?: boolean
          display_name?: string
          dm_policy?: string
          faculty?: string
          id?: string
          level?: string
          office_hours?: string
          office_location?: string
          staff_title?: string
          username?: string | null
          welcome_email_sent_at?: string | null
        }
        Relationships: []
      }
      push_sent: {
        Row: {
          created_at: string
          key: string
        }
        Insert: {
          created_at?: string
          key: string
        }
        Update: {
          created_at?: string
          key?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          p256dh: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      quiz_players: {
        Row: {
          answers: Json
          correct: number
          display_name: string
          joined_at: string
          room_id: string
          score: number
          streak: number
          user_id: string
        }
        Insert: {
          answers?: Json
          correct?: number
          display_name?: string
          joined_at?: string
          room_id: string
          score?: number
          streak?: number
          user_id: string
        }
        Update: {
          answers?: Json
          correct?: number
          display_name?: string
          joined_at?: string
          room_id?: string
          score?: number
          streak?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_players_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "quiz_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_room_questions: {
        Row: {
          questions: Json
          room_id: string
        }
        Insert: {
          questions: Json
          room_id: string
        }
        Update: {
          questions?: Json
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_room_questions_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: true
            referencedRelation: "quiz_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_rooms: {
        Row: {
          code: string
          course_code: string
          created_at: string
          current_index: number
          host_id: string
          host_name: string
          id: string
          question_count: number
          round_started_at: string | null
          seconds_per_question: number
          status: string
        }
        Insert: {
          code: string
          course_code?: string
          created_at?: string
          current_index?: number
          host_id: string
          host_name?: string
          id?: string
          question_count?: number
          round_started_at?: string | null
          seconds_per_question?: number
          status?: string
        }
        Update: {
          code?: string
          course_code?: string
          created_at?: string
          current_index?: number
          host_id?: string
          host_name?: string
          id?: string
          question_count?: number
          round_started_at?: string | null
          seconds_per_question?: number
          status?: string
        }
        Relationships: []
      }
      requests: {
        Row: {
          body: string
          created_at: string
          email: string
          id: string
          kind: string
          room_id: string | null
          status: string
          subject: string
          user_id: string | null
        }
        Insert: {
          body: string
          created_at?: string
          email?: string
          id?: string
          kind: string
          room_id?: string | null
          status?: string
          subject: string
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          email?: string
          id?: string
          kind?: string
          room_id?: string | null
          status?: string
          subject?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "requests_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      role_applications: {
        Row: {
          area: string
          created_at: string
          evidence: string
          id: string
          official_email: string
          position_title: string
          reviewed_at: string | null
          reviewed_by: string | null
          role: string
          status: string
          user_id: string
        }
        Insert: {
          area?: string
          created_at?: string
          evidence: string
          id?: string
          official_email?: string
          position_title: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          role: string
          status?: string
          user_id?: string
        }
        Update: {
          area?: string
          created_at?: string
          evidence?: string
          id?: string
          official_email?: string
          position_title?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          role?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          can_publish: boolean
          role: string
          updated_at: string
        }
        Insert: {
          can_publish?: boolean
          role: string
          updated_at?: string
        }
        Update: {
          can_publish?: boolean
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      room_invites: {
        Row: {
          code: string
          created_at: string
          room_id: string
        }
        Insert: {
          code?: string
          created_at?: string
          room_id: string
        }
        Update: {
          code?: string
          created_at?: string
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_invites_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: true
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_members: {
        Row: {
          created_at: string
          room_id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          room_id: string
          status?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          room_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_members_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          created_at: string
          department: string
          faculty: string
          id: string
          invite_prefix: string
          kind: string
          level: string
          locked: boolean
          name: string
          owner_id: string
          privacy: string
          require_approval: boolean
          rules: string
        }
        Insert: {
          created_at?: string
          department?: string
          faculty?: string
          id?: string
          invite_prefix?: string
          kind?: string
          level?: string
          locked?: boolean
          name: string
          owner_id?: string
          privacy?: string
          require_approval?: boolean
          rules?: string
        }
        Update: {
          created_at?: string
          department?: string
          faculty?: string
          id?: string
          invite_prefix?: string
          kind?: string
          level?: string
          locked?: boolean
          name?: string
          owner_id?: string
          privacy?: string
          require_approval?: boolean
          rules?: string
        }
        Relationships: []
      }
      saved_items: {
        Row: {
          category: string
          created_at: string
          id: string
          item_id: string
          remind_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          id?: string
          item_id: string
          remind_at?: string | null
          title: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          item_id?: string
          remind_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      site_visits: {
        Row: {
          session_id: string
          started_at: string
        }
        Insert: {
          session_id: string
          started_at?: string
        }
        Update: {
          session_id?: string
          started_at?: string
        }
        Relationships: []
      }
      timetable_entries: {
        Row: {
          course_code: string
          created_at: string
          day_of_week: number
          department: string
          end_time: string
          extra_departments: string[]
          faculty: string
          id: string
          level: string
          mode: string
          note: string
          owner_id: string
          room_id: string | null
          scope: string
          start_time: string
          title: string
          venue: string
        }
        Insert: {
          course_code: string
          created_at?: string
          day_of_week: number
          department?: string
          end_time: string
          extra_departments?: string[]
          faculty?: string
          id?: string
          level?: string
          mode?: string
          note?: string
          owner_id: string
          room_id?: string | null
          scope?: string
          start_time: string
          title?: string
          venue?: string
        }
        Update: {
          course_code?: string
          created_at?: string
          day_of_week?: number
          department?: string
          end_time?: string
          extra_departments?: string[]
          faculty?: string
          id?: string
          level?: string
          mode?: string
          note?: string
          owner_id?: string
          room_id?: string | null
          scope?: string
          start_time?: string
          title?: string
          venue?: string
        }
        Relationships: [
          {
            foreignKeyName: "timetable_entries_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      timetable_hidden: {
        Row: {
          entry_id: string
          user_id: string
        }
        Insert: {
          entry_id: string
          user_id: string
        }
        Update: {
          entry_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "timetable_hidden_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "timetable_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        Insert: {
          blocked_id: string
          blocker_id?: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          area: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          area?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          area?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_live_attendance_manual: {
        Args: {
          _matric: string
          _note: string
          _session_id: string
          _status: string
          _username: string
        }
        Returns: string
      }
      admin_applicant_emails: {
        Args: { user_ids: string[] }
        Returns: {
          email: string
          email_confirmed: boolean
          id: string
        }[]
      }
      admin_members: {
        Args: never
        Returns: {
          area: string
          department: string
          display_name: string
          faculty: string
          id: string
          level: string
          role: string
          user_id: string
        }[]
      }
      admin_reviewed_applications: {
        Args: never
        Returns: {
          area: string
          display_name: string
          id: string
          position_title: string
          reviewed_at: string
          role: string
          status: string
        }[]
      }
      admin_revoke_role: { Args: { role_row: string }; Returns: undefined }
      answer_live_session_question: {
        Args: { _answered: boolean; _question_id: string }
        Returns: undefined
      }
      can_host_live_session: { Args: { _session_id: string }; Returns: boolean }
      can_message: { Args: { recipient: string }; Returns: boolean }
      can_read_live_session: { Args: { _session_id: string }; Returns: boolean }
      can_read_material: { Args: { _path: string }; Returns: boolean }
      community_totals: {
        Args: never
        Returns: {
          counting_since: string
          registered_subscribers: number
          total_visits: number
        }[]
      }
      course_on_my_timetable: { Args: { _code: string }; Returns: boolean }
      create_quiz_room: {
        Args: { _course: string; _questions: Json; _seconds: number }
        Returns: Json
      }
      current_live_pin: { Args: { _session_id: string }; Returns: Json }
      delete_my_blog: { Args: { post: string }; Returns: undefined }
      delete_my_post: { Args: { post: string }; Returns: undefined }
      delete_my_room: { Args: { room: string }; Returns: undefined }
      edit_my_blog:
        | {
            Args: { new_body: string; new_title: string; post: string }
            Returns: undefined
          }
        | {
            Args: {
              new_body: string
              new_section: string
              new_title: string
              post: string
            }
            Returns: undefined
          }
      id_for_username: { Args: { handle: string }; Returns: string }
      in_quiz_room: { Args: { _room: string }; Returns: boolean }
      is_admin: { Args: never; Returns: boolean }
      is_class_rep: { Args: never; Returns: boolean }
      is_editor: { Args: never; Returns: boolean }
      is_lecturer: { Args: never; Returns: boolean }
      join_quiz_room: { Args: { _code: string }; Returns: string }
      join_room_with_code: { Args: { invite: string }; Returns: string }
      lecturer_office: {
        Args: { lecturer: string }
        Returns: {
          account_type: string
          office_hours: string
          office_location: string
          staff_title: string
        }[]
      }
      live_attendance_heartbeat: {
        Args: { _label: string; _session_id: string; _token: string }
        Returns: Json
      }
      member_card: {
        Args: { student: string }
        Returns: {
          can_message: boolean
          dm_policy: string
          id: string
          username: string
        }[]
      }
      member_directory: {
        Args: { only_level?: string; search?: string }
        Returns: {
          avatar_url: string
          department: string
          display_name: string
          faculty: string
          id: string
          level: string
          username: string
        }[]
      }
      my_assessment_review: { Args: { _id: string }; Returns: Json }
      my_assessments: {
        Args: never
        Returns: {
          author_name: string
          course_code: string
          duration_minutes: number
          ends_at: string
          grade: string
          id: string
          mode: string
          percent: number
          question_count: number
          show_results: boolean
          starts_at: string
          status: string
          title: string
        }[]
      }
      new_room_invite_code: { Args: { room: string }; Returns: string }
      poll_results: {
        Args: { poll: string }
        Returns: {
          choice: string
          votes: number
        }[]
      }
      practice_leaderboard: {
        Args: { _course: string }
        Returns: {
          best: number
          is_me: boolean
          name: string
        }[]
      }
      quiz_advance: { Args: { _room: string }; Returns: undefined }
      quiz_answer: {
        Args: { _index: number; _pick: number; _room: string }
        Returns: Json
      }
      quiz_state: { Args: { _room: string }; Returns: Json }
      reaches_me: {
        Args: { _dept: string; _extra: string[]; _level: string }
        Returns: boolean
      }
      record_post_view: { Args: { post: string }; Returns: undefined }
      record_site_visit: { Args: { visit_id: string }; Returns: undefined }
      request_live_device_transfer: {
        Args: { _label: string; _session_id: string; _token: string }
        Returns: undefined
      }
      reset_room_invite: { Args: { room: string }; Returns: string }
      respond_live_device_transfer: {
        Args: { _grant: boolean; _session_id: string; _token: string }
        Returns: undefined
      }
      review_role_application: {
        Args: { application: string; approve: boolean }
        Returns: undefined
      }
      role_application_names: {
        Args: { user_ids: string[] }
        Returns: {
          department: string
          display_name: string
          faculty: string
          id: string
          level: string
        }[]
      }
      room_access: { Args: { room: string }; Returns: boolean }
      room_locked: { Args: { room: string }; Returns: boolean }
      room_member_list: {
        Args: { room: string }
        Returns: {
          display_name: string
          status: string
          user_id: string
        }[]
      }
      room_moderator: { Args: { room: string }; Returns: boolean }
      room_owner: { Args: { room: string }; Returns: boolean }
      set_live_attendance_override: {
        Args: { _attendance_id: string; _note: string; _status: string }
        Returns: undefined
      }
      set_role_publish: {
        Args: { allowed: boolean; target_role: string }
        Returns: undefined
      }
      start_assessment: { Args: { _id: string }; Returns: Json }
      start_live_pin: {
        Args: { _seconds: number; _session_id: string }
        Returns: Json
      }
      student_names: {
        Args: { user_ids: string[] }
        Returns: {
          avatar_url: string
          display_name: string
          id: string
        }[]
      }
      student_profile: {
        Args: { student: string }
        Returns: {
          avatar_url: string
          department: string
          display_name: string
          faculty: string
          followers: number
          following: number
          id: string
          level: string
          likes: number
          stories: number
          views: number
        }[]
      }
      submit_assessment: { Args: { _id: string; _picks: Json }; Returns: Json }
      submit_live_pin: {
        Args: { _pin: string; _session_id: string; _token: string }
        Returns: boolean
      }
      username_available: { Args: { handle: string }; Returns: boolean }
      verified_roles: {
        Args: { user_ids: string[] }
        Returns: {
          area: string
          role: string
          user_id: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
