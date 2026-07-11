/**
 * NIROGITANMAN — AI Wellness Chat Engine
 * ────────────────────────────────────────
 * Symptom-aware wellness chatbot with Ayurvedic recommendations.
 * Structured to swap `getChatResponse` for a real LLM call without
 * restructuring any component code.
 *
 * To use Gemini: replace the body of getChatResponse() with:
 *   const res = await fetch('/api/chat', { method: 'POST', body: JSON.stringify({ message, history }) })
 *   return res.json()
 */

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  metadata?: {
    showBookCTA?: boolean
    ctaLabel?: string
    ctaHref?: string
    tags?: string[]
    disclaimer?: boolean
  }
}

interface SymptomInfo {
  causes: string[]
  ayurvedic_remedies: string[]
  foods_to_eat: string[]
  foods_to_avoid: string[]
  yoga_poses?: string[]
  pranayama?: string[]
  herbs?: string[]
  shouldBook: boolean
  urgency: 'low' | 'medium' | 'high'
  response_prefix: string
}

// ── Symptom Knowledge Base ────────────────────────────────────────────

const SYMPTOM_DB: Record<string, SymptomInfo> = {
  headache: {
    causes: ['Dehydration', 'Stress & tension', 'Eye strain', 'Sinus congestion', 'Poor sleep'],
    ayurvedic_remedies: ['Peppermint oil on temples', 'Brahmi ghee nasal drops (Nasya)', 'Ginger-tulsi tea', 'Shirshasana (headstand — only if trained)'],
    foods_to_eat: ['Watermelon & hydrating fruits', 'Ginger tea', 'Magnesium-rich pumpkin seeds', 'Spinach & leafy greens'],
    foods_to_avoid: ['Alcohol', 'Caffeine excess', 'Processed foods', 'Aged cheese', 'Cold drinks'],
    yoga_poses: ['Balasana (Child\'s Pose)', 'Uttanasana (Forward Fold)', 'Savasana'],
    pranayama: ['Anulom Vilom (alternate nostril breathing)', 'Bhramari (bee breath)'],
    herbs: ['Brahmi', 'Jatamansi', 'Ashwagandha'],
    shouldBook: false,
    urgency: 'low',
    response_prefix: 'Headaches are very common and usually manageable naturally.',
  },
  fever: {
    causes: ['Viral infection (common cold, flu)', 'Bacterial infection', 'Inflammation', 'Heat exhaustion'],
    ayurvedic_remedies: ['Tulsi-ginger-black pepper tea', 'Giloy (Guduchi) juice', 'Neem leaf decoction', 'Coriander seed water'],
    foods_to_eat: ['Warm khichdi', 'Vegetable soups', 'Coconut water', 'Warm water with honey & lemon', 'Fresh ginger tea'],
    foods_to_avoid: ['Fried foods', 'Heavy non-veg meals', 'Cold drinks & ice cream', 'Raw vegetables', 'Dairy products'],
    herbs: ['Giloy', 'Tulsi', 'Neem', 'Mulethi (licorice)'],
    shouldBook: true,
    urgency: 'medium',
    response_prefix: 'I\'m sorry to hear you have a fever. While mild fevers often resolve on their own, it\'s important to monitor carefully.',
  },
  digestion: {
    causes: ['Irregular meal times', 'Overeating', 'Stress', 'Sedentary lifestyle', 'Wrong food combinations'],
    ayurvedic_remedies: ['Triphala churna before sleep', 'Ginger-lemon-honey water before meals', 'Jeera (cumin) water after meals', 'Ajwain (carom seeds) with warm water'],
    foods_to_eat: ['Cooked vegetables', 'Moong dal khichdi', 'Papaya', 'Yogurt with cumin', 'Warm water throughout the day'],
    foods_to_avoid: ['Raw salads at dinner', 'Cold water during meals', 'Fried & oily foods', 'Beans & legumes in evening', 'Refrigerated leftovers'],
    yoga_poses: ['Pawanmuktasana (Wind-Relieving Pose)', 'Balasana', 'Apanasana', 'Trikonasana'],
    pranayama: ['Kapalabhati (20 breaths)', 'Agni Sara'],
    herbs: ['Triphala', 'Ajwain', 'Hing (asafoetida)', 'Fennel seeds'],
    shouldBook: false,
    urgency: 'low',
    response_prefix: 'Digestive issues are one of the most common concerns, and Ayurveda has wonderful solutions for them.',
  },
  stress: {
    causes: ['Work pressure', 'Sleep deprivation', 'Poor diet', 'Lack of exercise', 'Digital overload'],
    ayurvedic_remedies: ['Ashwagandha capsules (300–500mg)', 'Brahmi oil head massage', 'Shirodhara therapy (warm oil on forehead)', 'Meditation & Yoga Nidra'],
    foods_to_eat: ['Dark chocolate (70%+)', 'Nuts & seeds', 'Warm turmeric milk at bedtime', 'Bananas', 'Oats'],
    foods_to_avoid: ['Excessive caffeine', 'Alcohol', 'Sugary drinks & snacks', 'Processed junk food'],
    yoga_poses: ['Balasana', 'Viparita Karani (Legs up wall)', 'Savasana', 'Uttanasana'],
    pranayama: ['Nadi Shodhana', 'Bhramari (5 min)', '4-7-8 breathing'],
    herbs: ['Ashwagandha', 'Brahmi', 'Jatamansi', 'Shankhpushpi'],
    shouldBook: false,
    urgency: 'low',
    response_prefix: 'Stress is increasingly common, and Ayurveda has a rich toolkit for calming the nervous system.',
  },
  sleep: {
    causes: ['Irregular sleep schedule', 'Screen time before bed', 'Caffeine after 3 PM', 'Anxiety', 'Vata imbalance'],
    ayurvedic_remedies: ['Warm milk with nutmeg & ashwagandha', 'Brahmi or Jatamansi supplements', 'Abhyanga (oil massage) before bath', 'Follow a fixed sleep schedule (10 PM)'],
    foods_to_eat: ['Warm turmeric milk', 'Cherry juice', 'Almonds & walnuts', 'Chamomile or ashwagandha tea', 'Light early dinner'],
    foods_to_avoid: ['Coffee after 2 PM', 'Heavy dinner after 7 PM', 'Alcohol', 'Spicy foods at night', 'Sugar-laden snacks'],
    yoga_poses: ['Legs up the wall (Viparita Karani)', 'Supine spinal twist', 'Savasana with yoga nidra'],
    pranayama: ['Bhramari (10 rounds)', '4-7-8 breathing', 'Anulom Vilom'],
    herbs: ['Ashwagandha', 'Brahmi', 'Jatamansi', 'Valerian (Tagara)'],
    shouldBook: false,
    urgency: 'low',
    response_prefix: 'Good sleep is foundational to all health. In Ayurveda, sleep is considered one of the three pillars of life.',
  },
  weight: {
    causes: ['Sedentary lifestyle', 'Caloric surplus', 'Hormonal imbalance', 'Stress eating', 'Poor sleep'],
    ayurvedic_remedies: ['Triphala with warm water before sleep', 'Trikatu (ginger, pepper, pippali) before meals', 'Medohar Guggul supplements', 'Daily 45-min brisk walk'],
    foods_to_eat: ['Warm water with lemon & ginger fasting', 'High-fibre vegetables', 'Millet & jowar rotis', 'Moong dal', 'Green tea'],
    foods_to_avoid: ['Maida (refined flour)', 'Sugar & sweets', 'Fried foods', 'Excess dairy', 'Late-night eating'],
    yoga_poses: ['Surya Namaskar (12 rounds)', 'Navasana', 'Utkatasana', 'Trikonasana'],
    pranayama: ['Kapalabhati (10 min)', 'Bhastrika'],
    herbs: ['Triphala', 'Guggul', 'Vijayasar', 'Vrikshamla (Garcinia)'],
    shouldBook: false,
    urgency: 'low',
    response_prefix: 'Weight management is a journey, and Ayurveda offers sustainable, holistic approaches.',
  },
  joint_pain: {
    causes: ['Arthritis (Ama in Ayurveda)', 'Vitamin D deficiency', 'Overuse injury', 'Vata aggravation', 'Inflammation'],
    ayurvedic_remedies: ['Mahanarayan oil massage', 'Ashwagandha + Shallaki supplements', 'Turmeric + black pepper milk', 'Warm sesame oil compress'],
    foods_to_eat: ['Turmeric & ginger (anti-inflammatory)', 'Omega-3 rich foods (flaxseeds, walnuts)', 'Tart cherry juice', 'Warm cooked vegetables'],
    foods_to_avoid: ['Nightshades (tomato, eggplant, pepper)', 'Cold & raw foods', 'Fried foods', 'Sugar', 'Excess salt'],
    yoga_poses: ['Gentle Tadasana', 'Virabhadrasana I & II', 'Setu Bandhasana', 'Supta Padangusthasana'],
    herbs: ['Shallaki (Boswellia)', 'Ashwagandha', 'Guggul', 'Nirgundi'],
    shouldBook: true,
    urgency: 'medium',
    response_prefix: 'Joint pain can significantly affect quality of life. Let me share some Ayurvedic approaches while recommending you also get checked.',
  },
  skin: {
    causes: ['Pitta imbalance', 'Gut health issues', 'Hormonal fluctuations', 'Poor hydration', 'Toxin accumulation (Ama)'],
    ayurvedic_remedies: ['Neem + turmeric face pack', 'Kumari (aloe vera) gel topically', 'Manjistha blood purifier', 'Panchakarma detox (Virechana)'],
    foods_to_eat: ['Amla (Indian gooseberry)', 'Cucumber & watermelon', 'Cooling herbs (coriander, fennel)', 'Coconut water', 'Flaxseeds for omega-3'],
    foods_to_avoid: ['Spicy & oily foods', 'Alcohol', 'Refined sugar', 'Dairy (if sensitive)', 'Processed foods'],
    herbs: ['Manjistha', 'Neem', 'Sariva (Anantmool)', 'Turmeric'],
    shouldBook: false,
    urgency: 'low',
    response_prefix: 'Skin health in Ayurveda is deeply connected to digestive health and blood purity.',
  },
  diabetes: {
    causes: ['Insulin resistance', 'Poor diet & lifestyle', 'Obesity', 'Genetic predisposition', 'Kapha-Pitta imbalance'],
    ayurvedic_remedies: ['Karela (bitter gourd) juice in morning', 'Vijayasar wood cup water overnight', 'Methi seeds soaked overnight', 'Gurmar (Gymnema) supplements'],
    foods_to_eat: ['Bitter gourd', 'Methi seeds', 'Amla', 'Turmeric', 'Low-GI grains (millet, barley)', 'Leafy greens'],
    foods_to_avoid: ['White rice & refined carbs', 'Sugar & sweets', 'Fruit juices', 'Fried & fatty foods', 'Alcohol'],
    herbs: ['Gurmar (Gymnema sylvestre)', 'Karela', 'Vijayasar', 'Jamun seed powder'],
    shouldBook: true,
    urgency: 'high',
    response_prefix: 'Diabetes management requires medical supervision alongside lifestyle changes. Here\'s supportive Ayurvedic guidance.',
  },
  cholesterol: {
    causes: ['High saturated fat diet', 'Sedentary lifestyle', 'Obesity', 'Hypothyroidism', 'Genetic factors'],
    ayurvedic_remedies: ['Arjuna bark tea (morning)', 'Guggul supplements', 'Garlic + ginger + lemon tonic', 'Triphala churna'],
    foods_to_eat: ['Oats & barley', 'Walnuts & flaxseeds', 'Garlic & onions', 'Amla', 'Green tea', 'Fenugreek'],
    foods_to_avoid: ['Ghee & butter in excess', 'Fried foods', 'Red meat', 'Full-fat dairy', 'Bakery products'],
    herbs: ['Arjuna', 'Guggul', 'Garlic', 'Triphala'],
    shouldBook: true,
    urgency: 'medium',
    response_prefix: 'Managing cholesterol is critical for heart health. Ayurveda offers excellent complementary support.',
  },
}

