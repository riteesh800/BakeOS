import { REPEAT_CUSTOMERS } from './config.js';

const MONTH_MAP = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const WEEKDAY_MAP = {
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
  sun: 0,
  sunday: 0,
};

const NUMBER_WORDS = {
  'twenty four': '24',
  twenty: '20',
  nineteen: '19',
  eighteen: '18',
  seventeen: '17',
  sixteen: '16',
  fifteen: '15',
  fourteen: '14',
  thirteen: '13',
  twelve: '12',
  eleven: '11',
  ten: '10',
  nine: '9',
  eight: '8',
  seven: '7',
  six: '6',
  five: '5',
  four: '4',
  three: '3',
  two: '2',
  one: '1',
  thirty: '30',
};

const CAKE_SPECS = [
  {
    name: 'Chocolate Truffle',
    regexSrc: '(?:chocolate|choco)\\s+truffle(?:\\s+cake)?|\\btruffle\\s+cake',
    testRegex: /\b(?:chocolate|choco)\s+truffle(?:\s+cake)?\b|\btruffle\s+cake\b/i,
  },
  {
    name: 'Red Velvet',
    regexSrc: 'red\\s+velvet(?:\\s+cake)?',
    testRegex: /\bred\s+velvet(?:\s+cake)?\b/i,
  },
];

const COUNT_ITEM_SPECS = [
  {
    name: 'Brownie',
    unit: 'pcs',
    regexSrc: 'brownies?',
    testRegex: /\bbrownies?\b/i,
  },
  {
    name: 'Cupcake',
    unit: 'pcs',
    regexSrc: 'cup\\s*cakes?',
    testRegex: /\bcup\s*cakes?\b/i,
  },
  {
    name: 'Cookie Jar',
    unit: 'jars',
    regexSrc: 'cookies?\\s+jars?|cookie\\s+jars?|jars?\\s+of\\s+cookies?',
    testRegex: /\bcookies?\s+jars?\b|\bcookie\s+jars?\b|\bjars?\s+of\s+cookies?\b/i,
  },
];

const UNLISTED_ITEM_HINTS =
  /\b(?:pineapple|butterscotch|black\s+forest|white\s+forest|vanilla\s+cake|mango\s+cake|strawberry\s+cake|blueberry|cheesecake|rasmalai|fruit\s+cake|plum\s+cake|pastry|pastries|donuts?|doughnuts?|macarons?|croissants?|tarts?|muffins?)\b/i;

const SPECIALTY_TERMS = /\b(?:gluten[\s-]*free|sugar[\s-]*free|vegan|keto|dairy[\s-]*free|nut[\s-]*free)\b/i;

const CANCELLATION_PATTERN = /\b(?:cancel(?:\s+my|\s+the)?\s*(?:order)?|please\s+cancel|call\s+off|drop\s+my\s+order)\b/i;

const UNKNOWN_PREVIOUS_PATTERN =
  /\b(?:same\s+as\s+last\s+time|as\s+last\s+time|like\s+last\s+time|my\s+usual|usual\s+order|repeat\s+(?:my\s+)?last\s+order|same\s+order\s+as\s+before)\b/i;

const INQUIRY_PATTERN =
  /\b(?:do\s+you\s+(?:do|make|have|offer|bake|sell)|are\s+.*\bavailable|is\s+.*\bavailable|can\s+you\s+(?:do|make)|how\s+much|price\s+(?:of|for)|menu\s+please|what\s+flavou?rs)\b/i;

const PAYMENT_VERB_OR_MODE =
  /(?:\b(?:paid|pay|sent|transferred|settled|cleared|advance|deposit|gpay|google\s*pay|upi|phonepe|paytm|cash|neft|imps|card)\b|₹|\brs\.?\s*\d)/i;

const FULL_PAYMENT_PATTERN =
  /\b(?:paid|settled|cleared|sent)\s+(?:the\s+)?(?:full|entire|complete|remaining|balance)\s*(?:amount|bill|payment|balance|dues)?\b|\bpaid\s+in\s+full\b|\bfull\s+(?:amount\s+)?paid\b/i;

