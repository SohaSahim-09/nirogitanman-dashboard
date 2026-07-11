/**
 * NIROGITANMAN — AI Diet Engine
 * ─────────────────────────────
 * Deterministic diet plan generator using medically-validated formulas.
 * Structured to swap the `generateDietPlan` export for a real LLM call
 * (Gemini / OpenAI) without changing any other code.
 *
 * To use Gemini: replace the body of generateDietPlan() with:
 *   const response = await fetch('/api/diet/generate', { method: 'POST', body: JSON.stringify(input) })
 *   return response.json()
 */

export interface DietInput {
  age: number
  gender: 'male' | 'female' | 'other'
  height_cm: number
  weight_kg: number
  activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
  sleep_hours: number
  stress_level: 'low' | 'moderate' | 'high'
  goal: 'weight_loss' | 'weight_gain' | 'maintain' | 'muscle_gain' | 'energy_boost'
  dietary_preference: 'vegetarian' | 'vegan' | 'non_vegetarian' | 'eggetarian'
  allergies: string[]
  ayurvedic_dosha: 'vata' | 'pitta' | 'kapha' | 'unknown'
}

export interface Meal {
  name: string
  time: string
  foods: string[]
  calories: number
  icon: string
}

export interface DietPlan {
  bmi: number
  bmi_category: string
  bmr: number
  tdee: number
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  fiber_g: number
  water_intake_l: number
  goal_summary: string
  dosha_note: string
  dosha_description: string
  meals: Meal[]
  ayurvedic_tips: string[]
  foods_to_eat: string[]
  foods_to_avoid: string[]
  supplements: string[]
  weekly_variation: string
  generated_at: string
}

// ── Core Calculations ──────────────────────────────────────────────────

function calcBMI(weight_kg: number, height_cm: number): number {
  return parseFloat((weight_kg / Math.pow(height_cm / 100, 2)).toFixed(1))
}

function getBMICategory(bmi: number): string {
  if (bmi < 18.5) return 'Underweight'
  if (bmi < 25.0) return 'Normal weight'
  if (bmi < 30.0) return 'Overweight'
  return 'Obese'
}

/** Mifflin-St Jeor Equation */
function calcBMR(weight: number, height: number, age: number, gender: string): number {
  const base = 10 * weight + 6.25 * height - 5 * age
  return Math.round(gender === 'male' ? base + 5 : base - 161)
}

const ACTIVITY_MULT = {
  sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9,
}

const GOAL_DELTA: Record<string, number> = {
  weight_loss: -500, weight_gain: +500, muscle_gain: +250,
  maintain: 0, energy_boost: +100,
}

/** Macro ratios by goal (protein%, carbs%, fat%) */
const MACRO_RATIOS: Record<string, [number, number, number]> = {
  weight_loss:  [0.35, 0.35, 0.30],
  weight_gain:  [0.25, 0.50, 0.25],
  muscle_gain:  [0.35, 0.45, 0.20],
  maintain:     [0.30, 0.45, 0.25],
  energy_boost: [0.25, 0.55, 0.20],
}

// ── Meal Libraries ─────────────────────────────────────────────────────

type DietPref = 'vegetarian' | 'vegan' | 'non_vegetarian' | 'eggetarian'

