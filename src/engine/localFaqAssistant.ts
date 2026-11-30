import { CATEGORY_MODEL_PARAMS } from './fitModel';
import { FaqChatContext, FaqChatMessage } from '../types/fit';

export const FITFOLIO_REFUSAL_MESSAGE =
  "I'm Fitfolio's Sizing & Fit Assistant! I can only help with women's T-shirts, Kurtis, Kurtas, body measurements, ease calculations, and how Fitfolio works.";

const REFUSAL_VARIANTS = [
  FITFOLIO_REFUSAL_MESSAGE,
  'That falls outside Fitfolio’s scope—I’m specifically built to assist with women’s Tops, T-shirts, Kurtis, and Kurtas, plus body measurements, ease math, size chart extraction, and tailoring verdicts.',
  'I can only advise on Fitfolio features and upper-body fit for women’s Tops, Kurtis, and Kurtas. Feel free to ask about measuring Bust/Waist/Hips, finding size charts, ease scores, or 6–8 cm tailoring adjustments!',
];

const UNSUPPORTED_GARMENT_OR_OFFTOPIC_TERMS = [
  'bottom wear',
  'bottomwear',
  'jeans',
  'trouser',
  'trousers',
  'pant',
  'pants',
  'legging',
  'leggings',
  'palazzo',
  'skirt',
  'skirts',
  'shorts',
  'shoe',
  'shoes',
  'sneaker',
  'sneakers',
  'heel',
  'heels',
  'sandal',
  'sandals',
  'footwear',
  'boot',
  'boots',
  'saree',
  'sari',
  'lehenga',
  'jacket',
  'coat',
  'dress',
  'dresses',
  'weather',
  'recipe',
  'cook',
  'cricket',
  'football',
  'soccer',
  'sport',
  'sports',
  'movie',
  'song',
  'music',
  'capital of',
  'president',
  'prime minister',
  'python',
  'javascript',
  'java',
  'c++',
  'html',
  'css',
  'react code',
  'homework',
  'joke',
  'poem',
  'story',
  'horoscope',
  'bitcoin',
  'stock market',
];

const IN_SCOPE_TERMS = [
  'fitfolio',
  'fit',
  'size',
  'sizing',
  'sizes',
  'measure',
  'measurement',
  'measurements',
  'bust',
  'chest',
  'waist',
  'hip',
  'hips',
  'ease',
  'kurti',
  'kurtis',
  'kurta',
  'kurtas',
  'top',
  'tops',
  't-shirt',
  't-shirts',
  'tshirt',
  'tee',
  'hugging',
  'fitted',
  'relaxed',
  'loose',
  'oversized',
  'regression',
  'ordinal',
  'logit',
  'probability',
  'probabilities',
  'cutpoint',
  'weight',
  'weights',
  'beta',
  'inch',
  'inches',
  'cm',
  'centimeter',
  'centimeters',
  'convert',
  'conversion',
  '2.54',
  'tailor',
  'tailoring',
  'alter',
  'alteration',
  'seam',
  'allowance',
  'fair alteration',
  'major alteration',
  'grade conflict',
  'slider',
  'sliders',
  'preference',
  'preferences',
  'baseline',
  'priority',
  'target',
  'url',
  'link',
  'amzn',
  'amazon',
  'myntra',
  'ajio',
  'screenshot',
  'chart',
  'table',
  'paste',
  'ctrl+v',
  'extract',
  'crosscheck',
  'stretch',
  'knit',
  'woven',
  'spandex',
  'cotton',
  'wearable',
  'wearability',
  'mismatch',
  'simulator',
  'lab',
  'silhouette',
  'report',
  'profile',
  'verdict',
  'recommended',
  'best match',
  'xxxs',
  'xxs',
  'xs',
  'xl',
  'xxl',
  'xxxl',
  'stock',
  'available',
];