export function formatYmd(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseYmdParts(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return { year: y, month: m, day: d };
}

export function addDaysYmd(ymd, deltaDays) {
  const { year, month, day } = parseYmdParts(ymd);
  const dt = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return formatYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function getWeekdayYmd(ymd) {
  const { year, month, day } = parseYmdParts(ymd);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function toUtcEpochMs(ymd, hour = 0, minute = 0) {
  const { year, month, day } = parseYmdParts(ymd);
  return Date.UTC(year, month - 1, day, hour, minute, 0, 0);
}

export function formatTimestampIso(ymd, hhmm) {
  return `${ymd}T${hhmm}:00`;
}

export function formatDisplayDate(ymd, includeYear = true) {
  if (!ymd) return 'Unspecified';
  const { year, month, day } = parseYmdParts(ymd);
  const dt = new Date(Date.UTC(year, month - 1, day));
  const opts = {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  };
  return dt.toLocaleDateString('en-GB', opts);
}

export function formatClockTime12h(hhmm) {
  if (!hhmm) return '';
  const [hStr, mStr] = hhmm.split(':');
  const h24 = Number(hStr);
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mStr} ${suffix}`;
}

export function normalizeCustomerName(rawName) {
  const cleaned = rawName.trim().replace(/\s+/g, ' ');
  const lowered = cleaned.toLowerCase();
  if (REPEAT_CUSTOMERS[lowered]) {
    return REPEAT_CUSTOMERS[lowered];
  }
  return cleaned
    .split(' ')
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1).toLowerCase() : p))
    .join(' ');
}

export function normalizeQuantityWords(text) {
  let out = text;
  out = out.replace(/\b(?:one|1)\s+and\s+(?:a\s+)?half\b/gi, '1.5');
  out = out.replace(/\b(?:two|2)\s+and\s+(?:a\s+)?half\b/gi, '2.5');
  out = out.replace(/\b(?:three|3)\s+and\s+(?:a\s+)?half\b/gi, '3.5');
  out = out.replace(/\bhalf\s+(?:a\s+)?dozen\b/gi, '6');
  out = out.replace(/\bdozen\b/gi, '12');
  out = out.replace(/\bhalf(?:\s+a)?\b/gi, '0.5');
  out = out.replace(/\bquarter(?:\s+of\s+a)?\b/gi, '0.25');

  for (const [word, digit] of Object.entries(NUMBER_WORDS)) {
    const re = new RegExp(`\\b${word}\\b`, 'gi');
    out = out.replace(re, digit);
  }

  out = out.replace(/\b(\d+(?:\.\d+)?)\s*(?:gms?|grams?)\b/gi, (_, g) => {
    const kg = Number(g) / 1000;
    return `${Number(kg.toFixed(4))} kg`;
  });
  return out;
}

export function parseDateHeader(line) {
  let cleaned = line.trim();
  if (!cleaned) return null;
  if (cleaned.toLowerCase().startsWith('date:')) {
    cleaned = cleaned.slice(5).trim();
  } else if (
    !/^(?:(?:mon|tue|wed|thu|fri|sat|sun)\w*,?\s+)?(?:\d{1,2}\s+[A-Za-z]+\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})\.?$/i.test(
      cleaned
    )
  ) {
    return null;
  }

  cleaned = cleaned.replace(/\.+$/, '').trim();
  cleaned = cleaned.replace(/^(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday),?\s*/i, '');

  const isoM = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoM) {
    return formatYmd(Number(isoM[1]), Number(isoM[2]), Number(isoM[3]));
  }

  const slashM = cleaned.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (slashM) {
    return formatYmd(Number(slashM[3]), Number(slashM[2]), Number(slashM[1]));
  }

  const dmyM = cleaned.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (dmyM) {
    const month = MONTH_MAP[dmyM[2].toLowerCase()];
    if (month) {
      return formatYmd(Number(dmyM[3]), month, Number(dmyM[1]));
    }
  }
  return null;
}

function parseClockTime(hourStr, minStr, meridiem) {
  let hour = Number(hourStr);
  const minute = minStr ? Number(minStr) : 0;
  if (Number.isNaN(hour) || Number.isNaN(minute) || minute < 0 || minute > 59) return null;
  if (meridiem) {
    const mer = meridiem.toLowerCase();
    if (hour < 1 || hour > 12) return null;
    if (mer === 'pm' && hour !== 12) hour += 12;
    if (mer === 'am' && hour === 12) hour = 0;
  } else if (hour < 0 || hour > 23) {
    return null;
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function extractTargetDate(body, refYmd) {
  const lower = body.toLowerCase();

  if (/\b(?:today|todays|tonight)\b/.test(lower)) {
    return { targetDate: refYmd, rawDatePhrase: 'today' };
  }
  if (/\b(?:tomorrow|tmrw|tmr|tomo)\b/.test(lower)) {
    return { targetDate: addDaysYmd(refYmd, 1), rawDatePhrase: 'tomorrow' };
  }
  if (/\bday\s+after\s+tomorrow\b/.test(lower)) {
    return { targetDate: addDaysYmd(refYmd, 2), rawDatePhrase: 'day after tomorrow' };
  }

  const isoM = lower.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (isoM) {
    return { targetDate: formatYmd(Number(isoM[1]), Number(isoM[2]), Number(isoM[3])), rawDatePhrase: isoM[0] };
  }

  const refYear = parseYmdParts(refYmd).year;
  const slashM = lower.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
  if (slashM) {
    const d = Number(slashM[1]);
    const m = Number(slashM[2]);
    const y = slashM[3] ? (slashM[3].length === 2 ? 2000 + Number(slashM[3]) : Number(slashM[3])) : refYear;
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return { targetDate: formatYmd(y, m, d), rawDatePhrase: slashM[0] };
    }
  }

  const dmyM = lower.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s+(\d{4}))?\b/
  );
  if (dmyM) {
    const d = Number(dmyM[1]);
    const m = MONTH_MAP[dmyM[2]];
    const y = dmyM[3] ? Number(dmyM[3]) : refYear;
    if (m && d >= 1 && d <= 31) {
      return { targetDate: formatYmd(y, m, d), rawDatePhrase: dmyM[0] };
    }
  }

  const mdyM = lower.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?\b/
  );
  if (mdyM) {
    const m = MONTH_MAP[mdyM[1]];
    const d = Number(mdyM[2]);
    const y = mdyM[3] ? Number(mdyM[3]) : refYear;
    if (m && d >= 1 && d <= 31) {
      return { targetDate: formatYmd(y, m, d), rawDatePhrase: mdyM[0] };
    }
  }

  const wdM = lower.match(
    /\b(?:(next|this)\s+)?(mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/
  );
  if (wdM) {
    const qualifier = wdM[1];
    const targetWd = WEEKDAY_MAP[wdM[2]];
    const currentWd = getWeekdayYmd(refYmd);
    let delta = (targetWd - currentWd + 7) % 7;
    if (delta === 0 && qualifier === 'next') delta = 7;
    else if (qualifier === 'next' && delta <= 2) delta += 7;
    return { targetDate: addDaysYmd(refYmd, delta), rawDatePhrase: wdM[0] };
  }

  return { targetDate: null, rawDatePhrase: null };
}

function extractTargetTime(body) {
  const lower = body.toLowerCase();

  const merM = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (merM) {
    const t = parseClockTime(merM[1], merM[2], merM[3]);
    if (t) return { targetTime: t, timeWindow: null };
  }

  const colonM = lower.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (colonM) {
    const t = parseClockTime(colonM[1], colonM[2], null);
    if (t) return { targetTime: t, timeWindow: null };
  }

  if (/\b12\s*noon\b/.test(lower)) {
    return { targetTime: '12:00', timeWindow: null };
  }

  for (const w of ['morning', 'noon', 'afternoon', 'evening', 'night']) {
    if (new RegExp(`\\b${w}\\b`).test(lower)) {
      return { targetTime: null, timeWindow: w };
    }
  }
  return { targetTime: null, timeWindow: null };
}

function extractDeliveryLocation(body) {
  const delMatch = body.match(/\bdeliver(?:y|ing)?\b([^.;+?!\n]*)/i);
  if (!delMatch) return null;

  let tail = delMatch[1].trim();
  if (!tail) return null;

  // Strip time/date/politeness tokens from start & end while keeping area names like "Jayanagar 4th block", "JP Nagar", "HSR"
  tail = tail
    .replace(
      /^(?:(?:today|tomorrow|tmrw|tmr|this|next|pls|please|on\s+\w+|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|at\s+\d+(?::\d+)?\s*(?:am|pm)?)\s*)+/i,
      ''
    )
    .replace(/^(?:to|at|in)\s+/i, '')
    .replace(
      /\s+(?:on\s+(?:mon|tue|wed|thu|fri|sat|sun)\w*|today|tomorrow|tmrw|tmr|pls|please|by\s+\d.*|at\s+\d.*|also\b.*|and\b.*)$/i,
      ''
    )
    .trim();

  if (!tail) return null;
  if (/^(?:possible|needed|only|free|charges?|fee|available|home)$/i.test(tail)) {
    return null;
  }
  return tail.replace(/\s+/g, ' ');
}

function extractFulfillment(body) {
  const lower = body.toLowerCase();
  const hasPickup = /\b(?:pick\s*-?\s*up|self\s*-?\s*pickup|collect|takeaway)\b/.test(lower);
  const hasDelivery = /\b(?:deliver(?:y|ing)?|send\s+to|drop\s+(?:at|to))\b/.test(lower);

  if (hasPickup && !hasDelivery) {
    return { fulfillmentMethod: 'Pickup', deliveryLocation: null };
  }
  if (hasDelivery && !hasPickup) {
    return { fulfillmentMethod: 'Delivery', deliveryLocation: extractDeliveryLocation(body) };
  }
  if (hasDelivery && hasPickup) {
    if (/(?:instead\s+of\s+pickup|to\s+deliver)/.test(lower)) {
      return { fulfillmentMethod: 'Delivery', deliveryLocation: extractDeliveryLocation(body) };
    }
    return { fulfillmentMethod: 'Pickup', deliveryLocation: null };
  }
  return { fulfillmentMethod: null, deliveryLocation: null };
}

function extractPayment(body) {
  if (!PAYMENT_VERB_OR_MODE.test(body)) {
    return { paymentAmount: 0, paymentMethod: null, paymentFull: false };
  }

  let method = null;
  const methodMap = [
    ['GPay', /\b(?:gpay|g\s*pay|google\s*pay)\b/i],
    ['PhonePe', /\bphone\s*pe\b/i],
    ['Paytm', /\bpaytm\b/i],
    ['UPI', /\bupi\b/i],
    ['Cash', /\bcash\b/i],
    ['Card', /\bcard\b/i],
    ['Bank Transfer', /\b(?:neft|imps|rtgs|bank\s*transfer)\b/i],
  ];
  for (const [label, pat] of methodMap) {
    if (pat.test(body)) {
      method = label;
      break;
    }
  }

  if (FULL_PAYMENT_PATTERN.test(body)) {
    return { paymentAmount: 0, paymentMethod: method || 'Full Settlement', paymentFull: true };
  }

  let amount = 0;
  const amtPatterns = [
    /(?:₹|rs\.?)\s*([0-9][0-9,]*(?:\.\d+)?)/i,
    /\b(?:paid|pay|sent|transferred|advance|deposit)\s+(?:of\s+)?(?:₹|rs\.?\s*)?([0-9][0-9,]*(?:\.\d+)?)/i,
    /\b([0-9][0-9,]*(?:\.\d+)?)\s*(?:advance|paid|via|on)\b/i,
  ];
  for (const pat of amtPatterns) {
    const m = body.match(pat);
    if (m) {
      amount = Number(m[1].replace(/,/g, ''));
      break;
    }
  }

  return { paymentAmount: amount, paymentMethod: method, paymentFull: false };
}

function extractItems(normBody) {
  const items = [];
  const flags = [];
  let hasUnrecognized = false;

  const clauses = normBody.split(/[+,;\n]|\.(?!\d)|\balso\b|\band\b/i);

  for (const rawSeg of clauses) {
    const seg = rawSeg.trim();
    if (!seg) continue;

    const specM = seg.match(SPECIALTY_TERMS);
    if (specM) {
      hasUnrecognized = true;
      flags.push(`Unconfirmed specialty option requested ('${specM[0]}')`);
    }

    const unlistedM = seg.match(UNLISTED_ITEM_HINTS);
    if (unlistedM) {
      hasUnrecognized = true;
      flags.push(`Unlisted item mentioned ('${unlistedM[0]}')`);
    }

    if (/\b(?:chocolate|choco)\s+cake\b/i.test(seg) && !CAKE_SPECS[0].testRegex.test(seg)) {
      hasUnrecognized = true;
      flags.push("Ambiguous item 'chocolate cake' (menu has Chocolate Truffle at ₹800/kg)");
    }

    let matchedCake = false;
    for (const cake of CAKE_SPECS) {
      if (!cake.testRegex.test(seg)) continue;
      matchedCake = true;
      const eggless = /\b(?:eggless|no\s*egg|without\s*egg)\b/i.test(seg);
      const r1 = new RegExp(
        `(\\d+(?:\\.\\d+)?)\\s*(?:kg|kilos?|kilograms?)\\s*(?:of\\s+)?(?:eggless\\s+)?(?:${cake.regexSrc})`,
        'i'
      );
      const r2 = new RegExp(
        `(?:${cake.regexSrc})(?:\\s+eggless)?\\s*(\\d+(?:\\.\\d+)?)\\s*(?:kg|kilos?|kilograms?)`,
        'i'
      );
      const qtyM = seg.match(r1) || seg.match(r2);
      if (!qtyM) {
        flags.push(`Cake weight in kg unclear for ${cake.name}`);
        hasUnrecognized = true;
      } else {
        const qty = Number(qtyM[1]);
        if (qty <= 0 || Math.abs(qty * 2 - Math.round(qty * 2)) > 1e-6) {
          flags.push(`Invalid cake weight ${qty} kg for ${cake.name} (must be in 0.5 kg increments)`);
        }
        items.push({
          product: cake.name,
          category: 'cake',
          quantity: qty,
          unit: 'kg',
          eggless,
          baseAmount: 0,
          surchargeAmount: 0,
          lineTotal: 0,
        });
      }
    }

    for (const itemSpec of COUNT_ITEM_SPECS) {
      if (!itemSpec.testRegex.test(seg)) continue;
      const r1 = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(?:pcs|pieces?|nos?|x)?\\s*(?:${itemSpec.regexSrc})`, 'i');
      const r2 = new RegExp(`(?:${itemSpec.regexSrc})\\s*(?:x|:|-)?\\s*(\\d+(?:\\.\\d+)?)`, 'i');
      const qtyM = seg.match(r1) || seg.match(r2);
      if (!qtyM) {
        flags.push(`Quantity missing for ${itemSpec.name}`);
        hasUnrecognized = true;
      } else {
        const qty = Number(qtyM[1]);
        if (qty <= 0 || !Number.isInteger(qty)) {
          flags.push(`Invalid item count ${qty} for ${itemSpec.name}`);
          hasUnrecognized = true;
        } else {
          if (/\b(?:eggless|no\s*egg|without\s*egg)\b/i.test(seg) && !matchedCake) {
            flags.push(`Eggless requested for ${itemSpec.name} — confirm feasibility/pricing`);
            hasUnrecognized = true;
          }
          items.push({
            product: itemSpec.name,
            category: 'item',
            quantity: qty,
            unit: itemSpec.unit,
            eggless: false,
            baseAmount: 0,
            surchargeAmount: 0,
            lineTotal: 0,
          });
        }
      }
    }
  }

  return { items, flags, hasUnrecognized };
}