const MEAL_PLANS: Record<DietPref, Meal[]> = {
  vegetarian: [
    { name: 'Early Morning', time: '6:00 AM', icon: '🌅',
      foods: ['Warm water with lemon & honey', 'Soaked almonds (5–6)', 'Tulsi tea or methi water'],
      calories: 60 },
    { name: 'Breakfast', time: '8:00 AM', icon: '🥣',
      foods: ['Oats porridge with banana & chia seeds', 'Moong dal chilla (2)', 'Low-fat curd (1 cup)', 'Green tea'],
      calories: 380 },
    { name: 'Mid-Morning', time: '10:30 AM', icon: '🍎',
      foods: ['Seasonal fruit (apple / guava / papaya)', 'Handful of mixed seeds'],
      calories: 120 },
    { name: 'Lunch', time: '1:00 PM', icon: '🍱',
      foods: ['Brown rice (1 cup) or 2 rotis', 'Rajma / chana / dal (1 cup)', 'Sabzi (paneer bhurji or palak)', 'Salad with lemon dressing', 'Buttermilk'],
      calories: 550 },
    { name: 'Evening Snack', time: '4:00 PM', icon: '☕',
      foods: ['Roasted chana or makhana', 'Herbal tea (ashwagandha or chamomile)', 'Cucumber sticks'],
      calories: 120 },
    { name: 'Dinner', time: '7:30 PM', icon: '🍛',
      foods: ['Khichdi or multigrain roti (2)', 'Mixed vegetable curry', 'Curd or raita', 'Warm turmeric milk before sleep'],
      calories: 430 },
  ],
  vegan: [
    { name: 'Early Morning', time: '6:00 AM', icon: '🌅',
      foods: ['Warm water with lemon', 'Soaked chia seeds in water', 'Amla juice'],
      calories: 50 },
    { name: 'Breakfast', time: '8:00 AM', icon: '🥣',
      foods: ['Overnight oats with plant milk & berries', 'Flaxseed smoothie', 'Whole grain toast with peanut butter'],
      calories: 400 },
    { name: 'Mid-Morning', time: '10:30 AM', icon: '🍓',
      foods: ['Mixed berry bowl', 'Pumpkin seeds (handful)'],
      calories: 130 },
    { name: 'Lunch', time: '1:00 PM', icon: '🍱',
      foods: ['Quinoa + rajma bowl', 'Stir-fried tofu & vegetables', 'Coconut chutney', 'Raw salad with apple cider vinegar'],
      calories: 560 },
    { name: 'Evening Snack', time: '4:00 PM', icon: '🫐',
      foods: ['Roasted chickpeas', 'Coconut water', 'Raw veggies with hummus'],
      calories: 150 },
    { name: 'Dinner', time: '7:30 PM', icon: '🥘',
      foods: ['Millet roti (2) + red lentil dal', 'Sautéed greens with garlic', 'Ginger-turmeric herbal tea'],
      calories: 450 },
  ],
  non_vegetarian: [
    { name: 'Early Morning', time: '6:00 AM', icon: '🌅',
      foods: ['Warm water with lemon', 'Soaked walnuts (4)', 'Green tea'],
      calories: 70 },
    { name: 'Breakfast', time: '8:00 AM', icon: '🍳',
      foods: ['Boiled eggs (2) or egg bhurji', 'Whole wheat toast (2 slices)', 'Low-fat milk or curd'],
      calories: 420 },
    { name: 'Mid-Morning', time: '10:30 AM', icon: '🍌',
      foods: ['Banana + whey protein', 'Mixed nuts (handful)'],
      calories: 180 },
    { name: 'Lunch', time: '1:00 PM', icon: '🍗',
      foods: ['Brown rice (1 cup) or 2 rotis', 'Grilled chicken / fish curry', 'Dal or sambar', 'Salad & raita'],
      calories: 600 },
    { name: 'Evening Snack', time: '4:00 PM', icon: '☕',
      foods: ['Boiled egg whites (2)', 'Herbal tea', 'Roasted fox nuts'],
      calories: 130 },
    { name: 'Dinner', time: '7:30 PM', icon: '🥗',
      foods: ['Grilled fish or chicken (150g)', '2 rotis', 'Vegetable sabzi', 'Warm turmeric milk'],
      calories: 480 },
  ],
  eggetarian: [
    { name: 'Early Morning', time: '6:00 AM', icon: '🌅',
      foods: ['Lemon warm water', 'Soaked almonds & figs', 'Amla or giloy juice'],
      calories: 65 },
    { name: 'Breakfast', time: '8:00 AM', icon: '🥚',
      foods: ['Egg omelette with vegetables (2 eggs)', 'Multigrain toast', 'Curd (1 cup)'],
      calories: 400 },
    { name: 'Mid-Morning', time: '10:30 AM', icon: '🍎',
      foods: ['Seasonal fruit', 'Handful of sunflower seeds'],
      calories: 120 },
    { name: 'Lunch', time: '1:00 PM', icon: '🍱',
      foods: ['Brown rice or 2 rotis', 'Egg curry or palak paneer', 'Dal', 'Salad & buttermilk'],
      calories: 560 },
    { name: 'Evening Snack', time: '4:00 PM', icon: '☕',
      foods: ['Hard-boiled egg (1)', 'Roasted chana', 'Herbal tea'],
      calories: 140 },
    { name: 'Dinner', time: '7:30 PM', icon: '🍛',
      foods: ['Khichdi or 2 rotis', 'Mixed veg curry', 'Egg whites stir-fry', 'Warm turmeric milk'],
      calories: 440 },
  ],
}

