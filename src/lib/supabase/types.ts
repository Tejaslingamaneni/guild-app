export type Profile = {
  id: string;
  name: string | null;
  age: number | null;
  location: string;
  photo_url: string | null;
  verified: boolean;
};

export type Guild = {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  color_hex: string;
  is_private: boolean;
  created_by: string;
  member_count: number;
};

export type GuildMember = {
  guild_id: string;
  user_id: string;
  joined_at: string;
};

export type Quest = {
  id: string;
  guild_id: string;
  title: string;
  scheduled_at: string;
  location: string;
  is_trial: boolean;
};

export type QuestMember = {
  quest_id: string;
  user_id: string;
  status: string;
};

export type Passion = {
  id: string;
  label: string;
};

export type ProfilePassion = {
  profile_id: string;
  passion_id: string;
};

export type GuildMessage = {
  id: string;
  guild_id: string;
  user_id: string;
  content: string;
  created_at: string;
};

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, 'name' | 'age' | 'location' | 'verified'> & { name?: string | null; age?: number | null; location?: string; verified?: boolean };
        Update: Partial<Profile>;
        Relationships: [];
      };
      guilds: {
        Row: Guild;
        Insert: Omit<Guild, 'id' | 'description' | 'category' | 'is_private'> & { id?: string; description?: string | null; category?: string | null; is_private?: boolean };
        Update: Partial<Guild>;
        Relationships: [];
      };
      guild_members: {
        Row: GuildMember;
        Insert: GuildMember;
        Update: Partial<GuildMember>;
        Relationships: [];
      };
      quests: {
        Row: Quest;
        Insert: Omit<Quest, 'id'> & { id?: string };
        Update: Partial<Quest>;
        Relationships: [];
      };
      quest_members: {
        Row: QuestMember;
        Insert: QuestMember;
        Update: Partial<QuestMember>;
        Relationships: [];
      };
      passions: {
        Row: Passion;
        Insert: Omit<Passion, 'id'> & { id?: string };
        Update: Partial<Passion>;
        Relationships: [];
      };
      profile_passions: {
        Row: ProfilePassion;
        Insert: ProfilePassion;
        Update: Partial<ProfilePassion>;
        Relationships: [];
      };
      guild_messages: {
        Row: GuildMessage;
        Insert: Omit<GuildMessage, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<GuildMessage>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
}
