import { prices } from '../src/config/prices.ts';
import { readEstimate } from '../src/utils/estimate.ts';
import { formatLead, normalizeLead, validateLead } from '../src/utils/lead.ts';

const allowedServices = new Set([...Object.values(prices).map(item => item.label as string), 'Другая задача']);

export function readPublicSubmission(input: unknown) {
  if (!input || typeof input !== 'object') return null;
  const body = input as Record<string, unknown>;
  const id = body.requestId;
  if (typeof id !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id) || body.website) return null;
  const lead = normalizeLead(body);
  const calculation = readEstimate(body.calculation);
  if (body.calculation !== undefined && !calculation) return null;
  if (calculation) {
    lead.service = calculation.lines.map(line => line.label).join(', ');
    lead.estimate = calculation.summary;
  } else {
    if (!allowedServices.has(lead.service)) return null;
    lead.estimate = '';
  }
  if (Object.keys(validateLead(lead, body.consent === true)).length) return null;
  return { id, replyTo:lead.email, text:formatLead(lead) };
}