// ── Ayurvedic Knowledge Base ──────────────────────────────────────────

const DOSHA_DATA: Record<string, {
  note: string, description: string, tips: string[], avoid: string[], foods: string[]
}> = {
  vata: {
    note: 'Vata Dosha — Nourish & Stabilise',
    description: 'Vata types benefit from warm, grounding, oily foods that counterbalance their naturally dry and light constitution.',
    tips: [
      'Eat at fixed times daily — Vata thrives on routine',
      'Favour warm, cooked foods with ghee or sesame oil',
      'Avoid raw salads and cold drinks, especially in winter',
      'Sesame oil self-massage (Abhyanga) before bathing',
      'Take Ashwagandha for grounding and stress relief',
      'Sip warm water throughout the day — never ice cold',
    ],
    avoid: ['Cold drinks & ice cream', 'Raw vegetables in excess', 'Dry snacks (crackers, popcorn)', 'Excessive fasting'],
    foods: ['Warm soups & stews', 'Root vegetables (carrots, beets)', 'Ghee', 'Sesame seeds', 'Warm spiced milk', 'Basmati rice'],
  },
  pitta: {
    note: 'Pitta Dosha — Cool & Calm',
    description: 'Pitta types benefit from cooling, sweet, bitter, and astringent foods that reduce internal heat and inflammation.',
    tips: [
      'Eat cooling foods — coconut, cucumber, coriander, fennel',
      'Avoid spicy, sour, and salty foods in excess',
      'Coconut oil is your ideal cooking medium',
      'Eat your largest meal at noon when pitta is strongest',
      'Brahmi and Shatavari support Pitta balance',
      'Aloe vera juice (1 tbsp) in the morning is beneficial',
    ],
    avoid: ['Chilli & hot spices', 'Alcohol', 'Excess salt & sour foods', 'Fried foods', 'Caffeine'],
    foods: ['Coconut water', 'Cucumber', 'Sweet fruits (mango, pomegranate)', 'Coriander & mint', 'Fennel tea', 'Leafy greens'],
  },
  kapha: {
    note: 'Kapha Dosha — Stimulate & Lighten',
    description: 'Kapha types benefit from light, dry, warm, and stimulating foods that counterbalance heaviness and sluggishness.',
    tips: [
      'Eat light — avoid heavy, oily, or excessive meals',
      'Ginger tea before meals stimulates digestion',
      'Honey (unheated) is the ideal sweetener for Kapha',
      'Trikatu (ginger, pepper, long pepper) aids digestion',
      'Exercise daily — Kapha needs movement to stay balanced',
      'Avoid daytime napping and sleeping past sunrise',
    ],
    avoid: ['Heavy dairy (cheese, cream)', 'Fried foods', 'Sweets & sugary drinks', 'Cold & refrigerated foods', 'Wheat in excess'],
    foods: ['Ginger & turmeric', 'Honey (small amounts)', 'Light grains (millet, corn)', 'Legumes', 'Bitter greens', 'Pomegranate'],
  },
  unknown: {
    note: 'Balanced Ayurvedic Approach',
    description: 'Without a known dosha, follow general Ayurvedic principles: eat seasonal, local, freshly cooked foods in moderate quantities.',
    tips: [
      'Eat three balanced meals at consistent times',
      'Chew food mindfully — aim for 20–30 chews per bite',
      'Begin the day with warm lemon water to detoxify',
      'Cook with Ayurvedic spices: turmeric, cumin, coriander',
      'Triphala before sleep supports digestion & detox',
      'Practise 10 minutes of Pranayama daily',
    ],
    avoid: ['Processed & packaged foods', 'Eating while distracted', 'Skipping meals', 'Excessive raw foods'],
    foods: ['Seasonal vegetables', 'Lentils & legumes', 'Whole grains', 'Fresh fruits', 'Ghee (in moderation)', 'Herbal teas'],
  },
}

