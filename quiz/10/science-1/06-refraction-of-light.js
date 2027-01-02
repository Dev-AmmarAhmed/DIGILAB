/**
 * DIGILAB Quiz Module
 * Class 10 • Science 1 • Chapter 6: Refraction of Light
 */

export const quiz = {
    id: "quiz_10_refraction_of_light",
    experimentId: "exp_10_refraction_of_light",
    class: 10,
    standard: "10",
    subject: "Science 1",
    chapter: "Refraction of Light",
    title: "Refraction of Light",
    titleUrdu: "روشنی کا انعطاف",
    passingPercent: 60,
    timeLimitSec: 900,
    questions: [
        // ==================== EASY (34 Questions) ====================
        {
            id: "ref_e01",
            difficulty: "easy",
            question: "The bending of light as it passes obliquely from one transparent medium to another is called:",
            questionUrdu: "روشنی کا ایک شفاف واسطے سے دوسرے شفاف واسطے میں ترچھی گزرنے پر مڑ جانا کیا کہلاتا ہے؟",
            options: ["Reflection", "Refraction", "Dispersion", "Diffraction"],
            optionsUrdu: ["انعکاس", "انعطاف", "انتشار", "انکسار"],
            correctIndex: 1,
            explanation: "Refraction is the change in direction of light when it enters another transparent medium obliquely.",
            explanationUrdu: "جب روشنی ترچھی ہو کر دوسرے شفاف واسطے میں جاتی ہے تو اس کی سمت میں تبدیلی انعطاف کہلاتی ہے۔"
        },
        {
            id: "ref_e02",
            difficulty: "easy",
            question: "When light passes from a rarer medium (air) to a denser medium (glass), it bends:",
            questionUrdu: "جب روشنی لطیف واسطے (ہوا) سے کثیف واسطے (شیشے) میں جاتی ہے تو وہ مڑتی ہے:",
            options: ["Away from the normal", "Towards the normal", "Parallel to the surface", "Back into air"],
            optionsUrdu: ["عمود سے دور", "عمود کی طرف", "سطح کے متوازی", "واپس ہوا میں"],
            correctIndex: 1,
            explanation: "Light slows down in a denser medium and bends towards the normal.",
            explanationUrdu: "کثیف واسطے میں روشنی کی رفتار کم ہو جاتی ہے اس لیے وہ عمود کی طرف مڑتی ہے۔"
        },
        {
            id: "ref_e03",
            difficulty: "easy",
            question: "When light travels from a denser medium (water) to a rarer medium (air), it bends:",
            questionUrdu: "جب روشنی کثیف واسطے (پانی) سے لطیف واسطے (ہوا) میں جاتی ہے تو وہ مڑتی ہے:",
            options: ["Towards the normal", "Away from the normal", "Straight without bending", "At 90° always"],
            optionsUrdu: ["عمود کی طرف", "عمود سے دور", "بغیر مڑے سیدھی", "ہمیشہ 90° پر"],
            correctIndex: 1,
            explanation: "Light speeds up when entering a rarer medium and bends away from the normal.",
            explanationUrdu: "لطیف واسطے میں روشنی کی رفتار بڑھنے سے وہ عمود سے دور مڑتی ہے۔"
        },
        {
            id: "ref_e04",
            difficulty: "easy",
            question: "Which law states that sin i / sin r is constant for a given pair of media?",
            questionUrdu: "کون سا قانون کہتا ہے کہ دو واسطوں کے لیے sin i / sin r ایک مستقل قدر ہے؟",
            options: ["Ohm's Law", "Newton's Law", "Snell's Law", "Boyle's Law"],
            optionsUrdu: ["اوہم کا قانون", "نیوٹن کا قانون", "سنیل کا قانون", "بوائل کا قانون"],
            correctIndex: 2,
            explanation: "Snell's Law defines the refractive index as sin i / sin r = constant.",
            explanationUrdu: "سنیل کا قانون انعطاف نما کو sin i / sin r = مستقل کے طور پر بیان کرتا ہے۔"
        },
        {
            id: "ref_e05",
            difficulty: "easy",
            question: "What is the SI unit of refractive index?",
            questionUrdu: "انعطاف نما کی SI اکائی کیا ہے؟",
            options: ["Metre", "Degree", "No unit (dimensionless)", "Radian"],
            optionsUrdu: ["میٹر", "ڈگری", "کوئی اکائی نہیں", "ریڈین"],
            correctIndex: 2,
            explanation: "Refractive index is a ratio of two similar quantities (speeds or sines), so it has no unit.",
            explanationUrdu: "انعطاف نما دو ایک جیسی مقداروں کی نسبت ہے، اس لیے اس کی کوئی اکائی نہیں ہوتی۔"
        },
        {
            id: "ref_e06",
            difficulty: "easy",
            question: "What is the refractive index of air (approximately)?",
            questionUrdu: "ہوا کا تقریباً انعطاف نما کتنا ہوتا ہے؟",
            options: ["1.0003", "1.33", "1.50", "2.42"],
            optionsUrdu: ["1.0003", "1.33", "1.50", "2.42"],
            correctIndex: 0,
            explanation: "According to the Maharashtra State Board textbook, the refractive index of air is 1.0003.",
            explanationUrdu: "مہاراشٹرا اسٹیٹ بورڈ کی کتاب کے مطابق ہوا کا انعطاف نما 1.0003 ہے۔"
        },
        {
            id: "ref_e07",
            difficulty: "easy",
            question: "What is the refractive index of water?",
            questionUrdu: "پانی کا انعطاف نما کتنا ہوتا ہے؟",
            options: ["1.00", "1.33", "1.52", "2.42"],
            optionsUrdu: ["1.00", "1.33", "1.52", "2.42"],
            correctIndex: 1,
            explanation: "The standard refractive index of water is 1.33.",
            explanationUrdu: "پانی کا معیاری انعطاف نما 1.33 ہوتا ہے۔"
        },
        {
            id: "ref_e08",
            difficulty: "easy",
            question: "Which material among the following has the highest refractive index?",
            questionUrdu: "درج ذیل میں سے کس مادے کا انعطاف نما سب سے زیادہ ہے؟",
            options: ["Water", "Ice", "Crown glass", "Diamond"],
            optionsUrdu: ["پانی", "برف", "کراؤن شیشہ", "ہیرا"],
            correctIndex: 3,
            explanation: "Diamond has a very high refractive index of 2.42.",
            explanationUrdu: "ہیرے کا انعطاف نما سب سے زیادہ (2.42) ہوتا ہے۔"
        },
        {
            id: "ref_e09",
            difficulty: "easy",
            question: "What is the speed of light in vacuum (c)?",
            questionUrdu: "خلا میں روشنی کی رفتار (c) کتنی ہے؟",
            options: ["3 × 10⁶ m/s", "3 × 10⁷ m/s", "3 × 10⁸ m/s", "3 × 10⁹ m/s"],
            optionsUrdu: ["3 × 10⁶ m/s", "3 × 10⁷ m/s", "3 × 10⁸ m/s", "3 × 10⁹ m/s"],
            correctIndex: 2,
            explanation: "Light travels in vacuum at approximately 3 × 10⁸ m/s.",
            explanationUrdu: "خلا میں روشنی کی رفتار تقریباً 3 × 10⁸ m/s ہے۔"
        },
        {
            id: "ref_e10",
            difficulty: "easy",
            question: "For light passing through a rectangular glass slab, angle of incidence (i) is equal to:",
            questionUrdu: "مستطیل شیشے کی سلیب سے گزرنے پر زاویہ وقوع (i) کس کے برابر ہوتا ہے؟",
            options: ["Angle of refraction (r)", "Angle of emergence (e)", "90°", "0°"],
            optionsUrdu: ["زاویہ انعطاف (r)", "زاویہ اخراج (e)", "90°", "0°"],
            correctIndex: 1,
            explanation: "Since opposite faces of a glass slab are parallel, i = e.",
            explanationUrdu: "سلیب کی مخالف سطحیں متوازی ہونے کی وجہ سے i = e ہوتا ہے۔"
        },
        {
            id: "ref_e11",
            difficulty: "easy",
            question: "A ray striking a glass slab perpendicularly (i = 0°) has angle of refraction (r) equal to:",
            questionUrdu: "شیشے کی سلیب پر عموداً پڑنے والی شعاع (i = 0°) کا زاویہ انعطاف (r) ہوگا:",
            options: ["0°", "30°", "45°", "90°"],
            optionsUrdu: ["0°", "30°", "45°", "90°"],
            correctIndex: 0,
            explanation: "When i = 0°, light passes straight without bending, so r = 0°.",
            explanationUrdu: "جب i = 0° ہو تو روشنی سیدھی گزر جاتی ہے اور r = 0° ہوتا ہے۔"
        },
        {
            id: "ref_e12",
            difficulty: "easy",
            question: "The incident ray, the refracted ray, and the normal at the point of incidence lie in:",
            questionUrdu: "شعاع وقوع، شعاع منعطف اور نقطہ وقوع پر عمود کہاں واقع ہوتے ہیں؟",
            options: ["Different planes", "The same plane", "Perpendicular planes", "Curved planes"],
            optionsUrdu: ["مختلف مستوی میں", "ایک ہی مستوی میں", "عمودی مستوی میں", "خم دار مستوی میں"],
            correctIndex: 1,
            explanation: "This is the first law of refraction of light.",
            explanationUrdu: "یہ روشنی کے انعطاف کا پہلا قانون ہے۔"
        },
        {
            id: "ref_e13",
            difficulty: "easy",
            question: "The twinkling of stars is caused by:",
            questionUrdu: "ستاروں کے ٹمٹمانے کی وجہ ہے:",
            options: ["Reflection", "Atmospheric refraction", "Shadow formation", "Diffraction"],
            optionsUrdu: ["انعکاس", "فضائی انعطاف", "سایہ بننا", "انکسار"],
            correctIndex: 1,
            explanation: "Changing density of atmospheric air causes continuous refraction of starlight.",
            explanationUrdu: "ہوا کی کثافت میں مسلسل تبدیلی کے سبب ستاروں کی روشنی کا فضائی انعطاف ہوتا ہے۔"
        },
        {
            id: "ref_e14",
            difficulty: "easy",
            question: "The splitting of white light into its component colours is called:",
            questionUrdu: "سفید روشنی کا اپنے اجزائی رنگوں میں بکھر جانا کیا کہلاتا ہے؟",
            options: ["Reflection", "Dispersion of light", "Refraction only", "Absorption"],
            optionsUrdu: ["انعکاس", "روشنی کا انتشار", "صرف انعطاف", "جذب ہونا"],
            correctIndex: 1,
            explanation: "Dispersion separates white light into seven colours (VIBGYOR) through a prism.",
            explanationUrdu: "انتشار کے ذریعے منشور سے سفید روشنی سات رنگوں میں تقسیم ہوتی ہے۔"
        },
        {
            id: "ref_e15",
            difficulty: "easy",
            question: "How many colours are present in the visible spectrum of sunlight?",
            questionUrdu: "سورج کی روشنی کے مرئی طیف میں کتنے رنگ ہوتے ہیں؟",
            options: ["5", "6", "7", "8"],
            optionsUrdu: ["5", "6", "7", "8"],
            correctIndex: 2,
            explanation: "White sunlight consists of 7 colours: Violet, Indigo, Blue, Green, Yellow, Orange, and Red.",
            explanationUrdu: "سفید روشنی میں سات رنگ (بنفشی، نیلا، آسمانی، سبز، پیلا، نارنجی، سرخ) ہوتے ہیں۔"
        },
        {
            id: "ref_e16",
            difficulty: "easy",
            question: "Which colour deviates the LEAST when passing through a glass prism?",
            questionUrdu: "شیشے کے منشور سے گزرتے وقت کون سا رنگ سب سے کم مڑتا ہے؟",
            options: ["Violet", "Blue", "Green", "Red"],
            optionsUrdu: ["بنفشی", "نیلا", "سبز", "سرخ"],
            correctIndex: 3,
            explanation: "Red light has the longest wavelength (~700 nm), so it deviates the least.",
            explanationUrdu: "سرخ رنگ کا طول موج سب سے زیادہ (~700 nm) ہوتا ہے، اس لیے یہ سب سے کم مڑتا ہے۔"
        },
        {
            id: "ref_e17",
            difficulty: "easy",
            question: "Which colour deviates the MOST when passing through a glass prism?",
            questionUrdu: "شیشے کے منشور سے گزرتے وقت کون سا رنگ سب سے زیادہ مڑتا ہے؟",
            options: ["Red", "Yellow", "Orange", "Violet"],
            optionsUrdu: ["سرخ", "پیلا", "نارنجی", "بنفشی"],
            correctIndex: 3,
            explanation: "Violet light has the shortest wavelength (~400 nm), so it bends the most.",
            explanationUrdu: "بنفشی رنگ کا طول موج سب سے کم (~400 nm) ہوتا ہے، اس لیے یہ سب سے زیادہ مڑتا ہے۔"
        },
        {
            id: "ref_e18",
            difficulty: "easy",
            question: "What is the approximate wavelength of red light?",
            questionUrdu: "سرخ روشنی کا تقریباً طول موج کتنا ہوتا ہے؟",
            options: ["400 nm", "500 nm", "600 nm", "700 nm"],
            optionsUrdu: ["400 nm", "500 nm", "600 nm", "700 nm"],
            correctIndex: 3,
            explanation: "The visible spectrum ranges from ~400 nm (violet) to ~700 nm (red).",
            explanationUrdu: "مرئی روشنی کا طول موج تقریباً 400 nm (بنفشی) سے 700 nm (سرخ) تک ہوتا ہے۔"
        },
        {
            id: "ref_e19",
            difficulty: "easy",
            question: "What is the approximate wavelength of violet light?",
            questionUrdu: "بنفشی روشنی کا تقریباً طول موج کتنا ہوتا ہے؟",
            options: ["400 nm", "550 nm", "700 nm", "900 nm"],
            optionsUrdu: ["400 nm", "550 nm", "700 nm", "900 nm"],
            correctIndex: 0,
            explanation: "Violet lies at the shortest wavelength end of the visible spectrum (~400 nm).",
            explanationUrdu: "بنفشی رنگ مرئی طیف کے کم ترین طول موج (~400 nm) والے سرے پر ہوتا ہے۔"
        },
        {
            id: "ref_e20",
            difficulty: "easy",
            question: "In which direction is a rainbow always formed relative to the Sun?",
            questionUrdu: "قوس قزح ہمیشہ سورج کے لحاظ سے کس سمت بنتی ہے؟",
            options: ["Same side as the Sun", "Opposite side to the Sun", "Directly overhead", "Only at noon"],
            optionsUrdu: ["سورج کی ہی سمت", "سورج کے مخالف سمت", "بالکل سر کے اوپر", "صرف دوپہر میں"],
            correctIndex: 1,
            explanation: "A rainbow is always seen in the direction opposite to the Sun.",
            explanationUrdu: "قوس قزح ہمیشہ سورج کے مخالف سمت میں نظر آتی ہے۔"
        },
        {
            id: "ref_e21",
            difficulty: "easy",
            question: "Which natural phenomenon acts like small prisms to form a rainbow?",
            questionUrdu: "قوس قزح بننے میں کون سی چیز چھوٹے منشور کا کام کرتی ہے؟",
            options: ["Dust particles", "Rain water droplets", "Air molecules", "Smoke"],
            optionsUrdu: ["گرد کے ذرات", "بارش کی بوندیں", "ہوا کے سالمات", "دھواں"],
            correctIndex: 1,
            explanation: "Water droplets cause refraction, internal reflection, and dispersion of sunlight.",
            explanationUrdu: "بارش کی بوندیں سورج کی روشنی کا انعطاف، داخلی انعکاس اور انتشار کرتی ہیں۔"
        },
        {
            id: "ref_e22",
            difficulty: "easy",
            question: "The formation of a mirage in a desert is due to:",
            questionUrdu: "صحرا میں سراب کا بننا کس وجہ سے ہوتا ہے؟",
            options: ["Reflection by sand", "Refraction and total internal reflection", "Only dispersion", "Diffraction"],
            optionsUrdu: ["ریت سے انعکاس", "انعطاف اور کلی داخلی انعکاس", "صرف انتشار", "انکسار"],
            correctIndex: 1,
            explanation: "Hot air near the ground is less dense than cooler air above, bending rays upward.",
            explanationUrdu: "زمین کے قریب گرم ہوا ہلکی ہونے سے شعاعیں مڑ کر سراب کا منظر دکھاتی ہیں۔"
        },
        {
            id: "ref_e23",
            difficulty: "easy",
            question: "At the critical angle, the angle of refraction in the rarer medium is:",
            questionUrdu: "زاویہ فاصل پر لطیف واسطے میں زاویہ انعطاف کتنا ہوتا ہے؟",
            options: ["0°", "45°", "60°", "90°"],
            optionsUrdu: ["0°", "45°", "60°", "90°"],
            correctIndex: 3,
            explanation: "At the critical angle (i = i_c), the refracted ray grazes the interface, so r = 90°.",
            explanationUrdu: "زاویہ فاصل پر منعطف شعاع سطح کے ساتھ چلتی ہے اس لیے r = 90° ہوتا ہے۔"
        },
        {
            id: "ref_e24",
            difficulty: "easy",
            question: "Which refractive index is listed for ice in the Class 10 textbook?",
            questionUrdu: "دسویں جماعت کی کتاب میں برف کا انعطاف نما کتنا دیا گیا ہے؟",
            options: ["1.0003", "1.31", "1.52", "1.77"],
            optionsUrdu: ["1.0003", "1.31", "1.52", "1.77"],
            correctIndex: 1,
            explanation: "Ice has a refractive index of 1.31, slightly lower than liquid water (1.33).",
            explanationUrdu: "برف کا انعطاف نما 1.31 ہے جو پانی (1.33) سے تھوڑا کم ہے۔"
        },
        {
            id: "ref_e25",
            difficulty: "easy",
            question: "A pencil partially dipped in water appears bent because of:",
            questionUrdu: "پانی میں آدھی ڈوبی ہوئی پنسل مڑی ہوئی کیوں نظر آتی ہے؟",
            options: ["Reflection", "Refraction of light", "Dispersion", "Polarization"],
            optionsUrdu: ["انعکاس", "روشنی کا انعطاف", "انتشار", "قطبیت"],
            correctIndex: 1,
            explanation: "Light rays from the submerged part bend away from the normal when leaving water into air.",
            explanationUrdu: "پانی میں ڈوبے ہوئے حصے سے آنے والی شعاعیں ہوا میں نکلتے وقت مڑ جاتی ہیں۔"
        },
        {
            id: "ref_e26",
            difficulty: "easy",
            question: "Do planets twinkle like stars?",
            questionUrdu: "کیا سیارے ستاروں کی طرح ٹمٹماتے ہیں؟",
            options: ["Yes, even more", "No, they do not twinkle", "Only during summer", "Only Mars twinkles"],
            optionsUrdu: ["جی ہاں، زیادہ", "نہیں، وہ نہیں ٹمٹماتے", "صرف گرمیوں میں", "صرف مریخ ٹمٹماتا ہے"],
            correctIndex: 1,
            explanation: "Planets are closer and act as extended sources, averaging out twinkling effects.",
            explanationUrdu: "سیارے زمین کے قریب اور بڑے نقطہ ماخذ کی طرح ہوتے ہیں اس لیے ٹمٹماہٹ زائل ہو جاتی ہے۔"
        },
        {
            id: "ref_e27",
            difficulty: "easy",
            question: "What is the band of seven colours obtained on a screen after dispersion called?",
            questionUrdu: "انتشار کے بعد پردے پر حاصل ہونے والی سات رنگوں کی پٹی کو کیا کہتے ہیں؟",
            options: ["Prism", "Spectrum", "Normal", "Mirage"],
            optionsUrdu: ["منشور", "طیف (اسپیکٹرم)", "عمود", "سراب"],
            correctIndex: 1,
            explanation: "The coloured band VIBGYOR formed by dispersion is called a spectrum.",
            explanationUrdu: "سات رنگوں کی پٹی کو طیف (Spectrum) کہتے ہیں۔"
        },
        {
            id: "ref_e28",
            difficulty: "easy",
            question: "What is the refractive index of diamond?",
            questionUrdu: "ہیرے کا انعطاف نما کتنا ہے؟",
            options: ["1.33", "1.52", "1.77", "2.42"],
            optionsUrdu: ["1.33", "1.52", "1.77", "2.42"],
            correctIndex: 3,
            explanation: "Diamond has an absolute refractive index of 2.42.",
            explanationUrdu: "ہیرے کا مطلق انعطاف نما 2.42 ہے۔"
        },
        {
            id: "ref_e29",
            difficulty: "easy",
            question: "What happens to the speed of light when it enters glass from air?",
            questionUrdu: "جب روشنی ہوا سے شیشے میں داخل ہوتی ہے تو اس کی رفتار:",
            options: ["Increases", "Decreases", "Remains the same", "Becomes zero"],
            optionsUrdu: ["بڑھتی ہے", "کم ہو جاتی ہے", "یکساں رہتی ہے", "صفر ہو جاتی ہے"],
            correctIndex: 1,
            explanation: "Glass is optically denser than air, so light travels slower in glass.",
            explanationUrdu: "شیشہ ہوا کے مقابلے کثیف واسطہ ہے، اس لیے اس میں روشنی کی رفتار کم ہو جاتی ہے۔"
        },
        {
            id: "ref_e30",
            difficulty: "easy",
            question: "The formula for absolute refractive index of a medium is:",
            questionUrdu: "کسی واسطے کے مطلق انعطاف نما کا ضابطہ کیا ہے؟",
            options: ["n = v / c", "n = c / v", "n = c × v", "n = c + v"],
            optionsUrdu: ["n = v / c", "n = c / v", "n = c × v", "n = c + v"],
            correctIndex: 1,
            explanation: "Absolute refractive index n = speed of light in vacuum (c) / speed in medium (v).",
            explanationUrdu: "مطلق انعطاف نما خلا میں روشنی کی رفتار (c) اور واسطے میں رفتار (v) کی نسبت ہے۔"
        },
        {
            id: "ref_e31",
            difficulty: "easy",
            question: "If refractive index of medium 2 is higher than medium 1, medium 2 is optically:",
            questionUrdu: "اگر واسطے 2 کا انعطاف نما واسطے 1 سے زیادہ ہو تو واسطہ 2 بصری طور پر ہوتا ہے:",
            options: ["Rarer", "Denser", "Opaque", "Identical"],
            optionsUrdu: ["لطیف", "کثیف", "غیر شفاف", "یکساں"],
            correctIndex: 1,
            explanation: "Higher refractive index indicates a more optically denser medium.",
            explanationUrdu: "زیادہ انعطاف نما والا واسطہ بصری طور پر زیادہ کثیف کہلاتا ہے۔"
        },
        {
            id: "ref_e32",
            difficulty: "easy",
            question: "What causes the Sun to be visible about 2 minutes before actual sunrise?",
            questionUrdu: "سورج کے طلوع ہونے سے تقریباً 2 منٹ پہلے نظر آنے کی وجہ کیا ہے؟",
            options: ["Reflection", "Atmospheric refraction", "Dispersion", "Shadow"],
            optionsUrdu: ["انعکاس", "فضائی انعطاف", "انتشار", "سایہ"],
            correctIndex: 1,
            explanation: "Atmospheric refraction bends sunlight downward towards the observer on Earth.",
            explanationUrdu: "فضائی انعطاف کی وجہ سے سورج کی شعاعیں افق کے نیچے سے مڑ کر آنکھ تک پہنچتی ہیں۔"
        },
        {
            id: "ref_e33",
            difficulty: "easy",
            question: "In the acronym VIBGYOR, the letter 'G' stands for:",
            questionUrdu: "VIBGYOR میں حرف 'G' کس رنگ کے لیے استعمال ہوتا ہے؟",
            options: ["Grey", "Gold", "Green", "Glow"],
            optionsUrdu: ["سرمئی", "سنہرا", "سبز", "چمک"],
            correctIndex: 2,
            explanation: "VIBGYOR stands for Violet, Indigo, Blue, Green, Yellow, Orange, Red.",
            explanationUrdu: "VIBGYOR میں G کا مطلب سبز (Green) ہے۔"
        },
               {
            id: "ref_e34",
            difficulty: "easy",
            question: "What is the perpendicular shift between incident ray's extended path and emergent ray called?",
            questionUrdu: "شعاع وقوع کے سیدھے راستے اور خارج ہونے والی شعاع کے درمیان عمودی ہٹاؤ کو کیا کہتے ہیں؟",
            options: ["Focal length", "Lateral displacement", "Critical angle", "Deviation"],
            optionsUrdu: ["ماسکی طول", "جانبی ہٹاؤ", "زاویہ فاصل", "انحراف"],
            correctIndex: 1,
            explanation: "This perpendicular distance in a glass slab is called lateral displacement.",
            explanationUrdu: "شیشے کی سلیب میں اس عمودی فاصلے کو جانبی ہٹاؤ کہتے ہیں۔"
        },

        // ==================== MODERATE (33 Questions) ====================
        {
            id: "ref_m01",
            difficulty: "moderate",
            question: "If the velocity of light in medium 1 is v₁ and in medium 2 is v₂, what is the refractive index of medium 2 with respect to medium 1 (₂n₁)?",
            questionUrdu: "اگر واسطے 1 میں روشنی کی رفتار v₁ اور واسطے 2 میں v₂ ہو تو واسطے 1 کے لحاظ سے واسطے 2 کا انعطاف نما (₂n₁) کیا ہوگا؟",
            options: ["v₂ / v₁", "v₁ / v₂", "v₁ × v₂", "v₁ - v₂"],
            optionsUrdu: ["v₂ / v₁", "v₁ / v₂", "v₁ × v₂", "v₁ - v₂"],
            correctIndex: 1,
            explanation: "The refractive index of medium 2 with respect to medium 1 is the ratio of the velocity of light in medium 1 to that in medium 2 (v₁ / v₂).",
            explanationUrdu: "واسطے 1 کے لحاظ سے واسطے 2 کا انعطاف نما، واسطے 1 اور واسطے 2 میں روشنی کی رفتار کی نسبت (v₁ / v₂) ہوتی ہے۔"
        },
        {
            id: "ref_m02",
            difficulty: "moderate",
            question: "If the refractive index of glass with respect to air is 3/2, what is the refractive index of air with respect to glass?",
            questionUrdu: "اگر ہوا کے لحاظ سے شیشے کا انعطاف نما 3/2 ہو تو شیشے کے لحاظ سے ہوا کا انعطاف نما کتنا ہوگا؟",
            options: ["3/2", "2/3", "1/3", "1"],
            optionsUrdu: ["3/2", "2/3", "1/3", "1"],
            correctIndex: 1,
            explanation: "By the principle of reversibility of light, ₁n₂ = 1 / ₂n₁. Therefore, air with respect to glass is 1 / (3/2) = 2/3.",
            explanationUrdu: "روشنی کی رجعت کے اصول کے مطابق ₁n₂ = 1 / ₂n₁ ہوتا ہے، اس لیے شیشے کے لحاظ سے ہوا کا انعطاف نما 2/3 ہوگا۔"
        },
        {
            id: "ref_m03",
            difficulty: "moderate",
            question: "Which factor does NOT change when a monochromatic light ray passes from air into water?",
            questionUrdu: "جب یک رنگی روشنی کی شعاع ہوا سے پانی میں داخل ہوتی ہے تو کون سی مقدار تبدیل نہیں ہوتی؟",
            options: ["Speed", "Wavelength", "Frequency", "Direction"],
            optionsUrdu: ["رفتار", "طول موج", "تواتر", "سمت"],
            correctIndex: 2,
            explanation: "Frequency depends only on the light source, so it remains constant during refraction while speed and wavelength change.",
            explanationUrdu: "روشنی کا تواتر صرف ماخذ پر منحصر ہوتا ہے، اس لیے انعطاف کے دوران تواتر نہیں بدلتا جبکہ رفتار اور طول موج بدل جاتے ہیں۔"
        },
        {
            id: "ref_m04",
            difficulty: "moderate",
            question: "On increasing the thickness of a rectangular glass slab, the lateral displacement of an emergent ray:",
            questionUrdu: "مستطیل شیشے کی سلیب کی موٹائی بڑھانے پر خارج ہونے والی شعاع کا جانبی ہٹاؤ:",
            options: ["Decreases", "Increases", "Remains zero", "Reverses direction"],
            optionsUrdu: ["کم ہوتا ہے", "بڑھتا ہے", "صفر رہتا ہے", "سمت الٹ دیتا ہے"],
            correctIndex: 1,
            explanation: "Lateral displacement increases with the thickness of the glass slab, the angle of incidence, and the refractive index of the glass.",
            explanationUrdu: "شیشے کی سلیب کی موٹائی، زاویہ وقوع اور انعطاف نما بڑھنے کے ساتھ جانبی ہٹاؤ بھی بڑھتا ہے۔"
        },
        {
            id: "ref_m05",
            difficulty: "moderate",
            question: "How many times does a light ray undergo refraction while passing completely through a rectangular glass slab?",
            questionUrdu: "مستطیل شیشے کی سلیب سے مکمل طور پر گزرتے وقت روشنی کی شعاع کتنی بار انعطاف کرتی ہے؟",
            options: ["Once", "Twice", "Three times", "Four times"],
            optionsUrdu: ["ایک بار", "دو بار", "تین بار", "چار بار"],
            correctIndex: 1,
            explanation: "Refraction occurs twice: first at the air-to-glass surface and second at the glass-to-air surface.",
            explanationUrdu: "انعطاف دو بار ہوتا ہے: پہلے ہوا سے شیشے کی سطح پر اور پھر شیشے سے ہوا کی سطح پر۔"
        },
        {
            id: "ref_m06",
            difficulty: "moderate",
            question: "The total duration by which the day appears longer due to advanced sunrise and delayed sunset is approximately:",
            questionUrdu: "قبل از وقت طلوع آفتاب اور تاخیر سے غروب آفتاب کی وجہ سے دن تقریباً کتنے منٹ لمبا ہو جاتا ہے؟",
            options: ["1 minute", "2 minutes", "4 minutes", "8 minutes"],
            optionsUrdu: ["1 منٹ", "2 منٹ", "4 منٹ", "8 منٹ"],
            correctIndex: 2,
            explanation: "Due to atmospheric refraction, sunrise appears 2 minutes early and sunset 2 minutes late, adding about 4 minutes in total.",
            explanationUrdu: "فضائی انعطاف کے باعث سورج 2 منٹ پہلے طلوع اور 2 منٹ بعد غروب ہوتا دکھائی دیتا ہے، اس طرح کل 4 منٹ بڑھ جاتے ہیں۔"
        },
        {
            id: "ref_m07",
            difficulty: "moderate",
            question: "Why does the apparent position of a star appear slightly higher than its actual position?",
            questionUrdu: "ستارے کا ظاہری مقام اس کے اصل مقام سے تھوڑا اونچا کیوں نظر آتا ہے؟",
            options: [
                "Air density decreases near Earth's surface",
                "Air density increases towards Earth's surface, bending starlight towards the normal",
                "Light travels in straight lines only in space",
                "Stars undergo total internal reflection in clouds"
            ],
            optionsUrdu: [
                "زمین کی سطح کے قریب ہوا کی کثافت کم ہوتی ہے",
                "زمین کی سطح کی طرف ہوا کی کثافت بڑھنے سے شعاع عمود کی طرف مڑتی ہے",
                "روشنی صرف خلا میں سیدھی چلتی ہے",
                "بادلوں میں ستاروں کا کلی داخلی انعکاس ہوتا ہے"
            ],
            correctIndex: 1,
            explanation: "Atmospheric refractive index increases gradually from space to ground, continuously bending starlight towards the normal.",
            explanationUrdu: "کرہ ہوائی کا انعطاف نما اوپر سے زمین کی طرف بڑھتا جاتا ہے، جس سے ستاروں کی شعاعیں مسلسل عمود کی طرف مڑتی رہتی ہیں۔"
        },
        {
            id: "ref_m08",
            difficulty: "moderate",
            question: "In which order do optical phenomena occur inside a water droplet during the formation of a rainbow?",
            questionUrdu: "قوس قزح بنتے وقت بارش کی بوند کے اندر بصری مظاہر کس ترتیب سے پیش آتے ہیں؟",
            options: [
                "Reflection → Refraction → Dispersion",
                "Refraction & Dispersion → Internal Reflection → Refraction",
                "Internal Reflection → Refraction → Dispersion",
                "Dispersion → Reflection → Reflection"
            ],
            optionsUrdu: [
                "انعکاس ← انعطاف ← انتشار",
                "انعطاف اور انتشار ← داخلی انعکاس ← انعطاف",
                "داخلی انعکاس ← انعطاف ← انتشار",
                "انتشار ← انعکاس ← انعکاس"
            ],
            correctIndex: 1,
            explanation: "Sunlight first refracts and disperses on entering the droplet, undergoes internal reflection at the back surface, and refracts again while exiting.",
            explanationUrdu: "سورج کی روشنی بوند میں داخل ہوتے وقت انعطاف اور انتشار کرتی ہے، پچھلی سطح سے داخلی انعکاس ہوتا ہے اور باہر نکلتے وقت دوبارہ انعطاف کرتی ہے۔"
        },
        {
            id: "ref_m09",
            difficulty: "moderate",
            question: "Which refractive index pair correctly matches kerosene and benzene from the Maharashtra textbook?",
            questionUrdu: "مہاراشٹرا کی درسی کتاب کے مطابق کیروسین اور بینزین کے انعطاف نما کی درست جوڑی کون سی ہے؟",
            options: ["Kerosene: 1.39, Benzene: 1.50", "Kerosene: 1.50, Benzene: 1.39", "Kerosene: 1.33, Benzene: 2.42", "Kerosene: 1.47, Benzene: 1.66"],
            optionsUrdu: ["کیروسین: 1.39، بینزین: 1.50", "کیروسین: 1.50، بینزین: 1.39", "کیروسین: 1.33، بینزین: 2.42", "کیروسین: 1.47، بینزین: 1.66"],
            correctIndex: 0,
            explanation: "According to the Class 10 textbook table, kerosene has n = 1.39 and benzene has n = 1.50.",
            explanationUrdu: "دسویں جماعت کی درسی کتاب کی جدول کے مطابق کیروسین کا انعطاف نما 1.39 اور بینزین کا 1.50 ہے۔"
        },
        {
            id: "ref_m10",
            difficulty: "moderate",
            question: "For which colour of visible light is the refractive index of a glass prism maximum?",
            questionUrdu: "شیشے کے منشور کا انعطاف نما مرئی روشنی کے کس رنگ کے لیے سب سے زیادہ ہوتا ہے؟",
            options: ["Red", "Yellow", "Green", "Violet"],
            optionsUrdu: ["سرخ", "پیلا", "سبز", "بنفشی"],
            correctIndex: 3,
            explanation: "Violet light has the shortest wavelength and lowest speed in glass, so glass has the highest refractive index for violet.",
            explanationUrdu: "بنفشی روشنی کا طول موج سب سے کم اور شیشے میں رفتار کم ترین ہوتی ہے، اس لیے اس کے لیے انعطاف نما سب سے زیادہ ہوتا ہے۔"
        },
        {
            id: "ref_m11",
            difficulty: "moderate",
            question: "In vacuum, how do the speeds of red light and violet light compare?",
            questionUrdu: "خلا میں سرخ روشنی اور بنفشی روشنی کی رفتار کا موازنہ کیا ہے؟",
            options: [
                "Red travels faster than violet",
                "Violet travels faster than red",
                "Both travel at the same speed (c)",
                "Speed depends on prism angle"
            ],
            optionsUrdu: [
                "سرخ روشنی بنفشی سے تیز چلتی ہے",
                "بنفشی روشنی سرخ سے تیز چلتی ہے",
                "دونوں یکساں رفتار (c) سے چلتی ہیں",
                "رفتار منشور کے زاویے پر منحصر ہوتی ہے"
            ],
            correctIndex: 2,
            explanation: "All colours of light travel at the exact same speed (3 × 10⁸ m/s) in vacuum; their speeds differ only in material media.",
            explanationUrdu: "خلا میں تمام رنگوں کی روشنی یکساں رفتار (3 × 10⁸ m/s) سے چلتی ہے؛ مادی واسطوں میں رفتار مختلف ہوتی ہے۔"
        },
        {
            id: "ref_m12",
            difficulty: "moderate",
            question: "During refraction from air into glass, if the angle of incidence i = 45°, which value is possible for the angle of refraction r?",
            questionUrdu: "ہوا سے شیشے میں انعطاف کے دوران اگر زاویہ وقوع i = 45° ہو تو زاویہ انعطاف r کی کون سی قدر ممکن ہے؟",
            options: ["60°", "45°", "28°", "90°"],
            optionsUrdu: ["60°", "45°", "28°", "90°"],
            correctIndex: 2,
            explanation: "Entering a denser medium bends the ray towards the normal, so r must be less than i (r < 45°).",
            explanationUrdu: "کثیف واسطے میں داخل ہونے پر شعاع عمود کی طرف مڑتی ہے، اس لیے r ہمیشہ i سے چھوٹا (r < 45°) ہوگا۔"
        },
        {
            id: "ref_m13",
            difficulty: "moderate",
            question: "When light passes from water (n = 1.33) into diamond (n = 2.42), it will:",
            questionUrdu: "جب روشنی پانی (n = 1.33) سے ہیرے (n = 2.42) میں جائے گی تو وہ:",
            options: [
                "Bend away from the normal and speed up",
                "Bend towards the normal and slow down",
                "Go straight without changing speed",
                "Undergo total internal reflection"
            ],
            optionsUrdu: [
                "عمود سے دور مڑے گی اور رفتار بڑھے گی",
                "عمود کی طرف مڑے گی اور رفتار کم ہوگی",
                "رفتار بدلے بغیر سیدھی جائے گی",
                "کلی داخلی انعکاس کرے گی"
            ],
            correctIndex: 1,
            explanation: "Diamond is optically denser than water (2.42 > 1.33), so light slows down and bends towards the normal.",
            explanationUrdu: "ہیرا پانی سے بصری طور پر کثیف ہے، اس لیے روشنی کی رفتار کم ہوگی اور وہ عمود کی طرف مڑے گی۔"
        },
        {
            id: "ref_m14",
            difficulty: "moderate",
            question: "If a ray passes from medium A into medium B without any bending even when incident obliquely, then:",
            questionUrdu: "اگر ترچھی پڑنے والی شعاع واسطے A سے واسطے B میں بغیر مڑے گزر جائے تو:",
            options: ["n_A > n_B", "n_A < n_B", "n_A = n_B", "n_B = 0"],
            optionsUrdu: ["n_A > n_B", "n_A < n_B", "n_A = n_B", "n_B = 0"],
            correctIndex: 2,
            explanation: "No bending occurs at oblique incidence only when both media have the same refractive index (n_A = n_B).",
            explanationUrdu: "ترچھی شعاع صرف اسی صورت میں نہیں مڑتی جب دونوں واسطوں کا انعطاف نما برابر (n_A = n_B) ہو۔"
        },
        {
            id: "ref_m15",
            difficulty: "moderate",
            question: "Which condition is NOT required for Total Internal Reflection (TIR)?",
            questionUrdu: "کلی داخلی انعکاس (TIR) کے لیے کون سی شرط ضروری نہیں ہے؟",
            options: [
                "Light must travel from denser to rarer medium",
                "Angle of incidence must be greater than critical angle",
                "The second medium must be opaque",
                "i > i_c at the boundary interface"
            ],
            optionsUrdu: [
                "روشنی کو کثیف سے لطیف واسطے میں جانا چاہیے",
                "زاویہ وقوع زاویہ فاصل سے بڑا ہونا چاہیے",
                "دوسرا واسطہ غیر شفاف ہونا چاہیے",
                "سطح پر i > i_c ہونا چاہیے"
            ],
            correctIndex: 2,
            explanation: "TIR occurs at the interface of two transparent media when light goes from denser to rarer with i > i_c.",
            explanationUrdu: "کلی داخلی انعکاس دو شفاف واسطوں کی سرحد پر ہوتا ہے؛ دوسرا واسطہ غیر شفاف ہونا ضروری نہیں۔"
        },
        {
            id: "ref_m16",
            difficulty: "moderate",
            question: "What happens if the angle of incidence inside a denser medium is slightly greater than the critical angle (i > i_c)?",
            questionUrdu: "اگر کثیف واسطے کے اندر زاویہ وقوع زاویہ فاصل سے تھوڑا بڑا ہو جائے (i > i_c) تو کیا ہوگا؟",
            options: [
                "Light emerges normally into air",
                "Light undergoes total internal reflection",
                "Light stops at the boundary",
                "Angle of refraction becomes 0°"
            ],
            optionsUrdu: [
                "روشنی عموداً ہوا میں خارج ہوگی",
                "روشنی کا کلی داخلی انعکاس ہوگا",
                "روشنی سرحد پر رک جائے گی",
                "زاویہ انعطاف 0° ہو جائے گا"
            ],
            correctIndex: 1,
            explanation: "For any angle of incidence greater than the critical angle, 100% of the light reflects back into the denser medium.",
            explanationUrdu: "زاویہ فاصل سے بڑے کسی بھی زاویہ وقوع پر تمام روشنی واپس کثیف واسطے میں منعکس ہو جاتی ہے۔"
        },
        {
            id: "ref_m17",
            difficulty: "moderate",
            question: "The shimmering of objects seen through hot air rising above a campfire or Holi bonfire is caused by:",
            questionUrdu: "آگ یا ہولی کی الاؤ کے اوپر اٹھتی ہوئی گرم ہوا سے دیکھنے پر اشیا کا ہلتا ہوا نظر آنا کس وجہ سے ہے؟",
            options: [
                "Continuous change in refractive index of hot air",
                "Absorption of light by smoke",
                "Dispersion by flame colours",
                "Static reflection on ash particles"
            ],
            optionsUrdu: [
                "گرم ہوا کے انعطاف نما میں مسلسل تبدیلی",
                "دھوئیں کے ذریعے روشنی کا جذب ہونا",
                "شعلے کے رنگوں سے انتشار",
                "راکھ کے ذرات سے انعکاس"
            ],
            correctIndex: 0,
            explanation: "Rising hot air is less dense and turbulent, continuously changing the refractive index and shifting light rays.",
            explanationUrdu: "گرم ہوا ہلکی اور متحرک ہوتی ہے، جس سے اس کا انعطاف نما مسلسل بدلتا ہے اور اشیا ہلتی دکھائی دیتی ہیں۔"
        },
        {
            id: "ref_m18",
            difficulty: "moderate",
            question: "According to the textbook, what is the refractive index of crown glass?",
            questionUrdu: "درسی کتاب کے مطابق کراؤن شیشے کا انعطاف نما کتنا ہے؟",
            options: ["1.33", "1.47", "1.52", "1.66"],
            optionsUrdu: ["1.33", "1.47", "1.52", "1.66"],
            correctIndex: 2,
            explanation: "The Maharashtra Class 10 textbook lists crown glass with refractive index 1.52 and dense flint glass as 1.66.",
            explanationUrdu: "مہاراشٹرا دسویں کی درسی کتاب کے مطابق کراؤن شیشے کا انعطاف نما 1.52 اور ڈینس فلنٹ شیشے کا 1.66 ہے۔"
        },
        {
            id: "ref_m19",
            difficulty: "moderate",
            question: "Which liquid has a refractive index of 1.47 according to the standard Class 10 table?",
            questionUrdu: "دسویں جماعت کی معیاری جدول کے مطابق کس مائع کا انعطاف نما 1.47 ہے؟",
            options: ["Water", "Turpentine oil", "Alcohol", "Carbon disulphide"],
            optionsUrdu: ["پانی", "تارپین کا تیل", "الکحل", "کاربن ڈائی سلفائیڈ"],
            correctIndex: 1,
            explanation: "Water is 1.33, alcohol is 1.36, turpentine oil is 1.47, and carbon disulphide is 1.63.",
            explanationUrdu: "پانی کا 1.33، الکحل کا 1.36، تارپین کے تیل کا 1.47 اور کاربن ڈائی سلفائیڈ کا 1.63 ہے۔"
        },
        {
            id: "ref_m20",
            difficulty: "moderate",
            question: "Which solid pair shares the same refractive index of 1.76 in the Class 10 textbook?",
            questionUrdu: "دسویں جماعت کی کتاب میں کون سے دو ٹھوس مادوں کا انعطاف نما 1.76 ہے؟",
            options: ["Ice and Rock salt", "Ruby and Sapphire", "Crown glass and Diamond", "Fused quartz and Benzene"],
            optionsUrdu: ["برف اور راک سالٹ", "یاقوت اور نیلم", "کراؤن شیشہ اور ہیرا", "فیوزڈ کوارٹز اور بینزین"],
            correctIndex: 1,
            explanation: "Both ruby and sapphire have a refractive index of approximately 1.76.",
            explanationUrdu: "یاقوت (Ruby) اور نیلم (Sapphire) دونوں کا انعطاف نما تقریباً 1.76 ہوتا ہے۔"
        },
        {
            id: "ref_m21",
            difficulty: "moderate",
            question: "Why is a coin placed at the bottom of a water-filled tank seen slightly raised?",
            questionUrdu: "پانی سے بھرے ٹینک کی تہہ میں رکھا ہوا سکہ تھوڑا اوپر اٹھا ہوا کیوں دکھائی دیتا ہے؟",
            options: [
                "Light bends towards the normal going from water to air",
                "Light bends away from the normal going from water to air",
                "The coin floats due to buoyancy",
                "Total internal reflection pushes the image down"
            ],
            optionsUrdu: [
                "پانی سے ہوا میں جاتے وقت روشنی عمود کی طرف مڑتی ہے",
                "پانی سے ہوا میں جاتے وقت روشنی عمود سے دور مڑتی ہے",
                "سکہ اچھال کی وجہ سے تیرتا ہے",
                "کلی داخلی انعکاس تصویر کو نیچے دھکیلتا ہے"
            ],
            correctIndex: 1,
            explanation: "Rays from the coin bend away from the normal as they leave water into air, forming an apparent image higher up.",
            explanationUrdu: "پانی سے ہوا میں نکلتے وقت شعاعیں عمود سے دور مڑتی ہیں، جس سے سکے کا ظاہری عکس اوپر نظر آتا ہے۔"
        },
        {
            id: "ref_m22",
            difficulty: "moderate",
            question: "What is the relationship between refractive index (n) and the critical angle (i_c) for a denser medium with respect to air?",
            questionUrdu: "ہوا کے لحاظ سے کثیف واسطے کے انعطاف نما (n) اور زاویہ فاصل (i_c) کے درمیان کیا تعلق ہے؟",
            options: ["sin i_c = n", "sin i_c = 1 / n", "cos i_c = 1 / n", "tan i_c = n"],
            optionsUrdu: ["sin i_c = n", "sin i_c = 1 / n", "cos i_c = 1 / n", "tan i_c = n"],
            correctIndex: 1,
            explanation: "From Snell's law at r = 90°, n sin i_c = 1 × sin 90° = 1, giving sin i_c = 1 / n.",
            explanationUrdu: "سنیل کے قانون سے جب r = 90° ہو تو n sin i_c = 1 یعنی sin i_c = 1 / n ہوتا ہے۔"
        },
        {
            id: "ref_m23",
            difficulty: "moderate",
            question: "In a glass prism, white light splits into colours because:",
            questionUrdu: "شیشے کے منشور میں سفید روشنی مختلف رنگوں میں کیوں بکھر جاتی ہے؟",
            options: [
                "Glass absorbs red light",
                "Each colour has a different speed and refractive index in glass",
                "The prism is curved on both sides",
                "White light becomes dimmer inside glass"
            ],
            optionsUrdu: [
                "شیشہ سرخ روشنی کو جذب کر لیتا ہے",
                "شیشے میں ہر رنگ کی رفتار اور انعطاف نما مختلف ہوتا ہے",
                "منشور کی دونوں سطحیں خم دار ہوتی ہیں",
                "شیشے کے اندر سفید روشنی مدھم ہو جاتی ہے"
            ],
            correctIndex: 1,
            explanation: "In glass, light of different wavelengths travels at different speeds, causing different angles of deviation.",
            explanationUrdu: "شیشے میں مختلف طول موج کے رنگ مختلف رفتار سے چلتے ہیں، اس لیے ان کا انحراف بھی مختلف ہوتا ہے۔"
        },
        {
            id: "ref_m24",
            difficulty: "moderate",
            question: "Which colour lies exactly in the middle of the visible spectrum VIBGYOR?",
            questionUrdu: "مرئی طیف VIBGYOR کے بالکل درمیان میں کون سا رنگ آتا ہے؟",
            options: ["Blue", "Green", "Yellow", "Indigo"],
            optionsUrdu: ["نیلا", "سبز", "پیلا", "آسمانی"],
            correctIndex: 1,
            explanation: "In Violet, Indigo, Blue, Green, Yellow, Orange, Red, Green is the 4th (middle) colour.",
            explanationUrdu: "سات رنگوں کی ترتیب میں سبز (Green) چوتھا یعنی درمیانی رنگ ہے۔"
        },
        {
            id: "ref_m25",
            difficulty: "moderate",
            question: "When a second inverted identical prism is placed next to the first prism receiving the dispersed spectrum, what emerges?",
            questionUrdu: "جب پہلے منشور سے نکلنے والے طیف کے سامنے دوسرا یکساں منشور الٹا رکھا جائے تو باہر کیا نکلے گا؟",
            options: ["Only red light", "Only violet light", "Recombined white light", "No light emerges"],
            optionsUrdu: [
                "صرف سرخ روشنی",
                "صرف بنفشی روشنی",
                "دوبارہ ملی ہوئی سفید روشنی",
                "کوئی روشنی نہیں نکلے گی"
            ],
            correctIndex: 2,
            explanation: "Newton's inverted prism experiment proves that the second prism recombines the seven colours back into white light.",
            explanationUrdu: "نیوٹن کے تجربے کے مطابق دوسرا الٹا منشور سات رنگوں کو دوبارہ ملا کر سفید روشنی بنا دیتا ہے۔"
        },
        {
            id: "ref_m26",
            difficulty: "moderate",
            question: "In a glass slab experiment, if i = 30° and e is the angle of emergence, what is the value of e?",
            questionUrdu: "شیشے کی سلیب کے تجربے میں اگر زاویہ وقوع i = 30° ہو تو زاویہ اخراج e کتنا ہوگا؟",
            options: ["15°", "30°", "60°", "90°"],
            optionsUrdu: ["15°", "30°", "60°", "90°"],
            correctIndex: 1,
            explanation: "Since the emergent ray is parallel to the incident ray for parallel slab faces, e = i = 30°.",
            explanationUrdu: "سلیب کی متوازی سطحوں کی وجہ سے خارج ہونے والی شعاع، شعاع وقوع کے متوازی ہوتی ہے اس لیے e = i = 30° ہوگا۔"
        },
        {
            id: "ref_m27",
            difficulty: "moderate",
            question: "What is the refractive index of carbon disulphide (CS₂)?",
            questionUrdu: "کاربن ڈائی سلفائیڈ (CS₂) کا انعطاف نما کتنا ہے؟",
            options: ["1.33", "1.50", "1.63", "2.42"],
            optionsUrdu: ["1.33", "1.50", "1.63", "2.42"],
            correctIndex: 2,
            explanation: "Carbon disulphide has one of the highest refractive indices among common liquids, at 1.63.",
            explanationUrdu: "عام مائعات میں کاربن ڈائی سلفائیڈ کا انعطاف نما کافی زیادہ یعنی 1.63 ہوتا ہے۔"
        },
        {
            id: "ref_m28",
            difficulty: "moderate",
            question: "Which medium among the following bends light the LEAST when entered from air at the same angle of incidence?",
            questionUrdu: "ہوا سے یکساں زاویہ وقوع پر داخل ہونے والی روشنی درج ذیل میں سے کس واسطے میں سب سے کم مڑے گی؟",
            options: ["Ice (n = 1.31)", "Water (n = 1.33)", "Crown glass (n = 1.52)", "Dense flint glass (n = 1.66)"],
            optionsUrdu: ["برف (n = 1.31)", "پانی (n = 1.33)", "کراؤن شیشہ (n = 1.52)", "ڈینس فلنٹ شیشہ (n = 1.66)"],
            correctIndex: 0,
            explanation: "The medium with the lowest refractive index (closest to air's 1.0003) causes the least bending.",
            explanationUrdu: "جس واسطے کا انعطاف نما ہوا (1.0003) کے سب سے قریب ہوگا، اس میں روشنی سب سے کم مڑے گی۔"
        },
        {
            id: "ref_m29",
            difficulty: "moderate",
            question: "Why does a mirage make a desert road appear to have a pool of water ahead?",
            questionUrdu: "سراب کی وجہ سے صحرا کی سڑک پر آگے پانی کا تالاب کیوں دکھائی دیتا ہے؟",
            options: [
                "Cool air near the ground reflects sunlight",
                "Hot rare air near the ground causes upward bending of sky light into the observer's eye",
                "Sand melts in summer heat",
                "Atmospheric dispersion colours the road blue"
            ],
            optionsUrdu: [
                "زمین کے قریب ٹھنڈی ہوا روشنی کو منعکس کرتی ہے",
                "زمین کے قریب گرم لطیف ہوا آسمان کی روشنی کو اوپر کی طرف آنکھ کی جانب موڑ دیتی ہے",
                "گرمی سے ریت پگھل جاتی ہے",
                "انتشار کی وجہ سے سڑک نیلی دکھائی دیتی ہے"
            ],
            correctIndex: 1,
            explanation: "Air layers near the hot ground have a lower refractive index than upper cooler layers, bending rays upward so they seem to come from the ground.",
            explanationUrdu: "گرم سطح کے قریب ہوا کی تہہ لطیف ہوتی ہے، جس سے آسمان کی شعاعیں اوپر مڑ کر آنکھ تک پہنچتی ہیں اور پانی کا دھوکا ہوتا ہے۔"
        },
        {
            id: "ref_m30",
            difficulty: "moderate",
            question: "During refraction through a glass prism, the angle between the extended incident ray and the emergent ray is called:",
            questionUrdu: "شیشے کے منشور سے انعطاف کے دوران شعاع وقوع کے سیدھے راستے اور خارج ہونے والی شعاع کے درمیان زاویے کو کیا کہتے ہیں؟",
            options: ["Angle of incidence", "Angle of refraction", "Angle of deviation", "Critical angle"],
            optionsUrdu: ["زاویہ وقوع", "زاویہ انعطاف", "زاویہ انحراف", "زاویہ فاصل"],
            correctIndex: 2,
            explanation: "The total turning of the ray caused by a prism is measured by the angle of deviation (d).",
            explanationUrdu: "منشور کے ذریعے روشنی کی شعاع کے کل مڑاؤ کو زاویہ انحراف (d) کہتے ہیں۔"
        },
        {
            id: "ref_m31",
            difficulty: "moderate",
            question: "A medium has refractive index 1.5. What is the speed of light in this medium? (c = 3 × 10⁸ m/s)",
            questionUrdu: "ایک واسطے کا انعطاف نما 1.5 ہے۔ اس واسطے میں روشنی کی رفتار کتنی ہوگی؟ (c = 3 × 10⁸ m/s)",
            options: ["1.5 × 10⁸ m/s", "2.0 × 10⁸ m/s", "3.0 × 10⁸ m/s", "4.5 × 10⁸ m/s"],
            optionsUrdu: ["1.5 × 10⁸ m/s", "2.0 × 10⁸ m/s", "3.0 × 10⁸ m/s", "4.5 × 10⁸ m/s"],
            correctIndex: 1,
            explanation: "Using v = c / n, v = (3 × 10⁸) / 1.5 = 2.0 × 10⁸ m/s.",
            explanationUrdu: "ضابطہ v = c / n کے مطابق v = (3 × 10⁸) / 1.5 = 2.0 × 10⁸ m/s ہوگا۔"
        },
        {
            id: "ref_m32",
            difficulty: "moderate",
            question: "What is the speed of light in a medium where the refractive index is 2.0? (c = 3 × 10⁸ m/s)",
            questionUrdu: "جس واسطے کا انعطاف نما 2.0 ہو، اس میں روشنی کی رفتار کیا ہوگی؟ (c = 3 × 10⁸ m/s)",
            options: ["1.0 × 10⁸ m/s", "1.5 × 10⁸ m/s", "2.0 × 10⁸ m/s", "6.0 × 10⁸ m/s"],
            optionsUrdu: ["1.0 × 10⁸ m/s", "1.5 × 10⁸ m/s", "2.0 × 10⁸ m/s", "6.0 × 10⁸ m/s"],
            correctIndex: 1,
            explanation: "v = c / n = (3 × 10⁸) / 2.0 = 1.5 × 10⁸ m/s.",
            explanationUrdu: "ضابطہ v = c / n کے مطابق v = (3 × 10⁸) / 2.0 = 1.5 × 10⁸ m/s ہوگا۔"
        },
               {
            id: "ref_m33",
            difficulty: "moderate",
            question: "Which statement is true about partial reflection when light travels from a denser medium to a rarer medium with i < i_c?",
            questionUrdu: "جب روشنی کثیف واسطے سے لطیف واسطے میں i < i_c پر جاتی ہے تو جزوی انعکاس کے متعلق کون سا بیان درست ہے؟",
            options: [
                "No light is reflected at all",
                "Some light is refracted and a small part is reflected back",
                "100% of light is reflected back",
                "All light is absorbed at the surface"
            ],
            optionsUrdu: [
                "بالکل کوئی روشنی منعکس نہیں ہوتی",
                "کچھ روشنی منعطف ہوتی ہے اور ایک چھوٹا حصہ واپس منعکس ہو جاتا ہے",
                "تمام روشنی واپس منعکس ہو جاتی ہے",
                "تمام روشنی سطح پر جذب ہو جاتی ہے"
            ],
            correctIndex: 1,
            explanation: "When i < i_c, most of the light refracts into the rarer medium, while a small portion reflects back (partial reflection).",
            explanationUrdu: "جب i < i_c ہو تو زیادہ تر روشنی منعطف ہو کر باہر نکلتی ہے جبکہ کچھ حصہ واپس منعکس ہو جاتا ہے (جزوی انعکاس)۔"
        },

        // ==================== HARD (33 Questions) ====================
        {
            id: "ref_h01",
            difficulty: "hard",
            question: "If the velocity of light in glass is 2 × 10⁸ m/s and in water is 2.25 × 10⁸ m/s, what is the refractive index of glass with respect to water?",
            questionUrdu: "اگر شیشے میں روشنی کی رفتار 2 × 10⁸ m/s اور پانی میں 2.25 × 10⁸ m/s ہو تو پانی کے لحاظ سے شیشے کا انعطاف نما کتنا ہوگا؟",
            options: ["1.125 (9/8)", "0.889 (8/9)", "1.500 (3/2)", "1.333 (4/3)"],
            optionsUrdu: ["1.125 (9/8)", "0.889 (8/9)", "1.500 (3/2)", "1.333 (4/3)"],
            correctIndex: 0,
            explanation: "Refractive index of glass with respect to water = v_water / v_glass = (2.25 × 10⁸) / (2 × 10⁸) = 1.125 (9/8).",
            explanationUrdu: "پانی کے لحاظ سے شیشے کا انعطاف نما = پانی میں رفتار / شیشے میں رفتار = 2.25 / 2 = 1.125 (9/8) ہے۔"
        },
        {
            id: "ref_h02",
            difficulty: "hard",
            question: "The speed of light in medium A is 1.5 × 10⁸ m/s. If the refractive index of medium B with respect to A is 4/3, what is the speed of light in medium B?",
            questionUrdu: "واسطے A میں روشنی کی رفتار 1.5 × 10⁸ m/s ہے۔ اگر A کے لحاظ سے واسطے B کا انعطاف نما 4/3 ہو تو واسطے B میں روشنی کی رفتار کتنی ہوگی؟",
            options: ["2.0 × 10⁸ m/s", "1.33 × 10⁸ m/s", "1.125 × 10⁸ m/s", "1.0 × 10⁸ m/s"],
            optionsUrdu: ["2.0 × 10⁸ m/s", "1.33 × 10⁸ m/s", "1.125 × 10⁸ m/s", "1.0 × 10⁸ m/s"],
            correctIndex: 2,
            explanation: "Using ᴮnᴬ = v_A / v_B, we get v_B = v_A / (4/3) = (1.5 × 10⁸) × (3/4) = 1.125 × 10⁸ m/s.",
            explanationUrdu: "ضابطہ ᴮnᴬ = v_A / v_B سے v_B = 1.5 × 10⁸ × (3/4) = 1.125 × 10⁸ m/s ہوگا۔"
        },
        {
            id: "ref_h03",
            difficulty: "hard",
            question: "If ₁n₂ = 3/2 and ₂n₃ = 4/3, what is the refractive index of medium 1 with respect to medium 3 (₃n₁)?",
            questionUrdu: "اگر ₁n₂ = 3/2 اور ₂n₃ = 4/3 ہو تو واسطے 3 کے لحاظ سے واسطے 1 کا انعطاف نما (₃n₁) کیا ہوگا؟",
            options: ["2", "1/2 (0.5)", "8/9", "9/8"],
            optionsUrdu: ["2", "1/2 (0.5)", "8/9", "9/8"],
            correctIndex: 1,
            explanation: "₁n₃ = ₁n₂ × ₂n₃ = (3/2) × (4/3) = 2. By reversibility, ₃n₁ = 1 / ₁n₃ = 1/2 (0.5).",
            explanationUrdu: "₁n₃ = (3/2) × (4/3) = 2۔ رجعت کے اصول کے مطابق ₃n₁ = 1 / 2 = 0.5 ہوگا۔"
        },
        {
            id: "ref_h04",
            difficulty: "hard",
            question: "When light travels from water (n = 4/3) into glass (n = 3/2), what is the ratio of its wavelength in glass to its wavelength in water (λ_glass / λ_water)?",
            questionUrdu: "جب روشنی پانی (n = 4/3) سے شیشے (n = 3/2) میں جاتی ہے تو شیشے اور پانی میں اس کے طول موج کی نسبت (λ_glass / λ_water) کیا ہوگی؟",
            options: ["8 / 9", "9 / 8", "2 / 3", "3 / 2"],
            optionsUrdu: ["8 / 9", "9 / 8", "2 / 3", "3 / 2"],
            correctIndex: 0,
            explanation: "Since frequency stays constant, λ_glass / λ_water = v_glass / v_water = n_water / n_glass = (4/3) / (3/2) = 8/9.",
            explanationUrdu: "تواتر یکساں رہنے کی وجہ سے λ_glass / λ_water = n_water / n_glass = (4/3) / (3/2) = 8/9 ہے۔"
        },
        {
            id: "ref_h05",
            difficulty: "hard",
            question: "Taking the absolute refractive index of diamond as 2.4 and c = 3 × 10⁸ m/s, calculate the speed of light inside diamond.",
            questionUrdu: "اگر ہیرے کا مطلق انعطاف نما 2.4 اور c = 3 × 10⁸ m/s ہو تو ہیرے کے اندر روشنی کی رفتار کتنی ہوگی؟",
            options: ["1.50 × 10⁸ m/s", "1.25 × 10⁸ m/s", "2.40 × 10⁸ m/s", "0.80 × 10⁸ m/s"],
            optionsUrdu: ["1.50 × 10⁸ m/s", "1.25 × 10⁸ m/s", "2.40 × 10⁸ m/s", "0.80 × 10⁸ m/s"],
            correctIndex: 1,
            explanation: "v = c / n = (3 × 10⁸) / 2.4 = 1.25 × 10⁸ m/s.",
            explanationUrdu: "ضابطہ v = c / n کے مطابق v = (3 × 10⁸) / 2.4 = 1.25 × 10⁸ m/s ہوگا۔"
        },
        {
            id: "ref_h06",
            difficulty: "hard",
            question: "A light ray enters a transparent medium from air at an angle of incidence of 45° and refracts at 30°. What is the refractive index of the medium?",
            questionUrdu: "روشنی کی ایک شعاع ہوا سے شفاف واسطے میں 45° کے زاویہ وقوع پر داخل ہو کر 30° پر منعطف ہوتی ہے۔ اس واسطے کا انعطاف نما کیا ہوگا؟",
            options: ["0.707", "1.224", "1.414 (√2)", "1.732 (√3)"],
            optionsUrdu: ["0.707", "1.224", "1.414 (√2)", "1.732 (√3)"],
            correctIndex: 2,
            explanation: "By Snell's Law, n = sin 45° / sin 30° = (1/√2) / (1/2) = √2 ≈ 1.414.",
            explanationUrdu: "سنیل کے قانون سے n = sin 45° / sin 30° = √2 ≈ 1.414 ہے۔"
        },
        {
            id: "ref_h07",
            difficulty: "hard",
            question: "For a glass-air interface, the critical angle is approximately 42°. What happens to a ray traveling inside glass striking the air boundary at i = 45°?",
            questionUrdu: "شیشے اور ہوا کی سطح کے لیے زاویہ فاصل تقریباً 42° ہے۔ شیشے کے اندر سے 45° پر پڑنے والی شعاع کا کیا ہوگا؟",
            options: [
                "It refracts into air at 45°",
                "It grazes along the boundary at 90°",
                "It bends towards the normal inside air",
                "It undergoes total internal reflection at 45°"
            ],
            optionsUrdu: [
                "وہ 45° پر ہوا میں منعطف ہوگی",
                "وہ 90° پر سطح کے ساتھ ساتھ چلے گی",
                "وہ ہوا میں عمود کی طرف مڑے گی",
                "وہ 45° پر کلی داخلی انعکاس کرے گی"
            ],
            correctIndex: 3,
            explanation: "Because i (45°) > i_c (42°), Total Internal Reflection occurs and the ray reflects back inside glass at angle r = 45°.",
            explanationUrdu: "چونکہ زاویہ وقوع (45°) زاویہ فاصل (42°) سے بڑا ہے، اس لیے شعاع 45° پر واپس شیشے میں کلی داخلی انعکاس کرے گی۔"
        },
        {
            id: "ref_h08",
            difficulty: "hard",
            question: "A light ray travels from medium 1 (n₁ = 1.5) towards medium 2 (n₂ = 1.2). What is the value of sin i_c for Total Internal Reflection at this boundary?",
            questionUrdu: "روشنی کی شعاع واسطے 1 (n₁ = 1.5) سے واسطے 2 (n₂ = 1.2) کی طرف جاتی ہے۔ اس سطح پر کلی داخلی انعکاس کے لیے sin i_c کی قدر کیا ہوگی؟",
            options: ["1.25", "0.80", "0.60", "0.50"],
            optionsUrdu: ["1.25", "0.80", "0.60", "0.50"],
            correctIndex: 1,
            explanation: "For two media, sin i_c = n_rarer / n_denser = 1.2 / 1.5 = 0.80.",
            explanationUrdu: "دو واسطوں کے لیے sin i_c = لطیف واسطے کا انعطاف نما / کثیف واسطے کا انعطاف نما = 1.2 / 1.5 = 0.80 ہے۔"
        },
        {
            id: "ref_h09",
            difficulty: "hard",
            question: "Which of the following interfaces has the SMALLEST critical angle?",
            questionUrdu: "درج ذیل میں سے کس سطح کے لیے زاویہ فاصل سب سے کم ہوگا؟",
            options: ["Water to air", "Crown glass to air", "Dense flint glass to air", "Diamond to air"],
            optionsUrdu: ["پانی سے ہوا", "کراؤن شیشے سے ہوا", "ڈینس فلنٹ شیشے سے ہوا", "ہیرے سے ہوا"],
            correctIndex: 3,
            explanation: "Since sin i_c = 1 / n, the medium with the highest refractive index (diamond, n = 2.42) has the smallest critical angle (~24.4°).",
            explanationUrdu: "چونکہ sin i_c = 1 / n ہے، اس لیے سب سے زیادہ انعطاف نما والے مادے یعنی ہیرے (2.42) کا زاویہ فاصل سب سے کم (~24.4°) ہوتا ہے۔"
        },
        {
            id: "ref_h10",
            difficulty: "hard",
            question: "If the thickness of a rectangular glass slab is doubled while keeping angle of incidence (i) and refractive index constant, what happens to the angle of emergence (e) and lateral displacement (d)?",
            questionUrdu: "اگر زاویہ وقوع (i) اور انعطاف نما یکساں رکھتے ہوئے مستطیل شیشے کی سلیب کی موٹائی دگنی کر دی جائے تو زاویہ اخراج (e) اور جانبی ہٹاؤ (d) پر کیا اثر پڑے گا؟",
            options: [
                "e remains unchanged, d doubles",
                "Both e and d double",
                "e doubles, d remains unchanged",
                "Both remain unchanged"
            ],
            optionsUrdu: [
                "e یکساں رہے گا اور d دگنا ہو جائے گا",
                "e اور d دونوں دگنے ہوں گے",
                "e دگنا ہوگا اور d یکساں رہے گا",
                "دونوں یکساں رہیں گے"
            ],
            correctIndex: 0,
            explanation: "Emergent angle e always equals incident angle i regardless of thickness, whereas lateral displacement d is directly proportional to slab thickness.",
            explanationUrdu: "زاویہ اخراج e ہمیشہ i کے برابر رہتا ہے، جبکہ جانبی ہٹاؤ d سلیب کی موٹائی کے راست متناسب ہوتا ہے اس لیے وہ دگنا ہو جائے گا۔"
        },
        {
            id: "ref_h11",
            difficulty: "hard",
            question: "A monochromatic ray enters an equilateral glass prism (A = 60°) perpendicularly at its first face (i₁ = 0°). What is its angle of incidence at the second face inside the prism?",
            questionUrdu: "ایک یک رنگی شعاع مساوی الاضلاع شیشے کے منشور (A = 60°) کی پہلی سطح پر عموداً داخل ہوتی ہے (i₁ = 0°)۔ منشور کے اندر دوسری سطح پر اس کا زاویہ وقوع کیا ہوگا؟",
            options: ["0°", "30°", "60°", "90°"],
            optionsUrdu: ["0°", "30°", "60°", "90°"],
            correctIndex: 2,
            explanation: "Since i₁ = 0°, r₁ = 0°. Using prism relation r₁ + r₂ = A, we get r₂ = 60° - 0° = 60°.",
            explanationUrdu: "چونکہ i₁ = 0° ہے اس لیے r₁ = 0° ہوگا۔ ضابطہ r₁ + r₂ = A کے مطابق r₂ = 60° - 0° = 60° ہوگا۔"
        },
        {
            id: "ref_h12",
            difficulty: "hard",
            question: "A ray passes symmetrically through an equilateral prism (A = 60°) such that i = e = 45°. What is the angle of deviation (d)?",
            questionUrdu: "ایک شعاع مساوی الاضلاع منشور (A = 60°) سے متوازن طور پر اس طرح گزرتی ہے کہ i = e = 45°۔ زاویہ انحراف (d) کتنا ہوگا؟",
            options: ["15°", "30°", "45°", "60°"],
            optionsUrdu: ["15°", "30°", "45°", "60°"],
            correctIndex: 1,
            explanation: "Using the prism deviation relation d = i + e - A = 45° + 45° - 60° = 30°.",
            explanationUrdu: "منشور کے ضابطہ d = i + e - A کے مطابق d = 45° + 45° - 60° = 30° ہوگا۔"
        },
        {
            id: "ref_h13",
            difficulty: "hard",
            question: "A light wave has a wavelength of 600 nm in air. What is its wavelength inside glass of refractive index 1.5?",
            questionUrdu: "ہوا میں روشنی کی ایک لہر کا طول موج 600 nm ہے۔ 1.5 انعطاف نما والے شیشے کے اندر اس کا طول موج کیا ہوگا؟",
            options: ["400 nm", "450 nm", "600 nm", "900 nm"],
            optionsUrdu: ["400 nm", "450 nm", "600 nm", "900 nm"],
            correctIndex: 0,
            explanation: "Wavelength in a medium is λ_medium = λ_air / n = 600 nm / 1.5 = 400 nm.",
            explanationUrdu: "واسطے میں طول موج λ_medium = λ_air / n = 600 / 1.5 = 400 nm ہوگا۔"
        },
        {
            id: "ref_h14",
            difficulty: "hard",
            question: "Why does the Sun appear slightly oval (flattened vertically) when it is right on the horizon at sunrise and sunset?",
            questionUrdu: "طلوع اور غروب آفتاب کے وقت افق پر سورج تھوڑا بیضوی (چپٹا) کیوں نظر آتا ہے؟",
            options: [
                "Dispersion separates the red edge of the Sun",
                "Earth's gravitational pull bends sunlight",
                "Rays from the lower edge refract more than rays from the upper edge",
                "Total internal reflection cuts off the bottom half"
            ],
            optionsUrdu: [
                "انتشار سورج کے سرخ کنارے کو الگ کرتا ہے",
                "زمین کی کشش ثقل روشنی کو موڑتی ہے",
                "نچلے کنارے سے آنے والی شعاعیں اوپری کنارے کے مقابلے زیادہ منعطف ہوتی ہیں",
                "کلی داخلی انعکاس نچلا حصہ کاٹ دیتا ہے"
            ],
            correctIndex: 2,
            explanation: "The lower edge of the Sun passes through denser lower atmospheric layers and bends upward slightly more than the upper edge, making the disc look flattened.",
            explanationUrdu: "سورج کے نچلے کنارے کی شعاعیں زیادہ کثیف ہوا سے گزر کر اوپر کی طرف نسبتاً زیادہ مڑتی ہیں، جس سے سورج تھوڑا چپٹا لگتا ہے۔"
        },
        {
            id: "ref_h15",
            difficulty: "hard",
            question: "If Earth had NO atmosphere at all, what two optical effects would occur?",
            questionUrdu: "اگر زمین کے گرد بالکل کرہ ہوائی نہ ہوتا تو کون سے دو بصری اثرات ظاہر ہوتے؟",
            options: [
                "Daylight would be 4 minutes longer and stars would twinkle more",
                "Daylight would be ~4 minutes shorter and stars would stop twinkling",
                "No change in daylight and stars would disappear",
                "Stars would appear much higher than their true positions"
            ],
            optionsUrdu: [
                "دن 4 منٹ لمبا ہوتا اور ستارے زیادہ ٹمٹماتے",
                "دن تقریباً 4 منٹ چھوٹا ہوتا اور ستارے ٹمٹمانا بند کر دیتے",
                "دن کے دورانیے میں کوئی فرق نہ پڑتا",
                "ستارے اپنے اصل مقام سے بہت اونچے نظر آتے"
            ],
            correctIndex: 1,
            explanation: "Without atmospheric refraction, there would be no early sunrise or delayed sunset (~4 min shorter day) and no twinkling of stars.",
            explanationUrdu: "فضائی انعطاف نہ ہونے کی وجہ سے قبل از وقت طلوع یا تاخیر سے غروب نہ ہوتا اور ستارے نہیں ٹمٹماتے۔"
        },
        {
            id: "ref_h16",
            difficulty: "hard",
            question: "A diver underwater looks upward at the water-air boundary (n = 4/3). At what maximum angle from the vertical can rays from the sky enter the diver's eyes?",
            questionUrdu: "پانی (n = 4/3) کے اندر موجود غوطہ خور اوپر کی طرف دیکھتا ہے۔ آسمان کی روشنی عمود سے زیادہ سے زیادہ کتنے زاویے پر اس کی آنکھ تک پہنچ سکتی ہے؟",
            options: ["30°", "42°", "48.6° (sin⁻¹ 3/4)", "90°"],
            optionsUrdu: ["30°", "42°", "48.6° (sin⁻¹ 3/4)", "90°"],
            correctIndex: 2,
            explanation: "Sky light refracting into water is confined to a cone of half-angle equal to the critical angle: sin i_c = 1 / (4/3) = 3/4 ≈ 48.6°.",
            explanationUrdu: "ہوا سے پانی میں آنے والی تمام شعاعیں زاویہ فاصل کے مخروط کے اندر ہوتی ہیں: sin i_c = 3/4 ≈ 48.6°۔"
        },
        {
            id: "ref_h17",
            difficulty: "hard",
            question: "Optical fibres transmit high-speed internet signals over long distances using:",
            questionUrdu: "آپٹیکل فائبر تیز رفتار سگنل طویل فاصلوں تک کس اصول کی بنا پر منتقل کرتے ہیں؟",
            options: [
                "Repeated Total Internal Reflection in a high-index core",
                "Dispersion of white light inside a prism tube",
                "Atmospheric refraction through hollow tubes",
                "Partial reflection from a black outer coating"
            ],
            optionsUrdu: [
                "زیادہ انعطاف نما والے کور میں بار بار کلی داخلی انعکاس",
                "منشور نلی میں سفید روشنی کا انتشار",
                "کھوکھلی نلیوں میں فضائی انعطاف",
                "کالے غلاف سے جزوی انعکاس"
            ],
            correctIndex: 0,
            explanation: "Optical fibres trap light inside a denser core surrounded by a lower-index cladding using repeated Total Internal Reflection.",
            explanationUrdu: "آپٹیکل فائبر میں روشنی کثیف کور اور لطیف کلیڈنگ کے درمیان بار بار کلی داخلی انعکاس کے ذریعے آگے بڑھتی ہے۔"
        },
        {
            id: "ref_h18",
            difficulty: "hard",
            question: "What would happen in an optical fibre if the outer cladding accidentally had a HIGHER refractive index than the inner core?",
            questionUrdu: "اگر آپٹیکل فائبر میں بیرونی کلیڈنگ کا انعطاف نما غلطی سے اندرونی کور سے زیادہ ہو جائے تو کیا ہوگا؟",
            options: [
                "Signal speed would double",
                "Total internal reflection would become stronger",
                "Light would travel backward",
                "TIR would fail and light would leak out into the cladding"
            ],
            optionsUrdu: [
                "سگنل کی رفتار دگنی ہو جائے گی",
                "کلی داخلی انعکاس مزید مضبوط ہوگا",
                "روشنی الٹی سمت سفر کرے گی",
                "کلی داخلی انعکاس ناکام ہو جائے گا اور روشنی باہر نکل جائے گی"
            ],
            correctIndex: 3,
            explanation: "TIR requires light to strike a rarer medium (n_core > n_cladding). If n_cladding > n_core, light simply refracts into the cladding and escapes.",
            explanationUrdu: "کلی داخلی انعکاس کے لیے کور کا انعطاف نما کلیڈنگ سے زیادہ ہونا ضروری ہے، ورنہ روشنی کلیڈنگ میں منعطف ہو کر ضائع ہو جائے گی۔"
        },
        {
            id: "ref_h19",
            difficulty: "hard",
            question: "If a light ray enters a given medium from air and the angle of incidence (i) is gradually increased from 15° to 75°, what happens to the ratio sin i / sin r?",
            questionUrdu: "اگر ہوا سے کسی دیے گئے واسطے میں داخل ہونے والی شعاع کا زاویہ وقوع (i) 15° سے بڑھا کر 75° کر دیا جائے تو sin i / sin r کی نسبت کیا ہوگی؟",
            options: ["Increases steadily", "Decreases steadily", "Remains constant", "Becomes zero at 75°"],
            optionsUrdu: ["مسلسل بڑھتی ہے", "مسلسل کم ہوتی ہے", "مستقل رہتی ہے", "75° پر صفر ہو جاتی ہے"],
            correctIndex: 2,
            explanation: "By Snell's Law, the ratio sin i / sin r is a constant equal to the refractive index of the medium for a given wavelength.",
            explanationUrdu: "سنیل کے قانون کے مطابق کسی دیے گئے واسطے کے لیے sin i / sin r کی نسبت ہمیشہ مستقل رہتی ہے۔"
        },
        {
            id: "ref_h20",
            difficulty: "hard",
            question: "A coin rests at the bottom of a vessel containing water (n = 4/3) to a real depth of 40 cm. When viewed nearly normally from air, what is its apparent depth?",
            questionUrdu: "ایک برتن میں 40 cm کی اصل گہرائی پر پانی (n = 4/3) میں ایک سکہ رکھا ہے۔ اوپر سے عموداً دیکھنے پر اس کی ظاہری گہرائی کیا ہوگی؟",
            options: ["20 cm", "30 cm", "40 cm", "53.3 cm"],
            optionsUrdu: ["20 cm", "30 cm", "40 cm", "53.3 cm"],
            correctIndex: 1,
            explanation: "Apparent depth = Real depth / n = 40 / (4/3) = 40 × (3/4) = 30 cm.",
            explanationUrdu: "ظاہری گہرائی = اصل گہرائی / n = 40 / (4/3) = 30 cm ہے۔"
        },
        {
            id: "ref_h21",
            difficulty: "hard",
            question: "A tank filled with a transparent liquid of refractive index 1.6 appears to be 1.5 m deep from above. What is the actual depth of the tank?",
            questionUrdu: "1.6 انعطاف نما والے شفاف مائع سے بھرا ہوا ٹینک اوپر سے 1.5 m گہرا نظر آتا ہے۔ ٹینک کی اصل گہرائی کتنی ہوگی؟",
            options: ["0.94 m", "1.60 m", "2.40 m", "3.10 m"],
            optionsUrdu: ["0.94 m", "1.60 m", "2.40 m", "3.10 m"],
            correctIndex: 2,
            explanation: "Real depth = Apparent depth × n = 1.5 × 1.6 = 2.40 m.",
            explanationUrdu: "اصل گہرائی = ظاہری گہرائی × n = 1.5 × 1.6 = 2.40 m ہے۔"
        },
        {
            id: "ref_h22",
            difficulty: "hard",
            question: "A ray bends AWAY from the normal when going from liquid X to liquid Y, and bends TOWARDS the normal when going from liquid Y to liquid Z. Which conclusion is definitely true?",
            questionUrdu: "ایک شعاع مائع X سے Y میں جانے پر عمود سے دور اور Y سے Z میں جانے پر عمود کی طرف مڑتی ہے۔ کون سا نتیجہ یقینی طور پر درست ہے؟",
            options: [
                "n_Y < n_X and n_Y < n_Z (Y is optically rarest)",
                "n_X < n_Y < n_Z",
                "n_Z < n_Y < n_X",
                "n_Y > n_X and n_Y > n_Z (Y is optically densest)"
            ],
            optionsUrdu: [
                "n_Y < n_X اور n_Y < n_Z (Y سب سے لطیف ہے)",
                "n_X < n_Y < n_Z",
                "n_Z < n_Y < n_X",
                "n_Y > n_X اور n_Y > n_Z (Y سب سے کثیف ہے)"
            ],
            correctIndex: 0,
            explanation: "Bending away from normal (X→Y) means Y is rarer than X (n_Y < n_X). Bending towards normal (Y→Z) means Z is denser than Y (n_Y < n_Z).",
            explanationUrdu: "عمود سے دور مڑنا ظاہر کرتا ہے کہ Y واسطے X سے لطیف ہے، اور عمود کی طرف مڑنا ظاہر کرتا ہے کہ Z واسطے Y سے کثیف ہے؛ لہٰذا Y سب سے لطیف ہے۔"
        },
        {
            id: "ref_h23",
            difficulty: "hard",
            question: "When a narrow beam of white light passes through a hollow thin-walled glass prism filled with air, what appears on the screen?",
            questionUrdu: "جب سفید روشنی کی باریک شعاع ہوا سے بھرے ہوئے کھوکھلے منشور سے گزاری جائے تو پردے پر کیا نظر آئے گا؟",
            options: [
                "A wide seven-colour spectrum",
                "A white beam with no dispersion or significant deviation",
                "Only red and violet bands",
                "Complete absorption of light"
            ],
            optionsUrdu: [
                "سات رنگوں کا چوڑا طیف",
                "بغیر انتشار اور نمایاں انحراف کے سفید روشنی",
                "صرف سرخ اور بنفشی پٹیاں",
                "روشنی کا مکمل انجذاب"
            ],
            correctIndex: 1,
            explanation: "Since air is both inside and outside the hollow prism, no effective refraction or dispersion takes place.",
            explanationUrdu: "چونکہ کھوکھلے منشور کے اندر اور باہر دونوں طرف ہوا ہے، اس لیے کوئی انعطاف یا انتشار نہیں ہوتا۔"
        },
        {
            id: "ref_h24",
            difficulty: "hard",
            question: "If a solid glass prism is completely immersed in a transparent liquid having the exact same refractive index as the glass, a ray of light entering the prism will:",
            questionUrdu: "اگر شیشے کے ٹھوس منشور کو بالکل اسی انعطاف نما والے شفاف مائع میں ڈبو دیا جائے تو منشور میں داخل ہونے والی شعاع:",
            options: [
                "Disperse into 14 colours",
                "Reflect completely from the first face",
                "Bend towards the apex",
                "Pass straight without deviation or dispersion"
            ],
            optionsUrdu: [
                "14 رنگوں میں پھیل جائے گی",
                "پہلی سطح سے مکمل منعکس ہو جائے گی",
                "منشور کی چوٹی کی طرف مڑے گی",
                "بغیر انحراف اور انتشار کے سیدھی گزر جائے گی"
            ],
            correctIndex: 3,
            explanation: "When n_prism = n_liquid, the optical boundary effectively vanishes, so light travels undeviated and undispersed.",
            explanationUrdu: "جب منشور اور مائع کا انعطاف نما برابر ہو جائے تو بصری سرحد ختم ہو جاتی ہے اور روشنی بغیر مڑے سیدھی نکل جاتی ہے۔"
        },
        {
            id: "ref_h25",
            difficulty: "hard",
            question: "In a primary rainbow seen in the sky, why is red located on the outer edge and violet on the inner edge?",
            questionUrdu: "آسمان میں بننے والی بنیادی قوس قزح میں سرخ رنگ بیرونی کنارے پر اور بنفشی رنگ اندرونی کنارے پر کیوں ہوتا ہے؟",
            options: [
                "Violet droplets float higher than red droplets",
                "Red light deviates less inside droplets and emerges at a larger angle (~42°) than violet (~40°)",
                "Clouds absorb green light preferentially",
                "Red light travels slower inside water than violet"
            ],
            optionsUrdu: [
                "بنفشی بوندیں سرخ بوندوں سے اوپر تیرتی ہیں",
                "سرخ روشنی کم منحرف ہوتی ہے اور بنفشی (~40°) کے مقابلے بڑے زاویے (~42°) پر نکلتی ہے",
                "بادل سبز روشنی کو جذب کرتے ہیں",
                "پانی میں سرخ روشنی بنفشی سے سست چلتی ہے"
            ],
            correctIndex: 1,
            explanation: "Red rays from higher droplets reach the observer at ~42° while violet rays from lower droplets reach at ~40°.",
            explanationUrdu: "اونچائی کی بوندوں سے سرخ شعاعیں تقریباً 42° پر اور نیچے کی بوندوں سے بنفشی شعاعیں تقریباً 40° پر آنکھ تک پہنچتی ہیں۔"
        },
        {
            id: "ref_h26",
            difficulty: "hard",
            question: "Which statement accurately compares the absolute refractive index (n) of any transparent material medium with vacuum?",
            questionUrdu: "کسی بھی شفاف مادی واسطے کے مطلق انعطاف نما (n) کا خلا کے لحاظ سے کون سا بیان درست ہے؟",
            options: [
                "It is always greater than 1 (only vacuum has n = 1)",
                "It can be less than 1 for gases",
                "It equals 0 for completely clear water",
                "It increases with temperature in all liquids"
            ],
            optionsUrdu: [
                "یہ ہمیشہ 1 سے بڑا ہوتا ہے (صرف خلا کا n = 1 ہے)",
                "گیسوں کے لیے یہ 1 سے کم ہو سکتا ہے",
                "صاف پانی کے لیے یہ 0 ہوتا ہے",
                "تمام مائعات میں درجہ حرارت بڑھنے سے یہ بڑھتا ہے"
            ],
            correctIndex: 0,
            explanation: "No material medium allows light to travel faster than in vacuum (c > v), so n = c / v is always strictly greater than 1.",
            explanationUrdu: "کسی بھی مادی واسطے میں روشنی کی رفتار خلا سے کم ہوتی ہے (c > v)، اس لیے مطلق انعطاف نما ہمیشہ 1 سے زیادہ ہوتا ہے۔"
        },
        {
            id: "ref_h27",
            difficulty: "hard",
            question: "Two transparent media P and Q have refractive indices 1.4 and 2.1 respectively. What is the ratio of the speed of light in P to the speed of light in Q (v_P / v_Q)?",
            questionUrdu: "دو شفاف واسطوں P اور Q کے انعطاف نما بالترتیب 1.4 اور 2.1 ہیں۔ P اور Q میں روشنی کی رفتار کی نسبت (v_P / v_Q) کیا ہوگی؟",
            options: ["2 / 3 (0.67)", "1.0", "3 / 2 (1.50)", "2.1"],
            optionsUrdu: ["2 / 3 (0.67)", "1.0", "3 / 2 (1.50)", "2.1"],
            correctIndex: 2,
            explanation: "Speed is inversely proportional to refractive index: v_P / v_Q = n_Q / n_P = 2.1 / 1.4 = 3/2 = 1.50.",
            explanationUrdu: "روشنی کی رفتار انعطاف نما کے معکوس متناسب ہے: v_P / v_Q = n_Q / n_P = 2.1 / 1.4 = 1.50 ہے۔"
        },
        {
            id: "ref_h28",
            difficulty: "hard",
            question: "A monochromatic light beam enters medium M from air at i = 30° and refracts at r = 15°. If i is changed to 60°, what happens to the refractive index of medium M?",
            questionUrdu: "ایک یک رنگی شعاع ہوا سے واسطے M میں i = 30° پر داخل ہو کر r = 15° پر منعطف ہوتی ہے۔ اگر i بدل کر 60° کر دیا جائے تو واسطے M کا انعطاف نما کیا ہوگا؟",
            options: [
                "It doubles because i doubled",
                "It stays unchanged since n depends only on the media pair and wavelength",
                "It halves because r increases",
                "It decreases to 1.0"
            ],
            optionsUrdu: [
                "یہ دگنا ہو جائے گا",
                "یہ یکساں رہے گا کیونکہ n صرف واسطوں کی جوڑی اور طول موج پر منحصر ہے",
                "یہ آدھا ہو جائے گا",
                "یہ کم ہو کر 1.0 ہو جائے گا"
            ],
            correctIndex: 1,
            explanation: "Refractive index is a physical property of the pair of media and light colour; changing angle i adjusts r so sin i / sin r remains constant.",
            explanationUrdu: "انعطاف نما واسطوں کی نوعیت اور روشنی کے رنگ پر منحصر ہوتا ہے؛ زاویہ i بدلنے سے r اس طرح بدلتا ہے کہ نسبت مستقل رہتی ہے۔"
        },
        {
            id: "ref_h29",
            difficulty: "hard",
            question: "Why does a properly cut diamond sparkle far more brilliantly than a piece of crown glass cut to the exact same shape?",
            questionUrdu: "ایک ہی شکل میں تراشے گئے کراؤن شیشے کے مقابلے ہیرا بہت زیادہ کیوں چمکتا ہے؟",
            options: [
                "Diamond's very high refractive index (2.42) gives a tiny critical angle (~24.4°), trapping light by multiple TIRs",
                "Diamond emits its own internal light",
                "Crown glass cannot undergo refraction",
                "Diamond has a much larger critical angle than glass"
            ],
            optionsUrdu: [
                "ہیرے کا زیادہ انعطاف نما (2.42) بہت کم زاویہ فاصل (~24.4°) پیدا کرتا ہے جس سے متعدد کلی داخلی انعکاس ہوتے ہیں",
                "ہیرا اپنی اندرونی روشنی خارج کرتا ہے",
                "کراؤن شیشے میں انعطاف نہیں ہوتا",
                "ہیرے کا زاویہ فاصل شیشے سے بہت بڑا ہوتا ہے"
            ],
            correctIndex: 0,
            explanation: "Because diamond has a tiny critical angle (~24.4° vs ~41° for crown glass), light entering it undergoes multiple Total Internal Reflections before escaping.",
            explanationUrdu: "ہیرے کا زاویہ فاصل بہت چھوٹا (~24.4°) ہونے کی وجہ سے اندر داخل ہونے والی روشنی باہر نکلنے سے پہلے کئی بار کلی داخلی انعکاس کرتی ہے۔"
        },
        {
            id: "ref_h30",
            difficulty: "hard",
            question: "On a hot summer afternoon in a desert, why does an inferior mirage occur near the ground?",
            questionUrdu: "گرم دوپہر میں صحرا کے اندر زمین کے قریب سراب کیوں بنتا ہے؟",
            options: [
                "Cooler air stays trapped right next to the hot sand",
                "Water droplets float just above the road",
                "Air temperature decreases and air density (refractive index) increases with height above the hot sand",
                "Light bends downward toward the hot surface"
            ],
            optionsUrdu: [
                "گرم ریت کے قریب ٹھنڈی ہوا قید رہتی ہے",
                "سڑک کے ٹھیک اوپر پانی کی بوندیں تیرتی ہیں",
                "گرم ریت سے اوپر جانے پر ہوا کی کثافت اور انعطاف نما بڑھتا جاتا ہے",
                "روشنی گرم سطح کی طرف نیچے مڑتی ہے"
            ],
            correctIndex: 2,
            explanation: "Layers directly touching the hot ground are hotter and optically rarer than layers above, causing downward rays from the sky to bend upward into the eye.",
            explanationUrdu: "گرم زمین سے لگی ہوئی ہوا گرم اور لطیف ہوتی ہے، اور اوپر جانے پر ہوا کثیف ہوتی جاتی ہے جس سے آسمان کی شعاعیں اوپر کی طرف مڑ جاتی ہیں۔"
        },
        {
            id: "ref_h31",
            difficulty: "hard",
            question: "If light traveling inside water (n = 1.33) strikes the horizontal air surface at exactly its critical angle (~48.6°), what angle does the refracted ray make with the normal in air?",
            questionUrdu: "اگر پانی (n = 1.33) کے اندر چلتی ہوئی روشنی ہوا کی افقی سطح سے ٹھیک زاویہ فاصل (~48.6°) پر ٹکرائے تو ہوا میں منعطف شعاع عمود کے ساتھ کتنا زاویہ بنائے گی؟",
            options: ["0°", "41.4°", "48.6°", "90°"],
            optionsUrdu: ["0°", "41.4°", "48.6°", "90°"],
            correctIndex: 3,
            explanation: "By definition of critical angle, the refracted ray travels along the boundary interface, making an angle of 90° with the normal.",
            explanationUrdu: "زاویہ فاصل کی تعریف کے مطابق منعطف شعاع سطح کے ساتھ ساتھ چلتی ہے اور عمود کے ساتھ 90° کا زاویہ بناتی ہے۔"
        },
        {
            id: "ref_h32",
            difficulty: "hard",
            question: "When white light undergoes dispersion inside a glass prism, which quantity is GREATEST for violet light compared to red light?",
            questionUrdu: "جب سفید روشنی شیشے کے منشور میں انتشار کرتی ہے تو سرخ رنگ کے مقابلے بنفشی رنگ کے لیے کون سی مقدار سب سے زیادہ ہوتی ہے؟",
            options: ["Wavelength inside glass", "Refractive index of glass", "Speed inside glass", "Critical angle in glass"],
            optionsUrdu: ["شیشے میں طول موج", "شیشے کا انعطاف نما", "شیشے میں رفتار", "شیشے میں زاویہ فاصل"],
            correctIndex: 1,
            explanation: "Violet has the shortest wavelength and lowest speed in glass, which corresponds to the highest refractive index and maximum bending.",
            explanationUrdu: "بنفشی رنگ کا طول موج اور رفتار کم ترین ہوتی ہے، جس کی وجہ سے اس کے لیے شیشے کا انعطاف نما سب سے زیادہ ہوتا ہے۔"
        },
        {
            id: "ref_h33",
            difficulty: "hard",
            question: "If the speed of light in vacuum is c, in medium A is 0.8c, and in medium B is 0.5c, what is the refractive index of medium B with respect to medium A?",
            questionUrdu: "اگر خلا میں روشنی کی رفتار c، واسطے A میں 0.8c اور واسطے B میں 0.5c ہو تو واسطے A کے لحاظ سے واسطے B کا انعطاف نما کیا ہوگا؟",
            options: ["0.40", "0.625", "1.60", "2.00"],
            optionsUrdu: ["0.40", "0.625", "1.60", "2.00"],
            correctIndex: 2,
            explanation: "ᴮnᴬ = v_A / v_B = (0.8c) / (0.5c) = 0.8 / 0.5 = 1.60.",
            explanationUrdu: "ضابطہ ᴮnᴬ = v_A / v_B کے مطابق 0.8c / 0.5c = 1.60 ہوگا۔"
        }
    ]
};