function extractModifications(normBody) {
  const mods = [];
  const allProducts = [
    ...CAKE_SPECS.map((c) => ({ ...c, category: 'cake', unit: 'kg' })),
    ...COUNT_ITEM_SPECS.map((i) => ({ ...i, category: 'item' })),
  ];

  for (const prod of allProducts) {
    const r1 = new RegExp(
      `(?:make|change|update|set)\\s+(?:the\\s+)?(?:${prod.regexSrc})\\s+(?:to\\s+)?(\\d+(?:\\.\\d+)?)\\s*(?:kg|kilos?)?(?:\\s+(?:not|instead\\s+of)\\s+(\\d+(?:\\.\\d+)?))?`,
      'i'
    );
    const r2 = new RegExp(
      `(?:change|update)\\s+(?:the\\s+)?(?:${prod.regexSrc})\\s+from\\s+(\\d+(?:\\.\\d+)?)\\s*(?:kg)?\\s+to\\s+(\\d+(?:\\.\\d+)?)\\s*(?:kg)?`,
      'i'
    );
    const r3 = new RegExp(
      `(\\d+(?:\\.\\d+)?)\\s*(?:kg\\s+)?(?:${prod.regexSrc})\\s+(?:instead\\s+of|not)\\s+(\\d+(?:\\.\\d+)?)`,
      'i'
    );
    const m2 = normBody.match(r2);
    const m1 = normBody.match(r1);
    const m3 = normBody.match(r3);

    if (m2) {
      mods.push({
        type: 'set_quantity',
        product: prod.name,
        category: prod.category,
        unit: prod.unit,
        quantity: Number(m2[2]),
        oldQuantity: Number(m2[1]),
      });
    } else if (m1) {
      mods.push({
        type: 'set_quantity',
        product: prod.name,
        category: prod.category,
        unit: prod.unit,
        quantity: Number(m1[1]),
        oldQuantity: m1[2] ? Number(m1[2]) : null,
      });
    } else if (m3) {
      mods.push({
        type: 'set_quantity',
        product: prod.name,
        category: prod.category,
        unit: prod.unit,
        quantity: Number(m3[1]),
        oldQuantity: Number(m3[2]),
      });
    }
  }

  if (/\b(?:make\s+it\s+eggless|change\s+to\s+eggless|eggless\s+please|make\s+eggless)\b/i.test(normBody)) {
    mods.push({ type: 'set_eggless', eggless: true });
  }

  const cakeItM = normBody.match(
    /(?:make|change|update|set)\s+it\s+(?:to\s+)?(\d+(?:\.\d+)?)\s*(?:kg|kilos?|kilograms?)(?:\s+(?:instead(?:\s+of\s+\d+(?:\.\d+)?)?|not\s+\d+(?:\.\d+)?))?/i
  );
  if (cakeItM) {
    mods.push({ type: 'set_cake_weight', quantity: Number(cakeItM[1]) });
  }

  if (/\b(?:add|also\s+add|plus)\b/i.test(normBody)) {
    const { items: addedItems } = extractItems(normBody);
    if (addedItems.length > 0) {
      mods.push({ type: 'add_items', items: addedItems });
    }
  }

  return mods;
}