const GOAL_SUMMARY: Record<string, string> = {
  weight_loss:  'Your plan creates a 500 kcal daily deficit for safe, sustainable weight loss of ~0.5 kg/week.',
  weight_gain:  'Your plan adds 500 kcal above maintenance to support healthy weight and muscle gain.',
  muscle_gain:  'Your plan provides a modest 250 kcal surplus with high protein to maximise muscle synthesis.',
  maintain:     'Your plan matches your daily energy expenditure to maintain current weight and body composition.',
  energy_boost: 'Your plan slightly increases carbohydrate intake for sustained energy throughout the day.',
}

const SUPPLEMENTS: Record<string, string[]> = {
  weight_loss:  ['Triphala (before sleep)', 'Green coffee extract', 'Garcinia cambogia', 'Vitamin D3'],
  weight_gain:  ['Ashwagandha KSM-66', 'Shatavari', 'Whey protein (if non-vegan)', 'Zinc + Magnesium'],
  muscle_gain:  ['Ashwagandha', 'Creatine monohydrate', 'Vitamin D3 + K2', 'Omega-3 EPA/DHA'],
  maintain:     ['Triphala', 'Brahmi', 'Multivitamin', 'Vitamin D3'],
  energy_boost: ['Shilajit', 'Moringa leaf powder', 'B-complex vitamins', 'Coenzyme Q10'],
}

// ── Main Generator ─────────────────────────────────────────────────────

export async function generateDietPlan(input: DietInput): Promise<DietPlan> {
  // — If you have a Gemini/OpenAI API key, replace this block: —
  // const res = await fetch('/api/diet/generate', {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify(input),
  // })
  // return res.json()

  // Simulate async generation (remove delay in production)
  await new Promise(r => setTimeout(r, 2200))

  const bmi = calcBMI(input.weight_kg, input.height_cm)
  const bmr = calcBMR(input.weight_kg, input.height_cm, input.age, input.gender)
  const tdee = Math.round(bmr * ACTIVITY_MULT[input.activity_level])
  const calories = Math.max(1200, tdee + (GOAL_DELTA[input.goal] ?? 0))
  const [pRatio, cRatio, fRatio] = MACRO_RATIOS[input.goal] ?? [0.30, 0.45, 0.25]

  // Stress & sleep adjustments
  let adjustedCalories = calories
  if (input.stress_level === 'high') adjustedCalories = Math.round(calories * 0.97)
  if (input.sleep_hours < 6) adjustedCalories = Math.round(calories * 0.98)

  const protein_g = Math.round((adjustedCalories * pRatio) / 4)
  const carbs_g   = Math.round((adjustedCalories * cRatio) / 4)
  const fat_g     = Math.round((adjustedCalories * fRatio) / 9)
  const fiber_g   = Math.round(25 + (input.activity_level === 'active' || input.activity_level === 'very_active' ? 5 : 0))

  // Scale meals to target calories
  const baseMeals = MEAL_PLANS[input.dietary_preference]
  const baseTotal = baseMeals.reduce((s, m) => s + m.calories, 0)
  const scaleFactor = adjustedCalories / baseTotal
  const meals: Meal[] = baseMeals.map(m => ({
    ...m,
    calories: Math.round(m.calories * scaleFactor),
  }))

  const doshaInfo = DOSHA_DATA[input.ayurvedic_dosha] ?? DOSHA_DATA.unknown
  const water_intake_l = parseFloat((2.0 + input.weight_kg * 0.033).toFixed(1))

  return {
    bmi,
    bmi_category: getBMICategory(bmi),
    bmr,
    tdee,
    calories: adjustedCalories,
    protein_g,
    carbs_g,
    fat_g,
    fiber_g,
    water_intake_l: Math.min(water_intake_l, 4.5),
    goal_summary: GOAL_SUMMARY[input.goal] ?? '',
    dosha_note: doshaInfo.note,
    dosha_description: doshaInfo.description,
    meals,
    ayurvedic_tips: doshaInfo.tips,
    foods_to_eat: doshaInfo.foods,
    foods_to_avoid: doshaInfo.avoid,
    supplements: SUPPLEMENTS[input.goal] ?? [],
    weekly_variation: 'Allow one "flex" meal per week. Cycle between two meal plans every 3 weeks to prevent metabolic adaptation.',
    generated_at: new Date().toISOString(),
  }
}
