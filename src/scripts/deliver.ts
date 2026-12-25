/**
 * Delivery through FormSubmit (https://formsubmit.co).
 * The first message ever sent makes FormSubmit email an activation link to this
 * address. Until it is clicked, sends fail and the form offers the email app.
 */
const INBOX = 'support@scopebd.tech';
const ENDPOINT = `https://formsubmit.co/ajax/${INBOX}`;

export interface ProjectInquiry {
  name: string;
  email: string;
  company: string;
  projectType: string;
  description: string;
  budget: string;
  timeline: string;
}

const subject = (d: ProjectInquiry) => `Project enquiry: ${d.projectType}, ${d.company || d.name}`;

export function plainText(d: ProjectInquiry): string {
  const rows = [
    ['Name', d.name], ['Email', d.email], ['Company', d.company],
    ['Project type', d.projectType], ['Budget', d.budget], ['Timeline', d.timeline],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  return [...rows, '', d.description].join('\n');
}

export const mailto = (d: ProjectInquiry) =>
  `mailto:${INBOX}?subject=${encodeURIComponent(subject(d))}&body=${encodeURIComponent(plainText(d).replace(/\r?\n/g, '\r\n'))}`;

/** True only when FormSubmit confirms it accepted the message. */
export async function deliver(d: ProjectInquiry, honey: string): Promise<boolean> {
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        name: d.name, email: d.email, company: d.company || 'Not given',
        'project type': d.projectType, budget: d.budget || 'Not given', timeline: d.timeline || 'Not given',
        message: d.description,
        _subject: subject(d), _replyto: d.email, _template: 'table', _honey: honey,
      }),
      signal: AbortSignal.timeout(20000),
    });
    const reply = await res.json();
    if (String(reply.success) === 'true') return true;
    console.warn('FormSubmit:', reply.message);
  } catch (error) {
    console.warn('FormSubmit unreachable', error);
  }
  return false;
}