export function analyzeMessageContent({ messageId, rawLine, msgDate, msgTime, sender, body }) {
  const timestamp = formatTimestampIso(msgDate, msgTime);
  const timestampMs = toUtcEpochMs(msgDate, Number(msgTime.slice(0, 2)), Number(msgTime.slice(3, 5)));
  const normBody = normalizeQuantityWords(body);
  const { targetDate, rawDatePhrase } = extractTargetDate(body, msgDate);
  const { targetTime, timeWindow } = extractTargetTime(body);
  const { fulfillmentMethod, deliveryLocation } = extractFulfillment(body);
  const { paymentAmount, paymentMethod, paymentFull } = extractPayment(body);

  if (CANCELLATION_PATTERN.test(body)) {
    return {
      messageId,
      rawLine,
      msgDate,
      msgTime,
      timestamp,
      timestampMs,
      sender,
      body,
      intent: 'cancellation',
      items: [],
      modifications: [],
      targetDate: null,
      targetTime: null,
      timeWindow: null,
      fulfillmentMethod: null,
      deliveryLocation: null,
      paymentAmount: 0,
      paymentMethod: null,
      paymentFull: false,
      flags: ['Cancellation requested'],
      notes: 'Customer cancelled order',
      rawDatePhrase: null,
      hasUnrecognizedItems: false,
    };
  }

  if (UNKNOWN_PREVIOUS_PATTERN.test(body)) {
    return {
      messageId,
      rawLine,
      msgDate,
      msgTime,
      timestamp,
      timestampMs,
      sender,
      body,
      intent: 'uncertain',
      items: [],
      modifications: [],
      targetDate,
      targetTime,
      timeWindow,
      fulfillmentMethod,
      deliveryLocation,
      paymentAmount: 0,
      paymentMethod: null,
      paymentFull: false,
      flags: ['Previous order history unknown — ask customer for items, quantity, date & delivery/pickup'],
      notes: 'Unknown previous order reference',
      rawDatePhrase,
      hasUnrecognizedItems: false,
    };
  }

  const mods = extractModifications(normBody);
  if (mods.length > 0 && !/\bfor\s+(?:today|tomorrow|tmrw|fri|sat|sun|mon|tue|wed|thu)\b/i.test(body)) {
    return {
      messageId,
      rawLine,
      msgDate,
      msgTime,
      timestamp,
      timestampMs,
      sender,
      body,
      intent: 'modification',
      items: [],
      modifications: mods,
      targetDate,
      targetTime,
      timeWindow,
      fulfillmentMethod,
      deliveryLocation,
      paymentAmount,
      paymentMethod,
      paymentFull,
      flags: ['Order modification'],
      notes: 'Modification to prior order',
      rawDatePhrase,
      hasUnrecognizedItems: false,
    };
  }

  const { items, flags: itemFlags, hasUnrecognized } = extractItems(normBody);

  if ((paymentAmount > 0 || paymentFull) && items.length === 0 && !hasUnrecognized) {
    const payFlag = paymentFull
      ? `Full payment settled${paymentMethod && paymentMethod !== 'Full Settlement' ? ` via ${paymentMethod}` : ''}`
      : `Payment ₹${paymentAmount.toLocaleString('en-IN')}${paymentMethod ? ` via ${paymentMethod}` : ''}`;
    return {
      messageId,
      rawLine,
      msgDate,
      msgTime,
      timestamp,
      timestampMs,
      sender,
      body,
      intent: 'payment',
      items: [],
      modifications: [],
      targetDate: null,
      targetTime: null,
      timeWindow: null,
      fulfillmentMethod: null,
      deliveryLocation: null,
      paymentAmount,
      paymentMethod,
      paymentFull,
      flags: [payFlag],
      notes: 'Payment update',
      rawDatePhrase: null,
      hasUnrecognizedItems: false,
    };
  }

  const isQuestion = body.includes('?') || INQUIRY_PATTERN.test(body);
  const hasConcreteOrderSignals = items.length > 0 && (targetDate !== null || fulfillmentMethod !== null);
  if (
    (SPECIALTY_TERMS.test(body) && !hasConcreteOrderSignals) ||
    (isQuestion && items.length === 0 && !hasUnrecognized) ||
    (INQUIRY_PATTERN.test(body) && items.length === 0)
  ) {
    const flags = [...itemFlags];
    if (SPECIALTY_TERMS.test(body)) {
      flags.push('Specialty/dietary availability unconfirmed — do not assume available');
    } else {
      flags.push('General customer inquiry — requires manual response');
    }
    return {
      messageId,
      rawLine,
      msgDate,
      msgTime,
      timestamp,
      timestampMs,
      sender,
      body,
      intent: 'inquiry',
      items: [],
      modifications: [],
      targetDate,
      targetTime,
      timeWindow,
      fulfillmentMethod,
      deliveryLocation,
      paymentAmount: 0,
      paymentMethod: null,
      paymentFull: false,
      flags,
      notes: 'Customer inquiry',
      rawDatePhrase,
      hasUnrecognizedItems: hasUnrecognized,
    };
  }

  if (items.length === 0 && !hasUnrecognized && (targetTime !== null || targetDate !== null || fulfillmentMethod !== null)) {
    return {
      messageId,
      rawLine,
      msgDate,
      msgTime,
      timestamp,
      timestampMs,
      sender,
      body,
      intent: 'modification',
      items: [],
      modifications: [],
      targetDate,
      targetTime,
      timeWindow,
      fulfillmentMethod,
      deliveryLocation,
      paymentAmount,
      paymentMethod,
      paymentFull,
      flags: ['Follow-up detail/time update'],
      notes: 'Follow-up confirmation',
      rawDatePhrase,
      hasUnrecognizedItems: false,
    };
  }

  const allFlags = [...itemFlags];
  if (items.length === 0 && !hasUnrecognized) {
    allFlags.push('Could not identify menu items — clarification needed');
    return {
      messageId,
      rawLine,
      msgDate,
      msgTime,
      timestamp,
      timestampMs,
      sender,
      body,
      intent: 'uncertain',
      items: [],
      modifications: [],
      targetDate,
      targetTime,
      timeWindow,
      fulfillmentMethod,
      deliveryLocation,
      paymentAmount,
      paymentMethod,
      paymentFull,
      flags: allFlags,
      notes: 'Unparsed/uncertain message',
      rawDatePhrase,
      hasUnrecognizedItems: true,
    };
  }

  return {
    messageId,
    rawLine,
    msgDate,
    msgTime,
    timestamp,
    timestampMs,
    sender,
    body,
    intent: 'new_order',
    items,
    modifications: [],
    targetDate,
    targetTime,
    timeWindow,
    fulfillmentMethod,
    deliveryLocation,
    paymentAmount,
    paymentMethod,
    paymentFull,
    flags: allFlags,
    notes: 'Parsed order request',
    rawDatePhrase,
    hasUnrecognizedItems: hasUnrecognized,
  };
}

