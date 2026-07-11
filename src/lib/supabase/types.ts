export type UserRole = 'patient' | 'doctor' | 'expert' | 'admin'
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled'
export type BookingType = 'doctor' | 'expert'
export type VerificationStatus = 'pending' | 'verified' | 'rejected'

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          role: UserRole
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          role?: UserRole
          avatar_url?: string | null
        }
        Update: {
          full_name?: string | null
          role?: UserRole
          avatar_url?: string | null
          updated_at?: string
        }
      }
      doctor_profiles: {
        Row: {
          id: string
          profile_id: string | null
          full_name: string
          specialty: string
          qualifications: string[]
          license_number: string
          years_experience: number
          bio: string
          consultation_fee: number
          available_days: string[]
          verification_status: VerificationStatus
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['doctor_profiles']['Row'], 'created_at' | 'updated_at'>
        Update: Partial<Omit<Database['public']['Tables']['doctor_profiles']['Row'], 'id' | 'created_at'>>
      }
      expert_profiles: {
        Row: {
          id: string
          profile_id: string | null
          full_name: string
          expertise_area: string
          credentials: string[]
          specializations: string[]
          years_experience: number
          bio: string
          session_fee: number
          available_days: string[]
          verification_status: VerificationStatus
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['expert_profiles']['Row'], 'created_at' | 'updated_at'>
        Update: Partial<Omit<Database['public']['Tables']['expert_profiles']['Row'], 'id' | 'created_at'>>
      }
      bookings: {
        Row: {
          id: string
          patient_id: string
          provider_id: string
          booking_type: BookingType
          appointment_date: string
          appointment_time: string
          duration_minutes: number
          status: BookingStatus
          notes: string
          consultation_fee: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['bookings']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Database['public']['Tables']['bookings']['Row'], 'id' | 'patient_id' | 'created_at'>>
      }
      diet_assessments: {
        Row: {
          id: string
          user_id: string
          age: number | null
          gender: 'male' | 'female' | 'other' | null
          height_cm: number | null
          weight_kg: number | null
          activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active' | null
          sleep_hours: number | null
          stress_level: 'low' | 'moderate' | 'high' | null
          goal: 'weight_loss' | 'weight_gain' | 'maintain' | 'muscle_gain' | 'energy_boost' | null
          dietary_preference: 'vegetarian' | 'vegan' | 'non_vegetarian' | 'eggetarian' | null
          allergies: string[]
          ayurvedic_dosha: 'vata' | 'pitta' | 'kapha' | 'unknown' | null
          generated_plan: DietPlan | null
          is_saved: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['diet_assessments']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Database['public']['Tables']['diet_assessments']['Row'], 'id' | 'user_id' | 'created_at'>>
      }
      chat_messages: {
        Row: {
          id: string
          user_id: string
          role: 'user' | 'assistant'
          content: string
          metadata: Record<string, unknown>
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['chat_messages']['Row'], 'id' | 'created_at'>
        Update: never
      }
      medicines: {
        Row: {
          id: string
          name: string
          category: 'ayurvedic' | 'allopathic' | 'herbal' | 'supplement' | 'yoga_kit'
          description: string
          price: number
          stock_quantity: number
          unit: string
          image_url: string
          ingredients: string[]
          benefits: string[]
          is_active: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['medicines']['Row'], 'id' | 'created_at'>
        Update: Partial<Omit<Database['public']['Tables']['medicines']['Row'], 'id' | 'created_at'>>
      }
      orders: {
        Row: {
          id: string
          user_id: string
          items: OrderItem[]
          total_amount: number
          status: 'placed' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
          delivery_address: string
          notes: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['orders']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Database['public']['Tables']['orders']['Row'], 'id' | 'user_id' | 'created_at'>>
      }
    }
  }
}

export interface OrderItem {
  medicine_id: string
  name: string
  quantity: number
  price: number
  unit: string
}

export interface DietPlan {
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  bmi: number
  bmi_category: string
  goal_summary: string
  dosha_note: string
  meals: {
    name: string
    time: string
    foods: string[]
    calories: number
  }[]
  ayurvedic_tips: string[]
  foods_to_avoid: string[]
  water_intake_l: number
  generated_at: string
}
