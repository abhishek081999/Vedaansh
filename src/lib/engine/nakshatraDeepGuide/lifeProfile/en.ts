// ─────────────────────────────────────────────────────────────
//  src/lib/engine/nakshatraDeepGuide/lifeProfile/en.ts
//  Per-star profession groups and health notes (weak areas,
//  root cause, guidance). Educational reference text only.
// ─────────────────────────────────────────────────────────────

import type { NakshatraLifeProfile } from '../types'

export const NAKSHATRA_LIFE_PROFILE_EN: Record<number, NakshatraLifeProfile> = {
  // 0 Ashwini
  0: {
    professionGroups: [
      { title: 'Medicine, healing & emergency services', items: ['Emergency doctors', 'Trauma surgeons', 'Paramedics', 'Ayurvedic physicians', 'Homeopathy doctors', 'Energy healers (Reiki, Pranic Healing)', 'Physiotherapists'] },
      { title: 'Speed, courage & risk-based professions', items: ['Athletes and sports professionals', 'Army, police, commandos', 'Firefighters', 'Rescue workers', 'Pilots', 'Professional drivers', 'Racing sports'] },
      { title: 'Entrepreneurship & modern fields', items: ['Startup founders (early stage)', 'Rapid-scaling businesses', 'Logistics & delivery services', 'Travel industry', 'Adventure tourism'] },
      { title: 'Other suitable fields', items: ['Veterinary doctors', 'Animal care', 'Fitness trainers', 'Motivational coaches', 'First responders'] },
    ],
    health: {
      issues: ['Headaches and migraines', 'Brain fatigue', 'Insomnia', 'Nervous system disorders', 'Accidents and injuries due to haste'],
      rootCause: ['Excess physical and mental energy', 'Lack of rest', 'Over-speed lifestyle'],
      guidance: ['Meditation and breathwork are essential', 'Proper sleep discipline', 'Slowing down decision-making', 'Cooling and grounding practices'],
    },
  },
  // 1 Bharani
  1: {
    professionGroups: [
      { title: 'Medical & life–death related fields', items: ['Gynecologists', 'Obstetricians', 'Nurses and midwives', 'ICU and hospital staff', 'Forensic doctors', 'Mortuary and post-mortem professionals'] },
      { title: 'Creative & artistic fields', items: ['Actors', 'Filmmakers', 'Musicians', 'Writers and poets', 'Fashion designers'] },
      { title: 'Psychological & occult fields', items: ['Psychologists', 'Counselors', 'Sex therapists', 'Trauma healers', 'Astrologers (karma, punishment themes)', 'Occult researchers'] },
      { title: 'Authority, discipline & reform', items: ['Prison administration', 'Correctional facilities', 'Rehabilitation centers', 'Social reform work', 'Trauma recovery NGOs'] },
    ],
    health: {
      issues: ['Hormonal imbalance', 'Reproductive system disorders', 'Lower back pain', 'Skin diseases', 'Addiction tendencies'],
      rootCause: ['Suppressed emotions', 'Excessive indulgence', 'Emotional overload'],
      guidance: ['Emotional expression is crucial', 'Sexual discipline or conscious regulation', 'Creative outlets for emotional release', 'Balanced lifestyle with boundaries'],
    },
  },
  // 2 Krittika
  2: {
    professionGroups: [
      { title: 'Government, authority & power', items: ['Administrative officers', 'Government spokespersons', 'Policy enforcers', 'Military leadership', 'Law enforcement heads'] },
      { title: 'Medical & fire-based professions', items: ['Surgeons (especially cutting procedures)', 'ENT specialists', 'Dentists', 'Laser surgery professionals', 'Emergency medicine'] },
      { title: 'Technical & industrial fields', items: ['Metal industry', 'Mining', 'Electrical engineering', 'Heavy machinery', 'Foundry and steel plants'] },
      { title: 'Religious, ethical & disciplinary roles', items: ['Priests performing fire rituals', 'Moral philosophers', 'Ethical teachers', 'Discipline-based spiritual leaders'] },
    ],
    health: {
      issues: ['Fever and infections', 'Inflammatory conditions', 'Blood pressure issues', 'Eye disorders', 'Ulcers and acidity'],
      rootCause: ['Excess fire element', 'Suppressed anger', 'Over-control'],
      guidance: ['Cooling diet and lifestyle', 'Anger regulation', 'Hydration and calming practices', 'Exposure to water and nature'],
    },
  },
  // 3 Rohini
  3: {
    professionGroups: [
      { title: 'Wealth, property & growth fields', items: ['Real estate', 'Agriculture and farming', 'Dairy and food production', 'Land development', 'Wealth management'] },
      { title: 'Beauty, luxury & creative fields', items: ['Actors and models', 'Fashion designers', 'Interior designers', 'Cosmetics industry', 'Jewelry business'] },
      { title: 'Business & expansion', items: ['Large-scale entrepreneurs', 'Brand builders', 'FMCG industry', 'Hospitality and resorts', 'Food chains'] },
      { title: 'Feminine & nurturing fields', items: ['Women-centric businesses', 'Wellness industry', 'Lifestyle coaching', 'Nutrition and health brands'] },
    ],
    health: {
      issues: ['Obesity', 'Diabetes', 'Thyroid imbalance', 'Hormonal disorders', 'Water retention issues'],
      rootCause: ['Overindulgence', 'Excess comfort and sweetness', 'Emotional attachment to pleasure'],
      guidance: ['Dietary discipline', 'Regular physical activity', 'Moderation in pleasure', 'Detachment practices'],
    },
  },
  // 4 Mrigashira
  4: {
    professionGroups: [
      { title: 'Research, investigation & analysis', items: ['Researchers and scientists', 'Data analysts', 'Intelligence officers', 'Detectives and investigators', 'Forensic experts'] },
      { title: 'Communication & information', items: ['Journalists', 'Content writers', 'Scriptwriters', 'Market research analysts', 'Media professionals'] },
      { title: 'Technology & modern fields', items: ['IT professionals', 'Software developers', 'Product researchers', 'Startup idea strategists'] },
      { title: 'Counseling & mental fields', items: ['Psychologists', 'Counselors', 'Coaches', 'Trainers'] },
    ],
    health: {
      issues: ['Migraines and headaches', 'Neck and shoulder pain', 'Anxiety disorders', 'Nervous exhaustion', 'Insomnia'],
      rootCause: ['Overthinking', 'Mental instability', 'Lack of grounding'],
      guidance: ['Meditation and mindfulness', 'One-goal-at-a-time discipline', 'Physical grounding practices', 'Proper sleep routines'],
    },
  },
  // 5 Ardra
  5: {
    professionGroups: [
      { title: 'Crisis, destruction & rebuilding', items: ['Structural engineers (demolition, reconstruction)', 'Disaster management professionals', 'Crisis managers', 'Emergency response planners'] },
      { title: 'Psychology & trauma fields', items: ['Psychiatrists', 'Clinical psychologists', 'Trauma therapists', 'Addiction recovery specialists'] },
      { title: 'Technology & Rahu domains', items: ['Cybersecurity experts', 'Ethical hackers', 'Data scientists', 'Artificial intelligence specialists', 'Telecommunications industry'] },
      { title: 'Investigative & confrontational fields', items: ['Investigative journalists', 'Crime reporters', 'Social activists', 'Whistleblowers'] },
    ],
    health: {
      issues: ['Respiratory disorders', 'Asthma and allergies', 'Lung infections', 'Depression', 'Substance abuse tendencies'],
      rootCause: ['Suppressed grief', 'Emotional trauma', 'Unprocessed pain'],
      guidance: ['Emotional expression and therapy', 'Breath-based practices (Pranayama)', 'Avoidance of intoxicants', 'Supportive social environment'],
    },
  },
  // 6 Punarvasu
  6: {
    professionGroups: [
      { title: 'Education, guidance & wisdom', items: ['Teachers', 'Professors', 'Mentors', 'Coaches', 'Motivational speakers'] },
      { title: 'Law, ethics & social order', items: ['Lawyers', 'Judges', 'Legal advisors', 'Policy consultants', 'Social reformers'] },
      { title: 'Healing & restoration', items: ['Doctors', 'Rehabilitation specialists', 'Family counselors', 'Child psychologists', 'Mental health workers'] },
      { title: 'Spiritual & traditional fields', items: ['Priests', 'Philosophers', 'Scriptural teachers', 'Religious counselors'] },
    ],
    health: {
      issues: ['Liver disorders', 'Digestive imbalance', 'Gradual weight gain', 'Blood sugar fluctuations', 'Emotional exhaustion'],
      rootCause: ['Over-giving', 'Neglecting personal needs'],
      guidance: ['Setting personal boundaries', 'Structured routines', 'Balanced diet and rest'],
    },
  },
  // 7 Pushya
  7: {
    professionGroups: [
      { title: 'Administration & governance', items: ['Government officers', 'Bureaucrats', 'Institutional administrators', 'Compliance officers'] },
      { title: 'Healthcare & caregiving', items: ['Doctors', 'Nurses', 'Nutritionists', 'Care managers', 'Hospital administrators'] },
      { title: 'Food, supply & sustenance', items: ['Food processing', 'Dairy industry', 'Supply chain management', 'Agriculture support services'] },
      { title: 'Long-term structures', items: ['Infrastructure management', 'Pharmaceutical industry', 'Public sector enterprises'] },
    ],
    health: {
      issues: ['Joint pain and stiffness', 'Digestive sluggishness', 'Constipation', 'Calcium deficiency'],
      rootCause: ['Emotional rigidity', 'Excess responsibility'],
      guidance: ['Emotional expression', 'Warm, nourishing diet', 'Gentle physical activity'],
    },
  },
  // 8 Ashlesha
  8: {
    professionGroups: [
      { title: 'Psychology, mind & healing', items: ['Psychologists', 'Psychiatrists', 'Counselors', 'Hypnotherapists', 'Trauma therapists'] },
      { title: 'Medicine & toxicology', items: ['Doctors (especially internal medicine)', 'Toxicologists', 'Pharmacologists', 'Ayurvedic physicians (detox, Panchakarma)'] },
      { title: 'Strategy, control & intelligence', items: ['Intelligence analysts', 'Political strategists', 'Corporate strategists', 'Risk analysts', 'Crisis advisors'] },
      { title: 'Communication, law & investigation', items: ['Lawyers', 'Negotiators', 'Investigative journalists', 'Thriller / psychological writers'] },
    ],
    health: {
      issues: ['Digestive and intestinal disorders', 'Hormonal imbalance', 'Psychosomatic illnesses', 'Skin allergies', 'Anxiety and paranoia'],
      rootCause: ['Stored emotional toxicity', 'Suppressed jealousy or fear', 'Mental manipulation (self or others)'],
      guidance: ['Emotional detox', 'Mental hygiene practices', 'Meditation focused on release', 'Avoiding toxic environments'],
    },
  },
  // 9 Magha
  9: {
    professionGroups: [
      { title: 'Leadership, power & authority', items: ['Politicians', 'Government officials', 'Royal or administrative heads', 'Senior executives', 'Military leadership'] },
      { title: 'Ancestral & traditional fields', items: ['Family business heads', 'Estate and property managers', 'Trustees of heritage institutions'] },
      { title: 'Religious & ritualistic roles', items: ['Priests', 'Ritual specialists', 'Ancestral rite experts', 'Traditional scholars'] },
      { title: 'Social & cultural leadership', items: ['Community leaders', 'Cultural organization heads', 'Social hierarchy administrators'] },
    ],
    health: {
      issues: ['Heart problems', 'High blood pressure', 'Spine and back pain', 'Stress-related disorders'],
      rootCause: ['Ego pressure', 'Ancestral karmic burdens', 'Fear of losing authority'],
      guidance: ['Humility practices', 'Ancestral healing and rituals', 'Heart-centered meditation', 'Service-oriented leadership'],
    },
  },
  // 10 Purva Phalguni
  10: {
    professionGroups: [
      { title: 'Art, entertainment & glamour', items: ['Actors and performers', 'Musicians and dancers', 'Fashion and costume designers', 'Entertainment industry professionals'] },
      { title: 'Hospitality & pleasure industries', items: ['Hotel and resort management', 'Event management', 'Luxury travel', 'Wedding planning'] },
      { title: 'Beauty, style & Venus domains', items: ['Cosmetics and skincare industry', 'Jewelry and luxury goods', 'Styling and personal branding', 'Relationship coaching'] },
      { title: 'Public & social fields', items: ['Public relations', 'Brand ambassadors', 'Influencers', 'Lifestyle consultants'] },
    ],
    health: {
      issues: ['Reproductive system disorders', 'Hormonal imbalance', 'Sexually transmitted diseases (if careless)', 'Obesity due to indulgence'],
      rootCause: ['Excess pleasure', 'Lack of discipline', 'Overindulgence in comfort'],
      guidance: ['Moderation in pleasure', 'Regular physical activity', 'Structured daily routine'],
    },
  },
  // 11 Uttara Phalguni
  11: {
    professionGroups: [
      { title: 'Administration, law & governance', items: ['Government officers', 'Judges', 'Legal advisors', 'Contract managers'] },
      { title: 'Organizational leadership', items: ['HR heads', 'Corporate managers', 'Institutional leaders', 'Trustees and board members'] },
      { title: 'Social & ethical roles', items: ['Social workers', 'NGO leaders', 'Policy planners', 'Marriage and family counselors'] },
      { title: 'Traditional & protective roles', items: ['Family heads', 'Clan or community leaders', 'Heritage and trust managers'] },
    ],
    health: {
      issues: ['Heart strain', 'Spine and back pain', 'Vitamin D deficiency', 'Chronic fatigue'],
      rootCause: ['Excess responsibility', 'Neglect of self-care', 'Emotional restraint'],
      guidance: ['Balanced work–rest routine', 'Sun exposure', 'Learning to delegate', 'Emotional expression'],
    },
  },
  // 12 Hasta
  12: {
    professionGroups: [
      { title: 'Skill-based & technical fields', items: ['Surgeons', 'Dentists', 'Physiotherapists', 'Craftsmen', 'Artisans'] },
      { title: 'Healing & care', items: ['Nurses', 'Massage therapists', 'Panchakarma therapists', 'Alternative healers'] },
      { title: 'Business, trade & execution', items: ['Traders', 'Sales professionals', 'Marketing specialists', 'Business operators'] },
      { title: 'Performance & communication', items: ['Magicians', 'Anchors', 'Trainers', 'Public speakers'] },
    ],
    health: {
      issues: ['Wrist and hand pain', 'Nerve strain', 'Digestive disorders', 'Anxiety'],
      rootCause: ['Overuse of hands and mind', 'Mental restlessness'],
      guidance: ['Hand and wrist care', 'Yoga and pranayama', 'Mental relaxation practices'],
    },
  },
  // 13 Chitra
  13: {
    professionGroups: [
      { title: 'Design, architecture & creation', items: ['Architects', 'Interior designers', 'Fashion designers', 'Graphic designers'] },
      { title: 'Engineering & technical design', items: ['Civil engineers', 'Product designers', 'Automotive designers', 'Structural planners'] },
      { title: 'Visual arts & media', items: ['Photographers', 'Filmmakers', 'VFX artists', 'Animators'] },
      { title: 'Beauty & branding', items: ['Jewelry designers', 'Stylists', 'Brand designers', 'Cosmetic industry professionals'] },
    ],
    health: {
      issues: ['Skin disorders', 'Hormonal imbalance', 'Blood pressure fluctuations', 'Stress-related ailments'],
      rootCause: ['Excess internal fire', 'Perfection pressure', 'Creative stress'],
      guidance: ['Stress management', 'Creative relaxation', 'Balanced lifestyle'],
    },
  },
  // 14 Swati
  14: {
    professionGroups: [
      { title: 'Independent & entrepreneurial fields', items: ['Entrepreneurs', 'Freelancers', 'Consultants', 'Startup founders', 'Independent advisors'] },
      { title: 'Trade, commerce & negotiation', items: ['Import–export business', 'International trade', 'Sales and negotiation specialists', 'Business development managers'] },
      { title: 'Travel, movement & air-based fields', items: ['Travel industry professionals', 'Aviation sector', 'Logistics and transportation', 'Tour operators'] },
      { title: 'Rahu & modern domains', items: ['Digital marketing', 'Social media professionals', 'Online businesses', 'Fintech and crypto-related fields'] },
    ],
    health: {
      issues: ['Anxiety and nervous tension', 'Digestive gas problems', 'Insomnia', 'Dizziness'],
      rootCause: ['Unstable routine', 'Excess mental movement', 'Lack of grounding'],
      guidance: ['Fixed daily routine', 'Breathwork and grounding exercises', 'Limiting overstimulation'],
    },
  },
  // 15 Vishakha
  15: {
    professionGroups: [
      { title: 'Leadership & achievement-oriented roles', items: ['Corporate leaders', 'CEOs and directors', 'Project heads', 'Senior managers'] },
      { title: 'Competitive & performance fields', items: ['Professional athletes', 'Civil services', 'Defense and police leadership', 'Politics'] },
      { title: 'Teaching, motivation & training', items: ['Teachers', 'Coaches', 'Motivational speakers', 'Performance trainers'] },
      { title: 'Expansion & growth businesses', items: ['Large-scale entrepreneurs', 'Franchise businesses', 'Network marketing leaders'] },
    ],
    health: {
      issues: ['Stress-related disorders', 'Hormonal imbalance', 'Reproductive system issues', 'High blood pressure'],
      rootCause: ['Over-ambition', 'Constant pressure to achieve', 'Inability to relax'],
      guidance: ['Learning to pause and rest', 'Detachment from outcomes', 'Meditation and balance practices'],
    },
  },
  // 16 Anuradha
  16: {
    professionGroups: [
      { title: 'Organization, team & management', items: ['Corporate managers', 'Team leaders', 'Project managers', 'Operations heads'] },
      { title: 'Networking & relationship-based fields', items: ['Human resources professionals', 'Public relations', 'Community leaders', 'Diplomats'] },
      { title: 'Administration & Saturn domains', items: ['Government officials', 'Compliance officers', 'System administrators'] },
      { title: 'Long-term & infrastructure roles', items: ['Supply chain management', 'Industrial management', 'Institutional leadership'] },
    ],
    health: {
      issues: ['Depression and melancholy', 'Hormonal imbalance', 'Skin disorders', 'Bone and joint pain'],
      rootCause: ['Suppressed emotions', 'Carrying others’ burdens silently'],
      guidance: ['Emotional expression', 'Strong social support', 'Regular physical activity'],
    },
  },
  // 17 Jyeshtha
  17: {
    professionGroups: [
      { title: 'Leadership, security & authority', items: ['Senior government officers', 'Police and defense leadership', 'Intelligence and security heads'] },
      { title: 'Strategy, risk & crisis management', items: ['Risk managers', 'Crisis response leaders', 'Corporate strategists'] },
      { title: 'Governance & policy', items: ['Policy advisors', 'Political strategists', 'Administrative heads'] },
      { title: 'Protective roles', items: ['Family business heads', 'Trustees', 'Security consultants'] },
    ],
    health: {
      issues: ['High blood pressure', 'Heart strain', 'Migraines', 'Stress-induced disorders'],
      rootCause: ['Excess responsibility', 'Fear of failure or loss of control'],
      guidance: ['Delegation of duties', 'Stress management practices', 'Rest and emotional relaxation'],
    },
  },
  // 18 Mula
  18: {
    professionGroups: [
      { title: 'Research, investigation & truth-seeking', items: ['Research scientists', 'Philosophers', 'Archaeologists', 'Historians', 'Investigative analysts'] },
      { title: 'Occult, spiritual & Ketu domains', items: ['Astrologers', 'Occult researchers', 'Tantric practitioners', 'Spiritual seekers'] },
      { title: 'Medical & crisis fields', items: ['Surgeons (complex, life-saving procedures)', 'Trauma specialists', 'Emergency medicine'] },
      { title: 'Destruction & rebuilding', items: ['Demolition experts', 'Crisis managers', 'System reform specialists'] },
    ],
    health: {
      issues: ['Intestinal and digestive disorders', 'Nerve-related weakness', 'Sudden injuries or accidents', 'Deep anxiety'],
      rootCause: ['Extreme psychological intensity', 'Constant inner destruction and rebuilding'],
      guidance: ['Grounding practices', 'Stable routine', 'Connection with nature', 'Mind–body balance'],
    },
  },
  // 19 Purva Ashadha
  19: {
    professionGroups: [
      { title: 'Leadership, campaigning & influence', items: ['Political leaders', 'Campaign managers', 'Social movement leaders', 'Motivational speakers'] },
      { title: 'Education & ideological fields', items: ['Professors', 'Trainers', 'Philosophical teachers'] },
      { title: 'Media, promotion & public platforms', items: ['Media personalities', 'Anchors', 'Influencers', 'Public relations experts'] },
      { title: 'Venus & expansion domains', items: ['Lifestyle brands', 'Fashion and beauty industries', 'Event management'] },
    ],
    health: {
      issues: ['Hormonal imbalance', 'Urinary system disorders', 'Water retention', 'Blood pressure fluctuations'],
      rootCause: ['Emotional excess', 'Ego-driven confidence'],
      guidance: ['Humility practices', 'Emotional regulation', 'Balanced hydration', 'Meditation'],
    },
  },
  // 20 Uttara Ashadha
  20: {
    professionGroups: [
      { title: 'Governance, law & authority', items: ['Senior government officers', 'Civil services', 'Constitutional experts', 'Policy makers'] },
      { title: 'Leadership & institution building', items: ['Heads of large organizations', 'Corporate chairpersons', 'Infrastructure project leaders', 'Nation-building roles'] },
      { title: 'Law, ethics & justice', items: ['Judges', 'Legal advisors', 'Compliance authorities'] },
      { title: 'Social & collective roles', items: ['Union leaders', 'International organizations', 'Public trustees'] },
    ],
    health: {
      issues: ['Bone and joint disorders', 'Knee and spine problems', 'Vitamin D deficiency', 'Heart strain from responsibility'],
      rootCause: ['Carrying long-term burdens', 'Rigid lifestyle and mindset'],
      guidance: ['Sun exposure and mobility', 'Flexibility in routine and thought', 'Work–rest balance'],
    },
  },
  // 21 Shravana
  21: {
    professionGroups: [
      { title: 'Education, teaching & knowledge', items: ['Teachers', 'Professors', 'Gurus', 'Scriptural scholars'] },
      { title: 'Communication & media', items: ['Journalists', 'Radio presenters', 'Podcasters', 'News analysts'] },
      { title: 'Advisory & counseling roles', items: ['Counselors', 'Consultants', 'Astrologers', 'Spiritual advisors'] },
      { title: 'Administration & documentation', items: ['Secretaries', 'Archivists', 'Record managers', 'Policy documentation experts'] },
    ],
    health: {
      issues: ['Ear and hearing problems', 'Neck and shoulder stiffness', 'Mental confusion', 'Anxiety from information overload'],
      rootCause: ['Absorbing too much external input', 'Weak personal boundaries'],
      guidance: ['Periods of silence', 'Mental detox', 'Meditation and focus practices'],
    },
  },
  // 22 Dhanishtha
  22: {
    professionGroups: [
      { title: 'Wealth, finance & resource management', items: ['Finance managers', 'Investment advisors', 'Banking professionals', 'Corporate operations heads'] },
      { title: 'Music, rhythm & performance', items: ['Musicians (especially percussionists)', 'Performers', 'Event performers', 'Rhythm-based artists'] },
      { title: 'Leadership, sports & action fields', items: ['Athletes', 'Sports coaches', 'Fitness professionals', 'Defense and paramilitary services'] },
      { title: 'Organization & network management', items: ['Event managers', 'Logistics and supply-chain managers', 'Operations leaders', 'Team coordinators'] },
    ],
    health: {
      issues: ['Muscle strain', 'Injuries due to overexertion', 'High blood pressure', 'Physical exhaustion'],
      rootCause: ['Excess physical drive', 'Insufficient rest'],
      guidance: ['Balanced exercise', 'Adequate recovery time', 'Stress management', 'Listening to bodily limits'],
    },
  },
  // 23 Shatabhisha
  23: {
    professionGroups: [
      { title: 'Medicine, healing & research', items: ['Physicians', 'Surgeons', 'Alternative healers', 'Medical researchers', 'Epidemiologists'] },
      { title: 'Science & technology', items: ['Scientists', 'Biotech professionals', 'Pharmaceutical researchers', 'Data scientists'] },
      { title: 'Rahu & advanced domains', items: ['Medical technology', 'AI and health analytics', 'Cyber research', 'Space and futuristic studies'] },
      { title: 'Independent & advisory roles', items: ['Astrologers', 'Researchers', 'Consultants', 'Analysts'] },
    ],
    health: {
      issues: ['Nervous system disorders', 'Hormonal imbalance', 'Insomnia', 'Depression and anxiety'],
      rootCause: ['Emotional isolation', 'Suppressed feelings', 'Mental over-analysis'],
      guidance: ['Regular social interaction', 'Emotional expression', 'Structured routine', 'Grounding practices'],
    },
  },
  // 24 Purva Bhadrapada
  24: {
    professionGroups: [
      { title: 'Philosophy, ideology & reform', items: ['Philosophers', 'Social reformers', 'Ideological leaders', 'Ethical critics'] },
      { title: 'Teaching, knowledge & Jupiter domains', items: ['Professors', 'Spiritual teachers', 'Religious reformers', 'Scriptural scholars'] },
      { title: 'Radical & high-risk fields', items: ['Investigative journalists', 'War correspondents', 'Activists', 'Revolutionary thinkers'] },
      { title: 'Occult, research & depth', items: ['Astrologers', 'Occult researchers', 'Tantric practitioners', 'Deep research analysts'] },
    ],
    health: {
      issues: ['High blood pressure', 'Severe headaches', 'Nervous tension', 'Insomnia'],
      rootCause: ['Excess mental fire', 'Ideological rigidity', 'Suppressed emotional release'],
      guidance: ['Mental cooling practices', 'Meditation and mantra', 'Reducing extremism in thinking', 'Emotional grounding'],
    },
  },
  // 25 Uttara Bhadrapada
  25: {
    professionGroups: [
      { title: 'Spirituality, service & healing', items: ['Spiritual guides', 'Meditation teachers', 'Yogis', 'Ashram administrators'] },
      { title: 'Care, protection & long-term service', items: ['Social service leaders', 'NGO managers', 'Orphanage or elder-care administrators', 'Hospice workers'] },
      { title: 'Research & behind-the-scenes work', items: ['Long-term researchers', 'Archivists', 'Institutional planners'] },
      { title: 'Saturn & Pisces domains', items: ['Hospital administration', 'Charitable trusts', 'Rehabilitation centers'] },
    ],
    health: {
      issues: ['Joint and knee problems', 'Chronic fatigue', 'Depression', 'Circulatory issues'],
      rootCause: ['Emotional suppression', 'Long-term karmic burdens'],
      guidance: ['Gentle physical movement', 'Emotional sharing', 'Service with self-care balance', 'Structured routine'],
    },
  },
  // 26 Revati
  26: {
    professionGroups: [
      { title: 'Guidance, teaching & mentorship', items: ['Teachers', 'Mentors', 'Coaches', 'Counselors', 'Spiritual guides'] },
      { title: 'Travel, movement & protection', items: ['Travel industry professionals', 'Tour guides', 'Logistics managers', 'Shipping and navigation', 'Aviation support roles'] },
      { title: 'Service, care & compassion-based fields', items: ['Social workers', 'NGO professionals', 'Rehabilitation centers', 'Child care services', 'Elder care services'] },
      { title: 'Mercury & Pisces domains', items: ['Writers', 'Translators', 'Content creators', 'Advisors', 'Communication-based healers'] },
    ],
    health: {
      issues: ['Foot and ankle problems', 'Lymphatic system disorders', 'Fluid retention', 'Emotional burnout', 'Depression due to emotional overload'],
      rootCause: ['Carrying others’ emotional burdens', 'Lack of self-boundaries', 'Excess empathy'],
      guidance: ['Emotional boundaries', 'Grounding practices', 'Regular rest and solitude', 'Self-care alongside service'],
    },
  },
}