const FOLLOWUP_TRIGGERS = [
  'more',
  'why',
  'how',
  'explain',
  'detail',
  'example',
  'what about',
  'how about',
  'instead',
  'else',
  'again',
  'another',
  'clarify',
];

function pickNonRepeating(
  candidates: string[],
  priorAssistantReplies: string[]
): string {
  const normalizedPrior = new Set(
    priorAssistantReplies.map((r) => r.trim().toLowerCase())
  );
  const fresh = candidates.find(
    (c) => !normalizedPrior.has(c.trim().toLowerCase())
  );
  if (fresh) return fresh;
  const fallbackIdx = priorAssistantReplies.length % candidates.length;
  return candidates[fallbackIdx];
}

export function generateLocalFaqReply(
  history: FaqChatMessage[],
  context: FaqChatContext
): string {
  const latestUserMsg =
    [...history].reverse().find((m) => m.role === 'user')?.text ?? '';
  const q = latestUserMsg.trim().toLowerCase();
  const priorAssistantReplies = history
    .filter((m) => m.role === 'assistant')
    .map((m) => m.text);
  const priorUserContext = history
    .filter((m) => m.role === 'user')
    .slice(0, -1)
    .map((m) => m.text.toLowerCase())
    .join(' ');

  if (!q) {
    return pickNonRepeating(REFUSAL_VARIANTS, priorAssistantReplies);
  }

  // Reject explicit off-topic categories (bottom wear, shoes, coding, sports, trivia)
  if (
    UNSUPPORTED_GARMENT_OR_OFFTOPIC_TERMS.some((term) => {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(q);
    })
  ) {
    return pickNonRepeating(REFUSAL_VARIANTS, priorAssistantReplies);
  }

  // Brief greeting
  if (/^(hi|hello|hey|namaste|good morning|good evening|help)\b[!.? ]*$/i.test(q)) {
    return pickNonRepeating(
      [
        `Namaste! Ask me about taking Bust/Waist/Hips measurements, locating size charts on Amazon.in/Myntra/Ajio, converting inches to cm, or reading Ease & Tailoring verdicts for your ${context.garment.category}.`,
        `Hello! I'm your Fitfolio concierge—happy to walk through your current **${context.garment.category} (Size ${context.garment.selectedSize})** fit, explain the 6–8 cm tailoring rules, or help screenshot a brand's size chart.`,
      ],
      priorAssistantReplies
    );
  }

  const hasFitfolioTerm = IN_SCOPE_TERMS.some((term) => q.includes(term));
  const looksLikeFollowup =
    priorAssistantReplies.length > 0 &&
    FOLLOWUP_TRIGGERS.some((t) => q.includes(t)) &&
    IN_SCOPE_TERMS.some((term) => priorUserContext.includes(term));

  if (!hasFitfolioTerm && !looksLikeFollowup) {
    return pickNonRepeating(REFUSAL_VARIANTS, priorAssistantReplies);
  }

  // Combine with recent user topic if this is a short conversational follow-up
  const effectiveQuery =
    !hasFitfolioTerm && looksLikeFollowup ? `${priorUserContext} ${q}` : q;

  const formatEase = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)} cm`;

  // 1. Where to find size charts to screenshot (Amazon.in, Myntra, Ajio)
  if (
    effectiveQuery.includes('amazon') ||
    effectiveQuery.includes('myntra') ||
    effectiveQuery.includes('ajio') ||
    effectiveQuery.includes('screenshot') ||
    effectiveQuery.includes('size chart') ||
    effectiveQuery.includes('where') ||
    effectiveQuery.includes('find')
  ) {
    if (effectiveQuery.includes('amazon') && !effectiveQuery.includes('myntra') && !effectiveQuery.includes('ajio')) {
      return pickNonRepeating(
        [
          [
            'To grab the size chart on **Amazon.in**:',
            '1. Open the product page and scroll right below the price and colour options.',
            '2. Tap the blue **"Size Chart"** link right next to the size buttons (`S`, `M`, `L`, `XL`).',
            '3. Screenshot the popup table showing Bust, Waist, and Hips—whether it is in **inches** or **cm**, uploading or pasting (`Ctrl+V` / `Cmd+V`) it in **Step 02** automatically converts inches to cm (`× 2.54`).',
          ].join('\n'),
          'On **Amazon.in**, look just beside the `S / M / L / XL` selector pills below the price for the blue **Size Chart** link. Capture that table in inches or cm and upload or paste it into Step 02—Fitfolio auto-converts inches using `× 2.54`.',
        ],
        priorAssistantReplies
      );
    }

    if (
      (effectiveQuery.includes('myntra') || effectiveQuery.includes('ajio')) &&
      !effectiveQuery.includes('amazon')
    ) {
      return pickNonRepeating(
        [
          [
            'To capture the right table on **Myntra / Ajio**:',
            '1. Open the product page and look right above the size circles (`XS`–`XXL`) on the right side.',
            '2. Tap **"Size Chart >"** and switch to the **"Garment Measurement"** tab (avoid "Body Measurement", because Fitfolio needs the finished garment dimensions!).',
            '3. Screenshot the table and upload or paste it into **Step 02**—both inches and cm work since Fitfolio auto-converts inches (`× 2.54`).',
          ].join('\n'),
          'Important tip for **Myntra & Ajio**: after tapping **Size Chart >** above the size circles, be sure you are on **Garment Measurement** (not Body Measurement) before taking your screenshot. Upload it in Step 02 and Fitfolio handles any inch-to-cm conversion (`× 2.54`) automatically.',
        ],
        priorAssistantReplies
      );
    }

    return pickNonRepeating(
      [
        [
          'Here is exactly where to find and screenshot the size chart:',
          '- **Amazon.in:** Scroll right below the price and colour options → tap the blue **"Size Chart"** link beside `S / M / L / XL` → screenshot the popup table showing Bust, Waist, and Hips.',
          '- **Myntra / Ajio:** Look right above the size circles (`XS`–`XXL`) on the right → tap **"Size Chart >"** → switch to the **"Garment Measurement"** tab (not "Body Measurement"!) and take a screenshot.',
          '- **Helpful Tip:** Whether the screenshot is in **inches** or **cm**, uploading or pasting (`Ctrl+V` / `Cmd+V`) into Step 02 automatically converts inches to centimeters (`× 2.54`).',
        ].join('\n'),
        'Once you screenshot the popup table (Amazon’s blue **Size Chart** link next to the size buttons, or Myntra/Ajio’s **Size Chart >** → **Garment Measurement** tab), drop or paste (`Ctrl+V`) it into Step 02. You can then crosscheck category, stretch, and cm conversions before viewing your Fit Report.',
      ],
      priorAssistantReplies
    );
  }

  // 2. Current fit / report / verdict
  if (
    effectiveQuery.includes('current') ||
    effectiveQuery.includes('my fit') ||
    effectiveQuery.includes('verdict') ||
    effectiveQuery.includes('report') ||
    effectiveQuery.includes('best match')
  ) {
    const {
      garment,
      easeCm,
      predictedFit,
      targetEaseRangeCm,
      tailoringBadge,
      tailoringMessage,
    } = context;
    return pickNonRepeating(
      [
        [
          `For **${garment.productName || garment.category} (Size ${garment.selectedSize})**, Fitfolio predicts a **${predictedFit}** fit against your **${context.preferredFitLabel}** target (${targetEaseRangeCm.minCm.toFixed(1)}–${targetEaseRangeCm.maxCm.toFixed(1)} cm ease):`,
          `- **Regional Ease (Garment − Body):** Bust **${formatEase(easeCm.bust)}**, Waist **${formatEase(easeCm.waist)}**, Hips **${formatEase(easeCm.hips)}**.`,
          `- **Tailoring Verdict (${tailoringBadge}):** ${tailoringMessage}`,
        ].join('\n'),
        `In your active **${garment.category} (Size ${garment.selectedSize})** analysis, the regional ease values are Bust **${formatEase(easeCm.bust)}**, Waist **${formatEase(easeCm.waist)}**, and Hips **${formatEase(easeCm.hips)}**, placing your overall silhouette in **${predictedFit}** with status **${tailoringBadge}**.`,
      ],
      priorAssistantReplies
    );
  }

  // 3. Two sliders / priority rule
  if (
    effectiveQuery.includes('slider') ||
    effectiveQuery.includes('baseline') ||
    effectiveQuery.includes('priority')
  ) {
    return pickNonRepeating(
      [
        [
          'Fitfolio separates your preference into **two independent sliders** (0 Hugging to 100 Loose):',
          `- **Step 01 (Body Profile Baseline):** Your default across garments (currently **${context.bodyBaselineFitScore ?? context.preferredFitScore}/100**).`,
          '- **Step 02 (Garment Input Priority):** Lets you set a piece-specific vibe—for instance Hugging (`0`) for a Kurta and Loose (`100`) for an oversized Top. Whenever set, the Fit Report prioritizes Garment Input.',
        ].join('\n'),
        `Right now your Fit Report is reading your **${context.preferenceSource === 'garment' ? 'Garment Input override' : 'Body Profile baseline'}** (**${context.preferredFitScore}/100 — ${context.preferredFitLabel}**, targeting **${context.targetEaseRangeCm.minCm.toFixed(1)}–${context.targetEaseRangeCm.maxCm.toFixed(1)} cm** ease). You can reset or tweak the piece slider anytime in Step 02.`,
      ],
      priorAssistantReplies
    );
  }

  // 4. Tailoring & Alteration Advisor
  if (
    effectiveQuery.includes('tailor') ||
    effectiveQuery.includes('alter') ||
    effectiveQuery.includes('seam') ||
    effectiveQuery.includes('grade conflict') ||
    effectiveQuery.includes('6–8') ||
    effectiveQuery.includes('6-8')
  ) {
    return pickNonRepeating(
      [
        [
          'Here is how the **Tailoring & Alteration Advisor** evaluates your garment:',
          `- **Excess Ease (6–8 cm Take-In):** When ease exceeds your target max (**${context.targetEaseRangeCm.maxCm.toFixed(1)} cm**), Fitfolio computes \`postTailorEase = currentEase − 7 cm\`. Inside your target zone → **Fair Alteration**; still looser → **Major Alteration Needed**.`,
          '- **Tight Ease:** On **Kurtis/Kurtas**, `-3.5 to -0.1 cm` is **Slightly Tight, Tailor-Fixable** (~3 cm inner side-seam margin); below `-3.5 cm` is **Beyond Seam Allowance**. On **Tops/T-shirts**, `-5.0 to -0.1 cm` is **Stretch Fit**.',
          '- **Multi-Region Grade Conflict:** If sizing down pushes Bust or Hips below wearable ease (`< 0 cm` woven or `< -5 cm` knit), Fitfolio advises keeping this size and taking in 6–8 cm at the loose region.',
        ].join('\n'),
        `For your active **${context.garment.category} (Size ${context.garment.selectedSize})**, your Target Max is **${context.targetEaseRangeCm.maxCm.toFixed(1)} cm**. Any region above that is checked with a **−7 cm** tailor take-in: if that brings it within **${context.targetEaseRangeCm.maxCm.toFixed(1)} cm**, it is an easy side-seam or waist-dart **Fair Alteration**.`,
      ],
      priorAssistantReplies
    );
  }

  // 5. Negative ease & wearability thresholds
  if (
    effectiveQuery.includes('negative') ||
    effectiveQuery.includes('wearab') ||
    effectiveQuery.includes('mismatch') ||
    effectiveQuery.includes('-5') ||
    effectiveQuery.includes('stretch') ||
    effectiveQuery.includes('woven') ||
    effectiveQuery.includes('knit')
  ) {
    return pickNonRepeating(
      [
        [
          'Fitfolio enforces category-specific physical wearability limits:',
          '- **Kurtis & Kurtas (Woven):** Require **≥ 0.0 cm ease** at Bust, Waist, and Hips—negative ease triggers a **Size Mismatch** warning.',
          '- **Tops / T-shirts (Knit Stretch):** Allow down to **-5.0 cm negative ease** thanks to knit elastane recovery; below **-5.0 cm** is **Too Tight / Unwearable**.',
        ].join('\n'),
        'In short: woven **Kurtis/Kurtas** cannot stretch over the body so they need `≥ 0 cm` ease, whereas stretch knit **Tops/T-shirts** comfortably hug down to `-5.0 cm` before hitting seam strain.',
      ],
      priorAssistantReplies
    );
  }

  // 6. Ordinal Logistic Regression & 4 Fit Labels
  if (
    effectiveQuery.includes('regression') ||
    effectiveQuery.includes('ordinal') ||
    effectiveQuery.includes('logit') ||
    effectiveQuery.includes('weight') ||
    effectiveQuery.includes('beta') ||
    effectiveQuery.includes('cutpoint') ||
    effectiveQuery.includes('hugging') ||
    effectiveQuery.includes('fitted') ||
    effectiveQuery.includes('relaxed') ||
    effectiveQuery.includes('loose')
  ) {
    const p = CATEGORY_MODEL_PARAMS[context.garment.category];
    return pickNonRepeating(
      [
        [
          'Fitfolio scores **Hugging**, **Fitted**, **Relaxed**, and **Loose** probabilities via **Ordinal Logistic Regression** on Bust, Waist, and Hips ease:',
          '- **Logit:** `η = β_bust·Ease_bust + β_waist·Ease_waist + β_hips·Ease_hips`.',
          `- **Active ${context.garment.category} Parameters:** β = [${p.bBust}, ${p.bWaist}, ${p.bHips}] and cutpoints [${p.cut1.toFixed(2)}, ${p.cut2.toFixed(2)}, ${p.cut3.toFixed(2)}].`,
        ].join('\n'),
        `The ordinal model compares ` +
          `\`η\` against 3 learned cutpoints for **${context.garment.category}** to output smooth probabilities across Hugging, Fitted, Relaxed, and Loose—and you can test how shifting each region changes those curves live in **Step 04 (Ease Simulator)**.`,
      ],
      priorAssistantReplies
    );
  }

  // 7. Regional Ease formula
  if (effectiveQuery.includes('ease')) {
    return pickNonRepeating(
      [
        `**Regional Ease** is simply \`Garment Measurement − Body Measurement\` in cm across **Bust**, **Waist**, and **Hips**. Your active **${context.garment.category} (Size ${context.garment.selectedSize})** ease is Bust **${formatEase(context.easeCm.bust)}**, Waist **${formatEase(context.easeCm.waist)}**, Hips **${formatEase(context.easeCm.hips)}**.`,
        'Positive ease means breathing/drape room above your skin measurements, `0 cm` touches the body flush, and negative ease means the garment stretches over you (only wearable on stretch knit Tops down to `-5.0 cm`).',
      ],
      priorAssistantReplies
    );
  }

  // 8. Body measurement guide
  if (
    effectiveQuery.includes('measure') ||
    effectiveQuery.includes('bust') ||
    effectiveQuery.includes('waist') ||
    effectiveQuery.includes('hip')
  ) {
    return pickNonRepeating(
      [
        [
          'Use a flexible measuring tape held parallel to the floor while breathing normally:',
          '- **Bust:** Around the fullest part of your chest and across the shoulder blades.',
          '- **Waist:** Around your narrowest natural crease just above the navel.',
          '- **Hips:** Around the widest seat/hip line with your feet together.',
        ].join('\n'),
        `Currently your Body Profile is set to Bust **${context.bodyCm.bust} cm**, Waist **${context.bodyCm.waist} cm**, and Hips **${context.bodyCm.hips} cm**. Keep the tape snug against your skin without compressing so Ease calculations stay true to size.`,
      ],
      priorAssistantReplies
    );
  }

  // 9. Inches <-> cm conversion
  if (
    effectiveQuery.includes('inch') ||
    effectiveQuery.includes('cm') ||
    effectiveQuery.includes('centimeter') ||
    effectiveQuery.includes('convert') ||
    effectiveQuery.includes('2.54') ||
    effectiveQuery.includes('unit')
  ) {
    return pickNonRepeating(
      [
        'Fitfolio stores and compares everything canonically in centimeters (`cm = inches × 2.54`). In **Step 01**, the **[ cm | in ]** toggle converts your typed body measurements live; in **Step 02**, Auto-Detect converts any garment chart values `< 60` from inches to cm automatically.',
        'Whether your size chart or screenshot lists Bust 36" or 91.4 cm, Fitfolio normalizes both using `× 2.54` before computing Bust, Waist, and Hips ease.',
      ],
      priorAssistantReplies
    );
  }

  // 10. URL extraction / paste / crosscheck
  if (
    effectiveQuery.includes('url') ||
    effectiveQuery.includes('link') ||
    effectiveQuery.includes('amzn') ||
    effectiveQuery.includes('paste') ||
    effectiveQuery.includes('ctrl') ||
    effectiveQuery.includes('crosscheck') ||
    effectiveQuery.includes('extract')
  ) {
    return pickNonRepeating(
      [
        'In **Step 02 (Garment Input)**, paste an Amazon.in, Myntra, or Ajio URL to auto-extract the chart, or press **Ctrl+V / Cmd+V** to paste a size chart screenshot directly. Always crosscheck the category, fabric stretch, and stocked sizes before clicking **Proceed to Fit Report**.',
        'If a shortened share link (`amzn.in/d/...`) hides the size table behind a redirect, grab a quick screenshot of the **Size Chart** popup and paste (`Ctrl+V` / `Cmd+V`) it into Step 02—Fitfolio will parse XXXS-XXXL rows and convert inches (`× 2.54`) automatically.',
      ],
      priorAssistantReplies
    );
  }

  // 11. Ease Simulator / Lab
  if (
    effectiveQuery.includes('simulator') ||
    effectiveQuery.includes('lab') ||
    effectiveQuery.includes('silhouette')
  ) {
    return pickNonRepeating(
      [
        'In **Step 04 (Ease Simulator)**, drag the Bust, Waist, and Hips ease sliders to watch the ordinal logistic probabilities (**Hugging / Fitted / Relaxed / Loose**) and 2D silhouette update in real time.',
        'The Ease Simulator is also great for previewing how taking in a Kurti or Top by 6–8 cm at the waist or bust shifts its fit profile before visiting a tailor.',
      ],
      priorAssistantReplies
    );
  }

  // General Fitfolio overview (varied)
  return pickNonRepeating(
    [
      [
        'Here is how **Fitfolio** works across 4 steps:',
        '1. **Body Profile:** Enter Bust, Waist, and Hips (`cm` or `in`) and your baseline preference.',
        '2. **Garment Input:** Extract a size chart from a URL, screenshot upload/`Ctrl+V` paste, or manual entry, set a piece-specific preference if desired, and crosscheck details.',
        '3. **Fit Report & Ease Lab:** Review regional ease, wearability checks, regression probabilities, and 6–8 cm tailoring recommendations.',
      ].join('\n'),
      `I can help with anything in your active **${context.garment.category} (Size ${context.garment.selectedSize})** session—ask about where to screenshot a brand's size chart, why your fit scored **${context.predictedFit}**, or how **${context.tailoringBadge}** is calculated!`,
    ],
    priorAssistantReplies
  );
}