// ── Greeting Responses ────────────────────────────────────────────────

const GREETINGS = [
  'Namaste! 🙏 I\'m your Nirogitanman wellness companion. I can help with Ayurvedic remedies, diet guidance, symptom analysis, and wellness tips. What would you like to know today?',
  'Namaste! 🌿 Welcome to your personal wellness chat. Whether you have questions about symptoms, Ayurvedic remedies, diet, yoga, or lifestyle — I\'m here to help. How are you feeling today?',
]

const UNKNOWN_RESPONSE = `I'd love to help you with your wellness query! Could you tell me more about:
- The specific symptoms or concerns you're experiencing?
- How long you've had this issue?
- Any other health context?

I can provide Ayurvedic remedies, dietary guidance, yoga recommendations, and herbal suggestions for many common health concerns.`

const WELLNESS_TIPS = [
  { topic: 'Morning Routine', response: `A powerful Ayurvedic morning (Dinacharya) routine:

**5:30–6:00 AM** — Wake up before sunrise (Brahma Muhurta)
**6:00 AM** — Drink 2 glasses warm water (copper vessel ideal)
**6:15 AM** — Oil pulling with sesame or coconut oil (10 min)
**6:30 AM** — Tongue scraping + brushing
**6:45 AM** — 20 min Yoga / Pranayama
**7:15 AM** — Shower + Abhyanga (self-massage)
**8:00 AM** — Wholesome breakfast` },
  { topic: 'Immunity', response: `Top Ayurvedic immunity boosters:

🌿 **Chyawanprash** — 1 tsp daily with warm milk
🫚 **Turmeric golden milk** — before bedtime
🍃 **Tulsi** — 5–7 leaves chewed on empty stomach
🌰 **Ashwagandha** — 300mg KSM-66 extract daily
🫐 **Amla** — richest natural source of Vitamin C
🧄 **Garlic** — raw clove in the morning (if Pitta permits)` },
]

