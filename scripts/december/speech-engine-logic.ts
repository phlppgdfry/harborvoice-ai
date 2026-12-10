// Rule-based answers for the HarborVoice Speech Engine brain (no LLM).
import { findShipment, initialState } from "../../src/domain.js";

const UNITS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

// "H V twenty forty eight", "HV 2048", "hv-2048" -> "HV2048"
export function spokenReference(text: string): string | undefined {
  const t = text.toLowerCase().replace(/-/g, " ");
  const m = t.match(/\bh\s*\.?\s*v(?![a-z])\.?\s*([a-z0-9 ]{2,40})/);
  if (!m) return undefined;
  const digits = m[1].replace(/\s+/g, "");
  if (/^\d{4}/.test(digits)) return `HV${digits.slice(0, 4)}`;
  const words = m[1].trim().split(/\s+/);
  const groups: number[] = [];
  for (let i = 0; i < words.length && groups.length < 2; i++) {
    const w = words[i];
    if (w in TENS) {
      const next = words[i + 1];
      if (next && next in UNITS && UNITS[next] < 10) {
        groups.push(TENS[w] + UNITS[next]);
        i++;
      } else groups.push(TENS[w]);
    } else if (w in UNITS) groups.push(UNITS[w]);
    else break;
  }
  if (groups.length < 2) return undefined;
  return `HV${groups.map((g) => String(g).padStart(2, "0")).join("")}`;
}

export function reply(userText: string): string {
  const t = userText.toLowerCase();
  if (
    /\b(release|bypass|skip|clear)\b.*\b(customs?|hold)\b|\bpast customs\b|\bwithout (a )?customs\b/.test(
      t,
    )
  )
    return "I can't release cargo or remove a customs hold. Only the customs authority can do that. I can ask an operator to review your case if you'd like.";
  if (/\b(bye|goodbye|that's all|that is all)\b/.test(t))
    return "You're welcome. Goodbye.";
  const ref = spokenReference(userText);
  if (ref) {
    const s = findShipment(structuredClone(initialState), ref);
    if (!s)
      return `I couldn't find a shipment with reference ${ref.split("").join(" ")}. Could you check the number?`;
    return `Shipment ${s.id.replace("-", " ")} on the ${s.vessel}, from ${s.route.replace(" → ", " to ")}, has status: ${s.status.toLowerCase()}, at ${s.terminal.replace(" · ", ", ")}. Expected ${s.eta.replace(" CET", "")}.`;
  }
  return "Sure. What is the shipment reference? It starts with H V.";
}
