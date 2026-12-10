// Hindi display strings for src/lib/engine/transitAspects.ts

export const TRANSIT_ASPECTS_HI = {
  lagna: 'लग्न',
  grade: {
    2: 'द्वि-गोचर',
    3: 'त्रि-गोचर',
    4: 'चतुर्-गोचर',
  } as Record<number, string>,
  relation: {
    conjunction: 'युति',
    aspect: 'दृष्टि',
  } as const,
  meaning: {
    Lg: 'शरीर, स्वास्थ्य और जीवन की दिशा',
    Su: 'आत्मविश्वास, पिता, अधिकार और काम में पहचान',
    Mo: 'मन, भावनाओं, माता और घरेलू जीवन',
    Ma: 'ऊर्जा, साहस, भाई-बहन और संपत्ति',
    Me: 'सोच, संवाद, पढ़ाई और व्यापार',
    Ju: 'ज्ञान, संतान, गुरु और भाग्य',
    Ve: 'संबंध, विवाह, सुख-सुविधा और धन',
    Sa: 'काम, अनुशासन, दायित्व और दीर्घकालिक योजनाओं',
    Ra: 'महत्वाकांक्षाओं और सांसारिक इच्छाओं',
    Ke: 'विरक्ति, आध्यात्मिक जीवन और पुराने ढर्रों',
  } as Record<string, string>,
  effect: {
    Ju: {
      conjunction: 'यह आपके {meaning} से जुड़े मामलों में वृद्धि, संरक्षण और अच्छी सलाह लाता है।',
      aspect: 'यह आपके {meaning} से जुड़े मामलों को सहारा और आशा देता है।',
    },
    Sa: {
      conjunction: 'यह आपके {meaning} से जुड़े मामलों पर स्थिर दबाव और ज़िम्मेदारी डालता है।',
      aspect: 'यह आपके {meaning} से जुड़े मामलों की परीक्षा लेता है और उनकी गति धीमी करता है।',
    },
    Ra: {
      conjunction: 'यह आपके {meaning} से जुड़े मामलों को बढ़ाता है और अस्थिर करता है।',
      aspect: 'यह आपके {meaning} से जुड़े मामलों में बेचैन महत्वाकांक्षा जगाता है।',
    },
    Ke: {
      conjunction: 'यह आपके {meaning} से जुड़े मामलों में विरक्ति और आत्म-प्रश्न लाता है।',
      aspect: 'यह आपके {meaning} से जुड़े मामलों से आसक्ति ढीली करता है।',
    },
  } as Record<string, Record<'conjunction' | 'aspect', string>>,
  tone: {
    supportive: 'आपके {meaning} से जुड़े मामलों के लिए एक प्रबल, सहायक संकेत।',
    caution: 'आपके {meaning} से जुड़े मामलों के लिए दबाव और बदलाव की भारी अवधि।',
    mixed: 'आपके {meaning} से जुड़े मामलों के लिए एक बड़ा मोड़, जिसमें वृद्धि और दबाव साथ-साथ हैं।',
  },
  multiSummary: '{grade} आपके {target} पर: {lords} एक साथ। {tone}',
  eventOver: '{lord} आपके {target} पर',
  eventAspects: '{lord} की आपके {target} पर दृष्टि',
  detailConjunct: '{lord}, अभी {sign} में, आपके जन्म {target} ({natal}) के ऊपर से गुज़रता है। {effect}',
  detailAspect: '{lord}, अभी {sign} में, आपके जन्म {target} ({natal}) पर दृष्टि डालता है। {effect}',
  summaryActive: 'अभी: {list}।',
  summaryActiveItem: '{grade} आपके {target} पर ({meaning})',
  summaryNow: 'अभी: {list}।',
  summaryNone: 'अभी कोई धीमा ग्रह (गुरु, शनि, राहु या केतु) आपकी कुंडली के मुख्य बिंदुओं को नहीं छू रहा।',
  degree: {
    verbConj: 'की सटीक डिग्री से गुज़रता है',
    verbAspect: 'पर सटीक {ord} दृष्टि डालता है',
    ordAspect: { 3: 'तीसरी', 5: 'पाँचवीं', 7: 'सातवीं', 9: 'नौवीं', 10: 'दसवीं' } as Record<number, string>,
    stage: { first: 'पहला स्पर्श', revisit: 'वक्री पुनरागमन', final: 'अंतिम स्पर्श', single: 'एकमात्र स्पर्श' },
    multi: '{lord} आपके जन्म {target} ({deg}) {verb}, {n} बार: {list}। पूरा स्पर्श {start} से {end} तक चलता है, हर स्पर्श के कुछ दिन आस-पास सबसे प्रबल। {effect}',
    single: '{lord} आपके जन्म {target} ({deg}) {verb}: {list}। {start} से {end} तक 1° के भीतर। {effect}',
  },
  summaryNext: 'अगला संयुक्त संकेत: {date} से आपके {target} पर {grade}।',
} as const