// ── Response Generator ────────────────────────────────────────────────

function detectSymptoms(message: string): string[] {
  const lower = message.toLowerCase()
  const detected: string[] = []
  const keywords: Record<string, string[]> = {
    headache:    ['headache', 'head ache', 'migraine', 'head pain', 'temple pain'],
    fever:       ['fever', 'temperature', 'chills', 'sweating', 'hot'],
    digestion:   ['digestion', 'stomach', 'bloating', 'gas', 'constipation', 'acidity', 'indigestion', 'gut', 'ibs', 'diarrhea'],
    stress:      ['stress', 'anxiety', 'anxious', 'worried', 'tension', 'burnout', 'overwhelm', 'panic'],
    sleep:       ['sleep', 'insomnia', 'tired', 'fatigue', 'exhausted', 'waking up', 'can\'t sleep', 'sleepless'],
    weight:      ['weight', 'fat', 'obesity', 'overweight', 'belly', 'lose weight', 'gain weight'],
    joint_pain:  ['joint', 'knee', 'back pain', 'arthritis', 'shoulder pain', 'pain', 'ache', 'stiff'],
    skin:        ['skin', 'acne', 'pimple', 'rash', 'eczema', 'psoriasis', 'pigmentation', 'dark spots'],
    diabetes:    ['diabetes', 'sugar', 'blood sugar', 'insulin', 'glucose'],
    cholesterol: ['cholesterol', 'heart', 'lipid', 'triglyceride', 'cardiovascular'],
  }
  for (const [symptom, kws] of Object.entries(keywords)) {
    if (kws.some(kw => lower.includes(kw))) detected.push(symptom)
  }
  return detected
}

