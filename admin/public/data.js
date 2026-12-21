export const STEPS = ['Kickoff and setup','Design','Build','Review, testing and training','Stage 1 launch','Stage 2: Result checker and Parent portal','Four-week review'];

const TASKS = `1.1|Requirements form completed|School|12-15|Done
1.2|Project plan issued for approval|Mainafly|12-19|Done
1.3|Director approves this plan|School|12-21
1.4|Domain registered in the school’s name|Mainafly|12-22
1.5|Logo file and contact details sent|School|12-22
1.6|Hosting and private preview link ready|Mainafly|12-23
1.7|Page structure agreed|Both|12-23
1.8|“Coming soon” page live on the domain, with WhatsApp contact|Mainafly|12-24
2.1|Design direction set: logo colours, fonts, layout|Mainafly|12-29
2.2|Home and one inner page designed for phone and computer|Mainafly|12-31
2.3|Director sends design feedback|School|01-04
2.4|Design revised and approved|Both|01-06
3.1|School sends all content (see School items)|School|01-08
3.2|Layouts built for all eight pages|Mainafly|01-11
3.3|Online admission form built|Mainafly|01-11
3.4|Fees page and payment notice form built|Mainafly|01-12
3.5|WhatsApp button, live chat and newsletter signup added|Mainafly|01-13
3.6|School content and photos added to every page|Mainafly|01-14
3.7|News, events and Calendar ready for the school to update|Mainafly|01-14
4.1|Testing: phone and computer, forms, links, speed|Mainafly|01-15
4.2|Director reviews the full site and sends one list of changes|School|01-19
4.3|Changes made|Mainafly|01-20
4.4|Website admin training, with a short user guide|Both|01-20
4.5|Director gives final approval to launch|School|01-20
5.1|Website goes live on the school’s domain|Mainafly|01-21
5.2|Live check: forms, WhatsApp button, links, phone view|Mainafly|01-21
5.3|Launch announced on social media and WhatsApp|School|01-22
5.4|Handover: admin logins, user guide and backup|Mainafly|01-22
6.1|Decision D1: approve Stage 2 scope, cost and start|Both|01-15
6.2|School sends class lists, student ID format, parents’ phone numbers, sample results sheet|School|01-22
6.3|Result checker built and tested|Mainafly|02-05
6.4|Parent portal built and tested|Mainafly|02-19
6.5|Trial with a small group of parents|Both|02-23
6.6|Training for staff who will upload results|Both|02-24
6.7|Stage 2 goes live|Mainafly|02-25
7.1|Review call: applications, enquiries and list of fixes|Both|02-18`;

const NEEDS = `N1|Logo (original file, or the clearest copy)|School|12-22
N2|Phone, email, address, map location and social media pages|School|12-22
N3|Name of the day-to-day website manager|School|12-23
N4|About us: history, vision, mission, Director’s welcome|School|01-08
N5|Academics: classes, how the Nigerian (NERDC), British and Islamic curricula fit, subjects, school day|School|01-08
N6|Admissions: steps, documents, entry ages, resumption dates|School|01-08
N7|Fees per class (say if any should be hidden), bank name, account name and number|School|01-08
N8|Staff: name, role, short bio, passport photo, with consent|School|01-08
N9|Gallery: 20 to 30 clear photos, with parents’ consent for any child|School|01-08
N10|Achievements: awards, milestones, first-term highlights|School|01-08
N11|Calendar: term dates and upcoming events|School|01-08
N12|Two or three short news items for launch|School|01-08`;

const DECISIONS = `D1|Stage 2: confirm scope, cost and start date|Both|01-15
D2|Domain: hambitbritishacademy.com.ng or another|Director|12-21
D3|What the build budget includes for domain and hosting, and the yearly cost|Mainafly|12-21
D4|Who receives and confirms applications and payment notices|Director|01-08
D5|Live chat: who answers and when (or skip it and keep WhatsApp)|Director|01-08`;

const CHECKS = `C1|Site opens on the .com.ng address with HTTPS|Both
C2|All eight pages complete with approved content|Both
C3|A test application and payment notice reach the school|Both
C4|WhatsApp button, live chat and newsletter signup work|Both
C5|Looks right and loads quickly on phone, tablet and computer|Both
C6|School admin can add news, photos and a calendar event|Both
C7|Logins, user guide and backup handed over|Both`;

const APPROVALS = ['1.3','2.3','2.4','4.2','4.5','6.1'];

const parse = (type, text, first) => text.split('\n').map((line, order) => {
  const [no, title, who, due, status] = line.split('|');
  return { id: `${type}-${no}`, type, no, title, who, order, note: '',
    status: status || first,
    due: due ? (due < '07' ? '2027-' : '2026-') + due : '',
    approval: type === 'decision' || APPROVALS.includes(no) };
});

export const seed = () => [
  ...parse('task', TASKS, 'To do'), ...parse('need', NEEDS, 'To do'),
  ...parse('decision', DECISIONS, 'Open'), ...parse('check', CHECKS, 'To do')
];

export const STARTS = ['2026-12-21','2026-12-28','2027-01-04','2027-01-15','2027-01-21','2027-01-15','2027-02-18'];

export const PLAN = (stage1, stage2, fixes) => `<h2>At a glance</h2><p>Hambit British Academy, Nursery to Secondary, Maiduguri, Borno State. Director: Fatima Monguno. Proposed address: hambitbritishacademy.com.ng. Burgundy and cream, built around the school logo. Budget under ₦200,000. Plan version 1.0, 19 December 2026.</p>
<h2>What success looks like</h2><ul><li>More admissions: the online form is live, and applications and WhatsApp enquiries are counted.</li><li>Professional presence: own address, secure and easy on phones.</li><li>Results on show: achievements, news and the Stage 2 Result checker.</li></ul>
<h2>Stage 1: main website, ${stage1}</h2><ul><li>Home, About us, Admissions, Academics, Staff, Gallery, News and events, Calendar.</li><li>Online admission form, fees page (bank transfer) with payment notice, WhatsApp button, live chat, newsletter signup.</li><li>Phone-friendly and low data, HTTPS, map, social links, basic search set-up, privacy notice, training.</li></ul>
<h2>Stage 2: ${stage2} (indicative)</h2><p>Result checker (student ID and PIN) and Parent portal, sized for 50 students with room to grow.</p>
<h2>Not included</h2><p>Card payments, a new logo, writing content from scratch, domain email, mobile app, SMS, paid chat or email plans.</p>
<h2>Who does what</h2><ul><li>Director: approves plan, design and launch; supplies content; names the website admin.</li><li>School website admin: posts news and events, confirms payments, answers chat.</li><li>Mainafly: designs, builds, tests, trains, launches, supports and reports.</li></ul>
<h2>Reporting and changes</h2><p>WhatsApp update every Thursday. Reply to approvals within two working days; late items move later dates. Extras start only after the Director approves in writing. Delivered features are fixed free until ${fixes}.</p>
<h2>Risks and responses</h2><ul><li>Tight budget: two stages and change requests.</li><li>Late content: dated list, weekly reminders, “coming soon” notes.</li><li>Few achievements yet: show staff, curriculum and first-term events.</li><li>Holidays: work planned around the break.</li><li>Ramadan (around 8 February): agree training and trial times.</li><li>Manual payment checks: receipt photo and one named person.</li><li>Unanswered chat: show hours and point to WhatsApp.</li><li>Privacy: ID and PIN, privacy notice, named admins, consent for children’s photos.</li></ul>`;