export function parseMessageLine(rawLine, currentDate, messageId) {
  const stripped = rawLine.trim();
  if (!stripped || stripped.startsWith('#')) {
    return { newDate: null, parsed: null };
  }

  const headerDate = parseDateHeader(stripped);
  if (headerDate !== null) {
    return { newDate: headerDate, parsed: null };
  }

  const line = stripped.replace(/^\d+[\.\)]\s*/, '');
  let msgDate = currentDate;
  let msgTime = '09:00';
  let rest = line;

  const exportMatch = line.match(
    /^\[?(\d{1,2})[/-](\d{1,2})[/-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?:\s*(am|pm))?\]?\s*(?:-\s*)?(.+)$/i
  );
  const isoMatch = line.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})(?:\s*(am|pm))?\s+(.+)$/i);
  const timeMatch = line.match(/^(\d{1,2}):(\d{2})(?:\s*(am|pm))?\s+(.+)$/i);

  if (exportMatch) {
    const [, d, m, y, hh, mm, mer, tail] = exportMatch;
    const year = y.length === 2 ? 2000 + Number(y) : Number(y);
    msgDate = formatYmd(year, Number(m), Number(d));
    msgTime = parseClockTime(hh, mm, mer) || '09:00';
    rest = tail;
  } else if (isoMatch) {
    const [, y, m, d, hh, mm, mer, tail] = isoMatch;
    msgDate = formatYmd(Number(y), Number(m), Number(d));
    msgTime = parseClockTime(hh, mm, mer) || '09:00';
    rest = tail;
  } else if (timeMatch) {
    const [, hh, mm, mer, tail] = timeMatch;
    msgTime = parseClockTime(hh, mm, mer) || '09:00';
    rest = tail;
  }

  const senderMatch = rest.match(/^([^:]{1,40}):\s*(.+)$/);
  if (!senderMatch) {
    return { newDate: null, parsed: null };
  }

  const sender = normalizeCustomerName(senderMatch[1]);
  const body = senderMatch[2].trim();
  const parsed = analyzeMessageContent({
    messageId,
    rawLine: stripped,
    msgDate,
    msgTime,
    sender,
    body,
  });
  return { newDate: msgDate, parsed };
}

export function parseWhatsappText(rawText, defaultDate = '2026-12-16') {
  let activeDate = defaultDate;
  const messages = [];
  let seq = 1;

  for (const line of rawText.split(/\r?\n/)) {
    const { newDate, parsed } = parseMessageLine(line, activeDate, seq);
    if (newDate !== null && parsed === null) {
      activeDate = newDate;
      continue;
    }
    if (newDate !== null) {
      activeDate = newDate;
    }
    if (parsed !== null) {
      messages.push(parsed);
      seq += 1;
    }
  }
  return messages;
}