function isGreeting(message: string): boolean {
  const greetings = ['hi', 'hello', 'hey', 'namaste', 'good morning', 'good afternoon', 'good evening', 'start', 'help']
  return greetings.some(g => message.toLowerCase().trim().startsWith(g)) && message.length < 30
}

function buildSymptomResponse(symptom: string, info: SymptomInfo): string {
  let resp = `${info.response_prefix}\n\n`
  resp += `**Possible Causes:**\n${info.causes.map(c => `• ${c}`).join('\n')}\n\n`
  resp += `**🌿 Ayurvedic Remedies:**\n${info.ayurvedic_remedies.map(r => `• ${r}`).join('\n')}\n\n`
  if (info.herbs?.length) {
    resp += `**🌱 Helpful Herbs:**\n${info.herbs.map(h => `• ${h}`).join('\n')}\n\n`
  }
  resp += `**✅ Foods to Eat:**\n${info.foods_to_eat.map(f => `• ${f}`).join('\n')}\n\n`
  resp += `**❌ Foods to Avoid:**\n${info.foods_to_avoid.map(f => `• ${f}`).join('\n')}`
  if (info.yoga_poses?.length) {
    resp += `\n\n**🧘 Yoga Poses:**\n${info.yoga_poses.map(p => `• ${p}`).join('\n')}`
  }
  if (info.pranayama?.length) {
    resp += `\n\n**🌬️ Pranayama:**\n${info.pranayama.map(p => `• ${p}`).join('\n')}`
  }
  return resp
}

/** Main entry point — swap this function body for real LLM call */
export async function getChatResponse(
  message: string,
  history: ChatMessage[]
): Promise<ChatMessage> {
  // — Gemini/OpenAI swap point —
  // const res = await fetch('/api/chat', {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify({ message, history }),
  // })
  // return res.json()

  await new Promise(r => setTimeout(r, 800 + Math.random() * 600))

  if (isGreeting(message)) {
    return {
      role: 'assistant',
      content: GREETINGS[Math.floor(Math.random() * GREETINGS.length)],
      metadata: {
        tags: ['greeting'],
        disclaimer: history.length === 0,
      },
    }
  }

  const lower = message.toLowerCase()

  // Wellness tip shortcuts
  for (const wt of WELLNESS_TIPS) {
    if (lower.includes(wt.topic.toLowerCase()) || lower.includes('morning') && wt.topic === 'Morning Routine') {
      return { role: 'assistant', content: wt.response, metadata: { tags: ['tips'] } }
    }
  }

  // Dosha query
  if (lower.includes('dosha') || lower.includes('prakriti') || lower.includes('vata') || lower.includes('pitta') || lower.includes('kapha')) {
    return {
      role: 'assistant',
      content: `**Understanding Your Dosha (Prakriti)**\n\n**🌬️ Vata** — Air & Space element. Signs: creative, energetic, thin build, dry skin, variable digestion.\n*Balance with:* warm, oily, grounding foods; regular routine.\n\n**🔥 Pitta** — Fire & Water element. Signs: driven, medium build, sharp intellect, strong digestion, prone to heat.\n*Balance with:* cooling, sweet, bitter foods; avoid spicy/sour.\n\n**🌍 Kapha** — Earth & Water element. Signs: calm, heavy build, slow metabolism, excellent stamina.\n*Balance with:* light, dry, stimulating foods; regular exercise.\n\nTip: Use our **AI Diet Planner** to get a personalised plan based on your dosha!`,
      metadata: { tags: ['dosha'], showBookCTA: false },
    }
  }

  // Symptom detection
  const symptoms = detectSymptoms(message)
  if (symptoms.length > 0) {
    const primary = symptoms[0]
    const info = SYMPTOM_DB[primary]
    const content = buildSymptomResponse(primary, info)
    const isHighUrgency = symptoms.some(s => SYMPTOM_DB[s]?.urgency === 'high')
    const shouldBook = symptoms.some(s => SYMPTOM_DB[s]?.shouldBook)

    return {
      role: 'assistant',
      content,
      metadata: {
        showBookCTA: shouldBook || isHighUrgency,
        ctaLabel: 'Book a Doctor Consultation',
        ctaHref: '/patient/book',
        tags: symptoms,
        disclaimer: true,
      },
    }
  }

  // Diet query
  if (lower.includes('diet') || lower.includes('eat') || lower.includes('food') || lower.includes('nutrition') || lower.includes('meal')) {
    return {
      role: 'assistant',
      content: `Great question about nutrition! Here are some core Ayurvedic dietary principles:\n\n**🌅 Eat with the Sun:** Largest meal at noon (digestive fire is strongest), light breakfast, light early dinner.\n\n**🫙 Food as Medicine:** Include these daily:\n• Turmeric + black pepper (anti-inflammatory)\n• Ginger (digestive fire booster)\n• Cumin, coriander, fennel (tridoshic spices)\n• Amla (Vitamin C + Rasayana)\n\n**⚠️ Avoid:** Eating while distracted, cold water with meals, incompatible food combinations (e.g. milk + fruit), leftovers.\n\n**💡 Tip:** Try our **AI Diet Planner** for a completely personalised Ayurvedic meal plan based on your body type, goals, and dosha!`,
      metadata: { showBookCTA: false, tags: ['diet'] },
    }
  }

  // Yoga query
  if (lower.includes('yoga') || lower.includes('exercise') || lower.includes('workout') || lower.includes('pranayama') || lower.includes('breathe')) {
    return {
      role: 'assistant',
      content: `🧘 **Yoga & Pranayama for Wellness:**\n\n**Daily Essential Asanas:**\n• Surya Namaskar (12 rounds) — full body activation\n• Trikonasana — lateral stretch & digestion\n• Balasana — stress & nervous system\n• Setu Bandhasana — back & thyroid\n• Savasana — integration & rest\n\n**Pranayama (Breathing):**\n• **Anulom Vilom** (10 min) — balances nervous system, clears energy channels\n• **Kapalabhati** (5 min) — detoxifies lungs, boosts metabolism\n• **Bhramari** (5 min) — reduces anxiety & blood pressure\n• **Bhastrika** (3 min) — energises, clears respiratory system\n\n**Best time:** 6–8 AM on empty stomach. Start with 20 min and build up.`,
      metadata: { tags: ['yoga'] },
    }
  }

  // Default intelligent response
  return {
    role: 'assistant',
    content: UNKNOWN_RESPONSE,
    metadata: { tags: ['general'] },
  }
}

export const SUGGESTED_PROMPTS = [
  'I have a headache — what should I do?',
  'Give me tips for better digestion',
  'What foods should I eat for energy?',
  'How do I reduce stress naturally?',
  'Tell me about my dosha',
  'I can\'t sleep well — Ayurvedic remedy?',
  'How to boost immunity naturally?',
  'Best yoga poses for back pain?',
]
